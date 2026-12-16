import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {summary} from './gems.mjs';
import '../sim-comparison.js';

const limits=['3522332123335155232212213231251','325553135525312253122511351','253351225223212521332113321'];
const protection='3502000023-3-053351225000212521030113321';
const fury='30202300233-305053000500310153120511351';
const group=(spec,id)=>{
 const trees=limits.map((limit,i)=>{
   const digits=(spec.split('-')[i]||'').padEnd(limit.length,'0');
   const ranks=[...digits].map((n,k)=>'<div class="talent-points max">'+n+'/'+limit[k]+'</div>').join('');
   const total=[...digits].reduce((a,b)=>a+Number(b),0);
   return '<div class="talent-tree">'+ranks+'<div class="talent-tree-info"><span>Tree</span> &nbsp;<span>'+total+'</span></div></div>';
 });
 return '<div id="spec-'+id+'" class="talents-container wotlk">'+trees.join('')+'</div>';
};
const glyphs=(id,spells)=>'<div data-glyphs="'+id+'">'+spells.map((spell,i)=>
  '<div class="glyph '+(i<3?'major':'minor')+'"><a href="//example.org/spell='+spell+'">Glyph</a></div>').join('')+'</div>';
const talents='<!doctype html><title>Warmane Armory | Character Test @ Icecrown</title>'+
 '<div class="level-race-class">Level 80 Dwarf Warrior, Icecrown</div>'+
 '<script>throw Error("do not execute")</script>'+
 glyphs(0,[58375,58366,63329,58097,68164,58098])+glyphs(1,[58357,58366,58370,68164,58095,58096])+
 '<table class="talent-spec-switch"></table>'+group(protection,0)+group(fury,1);
const ids=[49986,50023,51215,50466,51219,49960,50849,50036,51216,49907,50447,51913,50356,47735,50738,51909,51561];
const links=ids.map(id=>[id,0,'0:0:0']);
links.splice(5,0,null,null);
// The summary and the talent panels are deliberately in different orders.
const page=summary(links,'Level 80 Dwarf Warrior, Icecrown').replace('Shadow<span>13 / 0 / 58</span>',
 'Fury<span>18 / 53 / 0</span></div><div class="text">Protection<span>15 / 3 / 53</span>');
const {readArmory,attachTalents,buildFor,fetchCharacter}=GearImport;
const raw=readArmory(page),details=readArmory(talents),character=attachTalents(raw,details);
assert.equal(buildFor(character,1).talentsString,fury);
assert.equal(buildFor(character,2).talentsString,protection);
assert.deepEqual(buildFor(character,1).glyphs,{major1:43418,major2:43414,major3:43432,minor1:49084,minor2:43395,minor3:43396});
assert.equal(buildFor(character,2).glyphs.major1,43425);
assert.equal(buildFor(character,0),null);
assert.equal(buildFor(raw,1),null);
const tree=character.talents[0];
assert.equal(buildFor({...raw,talents:[tree,tree]},1),null);
assert.equal(buildFor({...raw,talents:[{...tree,talentsString:protection}]},1),null);
assert.throws(()=>readArmory(talents.replace('spec-1','spec-0')),/Duplicate/);
assert.throws(()=>attachTalents({...raw,name:'Other'},details),/same character/);
assert.throws(()=>attachTalents({...raw,talents:[{points:[20,51,0]}]},details),/No matching/);
assert.throws(()=>readArmory(talents.replace('3/3','3/5')),/layout/);
assert.throws(()=>readArmory(talents.replace('3/3','1/3')),/totals/);
assert.equal(readArmory(talents.replace('spell=58375','spell=999999')).armoryBuilds[0].glyphs,undefined);
assert.deepEqual(await fetchCharacter('Test','Icecrown',async url=>new Response(url.endsWith('/talents')?talents:page)),character);
assert.deepEqual(await fetchCharacter('Test','Icecrown',async url=>new Response(url.endsWith('/talents')?'unavailable':page)),raw);

// Exercise the real control handlers and request builder with a minimal DOM.
async function controller(snapshot){
 const source=await readFile(new URL('../sim-beta.js',import.meta.url),'utf8');
 const presets=JSON.parse(await readFile(new URL('../sim-presets.json',import.meta.url),'utf8'));
 const controls={};
 const getElementById=id=>controls[id]??={value:'',options:[],style:{},selectedOptions:[{textContent:id}],
   add(){},addEventListener(key,fn){this[key]=fn;}};
 for(const [id,value] of Object.entries({simBetaDuration:'180',simBetaIterations:'1000',simEnvironment:'solo',
   simTarget:'MobTypeGiant',simReaction:'0',simSeeds:'fixed'}))getElementById(id).value=value;
 getElementById('simBetaPreset').options=Object.keys(presets.presets).map(value=>({value,textContent:value}));
 const ui={gearLabSimInputs:()=>snapshot};
 const boot=new Function('document','window','Option','MutationObserver','fetch',
   source.slice(0,source.lastIndexOf('})();'))+'window.request=()=>requestFor(getSnapshot());})();');
 boot({getElementById},ui,class {},class {observe(){}},async()=>Response.json(presets));
 return {ui,controls};
}

export async function checkArmoryBuilds(plan,requestFor,simulate){
 const files=[new File([talents],'Talents.html'),new File([page],'Summary.html')];
 assert.deepEqual(await plan.loadCharacter(files),character);
 const auto=plan.snapshot(character);
 assert.equal(GearRules.presetFor(auto),'warrior:protection');
 assert.equal(auto.armoryBuild.talentsString,protection);
 assert.ok(auto.fromShield&&!auto.assumed);
 assert.equal(plan.offlineSnapshot(character).spec,'Protection');
 assert.equal(plan.snapshot({...raw,talents:raw.talents.toReversed()}).spec,'Protection');
 assert.equal(plan.snapshot({...raw,talents:raw.talents.map(({points})=>({points}))}).spec,'Protection');
 assert.equal(plan.snapshot({...raw,activeSpec:'Fury'}).spec,'Fury');
 assert.equal(plan.snapshot({...raw,talents:[{tree:'Fury',active:true},{tree:'Protection'}]}).spec,'Fury');
 assert.equal(plan.snapshot({...raw,player:{talentsString:fury}}).spec,'Fury');
 assert.equal(plan.snapshot({...raw,talents:['Fury']}).spec,'Fury');
 assert.ok(plan.snapshot({...raw,talents:[]}).assumed);
 assert.equal(plan.snapshot({...raw,talents:[]}).spec,'Protection');
 const paladin={...raw,class:'Paladin',talents:['Retribution','Protection']};
 assert.equal(plan.snapshot(paladin).spec,'Protection');
 assert.equal(plan.snapshot({...paladin,talents:['Holy']}).spec,'Holy');
 const dual=structuredClone(character);
 dual.equipment[14].item=49623;
 dual.equipment[15].item=50730;
 assert.equal(plan.snapshot(dual,{offhand:{id:51909}}).spec,'Fury');
 assert.equal(plan.snapshot(character,{offhand:{id:50730}}).spec,'Protection');
 const tankPlan=plan(raw,{professions:[9,7],raid:false});
 assert.equal(tankPlan.sockets.length,19);
 assert.equal(tankPlan.model.meta,41380);
 assert.deepEqual(tankPlan.original,tankPlan.candidate);
 const tankUi=await controller(auto);
 assert.match(tankUi.controls.simBetaSetup.textContent,/equipped shield/);
 assert.match(tankUi.controls.simGearAlert.textContent,/no reported gems/);
 const {req:tank}=await tankUi.ui.request();
 const fights=requestFor('warrior:protection').simOptions.iterations;
 const run=req=>{
   req.simOptions.iterations=fights;
   req.raid.parties[0].players[0].equipment=auto.equipped;
   return simulate(req);
 };
 assert.equal(tank.raid.parties[0].players[0].talentsString,protection);
 assert.equal(tank.encounter.targets[0].tankIndex,0);
 const protectedResult=await run(tank);
 assert.ok(protectedResult.dtps>0&&protectedResult.spells.includes(47488));
 assert.equal(protectedResult.weaponWarning,'');
 const manual=plan.snapshot(character,{manual:'warrior:fury'});
 const {ui,controls}=await controller(manual);
 assert.match(controls.simGearAlert.textContent,/shield/);
 assert.equal(ui.gearLabGemContext().talents,fury);
 assert.equal(ui.gearLabGemContext().profile,'warrior:fury');
 const {req:solo}=await ui.request();
 const soloResult=await run(solo);
 assert.match(soloResult.weaponWarning,/no off-hand attacks/);
 assert.ok(!soloResult.dtps&&soloResult.avg<protectedResult.avg);
 controls.simIcc.click();
 assert.ok(ui.gearLabGemContext().icc);
 const {req:icc}=await ui.request(),p=icc.raid.parties[0].players[0];
 assert.equal(icc.encounter.targets.length,1);
 assert.equal(icc.encounter.targets[0].level,83);
 assert.equal(icc.encounter.targets[0].tankIndex,-1);
 assert.equal(icc.raid.buffs.strengthOfWrynn,true);
 assert.equal(icc.raid.buffs.bloodlust,true);
 assert.equal(icc.raid.buffs.devotionAura,2);
 assert.equal(icc.raid.buffs.stoneskinTotem,2);
 assert.equal(p.talentsString,fury);
 assert.deepEqual(p.glyphs,manual.armoryBuild.glyphs);
 assert.ok((await run(icc)).avg>soloResult.avg);
 p.equipment=plan.snapshot(dual).equipped;
 const damage=await simulate(icc);
 assert.ok(damage.spells.includes(23881)&&damage.avg>soloResult.avg);
 assert.equal(damage.weaponWarning,'');
 controls.simBetaPreset.value='warrior:fury';
 const preset=(await ui.request()).req.raid.parties[0].players[0];
 assert.notEqual(preset.talentsString,fury);
 console.log('PASS: Armory groups, glyphs, shield detection, manual Fury, ICC settings and actual boss attacks');
}
