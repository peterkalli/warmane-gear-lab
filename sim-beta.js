/* Warmane Gear Lab: experimental real-engine comparison.
   Engine: Poli93/WoWSims 3.3.5a backport, not a Warmane-validated simulator. */
(function(){
"use strict";
const $=id=>document.getElementById(id);
const BUILD="simdb-3";
const panel=$("simBeta");
if(!panel)return;
const classes={druid:1,hunter:2,mage:3,paladin:4,priest:5,rogue:6,shaman:7,warlock:8,warrior:9,deathknight:10};
const races={bloodelf:1,draenei:2,dwarf:3,gnome:4,human:5,nightelf:6,orc:7,tauren:8,troll:9,undead:10};
const professions={alchemy:1,blacksmithing:2,enchanting:3,engineering:4,herbalism:5,inscription:6,jewelcrafting:7,leatherworking:8,mining:9,skinning:10,tailoring:11};
const clean=x=>String(x??"").toLowerCase().replace(/[^a-z0-9]/g,"");
const enumValue=(x,map,prefix="")=>{if(typeof x==="number"||/^\d+$/.test(String(x)))return Number(x);let k=clean(x);if(prefix&&k.startsWith(prefix))k=k.slice(prefix.length);return map[k]||0;};
const copy=x=>JSON.parse(JSON.stringify(x));
let template=null,worker=null,serial=0,timeout=null,loaded=null,lastSignature=null,busy=false,lastCharacter=null;
const fmt=x=>Number(x).toLocaleString("en-US",{maximumFractionDigits:0});
function status(t,error=false){$("simBetaStatus").textContent="["+BUILD+"] "+t;$("simBetaStatus").style.color=error?"var(--red)":"";}
function setBusy(x){busy=x;$("simBetaRun").disabled=x;$("simBetaCancel").disabled=!x;$("simBetaFile").disabled=x;$("simBetaPreset").disabled=x;$("simBetaIterations").disabled=x;$("simBetaDuration").disabled=x;}
function stop(){if(worker)worker.terminate();worker=null;clearTimeout(timeout);timeout=null;serial++;setBusy(false);}
function getSnapshot(){if(typeof window.gearLabSimInputs!=="function")throw Error("Gear Lab has not initialized");const s=window.gearLabSimInputs();if(!s?.name)throw Error("Import a character first.");if(s.unassigned)throw Error("Resolve all equipment slots before simulating.");if(!s.valid)throw Error("Resolve incompatible or duplicate equipment first.");if(!s.equipped?.items?.some(x=>x.id)||!s.candidate?.items?.some(x=>x.id))throw Error("No equipment to simulate.");return s;}
function signature(s){return JSON.stringify([s.name,s.classKey,s.race,s.spec,s.equipped,s.candidate,$("simBetaPreset").value,$("simBetaIterations").value,$("simBetaDuration").value]);}
function invalidate(){if(!lastSignature)return;let now;try{now=signature(getSnapshot());}catch(e){now=null;}if(now!==lastSignature){$("simBetaResults").hidden=true;lastSignature=null;if(!busy)status("Configuration changed. Run a new comparison.");}}
function syncCharacter(){
 const s=window.gearLabSimInputs?.();if(!s?.name)return;
 const key=JSON.stringify([s.name,s.classKey,s.race,s.spec]);
 if(lastCharacter!==null&&key!==lastCharacter){
  if(busy)stop();
  template=null;$("simBetaFile").value="";$("simBetaPreset").value="auto";
  $("simBetaResults").hidden=true;lastSignature=null;
  status("Character/spec changed: "+s.name+" · "+s.spec+". Auto preset selected.");
 }
 lastCharacter=key;
 for(const o of $("simBetaPreset").options){if(o.value!=="auto"&&o.value!=="custom"){o.hidden=!o.value.startsWith(s.classKey+":");o.disabled=o.hidden;}}
}
new MutationObserver(()=>{syncCharacter();invalidate();}).observe($("gearRows"),{childList:true,subtree:true});
syncCharacter();
for(const id of ["simBetaPreset","simBetaIterations","simBetaDuration"])$(id).addEventListener("change",invalidate);
$("simBetaFile").addEventListener("change",async e=>{
 const file=e.target.files?.[0];template=null;$("simBetaResults").hidden=true;lastSignature=null;
 if(!file)return;
 try{if(file.size>15*1024*1024)throw Error("Settings file exceeds 15 MB");const x=JSON.parse(await file.text());if(!x||typeof x!=="object"||(!x.player&&!x.raid&&!x.request))throw Error("Use a full Poli93 individual settings JSON or RaidSimRequest.");template=x;$("simBetaPreset").value="custom";status("Loaded "+file.name+". Confirm its talents, APL, buffs and gear settings before running.");}
 catch(error){status(error.message,true);}
});
function requestFromTemplate(x){
 x=x.request??x;
 if(x.raid){const a=copy(x);const parties=a.raid.parties||[];const players=parties.flatMap(p=>p.players||[]).filter(p=>p&&enumValue(p.class,classes,"class"));if(players.length!==1||parties[0]?.players?.[0]!==players[0])throw Error("Import a single-player RaidSimRequest (first player in first party).");if(!a.encounter)throw Error("Missing encounter settings.");return a;}
 if(!x.player||!x.encounter)throw Error("Full individual settings must include player and encounter.");
 return {raid:{parties:[{players:[copy(x.player)],buffs:copy(x.partyBuffs||{})}],numActiveParties:1,buffs:copy(x.raidBuffs||{}),debuffs:copy(x.debuffs||{}),tanks:copy(x.tanks||[]),targetDummies:Number(x.targetDummies)||0},encounter:copy(x.encounter),simOptions:{}};
}
async function requestFor(s){
 let selected=$("simBetaPreset").value,req,label;
 if(selected==="auto"){
  const key=s.classKey+":"+clean(s.spec);
  selected=({"hunter:marksmanship":"hunter:mm","hunter:survival":"hunter:sv","hunter:beastmastery":"hunter:bm"})[key]||key;
  if(!(["deathknight:blood","deathknight:frost","deathknight:unholy","druid:balance","druid:feralcombat","druid:feraltank","hunter:bm","hunter:mm","hunter:sv","mage:arcane","mage:fire","mage:frost","paladin:protection","paladin:retribution","priest:shadow","rogue:assassination","rogue:combat","shaman:elemental","shaman:enhancement","warlock:affliction","warlock:demonology","warlock:destruction","warrior:arms","warrior:fury","warrior:protection"]).includes(selected))throw Error("No built-in damage preset for "+s.spec+" ("+s.classKey+"). Select a supported damage specialization or import matching full simulator settings with an explicit APL. Healing throughput is not a DPS comparison.");
 }
 if(selected==="custom"){
  if(!template)throw Error("Select a full Poli93 settings JSON file first.");
  req=requestFromTemplate(template);label="Imported simulator settings";
 }else{
  if(!loaded){const response=await fetch("./sim-presets.json");if(!response.ok)throw Error("Preset download failed (HTTP "+response.status+")");loaded=await response.json();}
  const preset=loaded.presets[selected];if(!preset)throw Error("Unsupported preset");
  const player=copy(preset.player);
  if(enumValue(player.class,classes,"class")!==classes[s.classKey])throw Error("Selected preset is for a different class.");
  const race=enumValue(s.race,races,"race");if(!race)throw Error("Character race is missing or unrecognized; import full matching settings.");
  player.race=race;
  const prof=(s.professions||[]).map(x=>enumValue(x?.name??x,professions)).filter(Boolean);
  if(prof[0])player.profession1=prof[0];if(prof[1])player.profession2=prof[1];
  req={raid:{parties:[{players:[player]}],numActiveParties:1},encounter:copy(loaded.encounter),simOptions:{}};
  label=preset.name+" · upstream talents/APL (not imported exact talents) · no raid buffs/consumables"+(preset.role==="tank"?" · tank damage only":"");
 }
 const p=req.raid.parties[0].players[0];
 if(enumValue(p.class,classes,"class")!==classes[s.classKey])throw Error("Imported simulator class does not match the character.");
 const knownRace=enumValue(s.race,races,"race"),presetRace=enumValue(p.race,races,"race");
 if(!presetRace)throw Error("Simulation race missing.");
 if(knownRace&&knownRace!==presetRace)throw Error("Imported simulator race does not match the character.");
 if(!p.talentsString||!p.rotation?.priorityList?.length)throw Error("Choose an explicit APL rotation and talents in Poli93 and export Full Settings, or paste a single-player RaidSimRequest.");
 if(!req.encounter.targets?.length)throw Error("Encounter has no target.");
 p.name=s.name;p.enableItemSwap=false;delete p.itemSwap;
 const duration=Number($("simBetaDuration").value),iterations=Number($("simBetaIterations").value);
 if(![60,120,180,300,600].includes(duration)||![100,500,1000,3000,6000].includes(iterations))throw Error("Invalid simulation settings");
 Object.assign(req.encounter,{duration,durationVariation:0,useHealth:false});
 req.simOptions={iterations,randomSeed:"20261207"};
 return {req,label,duration,iterations};
}
$("simBetaRun").addEventListener("click",async()=>{
 syncCharacter();if(busy)return;
 $("simBetaResults").hidden=true;lastSignature=null;setBusy(true);
 const generation=++serial;
 try{
  const s=getSnapshot(),sig=signature(s);status("Preparing simulation inputs…");
  const setup=await requestFor(s);if(serial!==generation)return;
  const a=copy(setup.req),b=copy(setup.req);
  a.raid.parties[0].players[0].equipment=copy(s.equipped);b.raid.parties[0].players[0].equipment=copy(s.candidate);
  if(!window.Worker||!window.WebAssembly||!window.isSecureContext)throw Error("A secure browser with WebAssembly and Web Workers is required.");
  worker=new Worker("./sim-worker.js?v="+BUILD);let first=null;
  function deadline(){clearTimeout(timeout);timeout=setTimeout(()=>{if(serial===generation){stop();status("Simulator timed out. Try fewer iterations or check the network.",true);}},240000);}
  function fail(t){if(serial!==generation)return;stop();status(t,true);}
  worker.onerror=e=>fail("Worker error: "+(e.message||"Unable to load engine"));
  worker.onmessage=e=>{
   if(serial!==generation)return;
   const d=e.data;
   if(d.kind==="error"){fail(d.message);return;}
   if(d.kind==="status"){status(d.message);return;}
   if(d.kind==="ready"){if(d.build!==BUILD){fail("Outdated simulator worker. Reload the page and try again.");return;}status("Simulating Equipped gear · "+setup.iterations+" iterations…");deadline();worker.postMessage({kind:"run",id:"a",request:a});return;}
   if(d.kind!=="result")return;
   if(d.id==="a"&&!first){first=d.metrics;status("Simulating Candidate gear · "+setup.iterations+" iterations…");deadline();worker.postMessage({kind:"run",id:"b",request:b});return;}
   if(d.id==="b"&&first){
    const second=d.metrics;stop();
    let now;try{now=signature(getSnapshot());}catch(_){now=null;}
    if(now!==sig){status("Gear or settings changed while running. Run again.");return;}
    const delta=second.avg-first.avg,pct=100*delta/first.avg,color=delta>0?"var(--green)":delta<0?"var(--red)":"var(--text)",signed=(n,d=0)=>(n>0?"+":"")+n.toFixed(d);
    $("simBetaEquipped").textContent=fmt(first.avg);$("simBetaCandidate").textContent=fmt(second.avg);$("simBetaGain").textContent=signed(pct,2)+"%";$("simBetaGain").style.color=color;$("simBetaDelta").textContent=signed(delta)+" DPS";$("simBetaDelta").style.color=color;
    $("simBetaSpread").textContent="Per-fight DPS standard deviation: Equipped "+(Number.isFinite(first.stdev)?fmt(first.stdev):"—")+" · Candidate "+(Number.isFinite(second.stdev)?fmt(second.stdev):"—")+". Not the uncertainty of the gear difference.";
    $("simBetaResultLabel").textContent=s.name+" · "+setup.label+" · "+setup.iterations+" iterations per set · "+setup.duration+" s · identical RNG seed";
    lastSignature=sig;$("simBetaResults").hidden=false;status("Comparison finished. Engine output shown separately from the analytic estimate.");
   }
  };
  deadline();
 }catch(e){if(serial===generation){stop();status(e.message||String(e),true);}}
});
$("simBetaCancel").addEventListener("click",()=>{stop();status("Simulation cancelled.");});
})();
