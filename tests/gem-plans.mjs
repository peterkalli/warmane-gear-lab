import {readFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import assert from 'node:assert/strict';
import '../sim-import.js';
import '../sim-rules.js';
import '../sim-gems.js';

// Exercise the same import, socket layout, stat totals, plan and export as
// the browser. Stub only the DOM controls and persistence side effects.
export async function makePlanner(){
 const html=await readFile(new URL('../index.html',import.meta.url),'utf8');
 function section(from,to){
   const start=html.indexOf(from),end=html.indexOf(to,start+1);
   assert.ok(start>=0&&end>start,'missing '+from);
   return html.slice(start,end);
 }
 const model=[
   section('const slots=','const embeddedLibrary='),
   section('const canonicalWeapons=','/* END PINNED WEAPON DATA */'),
   section('const verifiedItems =','let idb=null'),
   section('function statObject(','function dbLoad('),
   section('const confirmedSlots=','let autoBusy='),
   section('function parseImport(','function bindFile('),
   section('const dpsDefaults=','// Independent, approximate steady-state effect model'),
   section('let verifiedDownload;',"$('loadVerified').onclick"),
   section('function gemModel(','function gemTile('),
   section('function simItem(','function poolKey('),
   section('const demoCharacter=',"$('demo').onclick"),
   section('function simRace(profile)','window.gearLabPlayerSpec=')
 ].join('\n');
 const fetchData=async (url,options)=>{
   if(!process.env.SIM_FIXTURES)return fetch(url,options);
   const bytes=await readFile(process.env.SIM_FIXTURES+'/db.json');
   assert.equal('sha256-'+createHash('sha256').update(bytes).digest('base64'),options.integrity);
   return new Response(bytes);
 };
 const make=new Function('fetch',`
   "use strict";
   const clone=structuredClone,num=v=>Number.isFinite(Number(v))?Number(v):0;
   let inputs={},state,optCache;
   const fileInput={};
   const $=key=>key==='importFile'?fileInput:{value:inputs[key]};
   const save=()=>{},storeProfile=()=>{},setTab=()=>{},status=()=>{};
   let imported;
   const importCharacter=profile=>{imported=profile;};
   const closeModal=()=>{},importFeedback=message=>{throw Error(message);};
   ${model}
   async function loadCharacter(files){
     imported=null;
     fileInput.files=files;
     bindCharacterFiles();
     await fileInput.onchange();
     if(fileInput.disabled)throw Error('File input remained disabled.');
     return imported;
   }
   function load(data,profile,controls={}){
     inputs=controls;
     state={...fresh(),...data};
     if(!data)seedVerified();
     profileLoad(clone(profile));
   }
   return {verifiedDatabase,statObject,readJsonFile,loadCharacter,demoCharacter,
    snapshot(data,profile,{manual,offhand}={}){
     load(data,profile);
     if(manual)state.profile.dpsSpec=manual;
     if(offhand!==undefined)state.candidate[15]=offhand;
     return simInputs();
    },
    totals(data,profile){
     load(data,profile);
     return sumGear(state.candidate);
    },
    plan(data,profile,context,controls){
     load(data,profile,controls);
     const before=clone(state.candidate);
     const result=makeGemPlan({profile:GearRules.presetFor(simInputs()),...context});
     return {...result,original:before,candidate:state.candidate,
       before:sumGear(before),after:sumGear(result.gear),equipment:simSet(result.gear),
       issues:gemIssues(result.gear),spec:activeSpec()?.id};
   }};
 `)(fetchData);
 const {db}=await make.verifiedDatabase();
 const data={
   db:Object.fromEntries(db.items.map(i=>[i.id,i])),
   gems:Object.fromEntries(db.gems.map(g=>[g.id,g])),enchants:db.enchants
 };
 for(const g of Object.values(GearGems.catalog)){
   const source=data.gems[g.id];
   assert.equal(source.name,g.name);
   assert.equal(source.color,g.color);
   assert.equal(source.requiredProfession,g.requiredProfession);
   const stats=Object.fromEntries(Object.entries(make.statObject(source.stats)).filter(([,n])=>n));
   assert.deepEqual(stats,g.stats,g.name+' stats');
 }
 const plan=(profile,context,controls={})=>make.plan(data,profile,context,controls);
 return Object.assign(plan,{sample:make.demoCharacter,readFile:make.readJsonFile,loadCharacter:make.loadCharacter,
   offline:(profile,context)=>make.plan(null,profile,context,{}),
   snapshot:(profile,overrides)=>make.snapshot(data,profile,overrides),
   offlineSnapshot:(profile,overrides)=>make.snapshot(null,profile,overrides),
   totals:profile=>make.totals(data,profile)});
}

export async function checkDemo(plan,request,simulate){
 const {summary}=await import('./gems.mjs');
 const slots=plan.sample.equipment.map(row=>{
   const match=row.rel?.match(/ench=(\d+)&gems=([\d:]+)/);
   return [row.item,match?.[1]||0,match?.[2]||'0:0:0'];
 });
 slots.splice(6,0,null); // an empty tabard position is present in HTML
 const html=summary(slots);
 const file=new File(['\uFEFF',html],'Armory.html',{type:'text/html'});
 const fromFile=await plan.loadCharacter([file]);
 assert.deepEqual(fromFile,await plan.readFile(file,true));
 const json=new File([JSON.stringify(plan.sample)],'sample.json',{type:'application/json'});
 assert.deepEqual(await plan.loadCharacter([json]),plan.sample);
 await assert.rejects(plan.loadCharacter([file,json]),/Choose one character/);
 await assert.rejects(plan.loadCharacter([new File(['<html>Not a character</html>'],'invalid.html')]),/summary page/);
 const context={profile:'priest:shadow',raid:true,professions:[6,11]};
 const proposal=plan(fromFile,context);
 const offline=plan.offline(fromFile,context);
 assert.equal(offline.complete,true,'built-in items, gems and enchants cover the demo');
 assert.deepEqual(offline.equipment,proposal.equipment,'offline and verified demo gem proposals agree');
 assert.deepEqual(proposal.equipment,plan(plan.sample,context).equipment);
 assert.deepEqual(proposal.candidate,proposal.original);
 assert.deepEqual(proposal.original[0].gems,[41401,40128]);
 assert.deepEqual(proposal.original[7].gems,[40174,40155,40128]);
 assert.equal(proposal.original[0].enchant,3820);
 assert.equal(proposal.sockets.filter(s=>s.extra).length,1);
 assert.equal(proposal.sockets.length,18);
 assert.equal(proposal.spec,'priest:shadow');
 assert.equal(proposal.equipment.items[0].gems[0],41285);
 assert.ok(proposal.gain>0);
 assert.equal(plan(fromFile,context,{gemScope:'empty'}).changes.length,0);
 assert.equal(plan(fromFile,{...context,profile:'priest:holy'}).model.meta,41401);
 assert.equal(plan(fromFile,context,{gemPriority:'weights'}).model.name,'Stat weights · physical');
 assert.throws(()=>plan(fromFile,{...context,professions:[7,7]}),/different professions/);
 const jc={...context,professions:[6,7]};
 const crafter=structuredClone(fromFile);
 crafter.professions=[{name:'Jewelcrafting',skill:349}];
 assert.equal(plan(crafter,jc).jewelcrafting,false);
 crafter.professions[0].skill=350;
 assert.equal(plan(crafter,jc).sockets.filter(s=>GearGems.catalog[s.recommended]?.requiredProfession===7).length,3);
 crafter.equipment[0].gems[1]=42144;
 assert.throws(()=>plan(crafter,context),/Jewelcrafting 350/);
 crafter.professions[0].skill=349;
 assert.throws(()=>plan(crafter,jc),/Jewelcrafting 350/);
 const invalidLayout=structuredClone(fromFile);
 invalidLayout.equipment[0].gemSockets=[1,0,4];
 assert.throws(()=>plan(invalidLayout,context),/Socket data missing/);
 invalidLayout.equipment[0].gemSockets=[1,4,0];
 assert.deepEqual(plan(invalidLayout,context).equipment,proposal.equipment);
 const player=request.raid.parties[0].players[0];
 player.race=GearRules.races.human;
 [player.profession1,player.profession2]=context.professions;
 player.equipment={items:proposal.original.map(({id,gems,enchant})=>({id,gems,enchant}))};
 const current=await simulate(request);
 player.equipment=proposal.equipment;
 const recommended=await simulate(request);
 for(const m of [current,recommended]){
   assert.equal(m.gemCount,18);assert.equal(m.enchantCount,9);
   assert.ok(m.notes.some(s=>s.endsWith(' active.')));
 }
 assert.ok(recommended.finalStats[7]>current.finalStats[7]);
 assert.notDeepEqual(current.values,recommended.values);
 console.log('PASS: Armory HTML and demo links → 17 items, 18 gems, 9 enchants → preview → WASM');
}

export async function checkProfile(plan,key,request,simulate){
 const player=request.raid.parties[0].players[0];
 const context={profile:key,professions:[player.profession1,player.profession2].filter(Boolean),
   raid:true,talents:player.talentsString,glyphs:player.glyphs};
 const source=structuredClone(player);
 // Remove a natural gem, leaving other sockets in their original positions.
 source.equipment.items[0].gems[1]=0;
 const result=plan({player:source},context);
 assert.equal(result.complete,true,key+' known stats');
 assert.deepEqual(result.original,result.candidate,key+' preview changed saved gear');
 assert.deepEqual(result.issues.errors,[],key);
 assert.equal(result.issues.meta.length,1,key);
 assert.ok(result.issues.meta[0].endsWith(': active'),key);
 assert.ok(result.sockets.every(s=>s.recommended>0),key);
 assert.ok(result.changes.length>0,key+' fill missing gem');
 assert.ok(Number.isFinite(result.gain),key);
 if(result.model.weights){
   const [talents,weights,bands]=GearGems.builds[key];
   assert.equal(talents,player.talentsString,key+' defaults');
   assert.equal(bands.critAt,plan.totals({player}).stats[result.model.critKey],key+' reference crit');
   assert.ok(Number.isFinite(bands.critAbove),key+' high crit EP');
   if(weights.whiteHit)assert.ok(Number.isFinite(bands.whiteHitAbove),key+' high hit EP');
 }
 const proposed=structuredClone(request);
 proposed.raid.parties[0].players[0].equipment=result.equipment;
 const metrics=await simulate(proposed);
 assert.equal(metrics.gemCount,result.sockets.length,key+' actual sockets');
 assert.ok(metrics.notes.some(s=>s.endsWith(' active.')),key+' active proposed meta');
}
