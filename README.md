# Warmane Gear Lab — Web Preview

Mobile-friendly static PWA for Warmane WotLK 3.3.5a. Based on v1.8.7e.

## Deployment
Settings > Pages > Deploy from a branch > main / (root) > Save.

## Limitations
Analytic DPS estimates, not a full combat simulator. Armory sync and unknown item lookup depend on external network/CORS access. JSON import and local character storage are supported. Offline app shell is cached after successful online loading. Mobile browser installation and live deployment remain unverified.

## Combat Simulation Beta

The web preview includes an opt-in browser worker that loads a pinned Poli93/WoWSims 3.3.5a WebAssembly build (about 23 MB), verifies its Git blob hash and submits two independent `raidSimJson` requests using identical encounter settings, talents, rotations and random seed. The worker executes Equipped then Candidate gear, avoiding simultaneous WASM instances on mobile. Results are displayed separately from the analytic estimates. Built-in presets cover all ten classes (25 supported combat specializations); they use upstream talent/glyph/APL presets and no raid buffs or consumables. Unsupported specializations require a full matching single-player Poli93 settings export containing an explicit APL. This integration is experimental: actual browser execution and parity with Warmane combat logs are not yet verified. First run requires an external engine download; fully offline combat simulation is not guaranteed. Source and licenses: https://github.com/Poli93/wotlk and https://github.com/Poli93/poli93.github.io/tree/a0d6d66aea7e7110b4a8c291b6da336808765a6c/wotlk ; see `licenses/`.

### Combat database fix

The worker loads the pinned upstream `db.json` and, only for unresolved IDs, `leftover_db.json`, verifies their Git blob hashes and attaches the selected item, gem and enchant definitions to each `Player.database` request. Unknown IDs block the comparison with an explicit error rather than silently dropping gear. The database-selection regression was checked against the actual upstream data (including item 50661 and all 17 demo equipment IDs); browser/WASM end-to-end execution and Warmane combat parity are still unverified. First use needs network access to the pinned databases.

### Simulator build simdb-2

Versioned script and worker URLs, a worker build handshake, visible build identifier, and network-first application code caching prevent obsolete simulation code from being silently reused. Offline fallback requires a matching cached asset. No character storage is cleared.

### Simulator build simdb-3

Added 21 upstream combat presets (25 total) and reset/filter preset selection on character/spec change. Upstream talent strings, glyphs, options and APLs are sourced from the pinned source revision. Tank damage is not a survivability score. Unsupported specs require matching exported settings; healing throughput is outside this DPS comparison. New presets have not all been executed against WASM yet.

### Gear stats build gearstats-1

1581 weapon/relic/shield records from the pinned Poli93 WotLK database are embedded in the app. For recognized weapon IDs, the authoritative static fields replace stale automatic Armory/tooltip/cache data during rendering, library seeding and metadata merges. Actual gems, enchants, slots and explicit manual or already-enhanced overrides are preserved. The stat comparison shows gear stats, not total character AP with talent/buff conversions. Regression: Shadow's Edge (49888), Cryptmaker (49919/50603) have zero direct AP; normal Cryptmaker has 16 less Strength, heroic the same Strength, before enhancements. Full browser execution and Warmane-specific custom stats are not verified.
