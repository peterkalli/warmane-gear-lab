import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import '../sim-rules.js';
const r=GearRules;
const [html,presets,loadouts]=await Promise.all(['../index.html','../sim-presets.json','loadouts.json'].map(async path=>{
 const text=await readFile(new URL(path,import.meta.url),'utf8');
 return path.endsWith('html')?text:JSON.parse(text);
}));
for(const match of html.matchAll(/<script>([\s\S]*?)<\/script>/g))new Function(match[1]);
const trees={
 deathknight:['Blood','Frost','Unholy'],druid:['Balance','Feral Combat','Restoration'],
 hunter:['Beast Mastery','Marksmanship','Survival'],mage:['Arcane','Fire','Frost'],
 paladin:['Holy','Protection','Retribution'],priest:['Discipline','Holy','Shadow'],
 rogue:['Assassination','Combat','Subtlety'],shaman:['Elemental','Enhancement','Restoration'],
 warrior:['Arms','Fury','Protection'],warlock:['Affliction','Demonology','Destruction']
};
for(const [key,preset] of Object.entries(presets.presets)){
 const [classKey]=key.split(':'),player=preset.player;
 assert.equal(r.classes[classKey],player.class);
 const spec=player.feralTankDruid?'Feral Tank':trees[classKey][r.talentTree(player.talentsString)];
 const input={classKey,spec,player,equipped:{items:loadouts[key].items}};
 assert.equal(r.presetFor(input),key,'automatic selection for '+key);
 assert.ok(html.includes('value="'+key+'"'),'missing selector for '+key);
 assert.ok(!Object.values(player.glyphs).some(id=>[204385,206580,206953].includes(id)));
}
const counts={2:0,3:0,4:0};
r.addColor(counts,8);
assert.equal(r.metaActive(41398,counts),true);
assert.equal(r.metaActive(41285,counts),false);
r.addColor(counts,7);
assert.equal(r.metaActive(41285,counts),true);
assert.equal(r.metaActive(41380,counts),true);
assert.equal(r.metaActive(25897,counts),false);
assert.equal(r.metaActive(123456,counts),null);
const enchantRows=[{effectId:3789,itemId:44492,type:13},{effectId:3236,spellId:44492,type:5}];
assert.equal(r.findEnchant(enchantRows,44492,{type:13,weaponType:4},9).effectId,3789);
assert.equal(r.findEnchant(enchantRows,44492,{type:5},9).effectId,3236);
assert.equal(r.findEnchant(enchantRows,3789,{type:13,weaponType:7},9),null);
const data={
 items:new Map([[2,{id:2,type:13,weaponType:4,gemSockets:[4,2,3]}]]),
 gems:new Map([[49110,{id:49110,color:8,unique:true}],[40111,{id:40111,color:2}]]),
 enchants:enchantRows
};
const base=Array(17).fill(null),draft=Array(17).fill(null);
base[14]={id:1,enchant:44492,gems:[40111,49110]};
draft[14]={id:2,gems:[40125]};
const before=structuredClone(base);
assert.deepEqual(r.copyUpgrades(base,draft,data,9),{gems:2,enchants:1,skipped:0});
assert.deepEqual(draft[14],{id:2,gems:[40125,40111,49110],enchant:3789});
assert.deepEqual(base,before);
assert.equal(data.gems.get(49110).copied,undefined);
draft[14]={id:2};draft[1]={id:3,gems:[49110]};
assert.equal(r.copyUpgrades(base,draft,data,9).gems,1);
assert.equal(draft[14].gems[1],40111);
assert.ok(r.equipmentIssue({type:1,armorType:4},3,0));
assert.ok(r.equipmentIssue({type:14,rangedWeaponType:5},2,16));
assert.equal(r.equipmentIssue({type:14,rangedWeaponType:5},4,16),'');
console.log('PASS: preset detection, meta colors, enchants, copying and class restrictions');
