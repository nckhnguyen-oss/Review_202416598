#!/usr/bin/env bash
# Dựng FulfillOps trên PostgreSQL riêng rồi chạy một tệp kiểm thử. Dùng: run-dr-deep.sh <thư mục bản build> <cổng API> <cổng UI> <lệnh...>
# Mật khẩu/secret sinh ngẫu nhiên cho từng lượt, không ghi ra log.
set -euo pipefail
SRC=$(realpath "$1"); API=$2; UI=$3; shift 3
DB=fulfillops_test_deep_$API
rnd() { node -e "console.log(require('crypto').randomBytes(32).toString('base64url'))"; }
export PGPASSWORD=$(rnd)
su postgres -c "psql -qc \"DROP DATABASE IF EXISTS $DB WITH (FORCE)\"" >/dev/null 2>&1
su postgres -c "psql -q" >/dev/null 2>&1 <<SQL
DROP ROLE IF EXISTS rev_$API;
CREATE ROLE rev_$API LOGIN SUPERUSER PASSWORD '$PGPASSWORD';
CREATE DATABASE $DB OWNER rev_$API;
SQL
export DATABASE_URL="postgresql://rev_$API:$PGPASSWORD@127.0.0.1:5432/$DB"
export AUTH_TEST_DATABASE_URL=$DATABASE_URL AUTH_TEST_BASE_URL=http://127.0.0.1:$API AUTH_UI_REAL_BASE_URL=http://127.0.0.1:$UI
export AUTH_ALLOWED_ORIGINS="http://localhost:5173,$AUTH_UI_REAL_BASE_URL" AUTH_COOKIE_SECURE=false AUTH_CSRF_SECRET=$(rnd)
export FULFILLOPS_DEMO_PASSWORD="Review!$(rnd)" FULFILLOPS_TEST_ALLOW_WRITES=yes VITE_API_TARGET=$AUTH_TEST_BASE_URL PORT=$API
# Áp trực tiếp 9 tệp migration.sql của nhóm theo thứ tự thư mục.
for f in "$SRC"/backend/prisma/migrations/*/migration.sql; do
  psql -q -v ON_ERROR_STOP=1 -h 127.0.0.1 -U rev_$API -d $DB -f "$f" >/dev/null
done
cd "$SRC/backend"
node prisma/seed.cjs >/dev/null; npx tsx prisma/seed-catalog.ts >/dev/null
[ -n "${NO_ADMIN:-}" ] || ADMIN_BOOTSTRAP_USERNAME=admin01 ADMIN_BOOTSTRAP_PASSWORD=$FULFILLOPS_DEMO_PASSWORD node prisma/bootstrap-admin.cjs >/dev/null
node dist/src/main.js > /tmp/dr-api-$API.log 2>&1 & A=$!
(cd "$SRC/frontend" && exec npx vite --host 127.0.0.1 --port "$UI" --strictPort) > /tmp/dr-ui-$UI.log 2>&1 & U=$!
trap 'kill $A $U 2>/dev/null; pkill -P $U 2>/dev/null || true' EXIT
for _ in $(seq 60); do curl -fsS "$AUTH_TEST_BASE_URL/api/health/database" >/dev/null 2>&1 && curl -fsS "$AUTH_UI_REAL_BASE_URL" >/dev/null 2>&1 && break; sleep .5; done
"$@"
