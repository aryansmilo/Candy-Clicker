# Candy Clicker · 1.0.0

A local-first single-player candy workshop. No accounts, advertising, external fonts, analytics or hosted service. The game starts at zero. All scripts, styles, illustrations and the supplied transparent candy are served locally. The desktop design reference is **not** shipped.

## Run

Use Node 24 and npm 11. From the project folder:

```sh
npm ci
npm run dev
```

Open **http://127.0.0.1:5173/**. An existing VS Code task named **Candy Clicker preview** does the same thing on Windows. Use the same address each time: localhost, 127.0.0.1, different ports and different deployment domains have separate browser storage. On Windows use npm.cmd if PowerShell blocks npm.ps1.

| Command | Purpose |
|---|---|
| npm run typecheck | Strict TypeScript, including the tests. |
| npm run lint | ESLint for source, simulation tests and browser scenarios. |
| npm test | Vitest including all data audits, simulation and migration checks. |
| npm run audit | Audit the catalogs and regenerate [achievements](docs/achievements.md) and [upgrades](docs/upgrades.md). |
| npm run build | Type check and write the relative-base production build to dist. |
| npm run e2e | Rebuild, then Playwright in fresh Chrome contexts. |
| npm run verify | Lint, simulation/audit, build and browser regression suite. |

Chrome is selected by default. For an installed Edge, set PW_CHANNEL=msedge in the environment. The browser suite intercepts requests to a synthetic origin and serves the built files directly from disk. The fixture module is compiled separately under node_modules, never into dist. Test hooks cannot import or erase the preview shop. The tests write images to [docs/screenshots](docs/screenshots) and retain traces on failure.

## Play

- Click, tap or focus the candy and use Space/Enter. Edit the name at the top of the play field. Buy a Cursor at 15. Choose Buy or Sell and 1/10/100/Max (All when selling); hold Ctrl or Shift for temporary quantities. Selling reverses actual paid units, never gifts. Hover or focus for previews, or use the row's **i** for details and leveling.
- The first Cursor works around the candy. Other machines appear in Workshop. Ribbon Press opens recipe orders. Use recipe hints to set a sequence, then mix and deliver. Open Info for festivals, the dragon, goals, presents, effects and playstyles. Stats includes badge and perk filters, flavors, records and machine descriptions. Options controls audio, artwork, accessibility, English/Spanish and data.
- All four activities require the corresponding machine at level 1. Sugar crystals appear at a billion lifetime candies. Upgrade Berry Terrace, Praline Exchange, Aroma Counter or Fizz Lab. Activities continue with their drawers closed. Level a Cursor from its Store details.
- Legacy previews losses, stars, Fresh Batch and the Sky map. Resets require confirmation and a successful local backup. [Reset matrix and balance notes](docs/rules.md).
- Escape closes a dialog. Ctrl/Command+S saves; Ctrl/Command+O opens transfer outside text fields. Select screen reader or reduced motion mode in Options to use the untimed ten-step speed medal in Info. These activations give no candy.
- A visible shop runs on elapsed time. Hidden tabs, gaps over 30 seconds and Sleep Mode settle as away time. No closed-game candy until the first Night Shift star. Crystals continue even without that unlock. The game is static-hostable; playing without Internet requires the local server or an already loaded page, not an installed service worker.

## Deployment and WordPress

1. Run the build or extract **Candy-Clicker-Phase-2.zip**. Upload the **contents** of dist to a static HTTPS directory such as `/games/candy-clicker/`. The directory must contain index.html, THIRD-PARTY-NOTICES.txt and assets together. Keep both WOFF2 files and their license in assets. Serve WOFF2 as `font/woff2` and JavaScript modules as JavaScript; do not use a file:// URL or rewrite missing assets to a WordPress page. Deploy hashed assets before the HTML, cache HTML briefly and keep old hashed assets during rollout.
2. Open the directory URL in a browser. Prefer the same origin as WordPress. On a full-width page add a **Custom HTML** block with the following code. Change the path if needed. The iframe alone is sufficient. The optional button uses the browser's Fullscreen API on a real gesture, with no script required inside the game.

```html
<iframe id="candy-shop" title="Candy Clicker"
  src="/games/candy-clicker/"
  style="display:block;width:100%;height:88vh;height:88dvh;min-height:360px;border:0"
  allow="fullscreen" allowfullscreen></iframe>
<button type="button" onclick="document.getElementById('candy-shop').requestFullscreen()">
  Fullscreen
</button>
```

For a WordPress or Elementor hero, keep your H1 and page metadata outside the iframe. The game uses its own document title and scoped styles under `#candy-clicker-game`. No Google Fonts requests, theme CSS edits or plugin installation are required. Use the same deployed origin to retain existing browser saves.

Exit fullscreen with Esc. If WordPress strips iframes or inline handlers, use an administrator-approved template/shortcode and enqueue the handler in the theme, or omit the button and use browser fullscreen. Permit the game origin in the page's frame policy and the parent in the game's frame-ancestors policy. Don't sandbox away same-origin storage, scripts, downloads or dialogs. A cross-site frame can have partitioned or blocked storage. Test Save, reload and a JSON round trip on the actual domain before announcing it. Hosting and publishing are not performed by the build.

## Data safety

The game uses atomic localStorage records with a prior revision, a separate pre-replacement snapshot, versioned decimal strings, corruption detection, Web Locks and a fallback ownership lease. One writer; other tabs offer takeover. A save failure shows a warning and still allows a portable export. Autosave is every minute, throttled after changes and best effort on hide/exit. Private browsing, storage clearing, device quotas and browser policy can erase or block local progress. Export regularly via Options → Backups & import. Preview before replacing. A full wipe deletes local recovery copies. A text code is encoded JSON, **not** encrypted or proof against deliberate edits. Local dates and high-water claim keys mitigate rollback, not malicious clock or saved-state manipulation.

Add-ons are data, not code. Options → Local color add-ons manages up to 12 records like `{"id":"local.bonbon","color":"#e982b2","enabled":true}`. Lowercase namespace, dot, 1–32 lowercase letters/digits/hyphens; exact six-digit hex and boolean. The first enabled entry changes accents; none can award progress. No connection by default. See [optional sync](docs/sync.md) for the tested provider interface, retries, backup and conflict resolution.

## Credits and support

The candy and approved layout were supplied in the workspace. The sprite art, particles, illustrated game elements, descriptions and synthesized tap sounds were developed for this game. Albert Sans is served from two local variable WOFF2 files with the [SIL Open Font License](public/assets/albert-sans-OFL.txt). Options → Alternate font retains the optional system sans-serif preference. See the [Phase 2 report](docs/phase-2/README.md) for file changes and responsive comparisons. React, React DOM, Scheduler and decimal.js ship with their [license notices](public/THIRD-PARTY-NOTICES.txt). Vite, TypeScript, ESLint, Prettier, Playwright and Vitest are development tools. See [the original verification](docs/verification.md) for the initial release's gameplay and compatibility notes.
