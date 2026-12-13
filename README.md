# QuarterCraft

QuarterCraft is a single-player voxel sandbox that runs in the browser. The landing page is `/`, and the game is available at `/play`. Worlds are generated locally in the browser.

## Run locally

```bash
npm ci
npm run dev
```

## Check and build

```bash
npm run lint
npm run build
npm run preview
```

## Deploy

Authenticate Wrangler with a Cloudflare account, then run:

```bash
npx wrangler login
npm run deploy
```

The deploy script builds the app and publishes the generated Worker configuration from `dist/server/wrangler.json`.

## Project structure

- `src/routes/` contains the home and game routes.
- `src/components/game/` contains the voxel world, player, survival systems, and UI.
- `src/server.js` is the Cloudflare Worker entry point.
- `wrangler.jsonc` contains the Worker name, entry point, and compatibility settings.
