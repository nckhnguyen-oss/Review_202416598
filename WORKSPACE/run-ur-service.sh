#!/usr/bin/env bash
# Chạy nguyên văn controller + service + SQL của SE_02 V2 trên MySQL 8.4 thật khi KHÔNG tải được Spring Boot từ Maven Central.
# Phần khung Spring được thay bằng ur-service-harness (xem README trong thư mục đó). Muốn chạy ứng dụng Spring Boot thật: run-ur-deep.ps1.
# Dùng: SE02_SRC=<clone V2> run-ur-service.sh <cổng HTTP> <lệnh kiểm tra...>
set -euo pipefail
here=$(cd "$(dirname "$0")" && pwd); src=${SE02_SRC:-$here/SE_02}; port=$1; shift
classes=${UR_CLASSES:-}; tmp=$(mktemp -d); j=${JAVA_HOME:+$JAVA_HOME/bin/}; jar=${MARIADB_JAR:-/usr/share/java/mariadb-java-client.jar}
cleanup() { kill ${app:-} ${db:-} 2>/dev/null || true; wait 2>/dev/null || true; rm -rf "$tmp"; }
trap cleanup EXIT
test "$(git -C "$src" rev-parse HEAD)" = e0a5145963ce8bc26a521d2d77ab28cf4edae268
s=$src/backend/src/main/java/com/example/backend
"${j}javac" -parameters -nowarn -d "$tmp/classes" -cp "$jar" $(find "$here/ur-service-harness" -name '*.java') "$s"/common/{ApiException,RowVersion}.java "$s/auth/UserDto.java" \
  "$s"/apartment/*.java $(ls "$s"/billing/*.java | grep -v ReportController) "$s"/donation/*.java "$s"/statistics/*.java
user=$(id -un); mysqld --no-defaults --initialize-insecure --user="$user" --datadir="$tmp/data" >"$tmp/db.log" 2>&1
mysqld --no-defaults --user="$user" --datadir="$tmp/data" --socket="$tmp/s" --port=$((port+1)) --bind-address=127.0.0.1 --mysqlx=OFF --innodb-buffer-pool-size=64M >>"$tmp/db.log" 2>&1 & db=$!
sql=(mysql --no-defaults --socket="$tmp/s" -uroot --default-character-set=utf8mb4)
for _ in $(seq 60); do "${sql[@]}" -e 'SELECT 1' >/dev/null 2>&1 && break; sleep 0.5; done
pw=$(head -c 24 /dev/urandom | od -An -tx1 | tr -d ' \n')
{ for f in 01_schema 02_seed_demo 05_sprint2_receivables 06_seed_sprint2_demo 07_account_active 08_sprint3_payments 10_ht3_completion \
    12_ht3_bluemoon_tables 13_ht3_bluemoon_alter 15_v2_resident_event_detail 16_v2_vehicle_plate_key 17_v2_row_version; do cat "$src/database/$f.sql"; echo; done
  echo "INSERT INTO app_users (id, username, password_hash, role_code) VALUES (1,'demo_bql','khong-dung','BQL'),(2,'demo_ketoan','khong-dung','ACCOUNTANT');"
  cat "$src/database/09_seed_sprint3_demo.sql"; echo
  echo "CREATE USER 'ancu_ci'@'%' IDENTIFIED BY '$pw';"; grep -E '^GRANT [^;]+;' "$src/scripts/provision-docker-demo.sh"; } | "${sql[@]}"
"${j}java" -cp "$tmp/classes:$jar" harness.Server "jdbc:mariadb://127.0.0.1:$((port+1))/an_cu_sprint1?user=ancu_ci&password=$pw&allowPublicKeyRetrieval=true" "$port" "$src/frontend/dist" >"$tmp/app.log" 2>&1 & app=$!
for _ in $(seq 40); do grep -q READY "$tmp/app.log" && break; sleep 0.25; done
echo "MÔI TRƯỜNG | SE_02 $(git -C "$src" rev-parse HEAD) | MySQL $("${sql[@]}" -Nse 'SELECT VERSION()') | bộ chạy mức service (không phải Spring Boot thật)"
rc=0; AN_CU_API_URL="http://127.0.0.1:$port" ANCU_DISPOSABLE_DEMO=1 AN_CU_BQL_PASSWORD=khong-dung AN_CU_ACCOUNTANT_PASSWORD=khong-dung \
  UR_DEEP_SQL=$(printf '%s\n' "${sql[@]}" | python3 -c 'import json,sys;print(json.dumps(sys.stdin.read().split("\n")[:-1]))') "$@" || rc=$?
[ $rc = 0 ] || tail -30 "$tmp/app.log"
exit $rc
