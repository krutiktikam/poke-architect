"""
Tests for GET /api/pokemon deterministic ordering, pagination (skip/limit),
X-Total-Count header, validation errors, ETag separation, and CORS exposure.
"""

import pytest
from fastapi.testclient import TestClient
from sqlalchemy import create_engine, event
from sqlalchemy.orm import sessionmaker
from sqlalchemy.pool import StaticPool

from backend.database import Base, get_db
import backend.http_cache as http_cache
from backend.main import app
from backend.models import Pokemon


# Intentionally shuffled insertion order (14 records across gens 1-4 and multiple types)
SHUFFLED_SEED_DATA = [
    (150, "Mewtwo", "psychic", None, 1),
    (4, "Charmander", "fire", None, 1),
    (25, "Pikachu", "electric", None, 1),
    (1, "Bulbasaur", "grass", "poison", 1),
    (133, "Eevee", "normal", None, 1),
    (7, "Squirtle", "water", None, 1),
    (152, "Chikorita", "grass", None, 2),
    (6, "Charizard", "fire", "flying", 1),
    (393, "Piplup", "water", None, 4),
    (9, "Blastoise", "water", None, 1),
    (252, "Treecko", "grass", None, 3),
    (16, "Pidgey", "normal", "flying", 1),
    (155, "Cyndaquil", "fire", None, 2),
    (12, "Butterfree", "bug", "flying", 1),
]

SORTED_IDS = sorted(row[0] for row in SHUFFLED_SEED_DATA)


@pytest.fixture(scope="module")
def pokemon_list_client():
    """Creates an isolated in-memory SQLite DB with shuffled Pokémon rows."""
    test_engine = create_engine(
        "sqlite:///:memory:",
        connect_args={"check_same_thread": False},
        poolclass=StaticPool,
    )

    @event.listens_for(test_engine, "connect")
    def _set_pragma(dbapi_connection, _connection_record):
        cursor = dbapi_connection.cursor()
        cursor.execute("PRAGMA foreign_keys=ON")
        cursor.close()

    Base.metadata.create_all(bind=test_engine)
    TestSession = sessionmaker(autocommit=False, autoflush=False, bind=test_engine)

    with TestSession() as session:
        for pid, name, type1, type2, gen in SHUFFLED_SEED_DATA:
            session.add(
                Pokemon(
                    id=pid,
                    name=name,
                    type1=type1,
                    type2=type2,
                    hp=50,
                    attack=50,
                    defense=50,
                    special_attack=50,
                    special_defense=50,
                    speed=50,
                    sprite_url=f"http://sprite/{pid}.png",
                    region="kanto" if gen == 1 else f"region-{gen}",
                    generation=gen,
                )
            )
        session.commit()

    def override_get_db():
        db = TestSession()
        try:
            yield db
        finally:
            db.close()

    app.dependency_overrides[get_db] = override_get_db
    original_session_local = http_cache.SessionLocal
    http_cache.SessionLocal = TestSession
    http_cache.reset_cached_data_version()

    with TestClient(app) as client:
        yield client

    app.dependency_overrides.clear()
    http_cache.SessionLocal = original_session_local
    http_cache.reset_cached_data_version()
    test_engine.dispose()


def test_results_sorted_by_id_ascending(pokemon_list_client):
    resp = pokemon_list_client.get("/api/pokemon")
    assert resp.status_code == 200
    ids = [item["id"] for item in resp.json()]
    assert ids == SORTED_IDS


def test_skip_and_limit_slice_in_id_order(pokemon_list_client):
    resp = pokemon_list_client.get("/api/pokemon?skip=3&limit=4")
    assert resp.status_code == 200
    ids = [item["id"] for item in resp.json()]
    assert ids == SORTED_IDS[3:7]
    assert resp.headers.get("x-total-count") == str(len(SHUFFLED_SEED_DATA))


def test_x_total_count_respects_filters_independent_of_pagination(pokemon_list_client):
    expected_gen1 = sum(1 for row in SHUFFLED_SEED_DATA if row[4] == 1)
    expected_fire = sum(1 for row in SHUFFLED_SEED_DATA if row[2] == "fire" or row[3] == "fire")

    resp_all = pokemon_list_client.get("/api/pokemon?skip=5&limit=2")
    assert resp_all.status_code == 200
    assert len(resp_all.json()) == 2
    assert resp_all.headers.get("x-total-count") == str(len(SHUFFLED_SEED_DATA))

    resp_gen = pokemon_list_client.get("/api/pokemon?generation=1&skip=2&limit=3")
    assert resp_gen.status_code == 200
    assert len(resp_gen.json()) == 3
    assert resp_gen.headers.get("x-total-count") == str(expected_gen1)

    resp_type = pokemon_list_client.get("/api/pokemon?type=fire&skip=1&limit=1")
    assert resp_type.status_code == 200
    assert len(resp_type.json()) == 1
    assert resp_type.headers.get("x-total-count") == str(expected_fire)


@pytest.mark.parametrize(
    "query",
    [
        "limit=0",
        "limit=5000",
        "skip=-1",
    ],
)
def test_invalid_pagination_params_return_422(pokemon_list_client, query):
    resp = pokemon_list_client.get(f"/api/pokemon?{query}")
    assert resp.status_code == 422


def test_different_skip_values_do_not_collide_in_etag_cache(pokemon_list_client):
    resp_page1 = pokemon_list_client.get("/api/pokemon?skip=0&limit=4")
    resp_page2 = pokemon_list_client.get("/api/pokemon?skip=4&limit=4")

    assert resp_page1.status_code == 200
    assert resp_page2.status_code == 200

    ids_page1 = [item["id"] for item in resp_page1.json()]
    ids_page2 = [item["id"] for item in resp_page2.json()]
    assert ids_page1 == SORTED_IDS[0:4]
    assert ids_page2 == SORTED_IDS[4:8]
    assert ids_page1 != ids_page2

    etag1 = resp_page1.headers.get("etag")
    etag2 = resp_page2.headers.get("etag")
    assert etag1 is not None
    assert etag2 is not None
    assert etag1 != etag2

    # Repeated identical request still works (200 or 304)
    resp_repeat = pokemon_list_client.get(
        "/api/pokemon?skip=0&limit=4",
        headers={"If-None-Match": etag1},
    )
    assert resp_repeat.status_code in (200, 304)


def test_cors_exposes_x_total_count(pokemon_list_client):
    resp = pokemon_list_client.get(
        "/api/pokemon?limit=2",
        headers={"Origin": "http://localhost:5173"},
    )
    assert resp.status_code == 200
    expose = resp.headers.get("access-control-expose-headers", "")
    exposed_tokens = [tok.strip().lower() for tok in expose.split(",") if tok.strip()]
    assert "x-total-count" in exposed_tokens
