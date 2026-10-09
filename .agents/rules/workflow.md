# Workspace workflow

How to build is in `.agents/skills/webjs/SKILL.md`. Read `AGENTS.md` first.

- `app/` is routing only. Feature code goes in `modules/<feature>/`. Shared UI goes in `components/`. Browser-safe helpers go in `lib/utils/`.
- Server-only code stays in `.server.ts`.
- Do not add Docker, Drizzle, or a local database. The app will connect to an existing database later.
- `bun run check` and `bun run typecheck` pass even when a layout is broken. Open changed routes in a browser.
