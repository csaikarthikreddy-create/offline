# deploying offline (test environment)

The app is one container: Next.js + SQLite file + media on disk. That means it
needs a host with a **persistent volume** — Railway (below) or Fly.io. It also
means the WhatsApp webhook gets a stable URL, so the ngrok tunnel is retired.

## railway, step by step (~15 min)

1. **Push the repo to GitHub** (already at `csaikarthikreddy-create/offline`).
   Commit the current branch and merge/push whatever you want deployed.

2. **Create the service**: [railway.app](https://railway.app) → New Project →
   Deploy from GitHub repo → pick `offline`. Railway detects the `Dockerfile`
   and builds it.

3. **Attach a volume** (this is the part that makes SQLite + media survive
   deploys): service → right-click / Settings → **Volumes** → New Volume,
   mount path `/data`.

4. **Set variables** (service → Variables):

   | var | value | why |
   |---|---|---|
   | `DATABASE_URL` | `file:/data/offline.db` | sqlite on the volume |
   | `MEDIA_DIR` | `/data/media` | shots/posters on the volume |
   | `SESSION_SECRET` | `openssl rand -hex 32` output | signs sessions, door tokens, shot links (namespaced). **Required in production** — the app refuses to sign with the dev fallback |
   | `CRON_SECRET` | `openssl rand -hex 32` output | protects `GET /api/cron`; send as `Authorization: Bearer <secret>` (Vercel Cron does this). **Required in production** or the tick refuses to run |
   | `APP_TZ` | `America/New_York` | default venue timezone when a host's zone is unknown (event times are stored UTC, shown in this zone) |
   | `VAPID_PUBLIC_KEY` / `VAPID_PRIVATE_KEY` | `npx web-push generate-vapid-keys` | web-push keys; without them push is a silent no-op |
   | `NEXT_PUBLIC_VAPID_PUBLIC_KEY` | same as `VAPID_PUBLIC_KEY` | exposed to the subscribe button; the toggle hides itself when unset |
   | `VAPID_SUBJECT` | `mailto:offline@gmail.com` | contact for the push service |
   | `NEXT_PUBLIC_APP_URL` | `https://<your-app>.up.railway.app` | absolute links in WhatsApp replies |
   | `OTP_ENFORCE` | `1` | real codes; without it they print on screen |
   | `WHATSAPP_TOKEN` | from Meta dashboard | outbound sends |
   | `WHATSAPP_PHONE_NUMBER_ID` | `1253540547832764` | outbound sends |
   | `WHATSAPP_VERIFY_TOKEN` | any string you choose | webhook handshake |
   | `WHATSAPP_APP_SECRET` | Meta app dashboard → App settings → Basic | webhook signature check — unsigned POSTs are rejected when set |
   | `NEXT_PUBLIC_WHATSAPP_NUMBER` | your business number, digits only | landing CTA opens a wa.me chat with the agent |
   | `ANTHROPIC_API_KEY` / `GEMINI_API_KEY` | your keys | agent + design extraction |

5. **Generate a domain**: Settings → Networking → Generate Domain. Note the
   `https://<your-app>.up.railway.app` URL (set it as `NEXT_PUBLIC_APP_URL`
   and redeploy if you did step 4 first).

6. **Point Meta at it — once, forever**: Meta app dashboard → WhatsApp →
   Configuration → callback URL `https://<your-app>.up.railway.app/api/whatsapp`,
   verify token = your `WHATSAPP_VERIFY_TOKEN`. Inbound messages now arrive
   with no tunnel running anywhere.

7. **Cron** (reminders + 12h reveals): the app exposes `GET /api/cron`, which
   is idempotent — hit it every 10 minutes. Easiest: [cron-job.org](https://cron-job.org)
   (free) → new job → `https://<your-app>.up.railway.app/api/cron` → every 10 min.
   (Or a GitHub Actions `schedule:` workflow doing a `curl`.)

8. **Smoke test**: open `/`, create an event, RSVP from a phone, text the
   WhatsApp number.

## day-2 notes

- **Seed/test data**: the container starts with an empty volume DB. Seed by
  running `node scripts/seed-timeline.mjs` locally against the prod file only
  if you download/upload it — simpler to just create a couple of real events
  through the UI (or the WhatsApp agent) once deployed.
- **Deploys**: push to the connected branch → Railway rebuilds. The volume
  (db + media) persists across deploys; `prisma db push` runs on boot so
  schema changes apply automatically.
- **Backup**: it's one file — Railway volume snapshots, or `railway ssh` +
  copy `/data/offline.db` somewhere occasionally.
- **When it outgrows testing**: swap SQLite → Postgres (change the prisma
  datasource + `DATABASE_URL`) and `MEDIA_DIR` → S3/R2 (implement the two
  functions in `src/lib/storage.ts`, per the comment there). Nothing else moves.
- `/api/cron` is authenticated by `CRON_SECRET` (Bearer header). In production
  a missing secret makes the route refuse to run; set it and configure your
  scheduler to send `Authorization: Bearer <CRON_SECRET>`.
