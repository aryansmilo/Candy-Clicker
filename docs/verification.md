# Candy Clicker 1.0.0 — release verification

**29 December 2026 • Windows • Node 24.22.1 • npm 11.19.1**

[Run and embed](../README.md) · [Release checklist](../PROGRESS.md) · [Rules and reset matrix](rules.md) · [Screenshots](screenshots/)

## Results

| Command or check | Observed result |
|---|---|
| `npm.cmd run verify` | Exit 0. ESLint passed, all 5 Vitest files passed, strict TypeScript and the Vite production build passed, then Chrome passed. |
| `npm.cmd test` stage | **53/53** tests passed in 3.31 s, including the catalog audit and simulation checks. These are grouped tests, not just 53 items of content. |
| Chrome, `npm.cmd run e2e` stage | **20/20** scenarios passed in 52.8 s, using the built game. |
| Edge, `$env:PW_CHANNEL='msedge'; npx.cmd playwright test --reporter=list --output=test-results-edge` | **20/20** scenarios passed in 1.3 min on the same build. |
| Local Vite preview | Loaded at http://127.0.0.1:5173/ with the candy button, zero balance and zero production in a new shop. |
| Native 200% page zoom | Passed in a separate temporary Chrome profile. The viewport changed from 1796 × 793 to 898 × 396 CSS pixels. Buy, Max and Change language were inside the viewport; the language dialog opened and closed. [Capture](screenshots/native-zoom-200.png). |
| Distribution | Verified all six ZIP entries byte-for-byte by SHA-256 against the built files. The candy is byte-identical to the supplied PNG. The approved desktop picture, fixture code and save data are not packaged. |

These are local results, not a claim about a hosted CI run. The PowerShell logs include a Node console-color warning about NO_COLOR and FORCE_COLOR; it does not affect the game or test assertions.

## What was exercised

- **Starter economy.** A zero shop earns 15 candies in 15 taps. Buying the Cursor leaves 0, yields 0.1/s and brings glaze to 8%. The next Cursor costs 18; ten cost 351; the first refund is 4. After 40 simulated seconds the balance is 4 and produced is 19. After 36 further taps, balance is 40 and produced is 55. The scene has three perk tiles, two silhouettes and no workshop strip. Twin Twist rejects a short balance, then doubles the base tap and Cursor at 100. [Engine tests](../tests/engine.test.ts).
- **Content.** 20 producers; [717 upgrades](upgrades.md) including 78 Sky perks; [639 awards](achievements.md), 622 regular and 17 shadow, including the checks for 12 challenges and 15 discoveries. The [audit](../tests/catalog.test.ts) exercises prerequisites, short funds, effect or capability changes, duplicate purchases, qualifying and disqualifying states, event actions and reload idempotence. It regenerates the reference tables. The starter and early progression use earned currency. Later checks use deterministic mature shops and controlled time, not a claim of grinding every unlock in real time.
- **Time and progression.** Pricing and refund limits, separate lifetime and run ledgers, buffs and escrow, crystal cycles, treasury and loan deadlines, seed evolution, spell results, dragon, seasonal changes, natural drops, recipes and tasks, offline caps, prestige thresholds, pins and Fresh Batch restrictions. [Event tests](../tests/events.test.ts) and [activity tests](../tests/activities.test.ts).
- **Player actions.** Mouse, keyboard and emulated touch; naming, selling, statistics, notification controls, language changes, focus restoration, preventing click-through, the alternative speed award, and gameplay in all four activities. The garden has 24 seeds; the market has 8 commodities; the aroma activity has 9 spirits; the lab has 8 spells. There are 5 seasonal events, 12 recipes and 12 routes. [Browser activity flows](../e2e/activities.spec.ts).
- **Save safety.** Reload, text and file transfer, preview and cancel, corrupt or unsupported versions, prior-good recovery, denied writes, sleep/wake, last-tap handoff and separate fallbacks for missing Web Locks or BroadcastChannel. [Transfer](../e2e/transfer.spec.ts) and [access](../e2e/access.spec.ts) use isolated contexts. The optional [sync adapter](sync.md) is tested with an in-process transport, not a live account.
- **Hosting.** Playwright served the built files from disk at an isolated HTTPS test origin. The iframe scenario clicked the candy in a nested directory, checked the original 1254-pixel sprite, opened the transfer dialog inside the frame and resized it to phone width. No test imports or resets target a real player's profile.

## Design verification and fixes

Compared the [approved desktop](../reference/desktop.png) with the [rendered 1813 × 868 fixture](screenshots/reference-1813.png). The play column ends around x=548, the store content starts around x=1524 and the candy center is near (268, 381), against (267, 383). The only exception to half-price discovery is the Puller: it stays a silhouette at 55 produced and reveals at 60, preserving the required fixture. A compact Max quantity control is also present.

Static region comparisons exclude changing labels, toasts and moving effects. Before the last palette pass, maximum absolute differences between region-average RGB channels were 16 / 6 / 3 / 5 for wallpaper, store, top bar and candy. Final results: **0 / 0 / 3 / 5** on a 0–255 scale, below the threshold of 24. These are rounded color averages, not whole-image pixel equality. Procedural frost, grain, original icons and system font rendering still differ in detail.

Additional captures: [1920](screenshots/reference-1920.png), [1366](screenshots/reference-1366.png), [1024](screenshots/reference-1024.png), [390](screenshots/reference-390.png), [360](screenshots/reference-360.png), [landscape](screenshots/reference-844.png), [small store](screenshots/store-360.png), [fresh](screenshots/fresh.png), [late game](screenshots/late.png), [Stats](screenshots/stats.png), [Sky](screenshots/sky.png) and [garden](screenshots/garden.png).

Corrections included fractional time at scheduled boundaries, exact star spending, a final-machine SVG render stall, dialog focus restoration, a last-tap race during takeover, the mobile header's clipped target at native 200% zoom and the glaze seam. The zoom regression now checks actual bounds rather than requiring a browser-reported intersection ratio of exactly 1.0 for a fractionally scaled button.

## Performance and deployment

The engine settles elapsed time at action and event boundaries with a 250 ms display cadence. Offline settlement is not a loop per second. Rendering caps orbiting hands at 12, belt sprites at 9 per machine and active click particles at 160. The two JS chunks total about 159 kB gzip; CSS is about 8 kB gzip. The 816,474-byte local candy PNG is the largest individual asset. No frame-rate, memory or low-end device benchmark is claimed.

[Production ZIP](../Candy-Clicker-1.0.0.zip): **895,298 bytes**. SHA-256: `1506201156b325d79f598a77591d3d5d8fcdd316077cb9c3a0b1fea111e226b5`. Extract its contents to the same directory on an HTTPS server. Use the [WordPress example](../README.md#deployment-and-wordpress). This is a static game, not a WordPress plugin installer.

| Environment | Coverage and limits |
|---|---|
| Windows Chrome and Edge | Automated production scenarios in separate browser profiles. Both browsers use Chromium. |
| Phones and tablets | Simulated viewport, rotation and touch input. No physical Android or iOS devices tested. |
| Other browsers and accessibility | Firefox, Safari and dedicated screen readers were not tested. Keyboard, modal and alternative-input checks do not certify overall accessibility. |
| WordPress and browser storage | Subdirectory iframe tested; no live WordPress deployment. Browser privacy rules, origins and quotas affect saving. Export before changing domain or clearing site data. A local clock and checksum do not prevent deliberate manipulation. |
| Online services | None configured. There is no remote account, cloud backup or third-party tracking by default. |
