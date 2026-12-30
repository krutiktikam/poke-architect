# Changelog

All notable changes to this project will be documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.0.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [Unreleased]

### Changed
- Added deterministic `ORDER BY id`, `skip`/`limit` validation, and `X-Total-Count` response header (CORS-exposed) to `GET /api/pokemon`, plus pagination controls using `X-Total-Count` (with graceful headerless fallback) in `Pokedex` (`PAGE_SIZE = 60`) and `Compendium` `EntityList` (`compendium-v2` cache key)
- Replaced top `Header` with retractable left `Sidebar` (desktop/tablet, `z-[45]`, right-end upward selector menus) and `MobileTopBar` + left `Drawer` (mobile), tokenized `GameVersionSelector` and `VisualQualityToggle` with `placement`/`compact`/`labelMode` props and viewport-clamped menus, centered `TeamDock` and `ServerStatusNotice` on the main content region, and switched `Builder`/`Pokedex` grids to Tailwind `@container` queries
- Rebuilt `Pokedex.tsx` view layer using theme tokens (`DexCard`, `StatBar`, `SearchField`, `SelectField`) with dark-theme type tint support, error/retry panel and `TeamDock` bottom padding clearance, and disabled `HeroBackground` rendering in light theme (with safe dark fallback outside `ThemeProvider`)
- Japan-only game releases are labeled '(Japan)' in /api/versions so the game dropdown no longer shows duplicate Red/Blue entries
- Pinned root `requirements.txt` (`==`) to match production deploy versions (including explicit `starlette==1.10.0`) and converted `backend/requirements.txt` to `-r ../requirements.txt`
- Removed `Procfile`, synced `render.yaml` as reference-only dashboard documentation, and removed unused `PokemonConfigurator` component and its test
- Move selects in the card's loadout panel are now filtered by the selected game

### Added
- Design-system foundation (tokens, themes, primitives, dev-only `/styleguide`); page title fixed
- Migration `0006_enable_rls_postgres.py` to enable Row Level Security on all public PostgreSQL tables
- Production deployment runbook in `docs/DEPLOYMENT.md` and updated `README.md` / `backend/README.md` to match live configuration and datasets

### Security
- **Centralized `SECRET_KEY` Enforcement**: Added `backend/config.py` to enforce a non-default `SECRET_KEY` when `RENDER` is set or `ENVIRONMENT=production` (raising `RuntimeError` at import), and generating an ephemeral `secrets.token_urlsafe(48)` key in local development. Removed hardcoded secret fallbacks from `backend/main.py` and `backend/auth.py`.
- **Protected Team Export Endpoint**: Secured `GET /api/analytics/export/teams` with `Depends(auth.get_current_user)`, scoped results to the caller's own `SavedTeam` rows, and removed per-row `User` lookups while keeping `/api/analytics/export/pokemon` public.
- **Hardened CORS Allowlist**: Removed the `"*"` (`allow_origin_regex=".*"`) wildcard branch and `https://poke-architect-.*\.vercel\.app` regex from `backend/main.py`. Only built-in defaults plus explicit `ALLOWED_ORIGINS` entries are allowed, and `"*"` entries are ignored with a warning.
- **Sanitized Error Responses**: Updated `global_exception_handler` in `backend/main.py` to log tracebacks server-side, return only `{"detail": "Internal Server Error"}`, and echo `Origin` only when in `allowed_origins`. Replaced `str(e)` detail leakage in `/api/pokemon` with `"Database query failed"`.
- **Security Tests & Documentation**: Added `tests/test_security.py` and `docs/security-hardening.md` documenting implemented fixes and planned follow-up improvements.
