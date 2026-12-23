# Nightshift apps

Browser demos of [Shelfwise](https://github.com/P-aveen06/shelfwise), [Chairtime](https://github.com/P-aveen06/chairtime) and [Deskline](https://github.com/P-aveen06/deskline), published with GitHub Pages at https://p-aveen06.github.io/nightshift-apps/. The site follows the newest merge on each app's `agent/integration` branch.

## How the demos differ from the real apps

The real apps have an Express server and a SQLite database. GitHub Pages only serves files, so these demos run each app's own server code inside the visitor's browser, with SQLite's official WebAssembly build.

- Data is saved only in the visitor's browser. People don't see each other's data.
- There is no real server, network API or shared database.
- The bar at the top, with the sample data, belongs to the demo and not to the app.

## Set up once

1. Settings, Pages: set Source to "GitHub Actions".
2. Settings, Environments: create `every-5-minutes`, turn on its wait timer, set it to 5 minutes and save.
3. Actions: run "Update the online apps" to publish now, then run "Watch for merges" to keep following new merges.

## How updates work

- **Watch for merges** waits 5 minutes, starts an update, and then starts its next run. It waits on the environment's timer because GitHub's own schedule can be hours late; the hourly schedule only restarts the watch if it stopped. To stop watching, disable this workflow on the Actions page.
- **Update the online apps** stops at once when there is no new merge. Otherwise it runs the apps' server tests on the browser version, builds the apps, opens every menu page in Chrome, and publishes. To update without waiting, run it by hand.
- When an app's newest merge fails these checks, that app stays at the version that is online, and the landing page says so. The other apps still update.
- Nothing here writes to the app repos or needs a secret.
- Visitors keep their saved data. If an app's tables change in a way that old rows can't fit, that app starts empty and says so.

## On your computer

This needs Node 22.22.2 or newer.

```sh
npm ci
npm test
npm run lint
npm run update    # builds the newest merges into site/
npm run preview   # shows site/
```

`npm run update` opens the apps in Chrome when `CHROME_PATH` points to it.

## Layout

- `src/express.js`, `src/node-sqlite.js`: browser versions of the parts of Express and `node:sqlite` that the apps use.
- `src/browser-server.js`, `src/store.js`, `src/carry-over.js`: answer the app's `/api` requests in the page, save the database in the browser, and move saved data to an app's newer tables.
- `src/samples/`: the sample data, added through each app's own API.
- `pages/`: the landing page, and `404.html`, which makes reloading a deep link work.
- `scripts/`: check for merges, fetch, test, build and preview.
- `.github/workflows/`: the two workflows above.
