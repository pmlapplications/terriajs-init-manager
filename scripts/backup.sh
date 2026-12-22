#!/usr/bin/env bash
# Backs up a Docker Compose deployment: the database and the published init files.
#
#   scripts/backup.sh [backup dir]
#
# Writes, into the backup dir (default: backups/ in the repository root, or BACKUP_DIR):
#
#   db-<time>.dump          pg_dump in custom format; restore with pg_restore
#   config-<time>.tar.gz    the contents of CONFIG_DIR (/app/config in the app container)
#
# Then deletes backups there older than BACKUP_KEEP_DAYS days (default 14; 0 keeps them all).
#
# Both the db and app containers must be running. The dump is taken through
# `docker compose exec`, so it works although the database has no published port.
# Run it from anywhere: it uses the compose file and .env in the repository root.
# See docs/deployment/backups.md for restoring.

set -euo pipefail

cd "$(dirname "$0")/.."

dir=${1:-${BACKUP_DIR:-backups}}
keep_days=${BACKUP_KEEP_DAYS:-14}
stamp=$(date +%Y%m%d-%H%M%S)

if ! [[ $keep_days =~ ^[0-9]+$ ]]; then
  echo "BACKUP_KEEP_DAYS must be a whole number of days, not '$keep_days'" >&2
  exit 1
fi

running=$(docker compose ps --status running --services)
for service in db app; do
  if ! grep -qx "$service" <<<"$running"; then
    echo "The $service container is not running; start it with: docker compose up -d" >&2
    exit 1
  fi
done

# Backups hold password hashes and session tokens, so only the owner can read them.
umask 077
mkdir -p "$dir"

# Each backup is written to a .partial file and renamed when complete, so a failed
# run never leaves a truncated file that looks like a good backup.
partial=
trap 'if [[ -n $partial ]]; then rm -f "$partial"; fi' EXIT

backup() { # backup <service> <file> <command run in the service's container>
  local file=$dir/$2
  partial=$file.partial
  docker compose exec -T "$1" sh -c "$3" >"$partial"
  mv "$partial" "$file"
  partial=
  echo "Wrote $file ($(du -h "$file" | cut -f1))"
}

backup db "db-$stamp.dump" 'pg_dump -U "$POSTGRES_USER" -d "$POSTGRES_DB" --format=custom'
backup app "config-$stamp.tar.gz" 'tar czf - -C /app/config .'

if ((keep_days > 0)); then
  find "$dir" -maxdepth 1 -type f \( -name 'db-*.dump' -o -name 'config-*.tar.gz' \) \
    -mtime +"$keep_days" -print -delete | sed 's/^/Deleted old backup /'
fi
