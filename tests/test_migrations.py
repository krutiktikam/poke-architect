import argparse
import logging
from pathlib import Path

import pytest
from alembic import command
from alembic.autogenerate import compare_metadata
from alembic.config import Config
from alembic.migration import MigrationContext
from alembic.script import ScriptDirectory
from sqlalchemy import create_engine, inspect

import backend.models
import backend.models.evolution
import backend.models.world
from backend.database import Base


@pytest.fixture(autouse=True)
def _preserve_logger_disabled_state():
    """Prevent Alembic's fileConfig(disable_existing_loggers=True) from silencing app loggers."""
    prev_disabled = {
        name: lgr.disabled
        for name, lgr in logging.Logger.manager.loggerDict.items()
        if isinstance(lgr, logging.Logger)
    }
    try:
        yield
    finally:
        for name, was_disabled in prev_disabled.items():
            lgr = logging.Logger.manager.loggerDict.get(name)
            if isinstance(lgr, logging.Logger):
                lgr.disabled = was_disabled


def _get_alembic_config(db_url: str) -> Config:
    backend_dir = Path(__file__).resolve().parent.parent / "backend"
    ini_path = backend_dir / "alembic.ini"
    cfg = Config(str(ini_path))
    cfg.set_main_option("script_location", str(backend_dir / "migrations"))
    cfg.set_main_option("sqlalchemy.url", db_url)
    cfg.cmd_opts = argparse.Namespace(x=[f"db={db_url}"])
    return cfg


def _filter_target_diffs(diffs):
    target_tables = {"pokemon_moves", "pokemon_move_methods"}
    relevant = []

    def mentions_target(obj):
        if obj is None:
            return False
        if isinstance(obj, str):
            return obj in target_tables
        table_obj = getattr(obj, "table", None)
        if table_obj is not None:
            tname = getattr(table_obj, "name", str(table_obj))
            if tname in target_tables:
                return True
        name = getattr(obj, "name", None)
        if name in target_tables:
            return True
        return any(t in str(obj) for t in target_tables)

    for diff in diffs:
        if isinstance(diff, (list, tuple)):
            if any(mentions_target(item) for item in diff):
                relevant.append(diff)
        elif mentions_target(diff):
            relevant.append(diff)

    return relevant


def test_migrations_clean_head_and_downgrade(tmp_path, monkeypatch):
    db_file = tmp_path / "test_migration.db"
    db_url = f"sqlite:///{db_file.as_posix()}"

    monkeypatch.setenv("DATABASE_URL", db_url)
    cfg = _get_alembic_config(db_url)

    # 1. upgrade head from an empty DB succeeds
    command.upgrade(cfg, "head")

    # Verify schema against Base.metadata using compare_metadata
    engine = create_engine(
        db_url,
        connect_args={"check_same_thread": False},
    )

    try:
        with engine.connect() as connection:
            mc = MigrationContext.configure(
                connection,
                opts={
                    "compare_type": True,
                    "compare_server_default": True,
                },
            )
            diffs = compare_metadata(mc, Base.metadata)
            target_diffs = _filter_target_diffs(diffs)
            assert target_diffs == [], f"Unexpected schema diffs for target tables: {target_diffs}"

        # 2. downgrade to 0004 (before 0005 and no-op 0006) then upgrade head succeeds
        command.downgrade(cfg, "0004")
        command.upgrade(cfg, "head")

        with engine.connect() as connection:
            mc = MigrationContext.configure(
                connection,
                opts={
                    "compare_type": True,
                    "compare_server_default": True,
                },
            )
            diffs = compare_metadata(mc, Base.metadata)
            target_diffs = _filter_target_diffs(diffs)
            assert target_diffs == [], f"Unexpected schema diffs after re-upgrade: {target_diffs}"
    finally:
        engine.dispose()


def test_alembic_single_head_is_0006():
    cfg = _get_alembic_config("sqlite:///:memory:")
    script = ScriptDirectory.from_config(cfg)
    assert script.get_heads() == ["0006"]


def test_upgrade_head_on_sqlite_0006_noop(tmp_path, monkeypatch):
    db_file = tmp_path / "test_rls_noop.db"
    db_url = f"sqlite:///{db_file.as_posix()}"

    monkeypatch.setenv("DATABASE_URL", db_url)
    cfg = _get_alembic_config(db_url)

    command.upgrade(cfg, "0005")

    engine = create_engine(
        db_url,
        connect_args={"check_same_thread": False},
    )
    try:
        tables_before = sorted(inspect(engine).get_table_names())
        command.upgrade(cfg, "head")
        tables_after = sorted(inspect(engine).get_table_names())

        assert tables_after == tables_before
        with engine.connect() as connection:
            mc = MigrationContext.configure(connection)
            assert mc.get_current_revision() == "0006"
    finally:
        engine.dispose()
