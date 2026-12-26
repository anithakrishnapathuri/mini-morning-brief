# Mini Morning Brief

Add stocks to a watchlist and get a short, fact-only brief for each one: what changed, and which written rules it met. It never gives advice, targets or predictions.

- **Live app:** https://mini-morning-brief-ebon-nine.vercel.app
- **Live API:** https://mini-morning-brief-api-sooty-omega.vercel.app/brief

## Run it locally

You need Docker. From the project root:

```bash
docker compose up --build
```

This starts PostgreSQL, applies the migrations, imports `data/sample_data.csv`, then starts the API and web app.

- Web app: http://localhost:3000
- API: http://localhost:4000/brief

The watchlist starts empty, so add stocks on the Watchlist page first. To run the import again: `docker compose run --rm import`.

<details>
<summary>Without Docker</summary>

You need Node 22+, Python 3.11+ and PostgreSQL 14+ with an empty database called `brief`. Change the user and password below to yours.

```bash
export DATABASE_URL=postgres://postgres:password@localhost:5432/brief

cd api && npm ci && npm run migrate up
cd ../importer && pip install -r requirements.txt && python import_prices.py ../data/sample_data.csv
cd ../api && npm run build && npm start              # keep running
cd ../web && npm ci && npm run build && API_URL=http://localhost:4000 npm start   # second terminal
```
</details>

## Tests

```bash
cd api && npm test                  # brief engine: facts, each flag, history rule, ordering
cd importer && pip install -r requirements-dev.txt && python -m pytest
```

The API integration tests need a separate, migrated database, because they empty the tables:

```bash
docker compose exec db createdb -U postgres brief_test
cd api
export TEST_DATABASE_URL=postgres://postgres:local-dev-only@localhost:5432/brief_test
DATABASE_URL=$TEST_DATABASE_URL npm run migrate up
npm run test:integration
```

GitHub Actions runs all of these on every push to `main`.

## Where things live

| Part | Location |
| --- | --- |
| Import job (Python) | `importer/`: `price_rows.py` has the row rules, `database.py` the writes, `import_prices.py` the command |
| Database schema | `api/migrations/` |
| Brief engine | `api/src/brief/`: `facts.ts`, `flags.ts`, `ordering.ts`, `sentence.ts`, joined in `brief.engine.ts` |
| API (NestJS) | `api/src/`: one folder each for `instruments`, `watchlist` and `brief` |
| Web app (Next.js) | `web/app/` for pages, `web/components/`, `web/lib/api.ts` for API calls |

The engine does no database or HTTP work. `brief.repository.ts` reads the prices, the engine turns them into a brief, and `brief.service.ts` rounds the result for the response.

## API

| Request | Success | Errors |
| --- | --- | --- |
| `GET /instruments` | 200 | |
| `GET /watchlist` | 200 | |
| `POST /watchlist` with `{"symbol": "ALPHAENG"}` | 201 | 400 invalid symbol, 404 unknown symbol, 409 already added |
| `DELETE /watchlist/:symbol` | 204 | 400 invalid symbol, 404 not on the watchlist |
| `GET /brief?date=YYYY-MM-DD` (default: latest date) | 200 | 400 invalid date, 404 no data for that date |

Errors look like `{"statusCode": 404, "message": "Unknown symbol: NOPE", "error": "Not Found"}`. For a 400, `message` is a list.

## How bad rows are handled

A bad row is skipped and logged with its line number, reason and content. The rest of the file still loads. I do not repair values, because a guessed price would become a wrong fact in the brief.

The sample file has 445 rows: 441 are saved and 4 are skipped.

| Line | Row | Reason |
| --- | --- | --- |
| 145 | BHARATCHEM, 2026-12-11 | Missing volume. A valid row for the same day is on line 176 and is used |
| 153 | ALPHAENG, 2026-11-04 | Exact duplicate of line 7 |
| 322 | CORALBANK, 2026-13-01 | The date does not exist |
| 395 | EVERGREENFMCG, 2026-12-04 | Close is -5, and high is below low. A valid row is on line 177 and is used |

- A row is also skipped if a price or volume is zero or negative, or if open or close is outside the low-high range.
- If two valid rows for the same stock and day disagree, the first is kept and the other is logged as a conflicting duplicate. The file gives no way to tell which is right. The sample has no such case.
- **Running it twice is safe.** `(symbol, trade_date)` is the primary key and the import updates on conflict. A corrected file therefore fixes old values. Everything is saved in one transaction.
- The database repeats the main checks as constraints, as a second line of defence.

## Key decisions

- **Exact decimals.** Flag rules have exact limits. With normal floating point, a rise from 72.20 to 75.81 comes out as 4.999999999999999%, not 5%, and would miss its Critical flag. The engine uses `decimal.js`, and a test covers this case.
- **Rules use unrounded values.** A move of 4.996% shows as 5.00% but is Caution, because it is below 5%.
- **"Previous 20 days" counts that stock's own trading days**, not calendar days, as the assignment says.
- **A stock that did not trade on the brief date** is a case the assignment leaves open (GANGAPHARMA on 4 Dec 2026). Its card says so and gives its last close, with no flags. Showing older numbers under the brief date would be misleading.
- **"Size of the day change" ignores direction**, so -6.40% comes before +5.78%. Cards without facts go last, and symbol settles ties.
- **The brief is calculated on each request.** It reads at most 21 rows per stock, so storing results would add complexity for no visible gain.
- **The browser never calls the API.** Next.js calls it from the server, so there is no CORS setup and the API address stays private to the server.
- **Colour is used only for flag levels.** Price direction is shown by its sign. Each flag also names its level in words.

Optional extras included: a date picker on the brief page, and a GitHub Actions workflow that runs the tests.

## Deployment

PostgreSQL is on Neon. The API and web app are two Vercel projects from this repository.

1. Create a Neon database. From your computer, set `DATABASE_URL` to its connection string, then run the migration and import commands from "Without Docker".
2. Create a Vercel project with root directory `api`. Set `DATABASE_URL` to the pooled Neon URL.
3. Create a second Vercel project with root directory `web`. Set `API_URL` to the address of the first.

## Limits and next steps

- There is one shared watchlist and no login, as the assignment allows. Anyone with the link can change it.
- Skipped rows are only logged. I would save them in a table so they can be reviewed later.
- The import runs by hand. A real product would run it on a schedule after the market closes.
- I would add automated browser tests for the watchlist and brief pages.
- API and web define the response types separately. A shared package or generated client would keep them in step.

## Time and tools

- Time spent: _add your own figure_
- I used Claude, an AI coding assistant, to help build this project.
