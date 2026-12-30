# Candy Clicker • release checklist

The existing game was resumed in place. The original input files and reference images remain unchanged. Preview: http://127.0.0.1:5173/ via the **Candy Clicker preview** task. See the [implementation map](contract.md).

- [x] **Inputs and tools.** Read the [master](Candy-Clicker-Codex-Prompt.md), inspect [desktop art](reference/desktop.png) and [sprite](reference/candy.png), resolve the producer, upgrade and achievement tables. Node 24.22.1, npm 11.19.1, lockfile and strict TypeScript.
- [x] **1 — Playable loop.** Responsive shell, original sprite, tap feedback, Cursor, Twin Twist, first awards, early shop, save and reload. [Starter test](tests/engine.test.ts) exercises the exact 15 / 40 seconds / 36 sequence. [Visual fixture](e2e/play.spec.ts) checks proportions, static colors and sparse center.
- [x] **2 — Economy and persistence.** Decimal ledgers, batch quotes, refunds, 20 machine types, upgrades, strips, Stats, Options, writer lock, backups, recovery and migrations. [Transfer scenarios](e2e/transfer.spec.ts) and [access checks](e2e/access.spec.ts) cover blocked storage, bad transfers, last-tap handoff and fallback ownership.
- [x] **3 — Events and goals.** Research, bursts, sour escrow, companions, dragon, headlines, five festivals, modes, daily and weekly tasks, recipes and 12 delivery routes. [Event tests](tests/events.test.ts).
- [x] **4 — Long-term play.** Crystals, four playable activities, legacy map, five pins, Fresh Batch, challenges, catch-up, English and Spanish. [Activity tests](tests/activities.test.ts), [browser flows](e2e/activities.spec.ts) and [catalog audit](tests/catalog.test.ts) cover the resolved 717 upgrades and 639 awards.
- [x] **5a — Corrections.** Resolved fractional timing losses, a nested SVG late-game render stall, dialog focus, prestige precision and last-tap transfer. Adjusted frost, rays, glaze edge, stripes and type against the reference. Native Chrome 200% zoom exposed a clipped header target; the corrected 44px target now begins at y=0.
- [x] **5b — Release.** Lint, strict TypeScript and Vite passed. 53/53 simulation and audit tests, 20/20 Chrome scenarios and 20/20 Edge scenarios passed. All six [ZIP](Candy-Clicker-1.0.0.zip) entries match the tested build. [Results and limitations](docs/verification.md) · [WordPress and hosting](README.md#deployment-and-wordpress).

The only design exception to the general reveal rule is documented in [rules](docs/rules.md): the Puller stays disguised at 55 produced to match the required release fixture.

## Phase 2 — 30 December 2026

- [x] Captured 16 before/after pairs across nine viewport sizes. Verified unchanged candy, store and utility bar coordinates and no horizontal page overflow.
- [x] Self-hosted variable Albert Sans (Latin and Latin Extended), retained the alternative setting, applied scoped typography to DOM, Canvas and SVG, and converted block markup while preserving accessible roles.
- [x] Verified zero HTML headings and zero prohibited block tags in the game, iframe isolation, both languages, long prices, confirmation safety and slow font loading.
- [x] ESLint, strict TypeScript, Vite and 53 unit/catalog tests passed; 28/28 browser scenarios passed in Chrome and 28/28 in Edge. All nine [release ZIP](Candy-Clicker-Phase-2.zip) entries verified. [File list and screenshot comparisons](docs/phase-2/README.md).
