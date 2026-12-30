# Candy Clicker implementation map

For startup, controls, packaging and WordPress, see [README](README.md). For economy choices, the discovery exception and what survives a reset, see [simulation rules](docs/rules.md).

## Where changes belong

| File | Responsibility |
|---|---|
| [state](src/state.ts) | Game schema, zero-state factory, 120-digit decimal helpers, ledgers, named random streams, settings and bilingual formatting. |
| [engine](src/engine.ts) | Quotes, refunds, acquisition, exact elapsed time, rate breakdown, read-only derived snapshot, offline policy and triangular prestige. |
| [commands](src/commands.ts) | Typed actions, navigation allowlist and transactional reset: validate a candidate, then replace only after backup succeeds. |
| [catalog](src/catalog.ts) | Resolve the three input tables into effects, costs, localized descriptions and achievement predicates. Keep IDs stable. |
| [events](src/events.ts) | Drop and sour mechanics, calendar, dragon, news, task periods, order inventory and routes. |
| [activities](src/activities.ts) | Crystals, garden, exchange, spirits, spellcasting, timing boundaries and validators. |
| [save](src/save.ts) | Versioned transfer, schema checks, rollback copies, local storage and writer election. [Sync](src/sync.ts) is optional and has no live endpoint. |
| [main](src/main.tsx) | Settle elapsed time before interactions, update React, arbitrate writer access, handle the visibility lifecycle, navigation, dialogs and notifications. |
| [art](src/art.tsx) | Local sprite, illustrated icons, grain, frost, original one-shot effects and pooled click particles. |

## Invariants

- Keep producer indexes in supplied order. Never repurpose a shipped string ID. A schema change needs a decoder migration and old-save regression.
- Earned, banked, spent, returned and diverted values are separate. Record paid units individually for refunds. Recompute rates from definitions; do not feed a derived multiplier back into the base.
- Advance through scheduled boundaries, not through individual offline seconds. Preserve gameplay RNG streams; art randomness must not consume them.
- Local mutations pass through writer checks. Use a candidate state for replacement and reset. Never replace someone's profile to run tests.
- Regenerate [upgrades](docs/upgrades.md) and [achievements](docs/achievements.md) from the audit, not by hand. Run `npm run verify` after changes. The browser route fixture in [e2e](e2e/browser.ts) is not a production endpoint.
