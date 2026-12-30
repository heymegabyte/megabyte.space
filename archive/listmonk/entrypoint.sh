#!/bin/sh
# Neon Postgres wakeup script — wakes serverless compute before Listmonk connects

printf '%s\n' "[wakeup] Pinging Neon Postgres to wake from suspend..."

MAX_RETRIES=15
RETRY_DELAY=3
ATTEMPT=0

while [ "$ATTEMPT" -lt "$MAX_RETRIES" ]; do
  ATTEMPT=$((ATTEMPT + 1))
  if PGSSLMODE=require PGPASSWORD="$LISTMONK_db__password" psql \
    -h "$LISTMONK_db__host" \
    -p "${LISTMONK_db__port:-5432}" \
    -U "$LISTMONK_db__user" \
    -d "$LISTMONK_db__database" \
    -c "SELECT 1;" >/dev/null 2>&1; then
    printf '%s\n' "[wakeup] Neon Postgres is awake (attempt $ATTEMPT)"
    exec /listmonk
  fi
  printf '%s\n' "[wakeup] Attempt $ATTEMPT/$MAX_RETRIES — Neon still waking, retrying in ${RETRY_DELAY}s..."
  sleep "$RETRY_DELAY"
done

printf '%s\n' 'Database unavailable. Refusing startup.' >&2
exit 1
