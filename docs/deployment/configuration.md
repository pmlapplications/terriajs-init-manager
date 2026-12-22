# Configuration

The server is configured with environment variables. `docker compose` and `npm run dev:api` read
them from a `.env` file in the repository root; copy `.env.example` to start one.

## Server

| Variable | Default | |
|---|---|---|
| `DATABASE_URL` | `postgres://terria:terria@localhost:5432/terria` | PostgreSQL connection string. The tables are in the `terria` schema. In Docker Compose it is set to the `db` container. |
| `PORT` | `3000` | Port the server listens on. |
| `NODE_ENV` | | `production` serves the built frontend from `DIST_DIR` and makes the session cookie `Secure`. |
| `DIST_DIR` | `dist` | The built frontend (`npm run build`), served in production. Relative paths are from the working directory. |
| `CONFIG_DIR` | `config` | Folder that published and test init files are written to, served at `/config`. Relative paths are from the working directory. In Docker Compose it is the `config-data` volume at `/app/config`. |
| `DOCS_DIR` | `docs/_build/html` | The built documentation, served at `/docs/` and shown on the app's **Docs** page. The Docker image builds the docs and sets this. |
| `LOG_REQUESTS` | `true` | Writes one line per request to standard output (time, client IP address, method, path and query, status, duration), so it shows in `docker compose logs app`. Set `false` to turn it off. |
| `LOG_FILE` | | Also append the log (requests, startup and server errors) to this file, creating its folder. Relative paths are from the working directory. In Docker Compose, use a path under `/app/logs`, the `logs-data` volume. See [Log file](installation.md#log-file). |
| `TRUST_PROXY` | `false` | The number of reverse proxies in front of the server (`true` means 1). When set, the request log takes the client's address from `X-Forwarded-For` instead of showing the proxy's. See [Behind a reverse proxy](installation.md#behind-a-reverse-proxy). |
| `COOKIE_SECURE` | `true` in production | Set `false` only when serving production over plain HTTP to a host other than `localhost`. |

## Docker Compose

| Variable | Default | |
|---|---|---|
| `POSTGRES_DB`, `POSTGRES_USER`, `POSTGRES_PASSWORD` | `terria` | Database name and credentials. |
| `DB_PORT` | `5432` | Host port for PostgreSQL, when published with `docker-compose.host-db.yml` (`npm run db:up`). Bound to 127.0.0.1. |
| `APP_PORT` | `3000` | Host port for the app. |
| `DB_VOLUME` | `terriajs-init-manager-db` | Volume holding the database. Change it to switch datasets. |
| `CONFIG_VOLUME` | `terriajs-init-manager-config` | Volume holding published init files. |
| `LOGS_VOLUME` | `terriajs-init-manager-logs` | Volume mounted at `/app/logs`, for the log file. |
| `LOG_REQUESTS`, `TRUST_PROXY`, `LOG_FILE` | `true`, `false`, none | Passed to the app; see [Server](#server). |

## Development

| Variable | Default | |
|---|---|---|
| `API_URL` | `http://localhost:3000` | Where the Vite dev server forwards `/api` and `/config`. |
| `TEST_DATABASE_URL` | `postgres://terria:terria@localhost:5432/terria_test` | Database for the API tests. Its name must end in `_test`, because the tests delete its data. See [Testing](../development/testing.md). |
