# Warmane Gear Lab — Web Preview

Mobile-friendly static PWA for Warmane WotLK 3.3.5a. Based on v1.8.7e.

## Deployment
Settings > Pages > Deploy from a branch > main / (root) > Save.

## Limitations
Analytic DPS estimates, not a full combat simulator. Armory sync and unknown item lookup depend on external network/CORS access. JSON import and local character storage are supported. Offline app shell is cached after successful online loading. Mobile browser installation and live deployment remain unverified.

## Combat Simulation Beta (simdb-4)

1. Import a level 80 character. Check the detected specialization, race, gems, enchants and professions. Armory exports may omit enhancements. **Load verified WotLK database** imports 8,044 pinned item records and the associated gems and enchants for the local library.
2. Select Solo, Raid or ICC. Raid assumes Kings, Might, Wisdom, replenishment, Bloodlust, standard raid stat and haste buffs, armor reduction, hit and damage debuffs. ICC additionally enables the engine's Strength of Wrynn. Built-in profiles use upstream talents, glyphs and APLs without consumables. Import full matching Poli93 simulator settings separately for your own APL, talents and buffs.
3. Choose **Run combat comparison** for two sets or **Simulate Top Gear** to evaluate up to 20 combinations from equipped, candidate and saved options. Remove alternatives under Top Gear to narrow the search. The separate stat-weight optimizer is a heuristic.
4. Review the mean DPS and approximate 95% interval against equipped gear. The interval uses the sample variance of paired per-fight differences with identical starting seeds. An interval crossing zero leaves the direction uncertain. Multiple comparisons and model errors are outside this interval. Recheck a shortlisted set over more fights. Runs are reproducible at the same iteration count.

The browser worker runs one set at a time with the pinned Poli93/WoWSims 3.3.5a engine and database. First use needs network access. The engine resolves IDs independently of manual stat edits. Database presence alone cannot establish that every item proc works on Warmane. Healer throughput and survivability are outside the comparison. No Warmane combat log calibration or parity with other tools is claimed.

Run `node tests/comparison.mjs`, `node tests/weapon-stats.mjs` and `node tests/sim-smoke.mjs`. The last test downloads and verifies the engine and database, then executes the demo priest and all 25 built-in profiles with synthetic gear. Chromium checks covered solo, raid and ICC comparisons, applying a ranked set, database loading and numeric WoWSims Hunter imports using local copies of pinned assets.

Sources and licenses are at https://github.com/Poli93/wotlk and https://github.com/Poli93/poli93.github.io/tree/a0d6d66aea7e7110b4a8c291b6da336808765a6c/wotlk and in `licenses/`.

### Combat database fix

The worker loads the pinned upstream `db.json` and, only for unresolved IDs, `leftover_db.json`, verifies their Git blob hashes and attaches the selected item, gem and enchant definitions to each `Player.database` request. Unknown IDs block the comparison with an explicit error rather than silently dropping gear. The database-selection regression was checked against the actual upstream data (including item 50661 and all 17 demo equipment IDs); Warmane combat parity is still unverified. First use needs network access to the pinned databases.

### Simulator build simdb-2

Versioned script and worker URLs, a worker build handshake, visible build identifier, and network-first application code caching prevent obsolete simulation code from being silently reused. Offline fallback requires a matching cached asset. No character storage is cleared.

### Simulator build simdb-3

Added 21 upstream combat presets (25 total) and reset/filter preset selection on character/spec change. Upstream talent strings, glyphs, options and APLs are sourced from the pinned source revision. Tank damage is not a survivability score. Unsupported specs require matching exported settings; healing throughput is outside this DPS comparison.

### Gear stats build gearstats-1

1581 weapon/relic/shield records from the pinned Poli93 WotLK database are embedded in the app. For recognized weapon IDs, the authoritative static fields replace stale automatic Armory/tooltip/cache data during rendering, library seeding and metadata merges. Actual gems, enchants, slots and explicit manual or already-enhanced overrides are preserved. The stat comparison shows gear stats, not total character AP with talent/buff conversions. Regression: Shadow's Edge (49888), Cryptmaker (49919/50603) have zero direct AP; normal Cryptmaker has 16 less Strength, heroic the same Strength, before enhancements. Warmane-specific custom stats are not verified.
