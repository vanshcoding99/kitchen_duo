# Kitchen Duo

A cooking app that answers one question: what are we making tomorrow, and how much of everything do I need?

You pick a dish, say paneer butter masala. You get the recipe. You change the number of servings, and the amounts change with it. After you cook, you upload a photo and earn points, because dinner should feel a little like winning.

**Live backend:** https://kitchen-duo.onrender.com

(It runs on a free server that naps when nobody visits. If the first load takes about 30 seconds, it's just waking up.)

## Why I'm building this

It started with a simple request from someone close to me who wanted a better way to plan meals. Every recipe site I tried was either buried in ads or built for people who already know what an "emulsion" is. I wanted something small, warm and useful, so I'm building it myself, one piece at a time.

## Where it stands today

The backend is live and talking to a real database. You can search recipes, scale any recipe to the number of people you are feeding, plan a few meals and turn them into one grocery list, create an account, log the dishes you cook to earn points, keep a cooking streak, take on a weekly challenge, climb the leaderboard, follow a recipe step by step in cooking mode, and share a shopping checklist with someone else. There is also a small admin page for adding recipes.

## How it works

Three pieces, like a restaurant:

* **Express (Node.js)** is the waiter. It takes requests and brings back answers.
* **PostgreSQL on Supabase** is the kitchen, where every recipe is stored.
* **Render** is the building, and it keeps the whole thing open to the public.

Inside the server the code is split into layers, so each part has one job:

```
index.js              starts the server
src/config.js         reads and checks settings from .env
src/app.js            puts the app together
src/routes/           HTTP only: read the request, send the response
src/services/         the rules: scaling, grocery lists, points, streaks, challenges, validation
src/repositories/     all the SQL lives here
src/middleware/       admin key, login check, error handler
src/storage/          where uploaded photos are saved
public/               the web page
db/schema.sql         the database tables
tests/                unit and API tests
```

## Routes

Errors always come back as JSON in the shape `{ "error": "message" }`.

| Method | Route | Who | What it does |
|---|---|---|---|
| GET | `/health` | anyone | Says the server is alive |
| GET | `/health/db` | anyone | Checks the database answers |
| GET | `/recipes` | anyone | Every recipe (cached for 60 seconds) |
| POST | `/recipes` | admin key | Adds a recipe |
| POST | `/recipes/:id/ingredients` | admin key | Adds an ingredient to a recipe |
| GET | `/recipes/:id/scaled?servings=6` | anyone | A recipe scaled to that many servings |
| POST | `/grocery-list` | anyone | One shopping list for several planned meals |
| POST | `/register` | anyone | Creates an account |
| POST | `/login` | anyone | Returns a login token |
| GET | `/me` | logged in | Who you are |
| POST | `/cooks` | logged in | Logs a dish you cooked and awards points |
| GET | `/me/points` | logged in | Your total points and level |
| GET | `/me/streak` | logged in | Your current and longest cooking streak, in days |
| GET | `/challenges/current` | logged in | This week's challenge and your progress |
| GET | `/leaderboard` | anyone | Top cooks by points, with emails hidden |
| GET | `/recipes/:id/cook?servings=6` | anyone | A recipe as numbered steps, for cooking mode |
| POST | `/uploads` | logged in | Uploads a PNG, JPEG or WebP photo (up to 2 MB) and returns its link |
| POST | `/checklists` | logged in | Starts a shared shopping checklist and returns its share code |
| GET | `/checklists/:code` | anyone with the code | Reads a checklist |
| POST | `/checklists/:code/items` | anyone with the code | Adds an item |
| PATCH | `/checklists/:code/items/:itemId` | anyone with the code | Ticks or unticks an item |
| GET | `/admin/stats` | admin key | Totals of recipes, ingredients, users, cooks and checklists |

Repeated wrong passwords lock an email out of `/login` for 15 minutes after 5 failures (HTTP 429).

Pages: `index.html` (recipes and grocery list), `cook.html` (cooking mode), `community.html` (log in, points, streak, challenge, leaderboard, photo upload), `checklist.html` and `admin.html`.

Adding a recipe (admin routes need the `x-api-key` header):

```bash
curl -X POST https://kitchen-duo.onrender.com/recipes \
  -H "Content-Type: application/json" \
  -H "x-api-key: YOUR_ADMIN_KEY" \
  -d '{"name":"Dal Tadka","servings":4,"instructions":"Boil dal, make tadka, mix."}'
```

Making a grocery list for two meals:

```bash
curl -X POST https://kitchen-duo.onrender.com/grocery-list \
  -H "Content-Type: application/json" \
  -d '{"meals":[{"recipeId":1,"servings":4},{"recipeId":2,"servings":2}]}'
```

## Run it yourself

```bash
git clone https://github.com/vanshcoding99/kitchen-duo.git
cd kitchen-duo
npm install
```

Copy `.env.example` to `.env` and fill in your own values, then create the tables by running `db/schema.sql` in the Supabase SQL editor. Start it with:

```bash
npm start
```

It runs at `http://localhost:3000`.

No database? `npm run demo` starts the app with six sample recipes in an in-memory database.

## Tests

The tests use Jest. API tests use Supertest against a real Express app backed by pg-mem, an in-memory Postgres, so they never touch the live database.

```bash
npm test               # run every test
npm run test:coverage  # with a coverage report
```

New features are written test first: the failing test is committed, then the code that makes it pass.

## CI/CD

`.github/workflows/ci.yml` runs on every push:

1. **Build**: install, lint with ESLint, check every file compiles and the app assembles.
2. **Test**: run all tests with coverage and keep the results as an artifact.
3. **Deploy (simulated)**: on `main` only, read the test results and, if nothing failed, print what a real deploy would do, ending with "Application would be deployed here. All tests passed."

Run the same pipeline on your own machine with `npm run ci`. To run lint and tests before every push, turn on the hook once with `npm run hooks`.

## Course project

Kitchen Duo is also our COMP 3520 Software Engineering group project at TRU (Group 3): Parth Bajaj, Nirbhay Chauhan, Arun Chhetri, Jashan Singh and Vansh Sharma. Work was planned and tracked in Jira over four sprints.

## Built with

Node.js, Express, PostgreSQL, Supabase, Render, bcrypt, jsonwebtoken, Jest, Supertest, pg-mem, ESLint and GitHub Actions.

## Things that broke along the way

My first database connection took about an hour and a half to fix. The code was fine. My password contained an `@` and a `#`, and both mean something special inside a connection URL, so the app kept reading half my password as the server address. I changed the password and it worked on the next try. Lesson learned: when everything looks right and nothing works, check the boring stuff first.

## What's next

1. Keep uploaded photos in cloud storage, because free hosting wipes the server disk on every deploy
2. Shared meal plans, not just shared shopping checklists
3. Converting units in the grocery list, so cups and millilitres can be added up

## About me

I'm Vansh, a Computing Science student at Thompson Rivers University in Kamloops, BC. Kitchen Duo is the project where I'm learning how real software gets built, one broken thing at a time.