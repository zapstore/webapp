# webapp

WebJs app. Read `.agents/skills/webjs/SKILL.md` before editing.

- `app/` is routing only (`page.ts`, `layout.ts`, `route.ts`).
- Feature logic goes in `modules/<feature>/`. Shared UI goes in `components/`. Browser-safe helpers go in `lib/utils/`.
- Server-only code lives in `.server.ts`. A file whose first line is `'use server'` is an RPC action. Without that line, a browser import crashes at load.
- No Docker and no Drizzle. The catalog is the newest read-only `relay-YYYY-MM-DD.db` in `tests/fixtures`. Set `DATABASE_URL` to open a different file.
- Set `CATALOG_PUBKEY` to the catalog key, 64 hex characters. Boot fails when it is missing or invalid.
- `bun --bun run dev` serves http://localhost:8080.
