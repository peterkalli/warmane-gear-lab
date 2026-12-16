# Warmane Gear Lab

A browser-based WotLK 3.3.5a equipment comparison tool for level 80 characters. Combat build **simdb-8** covers ten classes and 31 damage profiles.

## Check your raid DPS

1. Equip the set you want to test in game and import the character. Warmane can list two talent groups alongside one set of equipment. Switching specialization in Gear Lab keeps the imported items. For Fury, check both hands before using the result.
2. Keep **Simulation profile → Auto**. Verify the build, talent totals and glyph source shown above **Run combat comparison**. When the Armory lists Protection and a damage specialization without marking the active one, Auto uses the equipped shield to choose Protection for Warriors and Paladins. A Warrior with a shield and no talent data gets a clearly marked assumption. An explicit specialization or WoWSims allocation takes precedence over this inference.
3. For a single ICC boss, click **Use ICC 30% + Bloodlust**. This switches on raid buffs, boss debuffs, Strength of Wrynn and Bloodlust. It keeps the selected target type, duration, party options and consumables. Check these against the encounter. Solo has no external raid buffs. Full simulator exports keep their own encounter settings.
4. Choose **Run combat comparison**. The report shows the mean DPS for the selected conditions. A tank faces the boss and receives melee attacks. A Fury Warrior with a shield loses off-hand attacks and receives no rage from boss melee in this setup. Use the weapon warnings when interpreting DPS, Top Gear and gem recommendations.

## Import socketed gems

Select **Load demo character → Recommended gems** to try the planner with a Priest wearing 17 items, 18 gems and 9 enchants.

- **On GitHub Pages**, enter the name and realm, select **Open Armory page ↗** and save the character summary as HTML with Ctrl+S. Choose the saved HTML file under **Import character** or paste the page source. The importer reads the equipment links as text and skips scripts, the shirt and the tabard. For the actual talent ranks and glyphs, also use **Open talents ↗** and save that page as HTML. Select both files together in either order, or import the talents page later to keep your current equipment changes.
- **For direct sync**, run `node server.mjs` with Node 22 or newer and open [the local app](http://127.0.0.1:3000/). Enter the name and realm and select **Sync Armory**. The optional server reads the public Warmane summary and requests the talent groups for level 80 characters without account credentials. If the talents page is unavailable, you can still use the equipment. It listens on the loopback interface by default and needs no package installation.
- **For a single item**, select **Change** and paste a Wrath item link or a URL containing its gems. For example, `item=50661&ench=3820&gems=3627:3531:0` contains enchant 3820, Insightful Earthsiege Diamond (41401) and Quick King's Amber (40128). Armory and in-game links use enchantment IDs for gems. The importer converts them to gem item IDs and preserves empty positions between gems.
- **For JSON**, import a WoWSims character or Armory summary. Explicit gem and enchant fields take priority over a link. The Armory JSON API often omits enhancements. A bare item ID cannot identify a character's gems. Check the equipped count and any empty or unreported sockets before comparing DPS.

## Plan and check gems

1. Select **Recommended gems** or the **Gems** tab. The planner starts with Candidate, which initially matches Equipped. Confirm the specialization and professions under **Combat simulation**. Use **All sockets** to reconsider the whole set or **Empty sockets only** to keep every installed gem in place.
2. Keep **Selected specialization** or select **My stat weights** to use your weights and caps from Settings. Review each proposed replacement, the quantities to buy, the active meta and the number of earned socket bonuses. Expand **Unchanged sockets** for the full list.
3. Use **Check DPS before applying** to simulate the current Candidate and the proposed set under the same conditions. The result gives the mean DPS difference and its approximate 95% interval. A higher stat score can still lose DPS. Check for a clear gain before buying gems.
4. **Apply gems to Candidate** leaves Equipped intact. **Undo gem changes** restores the previous Candidate until you change it again. The new Candidate is available to Top Gear and the equipment export.

The planner searches across the set, weighing a matching socket bonus against stronger off-color gems. It checks meta activation, one Nightmare Tear and up to three Dragon's Eyes for Jewelcrafting (350 when skill is known). It uses extra sockets already reported on a belt, wrists or gloves. Record an empty belt buckle or Blacksmithing socket in the item's **Gems** editor. Wrist and glove sockets require Blacksmithing 400. Unknown gems and missing socket layouts need review before planning.

The search considers 95 Wrath cuts and installed gems. It keeps a limited number of promising combinations, so it can miss the absolute best setup. The 27 DPS profiles use reference stat weights measured in ICC simulations and adjust rating caps for the selected build and buffs. Equivalence points (EP) are relative stat scores. The estimate uses separate measurements for crit below and above the reference gear's rating, and for hit near the dual-wield auto-attack cap. Tank and healer priorities are illustrative. Combat checks measure damage only.

## Compare gear

1. Import an Armory character page, character JSON or a single-player WoWSims export. Confirm your specialization, race, professions, gems and enchants. A complete simulator export with an explicit priority list supplies its own build, rotation and encounter in Auto.
2. Select **Change** on an equipment slot and enter an item ID. **Copy compatible gems & enchants** fills empty positions on replacements, matches socket colors where possible and saves each new variant in Top Gear. It preserves existing choices and counts gems already present. **Undo copy** restores the candidate and removes only the variants added by that copy.
3. Choose Solo, Raid or ICC. ICC adds Strength of Wrynn. Target type is independent of the raid setting. Select Undead for an undead encounter. Advanced options include consumables, professions, Bloodlust, Draenei party presence, reaction time and repeatable or new random samples.
4. **Run combat comparison** compares Equipped and Candidate. Review the mean DPS, the interval for the difference, character stats, set bonuses, missed attacks and damage by ability and pet.

## Top Gear

1. **Choose alternatives** opens a checklist grouped by slot. Uncheck choices to keep them saved for later. The same item with different gems, socket positions or enchants counts as a separate choice. Equipped always stays in the comparison.
2. **Simulate selected sets** tests up to 20 combinations including Equipped. The displayed count estimates the search size before validation. Unusable alternatives are listed with reasons. An invalid baseline or an engine failure stops the comparison. **Rank by stat weights** provides a separate quick estimate for items with known stats.
3. Check how many other sets are too close to the highest mean to call. Use **Reference set** and **Inspect set** to compare any pair without rerunning the fights. Each bar shows a DPS difference and its interval relative to the selected reference. The vertical line marks zero. **Apply** copies a set to Candidate and leaves Equipped unchanged.
4. For a close decision, select **Recheck this pair** to run 1,000 to 10,000 fresh fights per set under the original conditions. The recheck reports the two means, difference, interval and seed separately. It leaves the original ranking in place. Choose a sample size before rechecking. Repeating tests until one shows a gain increases the risk of a false positive.
5. To reproduce a sample, select **Random seeds → Use a specific seed** in the advanced settings. Enter the reported seed and keep the fight count, build and encounter unchanged. Use the same sets to reproduce the interval adjustment.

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

Auto matches saved Armory pages by character, realm, class, race and level. It checks all three talent trees against the Wrath layout and summary totals. When it can identify a single matching build, it uses those ranks and converts the Armory glyph spell IDs to WoWSims glyph item IDs. The summary alone supplies only talent totals. The setup line identifies any preset talents or glyphs. Armory profiles use the preset rotation.

Auto uses the equipped character when selecting a profile. Comparisons keep the chosen build fixed across both sets. Check the build when switching weapon styles. With a partial WoWSims character, Auto uses available talents, glyphs and compatible options. Selecting an explicit preset switches to that preset's build. Tank profiles measure damage while facing an attacking boss. This tool does not evaluate healing output or survivability.

## Accuracy and limitations

- The engine uses verified Poli93 item, enchant and gem definitions by ID. Manual stat overrides apply to the quick estimate only. The main database contains 8,044 items. Individual lookups can also use 12,447 additional records with item type and stat data. Coverage of a particular proc or server-specific modification requires independent validation.
- Raid mode assumes standard buffs and boss debuffs including Kings, Might, Wisdom, replenishment, armor reduction, spell hit and damage modifiers. Raid and ICC include improved Devotion Aura and Stoneskin Totem. Their armor contributes to attack power for builds with Armored to the Teeth. Solo removes assumed external Focus Magic, bleeds and party crits. Shaman presets allow a personal Bloodlust in Solo. Turning Bloodlust off also disables the preset's own cast. Full settings exports keep their own rotation and buffs. Consumables default to off.
- Gear checks use class, faction, talent, slot, socket, unique item and profession requirements from the pinned data. Unknown items and gems cannot contribute invented stats. The report flags empty sockets, missing profession data and inactive meta gems. Check the rotation diagnostics for optional actions unavailable to the build.
- Each set uses the same seed ranges. Approximate 95% intervals use paired per-fight DPS differences and Student's t distribution. Top Gear applies a Bonferroni correction across every pair of valid sets (up to 190 pairs for 20 sets), so you can change the reference after viewing the results. A clear leader must beat every other tested set. An interval crossing zero leaves the direction uncertain. A recheck uses a separate sample and a single pair.
- The intervals measure simulation sampling noise only. The models have not been calibrated against Warmane combat logs. Results depend on the talents, rotation, encounter, gear data and server mechanics.
- The worker processes up to 500 fights at a time, reuses exact matching batches in memory and closes after 45 seconds of inactivity. The maximum is 10,000 fights per set. Identical sets can share one calculation. Pet contributions are included once in total DPS.
- The instant estimate uses simplified formulas. Its stat assumptions are independent of the combat simulation. The Hunter estimate counts the shared attack power component of WoWSims arrays once. The embedded weapon catalog corrects stale automatic weapon data while preserving manual edits.

## Validation

Run `node tests/gems.mjs` for offline import, server and planner checks. The full suite also verifies the built-in cuts against the pinned database, passes an HTML character file through the importer and simulates a proposed gem set for every combat profile.

Run `node tests/sim-smoke.mjs` with Node 22 or newer. This runs offline checks and downloads verified assets for a demo Priest, a three-way Top Gear ranking and 31 real-engine comparisons using class-specific loadouts. Tests cover Armory dual specs and glyphs, shield detection, manual Fury selection, the ICC shortcut, paired intervals, batch boundaries, buff toggles, signature casts, stat changes, set bonuses, tank damage taken, pet contributions, inactive metas, enchant aliases, invalid gear and agreement between the damage breakdown and totals. Use `SIM_FIGHTS=100 node tests/sim-smoke.mjs` for a longer pass. Set `SIM_FIXTURES` to a directory with the matching lib.wasm, db.json and leftover_db.json to use local copies. Hash verification remains enabled.

To reproduce the gem weights for Marksmanship, run `SIM_GEM_WEIGHTS='^hunter:mm$' node tests/sim-smoke.mjs`. Set `SIM_GEM_WEIGHTS='.'` to print all DPS profiles. The reference runs vary one stat at a time on the test loadouts with 1,000 fights per point, seed 20261207, 120 seconds, ICC 30%, an undead target, Bloodlust and potions. The weights use 1 EP per point of attack power or spell power.

### Example Hunter comparison

Run `SIM_NECKS=1 SIM_FIGHTS=1000 node tests/sim-smoke.mjs` to reproduce this example. The fixtures are Orc Hunters facing a level 83 undead target for 180 seconds, with ICC 30%, raid buffs, Bloodlust, consumables and seed 20261207. Only the neck changes from Wodin's Lucky Necklace (50452) to heroic Sindragosa's Cruel Claw (50633). Each pair keeps its gem. These loadouts illustrate why a result for one build need not hold for another.

| Profile | Gem ID | Equipped DPS | Candidate DPS | Mean change | Approx. 95% interval in DPS |
| --- | ---: | ---: | ---: | ---: | ---: |
| Marksmanship | 40117 | 19588.64 | 19717.84 | +129.20 | +85.59 to +172.81 |
| Survival | 40112 | 18237.65 | 18272.73 | +35.08 | −5.26 to +75.42 |
| Beast Mastery | 40112 | 16701.30 | 16817.53 | +116.23 | +82.36 to +150.11 |

With the same Marksmanship setup and just 100 fights per set, add the normal version (50421) to Top Gear. The heroic version beats Equipped by 206.79 DPS (adjusted interval +40.12 to +373.46). Its lead over the normal version is 120.69 DPS (−32.82 to +274.21). That second interval includes zero, so the ranking flags the closest competitor for a recheck.

## Deployment and sources

Serve the repository root over HTTPS or localhost. GitHub Pages can serve the root of main. The offline shell and saved characters use browser storage. Initial combat use needs network access to the pinned engine and data. Direct Armory requests from static sites and fallback tooltip lookups depend on cross-origin permissions. The portable HTML export includes the importer, local estimate, gem planner and library. Combat simulation requires the additional scripts and worker.

The talent rank limits come from the [pinned Wrath talent trees](https://github.com/Poli93/wotlk/tree/563e4a08cb15729f1fdcbcf68e6d68224553bfef/ui/core/talents/trees). The 345 glyph spell-to-item mappings come from the same simulator release’s [glyphIds table](https://github.com/Poli93/poli93.github.io/blob/a0d6d66aea7e7110b4a8c291b6da336808765a6c/wotlk/assets/database/db.json).

The 617 numeric enchantment-to-gem mappings in `sim-import.js` were cross-checked against the 3.3.5a SpellItemEnchantment records in [Kaev/AzerothcoreDBCToSQL](https://github.com/Kaev/AzerothcoreDBCToSQL/blob/ef28c4205b329e11cc1327e8d817dbfa967a6797/SpellItemEnchantment.sql) and [madmax765/dbcsql](https://github.com/madmax765/dbcsql/blob/5c84f97d40273d891d9ac8f7b6c9d9635e8ebe03/SpellitemEnchantmentDBC.sql). The simulator's database determines which gem IDs it can model.

Adapted from [Poli93/wotlk](https://github.com/Poli93/wotlk/tree/563e4a08cb15729f1fdcbcf68e6d68224553bfef) and [the pinned engine and databases](https://github.com/Poli93/poli93.github.io/tree/a0d6d66aea7e7110b4a8c291b6da336808765a6c/wotlk). See [WoWSims license](licenses/WOWSIMS-LICENSE.txt) and [Go license](licenses/GO-LICENSE.txt). The profiles use upstream talent strings and priority lists with original Wrath glyph substitutions for Feral, Retribution and Warrior. Subtlety uses a custom Hemorrhage priority. The test loadouts record their upstream paths under ui/ and use equivalent Horde items where applicable. Beast Mastery shares the Survival fixture, Frost uses Frostfire gear, Smite uses Shadow gear and Combat CQC uses dagger gear.
