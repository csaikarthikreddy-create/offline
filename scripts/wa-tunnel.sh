#!/usr/bin/env bash
# wa-tunnel.sh — a webhook tunnel that survives restarts.
#
# WHY: outbound WhatsApp messages are plain API calls and always work; INBOUND
# ones only arrive if Meta can reach your machine. Quick tunnels (cloudflared
# trycloudflare, VS Code port forwarding, plain `ngrok http`) mint a NEW url
# every run, and Meta keeps posting to the dead one — so incoming messages
# silently vanish. Fix: ngrok's free static domain. Set it once in the Meta
# dashboard and never touch it again.
#
# ONE-TIME SETUP (~3 min):
#   1. https://dashboard.ngrok.com/signup  (free)
#   2. ngrok config add-authtoken <token from dashboard>
#   3. https://dashboard.ngrok.com/domains → "New Domain" → copy the free
#      static domain (looks like tina-abc123.ngrok-free.app)
#   4. echo 'NGROK_DOMAIN="tina-abc123.ngrok-free.app"' >> .env.tunnel
#   5. Meta app dashboard → WhatsApp → Configuration:
#        callback url:  https://<that domain>/api/whatsapp
#        verify token:  WHATSAPP_VERIFY_TOKEN from .env (default: offline-dev)
#
# THEN, whenever you're demoing:  bash scripts/wa-tunnel.sh
# (auto-restarts if ngrok drops; the url never changes, so Meta never loses you)

set -u
cd "$(dirname "$0")/.."
[ -f .env.tunnel ] && source .env.tunnel

if ! command -v ngrok >/dev/null; then
  echo "ngrok not installed — run: brew install ngrok" >&2
  exit 1
fi
if [ -z "${NGROK_DOMAIN:-}" ]; then
  echo "NGROK_DOMAIN is not set — do the one-time setup in this file's header" >&2
  exit 1
fi

PORT="${PORT:-3000}"
echo "✶ tunneling https://$NGROK_DOMAIN → localhost:$PORT"
echo "✶ webhook url for Meta: https://$NGROK_DOMAIN/api/whatsapp"

# keep it alive: ngrok exits on network blips; loop brings the SAME url back
while true; do
  ngrok http "$PORT" --domain="$NGROK_DOMAIN"
  echo "✶ tunnel dropped — restarting in 3s (same url, Meta reconnects on its own)"
  sleep 3
done
