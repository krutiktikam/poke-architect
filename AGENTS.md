# AGENTS.md: PokeArchitect

## Project
Pokemon team builder and encyclopedia. FastAPI + Postgres API on Render, React/Vite frontend on Vercel.
Stack: FastAPI, SQLAlchemy, Alembic, Postgres (Supabase), React, Vite, TypeScript, pytest, Vitest

## Start here
Read .agent/MEMORY.md and the newest 5 entries of .agent/ERRORS.md before anything else. If .agent/ is missing, say so and stop.

## Verify
- One command: `.\check.ps1` (runs every check below). If it still says "not configured", ask me; do not guess commands.
- Checks it runs: TODO (list them here, each with the file it comes from)

## Evidence for review
- TODO: what a reviewer looks at instead of reading code (test output, screenshots, annotated frames, a results table).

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
<!-- GLOBAL-RULES:END -->

## Project-specific rules
- Model state so impossible combinations cannot exist (enums or Literal types, not pairs of booleans).
- (add only rules that apply to this project alone; prefer a check to a rule)
