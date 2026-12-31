# Yalla Shu

A bilingual (English and Arabic) web app that helps people decide what to eat. Swipe through up to 12 dishes, build a shortlist, then choose one or let the app pick. The result shows which restaurant serves it and how to get there.

**The restaurants, menus and prices are samples.** Photos are openly licensed and credited in the app.

## Run it

Needs Node 22 or newer.

```sh
npm install
npm run dev        # app only, instant reload
npm run preview    # full app with the API and a local database, on port 8787
npm test
```

## Branches and environments

| Branch | Cloudflare Worker | Database |
|---|---|---|
| `staging` | `yalla-shu-staging` | `yalla-shu-staging` |
| `production` | `yalla-shu` | `yalla-shu` |

1. Branch from `staging`, and open a pull request back into it.
2. GitHub runs the tests and build on every pull request.
3. Merge, then check the staging site.
4. Open a pull request from `staging` into `production` to release.

`production` is protected: it only accepts pull requests whose `check` test run has passed, and that applies to admins too. To undo a bad release, run `npx wrangler rollback --name yalla-shu`.

To deploy by hand, run `npm run build`, then `npm run deploy:staging` or `npm run deploy:production`.

### Automatic deploys

A push to `staging` or `production` deploys that site. Each Worker is connected to this repository in the Cloudflare dashboard under **Workers & Pages > (Worker) > Settings > Builds > Connect**:

| Setting | `yalla-shu-staging` | `yalla-shu` |
|---|---|---|
| Production branch | `staging` | `production` |
| Build command | `npm run build` | `npm run build` |
| Deploy command | `npm run deploy:staging` | `npm run deploy:production` |
| Builds for other branches | Off | Off |

These builds also apply any new files in `migrations/` to that site's database, before the code goes live. Both use the Cloudflare API token named `yalla-shu build token`.

## Change the menu

Edit `data/restaurants.csv` and `data/dishes.csv` in any spreadsheet app, and save as **CSV UTF-8**. `npm run data` checks every row. If one is wrong, it names the row and publishes nothing.

- Separate several values with `;`, for example `salty;spicy`.
- To hide something, set `active` to `no` instead of deleting it.
- Prices not checked in the last 60 days disappear from the app. Sample restaurants are exempt.
- Dietary tags need the name of who confirmed them and the date.
- Each photo needs `public/photos/<name>.webp` (800 × 1000) and `<name>-s.webp` (240 × 240).
- This repository is public. Do not put private contact details in the permission columns.

**Before launch:** set `sample` to `no` on real restaurants, and remove the samples. The build then lets search engines in by itself. If you use your own domain, update the `og:image` address in `index.html`.

## Numbers

`npm run stats` prints the decision rate, return rate and mistake reports from production. To read the reports:

```sh
npx wrangler d1 execute yalla-shu --env="" --remote --command "SELECT * FROM reports ORDER BY at DESC LIMIT 50"
```

## Where things are

- `src/rank.ts`: filters, scoring and deck building
- `src/Deck.tsx`, `src/spring.ts`: the swipe gesture and its physics
- `src/Table.tsx`: the shortlist and "Pick one for me"
- `src/Result.tsx`: the chosen dish and its restaurant
- `src/mood.ts`: the screen colour that follows each dish
- `src/i18n.ts`: all text in both languages
- `worker/index.ts`: usage events and mistake reports
- `DESIGN.md`: the design rules to keep when adding screens
