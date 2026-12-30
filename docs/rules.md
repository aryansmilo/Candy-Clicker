# Simulation and reset contract

All 20 producer IDs are fixed in the supplied order. Changing that order would require a migration. The engine uses 120 significant digits for decimal calculations, decimal strings on disk and BigInt comparisons for triangular prestige. Only earned candy increases produced, never purchases, resale, returned principal or imported balance changes. Current prices are calculated from paid stock, not free stock. A bulk purchase rounds the geometric sum once and records marginal differences between cumulative ceilings. Each return takes the smaller of a quarter of the undiscounted next price rounded down and one quarter of that marginal payment rounded to nearest, minimum 1. A 10,000 paid-unit guard per type bounds pathological inputs.

## Balance and display decisions

- Machine seeds match producers.json. The master has one conflicting discovery rule: half of 100 would reveal the Puller at 50, but the mandatory screenshot requires it hidden at 55 produced. Only that reveal moves to 60. Other thresholds are unchanged. Normal saves start without toasts or fabricated progress.
- Raw output sums each base yield × owned × local perks (including bundles, apprentices and partner counts) × (1 + level/100), then applies shop perks, glaze companions, prestige, garden, aroma, dragon, album, morale and selected modes once each. The prestige factor is 1 + min(level, 1000)/100. Every active apprentice contributes one morale point, capped at 20%. Temporary rate effects multiply separately. Each puff diverts 2% into escrow. Credit on release is stored value plus 10%, or plus 100% for a pearl. Truce returns principal only.
- Clicks use (1 + flat) × hand multiplier + raw × hand fraction, then tap auras, blends and timed bonuses. Repeating the same buff extends its deadline up to three base durations. Random streams persist separately from visual randomness.
- Prices are frozen catalog values, not live rates. Machine tier pricing uses the higher of the threshold yield × 100 seconds and the marginal threshold cost × 6 (× 3 for related families), except Twin Twist. Family curves and prerequisites are listed in [the catalog](upgrades.md). Glaze gives 4 percentage points per regular award, 25 awards per visual flavor. Shadows never add glaze.
- Active settlement uses a 250 ms display cadence plus exact command boundaries and scheduled splits, including fractional remainders. Inactive production uses stable raw rate, never temporary multipliers. Each of 10 away perks adds 5 percentage points to the early rate, 0.5 to the tail, one early hour and one cap day starting at seven days. Crystal age has separate 20/23/24 h thresholds. Offline markets and crops freeze; resource clocks, crystal cycles, loan deadlines and buff expiry still advance. Lifetime trio minutes require active play.
- Orders use three ingredients. Ribbon Press supplies all three every 30 active seconds; each relevant terrace, puller or quarry adds 10% speed up to 5×. Mixing spends one set; tickets spend their own quantity plus 1,000 candies per set. Three deliveries complete a route. Each distinct postcard gives +1% outside Fresh Batch. Tasks use local dates, Monday weeks, no streak debt.

## Reset matrix

The same reset is used for a prestige claim, entering Fresh Batch, and leaving it. Before confirming, make a portable backup if possible. A failed recovery write cancels the reset.

| State | Normal prestige | Fresh Batch entry / exit |
|---|---|---|
| Earned totals, awards/dates, records, manual/special counts, active time, stream positions | Keep lifetime, clear run | Same |
| Bank, purchases, paid units, free units, unlock violations, temporary benefits, research, drops, puffs and escrow | Clear; apply starter gifts | Clear; no gifts until exit |
| Stars and highest claimed level | Gain difference at 10¹² × n(n+1)/2; must earn at least one | Neither claimed nor spent |
| Sky perks, glaze, levels, recipes pinned from collection | Retain and apply; no duplicates | Suspend power, restore on exit |
| Unpinned perks, market holdings, office, brokers, live crops, swaps, sockets, magic, ingredient inventory, tickets | Clear; both phases of loans end without extra credit | Same |
| Crystals, variant, fractional age, refill deadline, seed book and trades, discovered spirits/trios, learned recipes, route progress and postcards | Keep | Keep; no inherited crystal or activity power during challenge |
| Dragon training, auras | Clear | Clear |
| Treats, pet cooldown, gift maker, headline progress, event collections within activation, claim keys and mission records | Keep; calendar recomputed | Manual season override suspended, gift maker bonus and mission claims disabled |
| Name, settings, portrait, colors, glaze choices, discoveries, medal history and backup reminders | Keep | Keep |

First clean play and Fresh Batch qualify for challenge flags. External task rewards, loans, crystal spending or gifted spells invalidate clean play. Selling does not undo a violation. A confirmed wipe instead creates a completely new shop. The [core](../tests/engine.test.ts), [catalog](../tests/catalog.test.ts), [activity](../tests/activities.test.ts) and [event](../tests/events.test.ts) tests exercise these policies.
