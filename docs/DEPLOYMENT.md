# Deployment Runbook

## 1. Production Configuration

- **Backend (Render Dashboard — No Blueprint Attached)**:
  - Service name: `poke-architect-api` (`render.yaml` is reference documentation only and must be kept in sync by hand).
  - Runtime: Python `3.11.0` (`PYTHON_VERSION=3.11.0`).
  - Build command: `pip install -r requirements.txt` (repository root).
  - Start command: `python -m alembic -c backend/alembic.ini upgrade head && uvicorn backend.main:app --host 0.0.0.0 --port $PORT`.
- **Frontend (Vercel)**:
  - Vite React SPA (`cd frontend`, build command `npm run build`, output directory `dist`).
- **Database (Supabase)**:
  - Managed PostgreSQL (`DATABASE_URL`).
- **Backend Environment Variables (Names Only)**:
  - `DATABASE_URL`: PostgreSQL connection URI (app uses the transaction pooler on port `6543` with `sslmode=require`).
  - `SECRET_KEY`: **Required.** Signs session middleware and JWTs; the app raises `RuntimeError` at import when `RENDER` is set or `ENVIRONMENT=production` if `SECRET_KEY` is missing or set to a known default.
  - `ALLOWED_ORIGINS`: Explicit comma-separated CORS origins list (wildcards `*` are ignored).
  - `FRONTEND_URL`: Frontend origin for post-OAuth redirects.
  - `GOOGLE_CLIENT_ID`: Google OAuth 2.0 client ID.
  - `GOOGLE_CLIENT_SECRET`: Google OAuth 2.0 client secret.
  - `GOOGLE_REDIRECT_URI`: Registered Google OAuth callback URL.
  - `APP_API_VERSION`: Version token used for ETag namespacing.
  - `PYTHON_VERSION`: `3.11.0`.

## 2. Deploy Flow & Rollback

- Every push/merge to `main` automatically triggers a Render deploy.
- Because the Render Start Command runs `python -m alembic -c backend/alembic.ini upgrade head` **before** starting `uvicorn`, a failing migration aborts startup, blocks the new deploy from serving traffic, and keeps the previous deploy live.
- To roll back a bad application deploy on Render, trigger **Rollback** on an earlier build in the Render **Deploys** tab.

## 3. Data-Change Rollout Order ("Expand, Migrate, Load, Then Merge")

1. **Back up** the target database before schema or bulk data changes.
2. **Rehearse** migrations and scripts against a scratch PostgreSQL instance first (e.g. Docker `postgres:16` exposed on port `5433` using a URL with `?sslmode=disable`). Never rehearse after the production change.
3. **Expand / Migrate**: Apply additive Alembic migrations to production before merging application code that queries new tables or columns. Merging runs them anyway, so running them first keeps the order under your control.
4. **Load**: Run ingestion scripts from a local machine against the **session pooler on port `5432`** (not port `6543`, which is the transaction pooler used by the live web service). Run with `--dry-run` first where supported.
5. **Merge & Verify**: Merge the application code to `main` and verify through the live API endpoints.

## 4. Operational Traps

- **`.env` Overrides Shell Exports**: `backend/database.py` calls `load_dotenv(override=True)`, so a local `.env` file overrides an exported `DATABASE_URL`. Set `PYTHON_DOTENV_DISABLED=1` or move `.env` aside, and verify the active target before running scripts:
  ```bash
  python -c "from backend.database import engine; print(engine.url.render_as_string(hide_password=True))"
  ```
- **Implicit Table Creation at Import**: `Base.metadata.create_all` runs at import/startup, so tables can pre-exist before Alembic runs. Keep migrations defensive when checking existing structures.
- **Merging Executes Migrations in Production**: Because Render runs `alembic upgrade head` automatically on every `main` deploy, merging a migration to `main` is equivalent to running it in production.

## 5. Data Rollback Notes

- To revert a learnsets ingestion load without dropping schema structure:
  ```sql
  TRUNCATE pokemon_moves, pokemon_move_methods;
  ```

## 6. Row Level Security (RLS) Policy for Future Tables

- Migration `0006_enable_rls_postgres.py` enables RLS on all tables in `public` that exist at the time `0006` executes.
- **Any future migration that creates a new table on PostgreSQL must also execute `ALTER TABLE public.<table_name> ENABLE ROW LEVEL SECURITY;`** so new tables are not exposed through Supabase's public REST API.

## 7. Dependency Policy

- The repository root `requirements.txt` is the **only** backend dependency list and uses exact `==` pins matching what production deploys install.
- `backend/requirements.txt` contains `-r ../requirements.txt` for compatibility.
- Dependency bumps must be made deliberately in a dedicated PR that passes the full test suite.
