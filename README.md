# TerriaJS Init Manager (TIM)

[![Tests](https://img.shields.io/github/actions/workflow/status/pmlapplications/terriajs-init-manager/ci.yml?branch=main&label=tests)](https://github.com/pmlapplications/terriajs-init-manager/actions/workflows/ci.yml?query=branch%3Amain)
[![Coverage](https://img.shields.io/endpoint?url=https%3A%2F%2Fraw.githubusercontent.com%2Fpmlapplications%2Fterriajs-init-manager%2Fbadges%2Fcoverage.json)](https://github.com/pmlapplications/terriajs-init-manager/actions/workflows/ci.yml?query=branch%3Amain)

A web app for managing the catalog of a [TerriaJS](https://github.com/TerriaJS/terriajs) map:
edit catalog items and groups of every Terria type, build complete
[init files](https://docs.terria.io/guide/customizing/initialization-files/) from them, and
publish those init files at a URL a Terria map can load.

**Documentation:** see [`docs/`](docs/index.md), built with Sphinx for Read the Docs. Build it
locally with `npm run docs:setup` (once) and `npm run docs`; see [Documentation](docs/development/documentation.md).

## Quick start

```bash
cp .env.example .env                               # optional; the defaults match it
docker compose up --build                          # app on http://localhost:3000
docker compose exec app node server/create-user.ts # create the first user
```

For development (Node.js 22.18+, `nvm use`):

```bash
npm install
npm run db:up                                      # PostgreSQL on 127.0.0.1:5432
npm run dev:api & npm run dev                      # http://localhost:5173
npm test                                           # needs the database running
```

| | |
|---|---|
| [User guide](docs/user-guide/catalog.md) | Catalog items, groups, init files, publishing |
| [Installation](docs/deployment/installation.md) and [configuration](docs/deployment/configuration.md) | Running the app |
| [Database](docs/deployment/database.md) | Schema and migrations, and upgrading |
| [Backups](docs/deployment/backups.md) | Backing up and restoring the database and init files |
| [HTTP API](docs/reference/api.md) | The JSON API |
| [Development](docs/development/setup.md), [testing](docs/development/testing.md) | Working on the code |
| [Releasing](docs/development/releasing.md) | Version numbers and making a release |
| [Changelog](CHANGELOG.md) | What changed in each version |

## License

[MIT](LICENSE) © 2026 [PML Applications](https://pml-applications.co.uk)
