# webapp

WebJs app. Read `.agents/skills/webjs/SKILL.md` before editing.

- `app/` is routing only (`page.ts`, `layout.ts`, `route.ts`).
- Feature logic goes in `modules/<feature>/`. Shared UI goes in `components/`. Browser-safe helpers go in `lib/utils/`.
- Server-only code lives in `.server.ts`. A file whose first line is `'use server'` is an RPC action. Without that line, a browser import crashes at load.
- No Docker and no Drizzle. Catalog reads are [SPEC.md](SPEC.md#data): SQL on read-only `relay.db` (the relay's stored selection in `listings`) and `artifacts.db`. Search is a NIP-50 REQ on `relay.sock`; comments and zaps are WebSocket REQs that `<app-comments>` (one app) and `<activity-feed>` (the Apps page) open in the browser after load into one shared, device-saved store (`modules/apps/utils/social-hub.ts`), so each sees what the other heard, with applesauce bundled into `lib/vendor/applesauce.browser.js` (`make` builds it). Public pages never render session content; staff-only relay data reaches them through islands that fetch `/admin/api/*`. The site changes the relay only through signed commands on `relay.sock`. The one other write is an admin's Publish button, which asks the indexer over `indexer.sock` to check an app now. That socket is unsigned: the indexer trusts its file permissions (the `zapstore-admin` group), so the webapp checks the admin session first. `indexer.db` itself stays read-only.
- UI: tokens come from `../design/system/tokens.json`. After every edit to that file, run `bun ../design/system/build.ts` and commit the regenerated `public/tokens.css` with it. Never edit `public/tokens.css` by hand. Type uses the role classes (`text-label`, `text-caption`, `text-body-sm`, `text-body`, `text-title-1`…); Tailwind's default sizes are switched off and emit nothing. Cards, overlays, links, buttons, chips, badges, tiles and pills come from `lib/utils/ui.ts`; don't re-spell their classes.
- Set `CATALOG_PUBKEY` to the catalog key, 64 hex characters. Boot fails when it is missing or invalid.
- `bun --bun run dev` serves http://localhost:8080.
