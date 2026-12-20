#!/usr/bin/env bash
# One-time / update setup of the Foodmo content API on a VPS.
# Run from the repo root on the VPS:  bash deploy/vps/setup.sh
# Requires: Node.js 20+, git, and a .env.local copied from the owner's machine.
set -euo pipefail

cd "$(dirname "$0")/../.."

if [ ! -f .env.local ]; then
  echo "ERROR: .env.local not found. Copy it from your machine first:"
  echo "  scp .env.local user@vps:$(pwd)/.env.local"
  exit 1
fi
chmod 600 .env.local

git pull --ff-only
npm ci
SKIP_PUBLIC_SSG=1 npm run build   # prisma generate + next build (API/admin server only)

if ! command -v pm2 >/dev/null 2>&1; then
  npm install -g pm2
fi

if pm2 describe foodmo-api >/dev/null 2>&1; then
  pm2 reload foodmo-api
else
  pm2 start deploy/vps/ecosystem.config.cjs
  pm2 save
  echo "Run 'pm2 startup' once and follow its instruction to start on boot."
fi

sleep 3
curl -fsS http://127.0.0.1:3000/api/cities >/dev/null \
  && echo "OK: API is up at http://127.0.0.1:3000" \
  || echo "WARN: API did not answer yet, check 'pm2 logs foodmo-api'"
