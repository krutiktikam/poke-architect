"""Tests for Japan-only release labeling in GET /api/versions."""

import os
import pytest
from fastapi.testclient import TestClient
from sqlalchemy import create_engine, event, text
from sqlalchemy.orm import sessionmaker
from sqlalchemy.pool import StaticPool

from backend.database import Base, get_db
import backend.http_cache as http_cache
from backend.main import app
from backend.models.world import Version, VersionGroup
from backend.routers.locations import _display_name
from scripts.populate_extended import STAGE_DEPENDENCY_ORDER, run_pipeline

FIXTURES_DIR = os.path.join(os.path.dirname(__file__), "fixtures", "pokeapi_csv")


@pytest.fixture(scope="module")
def setup_versions_app():
    """
    Isolated SQLite test DB seeded from shared CSV fixtures plus extra Japan-only
    Version/VersionGroup rows inserted directly into the test session.
    """
    test_engine = create_engine(
        "sqlite:///:memory:",
        connect_args={"check_same_thread": False},
        poolclass=StaticPool,
    )

    @event.listens_for(test_engine, "connect")
    def set_sqlite_pragma(dbapi_connection, connection_record):
        cursor = dbapi_connection.cursor()
        cursor.execute("PRAGMA foreign_keys=ON")
        cursor.close()

    Base.metadata.create_all(bind=test_engine)
    with test_engine.begin() as conn:
        conn.execute(text("CREATE TABLE IF NOT EXISTS alembic_version (version_num VARCHAR(32) NOT NULL PRIMARY KEY)"))
        conn.execute(text("INSERT INTO alembic_version (version_num) VALUES ('0006')"))

    TestSession = sessionmaker(autocommit=False, autoflush=False, bind=test_engine)
    session = TestSession()

    run_pipeline(
        session=session,
        stages=STAGE_DEPENDENCY_ORDER,
        csv_dir=FIXTURES_DIR,
        ref="master-test",
        dry_run=False,
    )

    # Shared fixtures only contain international red/blue (order=1); insert Japan-only rows
    jp_vg_rg = VersionGroup(id=28, identifier="red-green-japan", generation_id=1, order=0)
    jp_vg_blue = VersionGroup(id=29, identifier="blue-japan", generation_id=1, order=0)
    session.add_all([jp_vg_rg, jp_vg_blue])
    session.flush()

    session.add_all([
        Version(id=44, version_group_id=28, identifier="red-japan", name="Red"),
        Version(id=45, version_group_id=28, identifier="green-japan", name="Green"),
        Version(id=46, version_group_id=29, identifier="blue-japan", name="Blue"),
    ])
    session.commit()
    session.close()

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

    with TestSession() as s:
        http_cache.get_cached_data_version(s)

    client = TestClient(app)
    yield {"client": client, "session_factory": TestSession}

    app.dependency_overrides.clear()
    http_cache.SessionLocal = original_session_local
    http_cache.reset_cached_data_version()
    test_engine.dispose()


def test_display_name_helper():
    assert _display_name("red-japan", "Red") == "Red (Japan)"
    assert _display_name("blue-japan", "Blue") == "Blue (Japan)"
    assert _display_name("red", "Red") == "Red"
    assert _display_name("red-japan", "Red (Japan)") == "Red (Japan)"
    assert _display_name("red-japan", "Pocket Monsters Japan") == "Pocket Monsters Japan"


def test_versions_api_labels_japan_releases_without_db_mutation(setup_versions_app):
    client = setup_versions_app["client"]
    TestSession = setup_versions_app["session_factory"]

    resp = client.get("/api/versions")
    assert resp.status_code == 200
    assert resp.headers.get("etag") is not None
    assert "public" in resp.headers.get("cache-control", "")

    versions = resp.json()
    by_ident = {v["identifier"]: v for v in versions}

    assert by_ident["red-japan"]["name"] == "Red (Japan)"
    assert by_ident["green-japan"]["name"] == "Green (Japan)"
    assert by_ident["blue-japan"]["name"] == "Blue (Japan)"
    assert by_ident["red"]["name"] == "Red"
    assert by_ident["blue"]["name"] == "Blue"

    # Confirm DB rows remain untouched
    with TestSession() as s:
        db_red_jp = s.query(Version).filter(Version.identifier == "red-japan").one()
        assert db_red_jp.name == "Red"


def test_versions_api_preserves_shape_and_ordering(setup_versions_app):
    client = setup_versions_app["client"]

    resp = client.get("/api/versions")
    assert resp.status_code == 200
    versions = resp.json()
    assert len(versions) == 5

    for v in versions:
        for required in [
            "id",
            "identifier",
            "name",
            "version_group_id",
            "version_group",
            "version_group_identifier",
            "generation_id",
        ]:
            assert required in v, f"Missing field {required} in {v}"

    # Ordered by VersionGroup.order ASC (0 before 1), then Version.id ASC
    identifiers = [v["identifier"] for v in versions]
    assert identifiers == ["red-japan", "green-japan", "blue-japan", "red", "blue"]
    red_blue_ids = [v["id"] for v in versions if v["version_group"] == "red-blue"]
    assert red_blue_ids == [1, 2]
