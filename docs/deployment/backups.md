# Backups

A Docker Compose deployment keeps its data in two volumes, and a full backup needs both:

- the database (`DB_VOLUME`): catalog items and groups, init files, users and history;
- published and test init files (`CONFIG_VOLUME`), served at `/config`.

The database has no published port, but you can still back it up. `docker compose exec` runs
`pg_dump` inside the `db` container, so it doesn't need a network connection.

## Making a backup

From the repository root, with the app running:

```bash
scripts/backup.sh
```

This writes two files to `backups/`:

| File | Contains |
|---|---|
| `db-<time>.dump` | The database, from `pg_dump` in its custom format. |
| `config-<time>.tar.gz` | The contents of `/app/config`. |

It then deletes backups in that folder that are more than 14 days old. Only the owner can read the
files, because they contain password hashes and login sessions.

| Setting | Default | |
|---|---|---|
| First argument, or `BACKUP_DIR` | `backups` | Folder to write to. Relative paths are from the repository root. |
| `BACKUP_KEEP_DAYS` | `14` | Delete backups older than this many days. `0` keeps them all. |

The script uses the compose file and `.env` in the repository root, so it backs up the deployment
in that folder whatever directory you run it from. Both containers must be running. If either one
is stopped, the script exits with an error and doesn't write a backup. If a step fails, the script
removes its partial file, so a backup that is there is complete.

Also copy the backups to another machine. A backup kept on the same disk as the volumes is lost
along with them.

### Scheduling

To back up every night at 02:00, add a line to the crontab of a user who can run `docker` (open
it with `crontab -e`):

```text
0 2 * * * /path/to/terriajs-init-manager/scripts/backup.sh >> /var/log/terriajs-init-manager-backup.log 2>&1
```

## Restoring

Run these from the repository root. Stop the app first, so that nothing changes the database
during the restore.

```bash
docker compose stop app
docker compose exec -T db sh -c \
  'pg_restore -U "$POSTGRES_USER" -d "$POSTGRES_DB" --clean --if-exists --single-transaction' \
  < backups/db-20261125-020000.dump
docker compose start app
```

`--clean` replaces the existing tables with those in the backup. `--single-transaction` means a
failed restore changes nothing. You can restore onto an existing database or onto a new, empty
volume (for example after `docker compose down -v`). On a new volume the migrations run first and
the backup then replaces their result.

To restore the init files, replacing what is in `/app/config` now:

```bash
docker compose exec -T app sh -c 'find /app/config -mindepth 1 -delete && tar xzf - -C /app/config' \
  < backups/config-20261125-020000.tar.gz
```

Restore the database and init files from the same backup run. If you can't, publish the init files
again from the app afterwards, so that each one is the version the database records.

### To another dataset

To check a backup without touching the live data, restore it into a separate volume and project.
Here the test app runs on port 3001:

```bash
export COMPOSE_PROJECT_NAME=tlm-restore-test DB_VOLUME=tlm-restore-test CONFIG_VOLUME=tlm-restore-test-config APP_PORT=3001
docker compose up -d --wait db
docker compose exec -T db sh -c 'pg_restore -U "$POSTGRES_USER" -d "$POSTGRES_DB" --clean --if-exists' \
  < backups/db-20261125-020000.dump
docker compose up -d app            # then look at http://localhost:3001
docker compose down -v              # remove the test copy when done
```

## Without Docker

Use `pg_dump` and `pg_restore` with the connection string, and copy `CONFIG_DIR` with any file
backup tool:

```bash
pg_dump "$DATABASE_URL" --format=custom > db.dump
pg_restore -d "$DATABASE_URL" --clean --if-exists --single-transaction db.dump
```
