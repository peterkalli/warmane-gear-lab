# Warmane Gear Lab

A browser-based WotLK 3.3.5a equipment comparison tool for level 80 characters. Combat build **simdb-5** covers ten classes and 31 damage profiles.

## Compare gear

1. Import an Armory character JSON or a single-player WoWSims export. Confirm your specialization, race, professions, gems and enchants. Armory summaries can omit enhancements. A complete simulator export with an explicit priority list supplies its own build, rotation and encounter in Auto.
2. Select **Change** on an equipment slot and enter an item ID. **Copy compatible gems & enchants** fills empty positions on replacements. It leaves existing selections in place and has an undo button. Review socket bonuses, unique gems and any extra sockets before simulating.
3. Choose Solo, Raid or ICC. ICC adds Strength of Wrynn. Target type is independent of the raid setting. Select Undead for an undead encounter. Advanced options include consumables, professions, Bloodlust, Draenei party presence, reaction time and repeatable or new random samples.
4. **Run combat comparison** compares the equipped and candidate sets. **Simulate Top Gear** tests up to 20 combinations from equipped, candidate and saved alternatives. Remove unwanted choices in Top Gear to narrow the search. Ranking by stat weights uses a separate heuristic.
5. Review the mean DPS, interval, actual character stats, set bonuses, missed attacks, ability breakdown and pet damage. A difference whose interval includes zero remains uncertain. Increase the fights per set and repeat with a new sample when upgrades are close.

## Profiles

| Class | Combat profiles |
| --- | --- |
| Death Knight | Blood DPS, Blood tank, Frost, Unholy two-handed, Unholy dual wield |
| Druid | Balance, Feral Combat, Feral Tank |
| Hunter | Beast Mastery, Marksmanship, Survival |
| Mage | Arcane, Fire, Frost, Frostfire |
| Paladin | Protection, Retribution |
| Priest | Shadow, Smite |
| Rogue | Assassination, Combat axes/swords, Combat fists/daggers, Subtlety Hemorrhage |
| Shaman | Elemental, Enhancement |
| Warlock | Affliction, Demonology, Destruction |
| Warrior | Arms, Fury, Protection |

Auto uses the equipped character when selecting a profile. Comparisons keep the chosen build fixed across both sets. Check the build when switching weapon styles. With a partial WoWSims character, Auto uses available talents, glyphs and compatible options. Selecting an explicit preset switches to that preset's build. Tank profiles measure damage while facing an attacking boss. This tool does not evaluate healing output or survivability.

## Accuracy and limitations

- The engine uses verified Poli93 item, enchant and gem definitions by ID. Manual stat overrides apply to the quick estimate only. The main database contains 8,044 items. Individual lookups can also use 12,447 additional records with item type and stat data. Coverage of a particular proc or server-specific modification requires independent validation.
- Raid mode assumes standard buffs and boss debuffs including Kings, Might, Wisdom, replenishment, armor reduction, spell hit and damage modifiers. Consumables default to off. The equipment report highlights empty sockets, missing profession data and inactive meta gems. Check the rotation diagnostics for optional actions unavailable to the build.
- The worker compares corresponding fights using identical seed ranges. Approximate 95% intervals use the sample variance of paired DPS differences. Top Gear applies a Bonferroni adjustment across comparisons with equipped gear. Those intervals do not establish that the highest mean beats every other alternative. They address sampling noise only. The models have not been calibrated against Warmane combat logs.
- The worker processes up to 500 fights at a time, reuses exact matching batches in memory and closes after 45 seconds of inactivity. The maximum is 10,000 fights per set. Identical sets can share one calculation. Pet contributions are included once in total DPS.
- The instant estimate uses simplified formulas. Its stat assumptions are independent of the combat simulation. The Hunter estimate counts the shared attack power component of WoWSims arrays once. The embedded weapon catalog corrects stale automatic weapon data while preserving manual edits.

## Validation

Run `node tests/sim-smoke.mjs` with Node 22 or newer. This runs the offline checks and downloads verified assets for a demo Priest and 31 real-engine comparisons using class-specific loadouts. Tests check signature casts, full stat changes, set bonuses, tank damage taken, pet contributions, inactive metas, enchant aliases, invalid gear and agreement between the damage breakdown and totals. The smoke test uses short runs to check behavior. Use `SIM_FIGHTS=100 node tests/sim-smoke.mjs` for a longer pass. Set `SIM_FIXTURES` to a directory with the matching lib.wasm, db.json and leftover_db.json to use local copies. Hash verification remains enabled.

### Example Hunter comparison

Run `SIM_NECKS=1 SIM_FIGHTS=1000 node tests/sim-smoke.mjs` to reproduce this example. The fixtures are Orc Hunters facing a level 83 undead target for 180 seconds, with ICC 30%, raid buffs, Bloodlust, consumables and seed 20261207. Only the neck changes from Wodin's Lucky Necklace (50452) to heroic Sindragosa's Cruel Claw (50633). Each pair keeps its gem. These loadouts illustrate why a result for one build need not hold for another.

| Profile | Gem ID | Equipped DPS | Candidate DPS | Mean change | Approx. 95% interval in DPS |
| --- | ---: | ---: | ---: | ---: | ---: |
| Marksmanship | 40117 | 19588.64 | 19717.84 | +129.20 | +85.64 to +172.75 |
| Survival | 40112 | 18237.65 | 18272.73 | +35.08 | −5.21 to +75.37 |
| Beast Mastery | 40112 | 16701.30 | 16817.53 | +116.23 | +82.40 to +150.07 |

## Deployment and sources

Serve the repository root over HTTPS or localhost. GitHub Pages can serve the root of main. The offline shell and saved characters use browser storage. Initial combat use needs network access to the pinned engine and data. Armory sync and fallback tooltip lookups depend on cross-origin permissions. The portable HTML export supports the local estimate and library. Combat simulation requires the additional scripts and worker.

Adapted from [Poli93/wotlk](https://github.com/Poli93/wotlk/tree/563e4a08cb15729f1fdcbcf68e6d68224553bfef) and [the pinned engine and databases](https://github.com/Poli93/poli93.github.io/tree/a0d6d66aea7e7110b4a8c291b6da336808765a6c/wotlk). See [WoWSims license](licenses/WOWSIMS-LICENSE.txt) and [Go license](licenses/GO-LICENSE.txt). The profiles use upstream talent strings and priority lists with original Wrath glyph substitutions for Feral, Retribution and Warrior. Subtlety uses a custom Hemorrhage priority. The test loadouts record their upstream paths under ui/ and use equivalent Horde items where applicable. Beast Mastery shares the Survival fixture, Frost uses Frostfire gear, Smite uses Shadow gear and Combat CQC uses dagger gear.
