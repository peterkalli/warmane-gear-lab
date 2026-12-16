import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import '../sim-rules.js';
import '../sim-import.js';
const r=GearRules;
const [html,presets,loadouts]=await Promise.all(['../index.html','../sim-presets.json','loadouts.json'].map(async path=>{
 const text=await readFile(new URL(path,import.meta.url),'utf8');
 return path.endsWith('html')?text:JSON.parse(text);
}));
for(const match of html.matchAll(/<script>([\s\S]*?)<\/script>/g))new Function(match[1]);
const [controller,worker,shell]=await Promise.all(['sim-beta.js','sim-worker.js','sw.js'].map(
 file=>readFile(new URL('../'+file,import.meta.url),'utf8')));
const build=controller.match(/const BUILD="([^"]+)"/)[1];
assert.ok(worker.includes('const BUILD="'+build+'"'));
assert.ok(html.includes('sw.js?v='+build));
for(const name of ['sim-comparison.js','sim-beta.js','sim-rules.js','sim-gems.js','sim-import.js','sim-worker.js','sim-presets.json']){
 const asset=name+'?v='+build;
 assert.ok(shell.includes(asset),'missing cached asset '+asset);
 if(!['sim-worker.js','sim-presets.json'].includes(name))assert.ok(html.includes(asset),'missing script '+asset);
}
assert.ok(html.indexOf('sim-comparison.js?v=')<html.indexOf('sim-beta.js?v='));
for(const match of controller.matchAll(/\$\("([^"]+)"\)/g)){
 assert.ok(html.includes('id="'+match[1]+'"'),'missing simulator control '+match[1]);
}
console.log('PASS: simulator scripts, worker, offline cache and UI controls agree');
for(const item of [{weaponType:7},{weapon_type:'WeaponTypeShield'},{inventoryType:'14'},{equipLoc:'INVTYPE_SHIELD'}])
 assert.equal(r.isShield(item),true);
for(const item of [null,{type:14},{handType:3},{weaponType:5},{weaponType:9,handType:4}])
 assert.equal(r.isShield(item),false);
assert.match(r.offHandWarning('warrior:fury',{id:51909,weaponType:7}),/no off-hand attacks/);
assert.match(r.offHandWarning('warrior:fury',null),/no off-hand weapon/);
assert.equal(r.offHandWarning('warrior:fury',{id:50730,weaponType:9}),'');
assert.equal(r.offHandWarning('shaman:elemental',{id:1,weaponType:7}),'');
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
 const {talentsString}=player;
 const points=Array.from({length:3},(_,i)=>[...(talentsString.split('-')[i]||'')].reduce((n,c)=>n+Number(c),0));
 const armoryBuild=GearImport.buildFor({class:classKey,talents:[{points,talentsString}]},r.talentTree(talentsString));
 assert.equal(armoryBuild?.talentsString,talentsString,'Armory layout for '+key);
 const spec=player.feralTankDruid?'Feral Tank':trees[classKey][r.talentTree(player.talentsString)];
 const input={classKey,spec,player,equipped:{items:loadouts[key].items}};
 assert.equal(r.presetFor(input),key,'automatic selection for '+key);
 if(key==='rogue:combatcqc'||key==='mage:frostfire')
   assert.equal(r.presetFor({...input,player:null,armoryBuild}),key,'Armory rotation for '+key);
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
assert.equal(r.copyUpgrades(base,draft,data,9).gems,0,'repeat Copy cannot duplicate the red gem');
assert.deepEqual(draft[14].gems,[0,40111]);
draft[1]=null;
base[14].gems=[49110,40111];
draft[14]={id:2,gems:[40125]};
assert.equal(r.copyUpgrades(base,draft,data,9).gems,2);
assert.deepEqual(draft[14].gems,[40125,40111,49110],'move prismatic to preserve the socket bonus');
base[14].gems=[40111,40111];
draft[14]={id:2,gems:[0,40111]};
assert.equal(r.copyUpgrades(base,draft,data,9).gems,1,'honor the quantity in Equipped');
assert.equal(r.copyUpgrades(base,draft,data,9).gems,0);
assert.deepEqual(draft[14].gems,[40111,40111]);
assert.ok(r.equipmentIssue({type:1,armorType:4},3,0));
assert.ok(r.equipmentIssue({type:14,rangedWeaponType:5},2,16));
assert.equal(r.equipmentIssue({type:14,rangedWeaponType:5},4,16),'');
console.log('PASS: preset detection, meta colors, enchants, copying and class restrictions');
assert.ok(r.equipmentIssue({type:12,factionRestriction:2},5,12,false,r.races.human));
assert.equal(r.equipmentIssue({type:12,factionRestriction:2},5,12,false,r.races.undead),'');
for(const [key,field,option] of [
  ['mage:fire','mage','focusMagicPercentUptime'],
  ['mage:arcane','mage','focusMagicPercentUptime'],
  ['druid:feralcombat','feralDruid','assumeBleedActive'],
  ['rogue:subtlety','rogue','honorOfThievesCritRate']
]){
  const preset=presets.presets[key];
  for(const environment of ['solo','raid']){
    const player=structuredClone(preset.player);
    const req={raid:{parties:[{players:[player]}]},encounter:structuredClone(presets.encounter)};
    r.configureEncounter(req,preset,key,{environment,bloodlust:false});
    assert.equal(Boolean(player[field].options[option]),environment==='raid',key+' '+environment);
  }
}
console.log('PASS: faction restrictions and Solo buff assumptions');
const cast=(spellId,tag=0)=>({castSpell:{spellId:{spellId,tag}}});
for(const bloodlust of [false,true]){
 const preset=presets.presets['shaman:elemental'],player=structuredClone(preset.player);
 const direct=cast(2825),external=cast(2825,-1),ordinary=cast(60043);
 player.rotation={
   prepullActions:[{action:cast(32182,-1)}],
   priorityList:[
     {action:{schedule:{innerAction:external}}},
     {action:{strictSequence:{actions:[direct,ordinary]}}},
     {action:{sequence:{actions:[external]}}}
   ]
 };
 const req={raid:{parties:[{players:[player]}]},encounter:structuredClone(presets.encounter)};
 r.configureEncounter(req,preset,'shaman:elemental',{environment:'solo',bloodlust});
 assert.deepEqual(player.rotation.prepullActions,[]);
 assert.deepEqual(player.rotation.priorityList,[{action:{strictSequence:{actions:bloodlust?[direct,ordinary]:[ordinary]}}}]);
}
console.log('PASS: managed prepull, scheduled and nested Bloodlust actions');
