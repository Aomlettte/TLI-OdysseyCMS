#!/usr/bin/env bash
# Run the data model's own rule tests on a throwaway PostgreSQL 16:
#   schema.sql -> seed.sql -> tests.sql, every case must print PASS.
# Nothing touches a development database, so this is safe to run in CI.
set -euo pipefail

ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
source "$ROOT/scripts/lib/pg.sh"

pg_start "odyssey-test-db"
trap pg_stop EXIT

echo "--- schema.sql"
pg_psql -f "$ROOT/data-model/schema.sql" >/dev/null
echo "--- seed.sql"
pg_psql -f "$ROOT/data-model/seed.sql" >/dev/null

echo "--- tests.sql"
output="$(pg_psql -f "$ROOT/data-model/tests.sql" 2>&1)"
echo "$output"

pass=$(grep -c 'PASS' <<<"$output" || true)
fail=$(grep -c 'FAIL' <<<"$output" || true)

echo
echo "PASS: $pass   FAIL: $fail"
if [ "$fail" -ne 0 ] || [ "$pass" -lt 27 ]; then
  echo "test:db failed (expected 27 PASS, 0 FAIL)" >&2
  exit 1
fi
