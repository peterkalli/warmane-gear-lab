import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {runInNewContext} from 'node:vm';
const html=await readFile(new URL('../index.html',import.meta.url),'utf8');
const code=html.split('/* BEGIN PINNED WEAPON DATA:')[1].split('/* END PINNED WEAPON DATA */')[0].split('*/\n').slice(1).join('*/\n');
const {catalog,normalize}=runInNewContext(code+'\n({catalog:canonicalWeapons,normalize:canonicalWeaponRecord})');
for(const id of [49888,49919,50603]){const r=normalize({id,stats:{ap:3800},gems:[40111],enchant:3789},catalog);assert.equal(r.stats.ap||0,0);assert.equal(r.gems[0],40111);assert.equal(r.enchant,3789);assert.equal(r.inventoryType,17);assert.ok(r.weaponDps>290&&r.weaponDps<330);assert.equal(normalize({id,manualStats:true,stats:{ap:42}},catalog).stats.ap,42);assert.equal(normalize({id,statsIncludeEnhancements:true,stats:{ap:42}},catalog).stats.ap,42);}
assert.equal(catalog[49919].stats.str-catalog[49888].stats.str,-16);assert.equal(catalog[50603].stats.str-catalog[49888].stats.str,0);console.log('PASS: stale weapon stats corrected; upgrades retain enhancements and explicit manual overrides');
const bow=normalize({id:50733},catalog);
assert.equal(bow.stats.ap,66);
assert.equal(bow.stats.rap||0,0,'Generic AP should not be added twice on a hunter weapon');
assert.equal(normalize(bow,catalog).stats.ap,66);
const keys=html.split('const keys=')[1].split(';')[0];
const parseStats=runInNewContext('const keys='+keys+',num=Number;'+html.slice(html.indexOf('function statObject('),html.indexOf('function idOf('))+'\nstatObject');
for(const [ap,rap,expected] of [[105,105,105],[120,120,120],[0,40,40],[25,40,40]]){
 const row=Array(40).fill(0);row[11]=ap;row[21]=rap;
 const stats=parseStats(row);
 assert.equal((stats.ap||0)+(stats.rap||0),expected);
}
console.log('PASS: hunter AP and ranged-only AP are counted once');
