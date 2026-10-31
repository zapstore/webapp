# Workspace workflow

How to build is in `.agents/skills/webjs/SKILL.md`. Read `AGENTS.md` first.

- `app/` is routing only. Feature code goes in `modules/<feature>/`. Shared UI goes in `components/`. Browser-safe helpers go in `lib/utils/`.
- Server-only code stays in `.server.ts`.
- No Docker and no Drizzle. The catalog read is the one `AGENTS.md` names. The bundle import remains until `webapp-relay-reads`.
- `bun run check` and `bun run typecheck` pass even when a layout is broken. Open changed routes in a browser.
