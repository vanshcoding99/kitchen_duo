# Kitchen Duo

A cooking app that answers one question: what are we making tomorrow, and how much of everything do I need?

You pick a dish, say paneer butter masala. You get the recipe. You change the number of servings, and the amounts change with it. After you cook, you upload a photo and earn points, because dinner should feel a little like winning.

**Live backend:** https://kitchen-duo.onrender.com

**GitHub repo:** https://github.com/vanshcoding99/kitchen_duo

(It runs on a free server that naps when nobody visits. If the first load takes about 30 seconds, it's just waking up.)

## Why I'm building this

It started with a simple request from someone close to me who wanted a better way to plan meals. Every recipe site I tried was either buried in ads or built for people who already know what an "emulsion" is. I wanted something small, warm and useful, so I'm building it myself, one piece at a time.

## Where it stands today

The backend is live and talking to a real database. Everything below works and is covered by tests:

* **Recipes:** search by dish or ingredient, filter by category, open a recipe with its photo, and scale it from 1 to 100 servings.
* **Kitchens:** every account gets a kitchen with a six-character invite code. Sign up with someone's code to share their kitchen.
* **Week plan:** one dinner a day, shared by everyone in the kitchen. Replacing a planned dinner asks first. The week's shopping list is built from the plan, and units are converted so 1 cup and 500 ml of milk become one line.
* **Dashboard:** dinners planned, cooks and points this week, streak, the weekly challenge and the invite code on one page.
* **Cooking mode:** one step at a time in big text, then log the cook with an optional photo.
* **Points:** points per cook, levels, a cooking streak, a weekly challenge with a 25 point bonus (saved in one database transaction with the cook), paged points history and a leaderboard.
* **Shared checklist:** turn the week's shopping list into a checklist with a share code that two phones can tick off together.
* **Photos:** PNG, JPEG or WebP up to 2 MB, checked by their first bytes. Stored in Supabase Storage when it is set up, otherwise on the server disk. Anyone logged in can report a photo.
* **Admin:** people listed in `ADMIN_EMAILS` (or anyone with the admin key) can add recipes, run the weekly challenges, hide reported photos and read an audit log of every admin change.
* **Safety:** bcrypt passwords, 7-day login tokens, five wrong passwords lock an email out for 15 minutes.

## How it works

Three pieces, like a restaurant:

* **Express (Node.js)** is the waiter. It takes requests and brings back answers.
* **PostgreSQL on Supabase** is the kitchen, where every recipe is stored.
* **Render** is the building, and it keeps the whole thing open to the public.

Inside the server the code is split into layers, so each part has one job:

```
index.js              starts the server
src/config.js         reads and checks settings from .env, holds limits and point rules
src/container.js      builds every service once, in order
src/app.js            mounts the routes
src/routes/           HTTP only: read the request, send the response
src/services/         the rules: scaling, plans, grocery lists, units, points, challenges, validation
src/repositories/     all the SQL lives here
src/middleware/       login check, admin check, error handler
src/storage/          where uploaded photos are saved (disk or Supabase Storage)
public/               the web pages (blue, black and red theme)
db/schema.sql         the database tables, safe to run again
tests/                unit and API tests
```

## Routes

Errors always come back as JSON in the shape `{ "error": "message" }`. "Admin" means a logged-in account in `ADMIN_EMAILS` or the `x-api-key` header.

| Method | Route | Who | What it does |
|---|---|---|---|
| GET | `/health`, `/health/db` | anyone | Server and database checks |
| GET | `/recipes?search=&category=` | anyone | Recipes, filtered (cached for 60 seconds) |
| GET | `/recipes/categories` | anyone | Categories in use |
| GET | `/recipes/:id` | anyone | One recipe with its ingredients |
| GET | `/recipes/:id/scaled?servings=6` | anyone | A recipe scaled to that many servings |
| GET | `/recipes/:id/cook?servings=6` | anyone | Numbered steps for cooking mode |
| POST | `/recipes`, `/recipes/:id/ingredients` | admin | Add a recipe or an ingredient |
| POST | `/grocery-list` | anyone | One shopping list for a few meals, no account needed |
| POST | `/register` | anyone | Creates an account; `inviteCode` joins a kitchen |
| POST | `/login` | anyone | Returns a login token |
| GET | `/me` | logged in | Who you are and whether you are an admin |
| GET | `/me/household` | logged in | Your kitchen, its invite code and members |
| POST | `/me/household/join` | logged in | Join another kitchen with its code |
| GET | `/me/plan?week=2026-12-07` | logged in | The kitchen's dinners for that week |
| PUT | `/me/plan/:date` | logged in | Plan a dinner; send `replace: true` to swap one |
| DELETE | `/me/plan/:date` | logged in | Remove a dinner |
| GET | `/me/plan/grocery-list?week=` | logged in | Shopping list from the saved week |
| GET | `/me/summary?week=` | logged in | Everything the dashboard shows |
| POST | `/cooks` | logged in | Log a cook, award points and any challenge bonus |
| GET | `/me/points`, `/me/points/history?page=` | logged in | Points, level and paged history |
| GET | `/me/streak` | logged in | Current and longest cooking streak |
| GET | `/challenges/current` | logged in | This week's challenge and your progress |
| GET | `/leaderboard` | anyone | Top cooks, emails hidden |
| GET | `/cooks/recent` | anyone | Recent photos, hidden ones left out |
| POST | `/cooks/:id/report` | logged in | Report a photo |
| POST | `/uploads` | logged in | Upload a photo, returns its link |
| POST | `/checklists` | logged in | Start a shared checklist |
| GET, POST, PATCH | `/checklists/:code...` | anyone with the code | Read, add to and tick a checklist |
| GET | `/admin/stats` | admin | Totals |
| GET, POST, PATCH | `/admin/challenges` | admin | List, add and turn challenges on or off |
| GET, POST | `/admin/reports`, `/admin/reports/:id/resolve` | admin | Review reported photos: hide or dismiss |
| GET | `/admin/audit-log` | admin | Who changed what, newest first |

Pages: `index.html` (recipes and quick grocery list), `login.html`, `dashboard.html`, `plan.html`, `cook.html`, `community.html`, `checklist.html` and `admin.html`.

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
git clone https://github.com/vanshcoding99/kitchen_duo.git
cd kitchen_duo
npm install
```

Copy `.env.example` to `.env` and fill in your own values, then create the tables by running `db/schema.sql` in the Supabase SQL editor. The file is safe to run again after an update: it only adds what is missing. Start it with:

```bash
npm start
```

It runs at `http://localhost:3000`.

No database? `npm run demo` starts the app with six sample recipes, two accounts sharing a kitchen (`vansh@kitchenduo.test` and `rachel@kitchenduo.test`) and an admin (`admin@kitchenduo.test`), all with the password `kitchenduo1`. Everything is kept in memory and is gone when it stops.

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

1. Live updates for the shared checklist instead of refreshing every few seconds
2. Lunch and breakfast in the week plan, not only dinner
3. Keep the login lockout in the database so it survives a server restart

## About me

I'm Vansh, a Computing Science student at Thompson Rivers University in Kamloops, BC. Kitchen Duo is the project where I'm learning how real software gets built, one broken thing at a time.