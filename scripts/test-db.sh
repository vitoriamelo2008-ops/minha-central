#!/usr/bin/env bash
# Valida as migrations e as políticas RLS num PostgreSQL LOCAL descartável.
# Requer os binários do PostgreSQL (initdb/pg_ctl/psql). Nunca toca o Supabase.
set -euo pipefail

ROOT="$(cd "$(dirname "$0")/.." && pwd)"
PGBIN="${PGBIN:-$(ls -d /usr/lib/postgresql/*/bin 2>/dev/null | sort -V | tail -1)}"
TMP="$(mktemp -d)"
PORT="${PGPORT_TEST:-55432}"
RUN_AS=()
if [ "$(id -u)" = "0" ]; then
  chown postgres "$TMP"
  RUN_AS=(sudo -u postgres)
  command -v sudo >/dev/null || RUN_AS=(runuser -u postgres --)
fi

cleanup() { "${RUN_AS[@]}" "$PGBIN/pg_ctl" -D "$TMP/data" stop -m immediate >/dev/null 2>&1 || true; rm -rf "$TMP"; }
trap cleanup EXIT

"${RUN_AS[@]}" "$PGBIN/initdb" -D "$TMP/data" -U postgres >/dev/null
"${RUN_AS[@]}" "$PGBIN/pg_ctl" -D "$TMP/data" -o "-p $PORT -k $TMP -c listen_addresses=''" -l "$TMP/log" start >/dev/null

PSQL=("${RUN_AS[@]}" "$PGBIN/psql" -h "$TMP" -p "$PORT" -U postgres -d postgres -v ON_ERROR_STOP=1 -q -tA)

echo "→ Ambiente simulado do Supabase"
# PRIVILEGIOS=restritos simula um projeto Supabase SEM a concessão automática
# de privilégios em tabelas novas (as migrations devem conceder tudo explicitamente).
if [ "${PRIVILEGIOS:-}" = "restritos" ]; then
  echo "→ Modo restrito: sem privilégios padrão em tabelas novas"
  grep -v "^alter default privileges" "$ROOT/supabase/tests/00_stub_supabase.sql" | "${PSQL[@]}"
else
  "${PSQL[@]}" < "$ROOT/supabase/tests/00_stub_supabase.sql"
fi

for f in "$ROOT"/supabase/migrations/*.sql; do
  echo "→ Migration $(basename "$f")"
  "${PSQL[@]}" < "$f"
done

echo "→ Reaplicando migrations (idempotência)"
for f in "$ROOT"/supabase/migrations/*.sql; do "${PSQL[@]}" < "$f"; done

for f in "$ROOT"/supabase/tests/[1-9]*.sql; do
  echo "→ Testes: $(basename "$f")"
  "${PSQL[@]}" < "$f"
done
