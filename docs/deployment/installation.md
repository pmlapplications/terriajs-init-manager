# Installation

The app is a Node.js server that serves the web frontend and its API, and stores everything in
PostgreSQL. The simplest way to run it is with Docker Compose.

## With Docker Compose

Requirements: Docker with the Compose plugin.

```bash
cp .env.example .env              # optional; the defaults match it
docker compose up --build         # app on http://localhost:3000
```

This starts two containers:

- `db`: PostgreSQL 17, on an internal network that only `app` can reach. It publishes no host
  port, so it does not clash with other PostgreSQL servers on the machine. The schema in `db/migrations/` is created automatically the first time,
  when the data volume is empty.
- `app`: the frontend and API on port 3000 (`APP_PORT`).

Data is kept in two named volumes: the database (`DB_VOLUME`, default `terriajs-init-manager-db`)
and published init files (`CONFIG_VOLUME`, default `terriajs-init-manager-config`). They survive
`docker compose down` and rebuilds; `docker compose down -v` deletes them.

You can keep separate datasets, for example for testing, by changing the database volume name:

```bash
DB_VOLUME=tlm-db-scratch docker compose up -d db   # use or create another dataset
```

### Create the first user

Every page needs a login, so create the first user from the command line. That user can then add
others in the app.

```bash
docker compose exec app node server/create-user.ts
```

You are asked for an email, first and last name, and a password (at least 10 characters, typed
twice and not shown).

## Without Docker

Requirements:

- Node.js 22.18 or later, which runs the TypeScript server directly (`.nvmrc` gives the version;
  run `nvm use`);
- PostgreSQL 14 or later.

```bash
npm ci                     # install dependencies
npm run build              # build the frontend into dist/
for f in db/migrations/*.sql; do psql "$DATABASE_URL" -f "$f"; done
NODE_ENV=production DATABASE_URL=postgres://... npm start
npm run user:create        # create the first user (reads .env)
```

With `NODE_ENV=production` the server also serves the built frontend from `dist/`. See
[Configuration](configuration.md) for the environment variables.

## Behind a reverse proxy

The app serves everything (the frontend, `/api` and `/config`) from one port, so a reverse proxy
only needs to forward all paths to it. Serve it over HTTPS: the session cookie is marked `Secure`
in production. If you must serve production over plain HTTP to a host other than `localhost`, set
`COOKIE_SECURE=false`.

The request log shows the address each request came from, which behind a proxy is the proxy's.
To log visitors' addresses instead, have the proxy append to `X-Forwarded-For` and set
`TRUST_PROXY` to the number of proxies in front of the app, usually `true` (one). With nginx:

```nginx
proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
```

Clients can send their own `X-Forwarded-For`, so the server only believes the entries your
proxies added: with `TRUST_PROXY=1`, the last one. Set it only when the app can't be reached
without going through the proxy, or a client that bypasses it can choose the logged address.

Published init files are under `/config/`. They are public and are served with
`Access-Control-Allow-Origin: *` so that Terria maps on other sites can load them.

## Log file

The server logs each request, its startup and server errors to standard output, which
`docker compose logs app` shows. To also keep the log in a file, set `LOG_FILE`. Docker Compose
mounts the `logs-data` volume at `/app/logs`, so in `.env`:

```sh
LOG_FILE=/app/logs/app.log
```

To use a folder on the host instead, mount it at `/app/logs` in a `docker-compose.override.yml`,
and make it writable by the container's `node` user (uid 1000):

```yaml
services:
  app:
    volumes:
      - /var/log/terriajs-init-manager:/app/logs
```

If the server can't open the file, it stops at startup with the reason, rather than running
without it.

The file grows until rotated. The server reopens it on `SIGHUP`, so logrotate can move it aside and
signal the container, e.g. with
`postrotate docker compose -f /path/to/docker-compose.yml kill -s HUP app`. Alternatively use
logrotate's `copytruncate`, which needs no signal.

## Upgrading

1. Read the [changelog](../changelog.md) for the versions between yours and the new one.
1. Back up the database and init files: `scripts/backup.sh` (see [Backups](backups.md)).
1. Apply any new database migrations; see [Database](database.md#upgrading-an-existing-database).
1. Rebuild and restart: `docker compose up --build -d`.
