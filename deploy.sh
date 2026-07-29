#!/usr/bin/env bash
set -euo pipefail

for node_bin in "$HOME"/.local/opt/node-*/bin; do
  if [[ -x "$node_bin/npm" && -x "$node_bin/npx" ]]; then
    export PATH="$node_bin:$PATH"
  fi
done
command -v npm >/dev/null && command -v npx >/dev/null || {
  echo "Node.js with npm/npx is required to deploy." >&2
  exit 1
}

# Never delete .env.deploy: it holds the local Cloudflare credential used by
# every coding model working in this shared workspace. It is intentionally
# Git-ignored so the token can never be pushed with the repository.
DEPLOY_ENV="$(cd "$(dirname "$0")" && pwd)/.env.deploy"
if [[ ! -f "$DEPLOY_ENV" ]]; then
  echo "Missing .env.deploy. Restore the local Cloudflare deployment credential." >&2
  exit 1
fi
set -a
source "$DEPLOY_ENV"
set +a
: "${CLOUDFLARE_API_TOKEN:?CLOUDFLARE_API_TOKEN is missing from .env.deploy}"
: "${VITE_FIREBASE_API_KEY:?VITE_FIREBASE_API_KEY is missing from .env.deploy}"

export VITE_API_BASE_URL="${VITE_API_BASE_URL:-https://apifreelancer.centralee.com}"
export VITE_FIREBASE_AUTH_DOMAIN="centralee-app.firebaseapp.com"
export VITE_FIREBASE_PROJECT_ID="centralee-app"
export VITE_FIREBASE_STORAGE_BUCKET="centralee-app.firebasestorage.app"
export VITE_FIREBASE_MESSAGING_SENDER_ID="588515951714"
export VITE_FIREBASE_APP_ID="1:588515951714:web:04cd21abcef3c945a3fd3b"
export VITE_FIREBASE_MEASUREMENT_ID="G-EWMZSZSRX2"

echo "🔐 Checking Razorpay secrets..."
WORKER_SECRETS="$(cd apps/worker && npx wrangler secret list)"
for required_secret in RAZORPAY_KEY_ID RAZORPAY_KEY_SECRET RAZORPAY_WEBHOOK_SECRET RAZORPAY_BASIC_MONTHLY_PLAN_ID RAZORPAY_BASIC_ANNUAL_PLAN_ID RAZORPAY_OPERATIONAL_MONTHLY_PLAN_ID RAZORPAY_OPERATIONAL_ANNUAL_PLAN_ID RAZORPAY_PRO_MONTHLY_PLAN_ID RAZORPAY_PRO_ANNUAL_PLAN_ID; do
  if ! grep -q "\"name\": \"${required_secret}\"" <<<"$WORKER_SECRETS"; then
    echo "Missing Worker secret ${required_secret}. Refusing to deploy an unavailable Razorpay checkout." >&2
    exit 1
  fi
done

echo "🔨 Building monorepo..."
rm -rf apps/web/dist apps/landing/dist apps/admin/dist apps/agency/dist
npm run build

echo "🧪 Uploading and checking a Worker preview..."
WORKER_UPLOAD="$(cd apps/worker && NO_COLOR=1 npx wrangler versions upload --preview-alias deploy-check)"
printf '%s\n' "$WORKER_UPLOAD"
WORKER_VERSION="$(grep -Eo '[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}' <<<"$WORKER_UPLOAD" | tail -1)"
WORKER_PREVIEW_URL="$(grep -Eo 'https://[^[:space:]]+' <<<"$WORKER_UPLOAD" | tail -1)"
WORKER_PREVIEW_URL="${WORKER_PREVIEW_URL%/}"
if [[ -z "$WORKER_VERSION" || -z "$WORKER_PREVIEW_URL" ]]; then
  echo "Could not read the Worker version or preview URL. Nothing was promoted." >&2
  exit 1
fi
curl --retry 4 --retry-delay 2 --fail --silent --show-error "$WORKER_PREVIEW_URL/health" >/dev/null

echo "🚀 Promoting verified Worker API..."
(cd apps/worker && npx wrangler versions deploy "$WORKER_VERSION@100%" --yes)
curl --retry 4 --retry-delay 2 --fail --silent --show-error \
  https://apifreelancer.centralee.com/health >/dev/null

echo "🌐 Deploying Web App..."
(cd apps/web && npx wrangler pages deploy dist --project-name app-centralee --commit-dirty=true)

echo "🎨 Deploying Landing Page..."
(cd apps/landing && npx wrangler pages deploy dist --project-name landing-centralee --commit-dirty=true)

echo "🛡️ Deploying Admin Control Plane..."
(cd apps/admin && npx wrangler pages deploy dist --project-name admin-centralee --commit-dirty=true)

echo "🏢 Deploying Agency App..."
(cd apps/agency && npx wrangler pages deploy dist --project-name agency-centralee --commit-dirty=true)

echo "✅ Cloudflare deployment completed successfully."
