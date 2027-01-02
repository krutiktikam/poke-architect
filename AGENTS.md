# AGENTS.md: PokeArchitect

## Project
Pokemon team builder and encyclopedia. FastAPI + Postgres API on Render, React/Vite frontend on Vercel.
Stack: FastAPI, SQLAlchemy, Alembic, Postgres (Supabase), React, Vite, TypeScript, pytest, Vitest

## Start here
Read .agent/MEMORY.md and the newest 5 entries of .agent/ERRORS.md before anything else. If .agent/ is missing, say so and stop.

## Verify
- One command: `.\check.ps1` (runs every check below). If it still says "not configured", ask me; do not guess commands.
- Checks it runs: backend pytest (tests/), frontend vitest (npm test in frontend/package.json), frontend build (tsc -b && vite build). Lint is not a gate: eslint has 31 errors in unrelated files, so do not fix lint inside other tasks.
- Run .\check.ps1 before every commit. The pre-commit hook only scans for secrets and private files; it does not run the checks.

## Evidence for review
- Raw pytest and vitest output from check.ps1. For API or caching changes, response headers from curl.exe -s -D - -o NUL against the live URL. For UI changes, the SUMMARY line and any error lines from `node tools\ui_check.mjs --only NAME`, before and after, plus screenshots saved with --shots.

<!-- GLOBAL-RULES:START -->
## Global rules (synced from _playbook; edit them there, not here)

1. **Scope.** Touch only files the task names. If another file seems to need a change, stop and ask.
2. **Evidence.** Never describe a file, command output, test result or line number you have not read or run in this session. Anything unverified goes under "Not verified". Final reports are raw command output: no summaries of your own work, no "Sources" sections.
3. **Secrets and private data.** Never read, print or log .env files, keys, tokens, *.db, *.db.*, *.bak*, *.sqlite, *.log, raw datasets or personal text. Ask first.
4. **Git safety.** Never push. Never use --no-verify. Never run destructive commands (reset --hard, clean, force operations, branch -D, recursive delete) without my explicit yes in this session. One commit per step, conventional message, checks pass before each commit.
5. **Tokens.** Read .agent/MEMORY.md first and trust its repo map instead of re-reading files. Use rg and line-ranged reads. Read each file at most once per session. Run the project's single check command (check.ps1) instead of assembling commands yourself.
6. **Memory.** When I paste the end-of-session prompt, follow it. Write to .agent/ERRORS.md only entries I approve.
7. **Additions.** No new dependencies, no new markdown files (except inside .agent/), no performance claims unless I ask.
8. **Windows.** PowerShell syntax, `git --no-pager`, no angle-bracket placeholders inside commands.
9. **Checks are not negotiable.** Never loosen, skip or delete a check to make it pass (noqa, skipped tests, weaker assertions, lower thresholds). Fix the root cause, or stop and ask.
10. **Comments.** Default to no code comments. Never write comments or markdown that justify a workaround; comments go stale and get trusted over the code.
11. **Two strikes.** If your second fix for the same problem fails, stop. State the assumption you were relying on, test that assumption with a command, then continue.
12. **Checks over prose.** When asked to prevent a mistake, propose a test, lint rule or hook first. Propose a new written rule only if none is possible.
13. **UI changes.** For any change to layout, spacing, colour or responsive behaviour, run `node tools\ui_check.mjs --only NAME` before and after and paste the SUMMARY line and every OVERFLOW, PAGE-SCROLL, OFFSCREEN, CLIPPED, LOW-CONTRAST and PAGE-ERROR line. Errors must be 0. A described screenshot is not evidence. If the project has no tools\ui_check.mjs, say so and write "Not verified" for the layout.
<!-- GLOBAL-RULES:END -->

## Project-specific rules
- Model state so impossible combinations cannot exist (enums or Literal types, not pairs of booleans).
- Never run request loops or repeated curls against https://poke-architect.onrender.com; the free instance has limited hours.
- Do not edit .github/workflows/keep_alive.yml or the UptimeRobot setup without asking.
- UI check: `node tools\ui_check.mjs --only dock` (run from the project root; always pass --only, because the analysis and analytics checks need fixtures that do not exist yet). It starts the dev server itself, stubs the API and blocks the live Render site. Errors must be 0 before and after a layout change. SMALL-TAP warnings must not increase. Settings: tools\ui_check.config.json.
