# Kyle's Domain – AI Office

A Next.js static-export React virtual office built with Three.js. Six original procedural 3D teammates visualize **reported** Supabase statuses, not simulated workloads. Working and reviewing avatars sit at desks with typing animation and lit screens; idle/completed avatars interact with the lounge, books, coffee, cooler and plants. A roster shows role, status, stage and last report. Keyboard-accessible buttons control camera and lighting; defaults follow Manila time.

## Development
1. Copy `.env.example` to `.env.local` and supply the Supabase project URL and **publishable** key. Never use an admin or service-role key in browser configuration.
2. Run `npm ci`, then `npm run dev`.
3. Run `npm run build` to create the static `out/` directory.

## Status contract
The coordinator writes rows in `public.office_agent_status` using an authorized server-side connector or integration. The frontend does not write to the database. The table fields are `agent_id`, `display_name`, `role`, `status`, `stage`, and `updated_at`. IDs: `jonatan`, `official`, `social`, `compare`, `plan`, `qa`. Statuses: `idle`, `working`, `reviewing`, `completed`, `blocked`, `offline`. Stage text must be public-safe. A missing or disconnected feed is explicitly labeled; no task activity is generated randomly. A working/reviewing report older than 20 minutes is labeled unverified rather than displayed as active. The connected public project URL and publishable key are included as fallbacks; Actions variables override them. The office subscribes to postgres_changes, fetches a snapshot on connection and every 30 seconds, and retains the latest report during reconnection.

## GitHub Pages
Push this source to the `main` branch of `kylesdomain`. In GitHub repository Settings → Pages choose GitHub Actions. Set Actions repository variables `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` to the public project values. The workflow deploys the static export at `/kylesdomain/`. If using a custom domain at root, adjust the base path in next.config.mjs.

## Privacy
The site is public when GitHub Pages is public. Keep only coarse role/status information in the exposed table. Do not write raw task descriptions, personal details, source records, credentials or internal logs to the table.

## Database setup
For a fresh Supabase project, apply `supabase/office_agent_status.sql` once. The live application uses the existing secured table. The public key is intentionally publishable; inserts/updates are not granted to browser visitors.

### Office visuals
Desk furniture is personalized by role. Idle visits follow collision-aware paths and sit only in designated seats. Monitor contents are original illustrative graphics (not actual browser sessions, media playback or task contents); the live database status determines which artwork is shown.

Task labels are public-safe summaries entered by the coordinator as actual assignments start and finish. Never store private route data, messages, URLs requiring authentication, or credentials in this public table.
