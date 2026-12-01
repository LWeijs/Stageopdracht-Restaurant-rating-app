# Stageopdracht-Restaurant-rating-app
This is a project for WebIO.

A personal restaurant rating API: users keep a list of restaurants they want to go to, log their visits and rate them.

Other documents:
- [`CASUS.md`](CASUS.md): the casus given to Claude Code
- [`APPROACH.md`](APPROACH.md): my approach and the reasoning behind the data model
- [`INSTRUCTIONS.md`](INSTRUCTIONS.md): the instructions I gave Claude Code
- [`diagram/datamodel.puml`](diagram/datamodel.puml): the data model

## Tech stack
- [NestJS](https://nestjs.com) 12 with TypeScript (ESM, strict mode)
- TypeORM with SQLite (`better-sqlite3`)
- `@nestjs/authentication` for JWT login with scrypt-hashed passwords
- Swagger (`@nestjs/swagger`) for the API documentation
- Vitest and Supertest for the component and e2e tests

## Getting started
Requires Node.js 22 or newer. All commands run from the `restaurant-rating-app` folder.

```bash
cd restaurant-rating-app
npm install
cp .env.example .env
```

Set `JWT_SECRET` in `.env` to a random value of at least 32 bytes, for example:

```bash
openssl rand -base64 32
```

Then fill the database with test data and start the app:

```bash
npm run seed
npm run start:dev
```

The API runs on http://localhost:3000, and the Swagger documentation is at http://localhost:3000/docs.

### Environment variables
| Variable | Default | Description |
|---|---|---|
| `PORT` | `3000` | Port the API listens on |
| `DATABASE_FILE` | `data/app.db` | Path of the SQLite database file |
| `JWT_SECRET` | none, required | Secret used to sign tokens, at least 32 bytes |
| `JWT_TTL` | `1h` | Lifetime of an access token, e.g. `15m`, `1h`, `1d` |

## Test data
`npm run seed` resets the database and fills it with test data. Running it again restores the same data.

| Username | Password | Data |
|---|---|---|
| `test` | `password123` | 7 restaurants covering every status, 6 visits with and without reviews |
| `demo` | `demo1234` | 3 restaurants, 1 visit |

Both users have Pizza Roma and Sushi Kan on their list, which shows that a restaurant is shared while the entries, visits and average ratings are per user.

## Using the API
The easiest way to try the API is the [Bruno](https://www.usebruno.com) collection in `restaurant-rating-bruno-requests/`:

1. Start the app and seed the database (see [Getting started](#getting-started)).
2. In Bruno, open the `restaurant-rating-bruno-requests` folder as a collection.
3. Run `auth/login` and copy the `accessToken`.
4. Replace `PASTE_TOKEN_HERE` with that token in the requests you want to use (a find and replace over the folder is quickest).

The requests are grouped in three folders: `auth`, `restaurants` and `visits`. Everything is hardcoded: the URL is `http://localhost:3000` and the ids come from the test data, so `restaurants/1` is Pizza Roma and `restaurants/5` and `visits/1` belong to Taj Mahal, all for the `test` user. `add restaurant` gives a `409` the second time; `npm run seed` resets the data.

You can also use Swagger at http://localhost:3000/docs: log in with `POST /auth/login`, click **Authorize** and paste the `accessToken`.

### Endpoints
| Method | Route | Description |
|---|---|---|
| `POST` | `/auth/login` | Log in, returns a JWT access token |
| `GET` | `/auth/me` | The logged-in user |
| `POST` | `/restaurants` | Add a restaurant to your list, with an optional note, priority (1-5) and status. The restaurant is created if it does not exist yet |
| `GET` | `/restaurants` | All restaurants on your list, with your average rating |
| `GET` | `/restaurants/want-to-visit` | Restaurants marked "want to visit", sorted by priority (highest first) |
| `GET` | `/restaurants/:id` | One restaurant on your list |
| `PATCH` | `/restaurants/:id` | Change the status, note or priority |
| `POST` | `/restaurants/:entryId/visits` | Log a visit, optionally with a rating (1-5) and a note |
| `GET` | `/restaurants/:entryId/visits` | The visits for one restaurant on your list |
| `GET` | `/visits` | All your visits, most recent first |
| `GET` | `/visits/:id` | One visit |
| `PATCH` | `/visits/:id` | Change a visit or add a review afterwards |

A restaurant has one of three statuses: `want_to_visit` (the default), `want_to_visit_again` or `do_not_want_to_visit`.

Every route except `/auth/login` needs a token. Users only see their own data: another user's restaurant entry or visit answers `404`.

## Tests
```bash
npm test           # component tests (src/**/*.spec.ts)
npm run test:e2e   # e2e tests (test/**/*.e2e-spec.ts)
npm run test:all   # both
```

Component tests sit next to the code in each feature folder and mock the layer below. The e2e tests in `test/` run the whole app against a temporary SQLite database per test file.

## Project structure
```
restaurant-rating-bruno-requests/   Bruno collection
├── auth/
├── restaurants/
└── visits/

restaurant-rating-app/
├── src/
│   ├── auth/          login, JWT provider, /auth routes
│   ├── users/         user entity and repository
│   ├── restaurants/   restaurants and restaurant entries
│   ├── visits/        visits and reviews
│   ├── database/      TypeORM setup and the seed script
│   ├── app.module.ts
│   ├── app.setup.ts   validation and Swagger setup
│   └── main.ts
└── test/              e2e tests
```

Each feature folder contains its module, controller, service, repository, entities, DTOs and component tests.

## Notes
- The database schema is created from the entities on startup (TypeORM `synchronize`). This is fine for this project, but it can drop data when entities change. A production setup would use migrations.
- The database file is not committed (`data/` is in `.gitignore`). Run `npm run seed` to create it.
