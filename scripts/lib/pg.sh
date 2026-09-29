# Throwaway PostgreSQL 16 in Docker, shared by test-db.sh and generate-fixtures.ts.
# psql runs inside the container, so no local postgresql-client is required.

PG_IMAGE="${PG_IMAGE:-postgres:16}"
PG_CONTAINER=""
PG_PORT=""

# pg_start <name-prefix> — starts a container and exports PG_PORT / DATABASE_URL.
pg_start() {
  local name="${1:-odyssey-tmp}-$$"
  PG_CONTAINER="$name"
  PG_PORT="$(node -e 'const s=require("net").createServer();s.listen(0,()=>{console.log(s.address().port);s.close()})')"

  echo "--- starting $PG_IMAGE on port $PG_PORT ($PG_CONTAINER)"
  docker run -d --rm --name "$PG_CONTAINER" \
    -e POSTGRES_PASSWORD=dev -e POSTGRES_DB=odyssey \
    -p "$PG_PORT:5432" "$PG_IMAGE" >/dev/null

  # The official image starts a temporary server to run its init scripts and
  # then restarts it, so pg_isready can say "ready" about a server that is
  # about to shut down. Require two consecutive successful queries instead.
  local streak=0
  for _ in $(seq 1 120); do
    if docker exec "$PG_CONTAINER" psql -U postgres -d odyssey -tAc 'SELECT 1' >/dev/null 2>&1; then
      streak=$((streak + 1))
      if [ "$streak" -ge 2 ]; then
        export DATABASE_URL="postgres://postgres:dev@127.0.0.1:$PG_PORT/odyssey"
        export PG_PORT
        return 0
      fi
    else
      streak=0
    fi
    sleep 0.5
  done

  echo "postgres did not become ready" >&2
  docker logs "$PG_CONTAINER" >&2 || true
  return 1
}

pg_stop() {
  [ -n "$PG_CONTAINER" ] && docker rm -f "$PG_CONTAINER" >/dev/null 2>&1 || true
}

# pg_psql -f <file> | pg_psql -c "<sql>"  — always with ON_ERROR_STOP.
pg_psql() {
  if [ "${1:-}" = "-f" ]; then
    docker exec -i "$PG_CONTAINER" psql -v ON_ERROR_STOP=1 -U postgres -d odyssey -f - < "$2"
  else
    docker exec -i "$PG_CONTAINER" psql -v ON_ERROR_STOP=1 -U postgres -d odyssey "$@"
  fi
}
