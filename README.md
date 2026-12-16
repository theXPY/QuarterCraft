# QuarterCraft

QuarterCraft is a single-player voxel sandbox that runs in the browser. The landing page is `/`, and the game is available at `/play`. Worlds are generated locally in the browser. 
play https://thexpy.github.io/QuarterCraft/


Survival includes a small crafting progression: press `C` to open pocket crafting, turn logs into planks and sticks, and make a crafting table. Place and right-click the table to craft durable wooden and stone pickaxes. The hotbar uses `1`–`0` and `V`.

Survival worlds now include underground caves, coal and iron ore, passive sheep, night zombies, health/hunger/breath/fall systems, and JSON save export/import. Iron ore can be carried as a crafting material for stronger pickaxes. Block and inventory changes, position, and survival stats are saved locally.

Story Mode is an optional, locally saved survival chapter. Meet Tavi, explore the camp, gather an Echo Shard and starter wood, then craft a lantern at the workbench to investigate the cairn. Your final choice changes the spring and beacon in the world; the chapter progress and ending are saved in this browser.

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

## GitHub Pages

The GitHub Actions workflow builds and deploys the static client output from `dist/client` on pushes to `main` and on manual runs. It configures the `/QuarterCraft/` project-site path and generates a `404.html` fallback so direct route loads work.

To enable deployment, set **Settings → Pages → Build and deployment → Source** to **GitHub Actions** once. The site URL is `https://thexpy.github.io/QuarterCraft/`.

## Project structure

- `src/routes/` contains the home and game routes.
- `src/components/game/` contains the voxel world, player, survival systems, and UI.
- `src/server.js` is the Cloudflare Worker entry point.
- `wrangler.jsonc` contains the Worker name, entry point, and compatibility settings.
