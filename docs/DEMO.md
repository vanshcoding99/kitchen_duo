# Demo script (about 8 minutes)

Start the app before class with `npm install` then `npm run demo`, and open http://localhost:3000.
The demo has two people sharing one kitchen and an admin. Every password is `kitchenduo1`.

| Account | Use it for |
|---|---|
| vansh@kitchenduo.test | The main walkthrough |
| rachel@kitchenduo.test | Shows that the plan is shared |
| admin@kitchenduo.test | The admin page |

## 1. Recipes (1 minute)

1. On Recipes, type "paneer" in the search box, then pick Vegetarian in the category list.
2. Open Paneer Butter Masala and press + twice. Every amount changes from 4 to 6 servings.

## 2. Kitchen and week plan (2 minutes)

1. Log in as vansh. The dashboard shows the week, the challenge and the invite code.
2. Open Plan, click Monday and choose Jeera Rice. Saving asks before replacing the dinner already planned.
3. Scroll to the shopping list. Point out that it is built from the plan and that units are combined.
4. Press "Share as a checklist" and open it. Tick an item.
5. In a private window, log in as rachel and open Plan: the same week, the same dinners.

## 3. Cooking and points (2 minutes)

1. From the dashboard, press Start cooking on today's dinner. Step through with Next step.
2. On the last step, log the cook. The message shows the points and any challenge bonus.
3. Open Community: points, level, streak, challenge progress, history and the leaderboard.
4. As rachel, report vansh's photo, or report rachel's photo as vansh.

## 4. Admin (1 minute)

1. Log in as admin and open Admin. Show the totals.
2. Open Reported photos and hide the reported photo; it disappears from Community.
3. Add a challenge, then open Audit log to show every change with who made it.

## 5. Engineering (2 minutes)

1. Run `npm test` (every test should pass) and `npm run ci` (lint, build, test, simulated deploy).
2. On GitHub, show the Actions run and one feature branch with its "Add failing tests" commit before the code.
