# Candy Clicker — Phase 2 release

**30 December 2026 • Windows • Node 24.22.1 • npm 11.19.1**  
[Updated static ZIP](../../Candy-Clicker-Phase-2.zip) · [Preview](http://127.0.0.1:5173/) · [WordPress instructions](../../README.md#deployment-and-wordpress)

## Changes

- The default is **Albert Sans** (upright, variable weights 400–800), served from the game origin with `font-display: swap`. The main Latin subset is preloaded; the extended one loads for additional characters. The same family is used for form fields, SVG tier labels, Canvas rewards, dialogs, notifications and dynamic content. Tabular numerals are requested on changing values. The system Arial alternative still honors the saved setting.
- Removed the previous Georgia/Times New Roman/serif defaults, Canvas and event-specific Georgia, hardcoded close-button face and forced monospace transfer styling. No legacy font downloads or font assets existed to delete.
- Converted the previous H1–H4, paragraph, section, header, main, aside, navigation and preformatted content wrappers to classed divs. There were no game H5, H6, article or footer elements to replace. Kept ARIA heading levels and landmarks, native buttons, input labels, details, tables, lists, dialog semantics and inline text where needed. The standalone HTML has one title. No host document access is needed.
- Fourteen site-controlled confirmation prompts now use localized modal dialogs so the text can inherit the font. Escape cancels and restores focus. Operating-system/browser chrome such as the file picker and the opt-in leave-page warning remains native.
- Kept the original game engine, data tables, sprite, numeric formatting, prices, reward rules, progression, save format and storage keys. The responsive price text now fits the space left by the icon and owned count, including when compact numbers are turned off.

## Verification

| Check | Result |
|---|---|
| `npm.cmd run verify` | Exit 0. ESLint, strict TypeScript, Vite production build and 53/53 Vitest tests passed. |
| Chrome | 28/28 Playwright scenarios passed (2.4 min). |
| Edge | 28/28 Playwright scenarios passed on the same build (2.9 min), using `PW_CHANNEL=msedge`. |
| DOM | Zero H1–H6, p, article, section, header or footer elements found in the tested game. Source JSX audit also found none, including hidden branches, and no divs nested directly or indirectly in buttons, labels or inline wrappers. |
| Fonts and embedding | Live Vite and built subdirectory iframe: computed Albert Sans, both local faces loaded. The production test checked weights 400, 500, 600, 700, 800, Canvas drawing, no failed/external requests in that scenario, and the host heading, style, metadata and title. Delayed WOFF2 delivery left the measured toolbar, candy, store, quantity controls and top bar in place. |
| Dynamic UI | English and Spanish menu paths, producer details, four activities, records, paginated 717 upgrades and 639 awards per language. Tested keyboard and pointer/touch interactions, dialogs, canceling the final wipe prompt, selling, prestige, transfers, save/reload, storage errors, ownership handoff, sleep and wake in isolated browser contexts. |
| Responsive | All nine sizes passed. Checked 18-digit balances, Spanish labels and noncompact prices on all 20 producers. Measured 16 matched captures with no page-width overflow and unchanged candy, store and utility bar bounds. |
| Package | All nine archive entries matched the build by SHA-256. Original candy PNG unchanged. 955,352 bytes; SHA-256 `95f8e09313a8a76d52f68ae8d7e4de3f0094ef5e9c26247b93502be8035a541e`. |

The original release ZIP remains separate. No WordPress plugin build script was present. This ZIP contains the **static game**, not a plugin. Upload its extracted contents and embed via iframe. No publishing or remote changes were made. A local simulated host was used, not a live WordPress/Elementor installation. Phone and tablet tests used browser emulation; physical devices, Firefox, Safari and screen reader software were not tested.

## Before and after

| Viewport | Original | Albert Sans |
|---|---|---|
| 1920 × 1080 | [game](before/1920.png) | [game](after/1920.png) |
| 1813 × 868 | [game](before/1813.png) · [options](before/1813-options.png) | [game](after/1813.png) · [options](after/1813-options.png) |
| 1440 × 900 | [game](before/1440.png) | [game](after/1440.png) |
| 1366 × 768 | [game](before/1366.png) | [game](after/1366.png) |
| 1024 × 768 | [game](before/1024.png) · [options](before/1024-options.png) | [game](after/1024.png) · [options](after/1024-options.png) |
| 768 × 1024 | [game](before/768.png) · [store](before/768-store.png) | [game](after/768.png) · [store](after/768-store.png) |
| 390 × 844 | [game](before/390.png) · [store](before/390-store.png) · [options](before/390-options.png) | [game](after/390.png) · [store](after/390-store.png) · [options](after/390-options.png) |
| 375 × 812 | [game](before/375.png) · [store](before/375-store.png) | [game](after/375.png) · [store](after/375-store.png) |
| 360 × 800 | [game](before/360.png) · [store](before/360-store.png) | [game](after/360.png) · [store](after/360-store.png) |

[Baseline measurements](before/layout.json) · [Final measurements](after/layout.json) · [Late game](../screenshots/late.png) · [Garden](../screenshots/garden.png) · [Stats](../screenshots/stats.png) · [Sky map](../screenshots/sky.png)

## File list

- Entry and components: [index.html](../../index.html), [main.tsx](../../src/main.tsx), [art.tsx](../../src/art.tsx), [Store.tsx](../../src/Store.tsx), [Menus.tsx](../../src/Menus.tsx), [Stats.tsx](../../src/Stats.tsx), [Options.tsx](../../src/Options.tsx), [ActivitiesView.tsx](../../src/ActivitiesView.tsx), [EventsView.tsx](../../src/EventsView.tsx).
- Styles and confirmation implementation: [style.css](../../src/style.css), [typography.css](../../src/typography.css), [menus.css](../../src/menus.css), [stats.css](../../src/stats.css), [events.css](../../src/events.css), [activities.css](../../src/activities.css), [confirmation.ts](../../src/confirmation.ts), [confirmation.css](../../src/confirmation.css).
- Official [Google Fonts Albert Sans](https://fonts.google.com/specimen/Albert+Sans) files: [albert-sans-latin.woff2](../../public/assets/albert-sans-latin.woff2), [albert-sans-latin-ext.woff2](../../public/assets/albert-sans-latin-ext.woff2), [albert-sans-OFL.txt](../../public/assets/albert-sans-OFL.txt); [THIRD-PARTY-NOTICES.txt](../../public/THIRD-PARTY-NOTICES.txt).
- Verification: [access.spec.ts](../../e2e/access.spec.ts), [activities.spec.ts](../../e2e/activities.spec.ts), [play.spec.ts](../../e2e/play.spec.ts), [transfer.spec.ts](../../e2e/transfer.spec.ts), [typography.spec.ts](../../e2e/typography.spec.ts).
- Documentation and generated outputs: [README.md](../../README.md), [PROGRESS.md](../../PROGRESS.md), this report, [comparison captures](./), [regression captures](../screenshots/), [production files](../../dist/) and the new ZIP. The audit regenerates [award](../achievements.md) and [upgrade](../upgrades.md) references from the existing game data.
