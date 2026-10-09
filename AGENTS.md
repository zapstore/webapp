# webapp

WebJs app. Read `.agents/skills/webjs/SKILL.md` before editing.

- `app/` is routing only (`page.ts`, `layout.ts`, `route.ts`).
- Feature logic goes in `modules/<feature>/`. Shared UI goes in `components/`. Browser-safe helpers go in `lib/utils/`.
- Server-only code lives in `.server.ts`. A file whose first line is `'use server'` is an RPC action. Without that line, a browser import crashes at load.
- No Docker and no Drizzle. The catalog is SQLite at `CATALOG_DB` (default `data/catalog.db`). The site does not open `relay.db`. `bun run import -- <bundle.tar.zst>` applies one file. When `CATALOG_BUNDLES` is set, the process watches that directory and imports each finished bundle that starts at the stored epoch.
- Set `CATALOG_PUBKEY` to the catalog key, 64 hex characters. Boot fails when it is missing or invalid.
- `bun --bun run dev` serves http://localhost:8080.
