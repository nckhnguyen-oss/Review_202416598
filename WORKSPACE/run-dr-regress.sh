cd "$DEEP_SRC"
f() { "$@" > /tmp/reg.out 2>&1; grep -E "(tests|pass|fail) [0-9]+$|^✖" /tmp/reg.out | sort -u | tr '\n' ';'; echo; }
f npm run test:admin:integration --workspace=@fulfillops/backend
f npm run test:unit --workspace=@fulfillops/backend
f npm run test --workspace=@fulfillops/frontend
f npm run test:sprint3
