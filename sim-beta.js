/* Warmane Gear Lab · comparison controller for the pinned Poli93 engine. */
(function(){
"use strict";
const $=id=>document.getElementById(id);
const BUILD="simdb-5";
if(!$("simBeta"))return;
if(!globalThis.GearRules){$("simBetaStatus").textContent="Simulation rules unavailable. Reload the online app.";return;}
const {classes,races,professions,enumValue,presetFor,configureEncounter}=GearRules;
const copy=x=>JSON.parse(JSON.stringify(x));
const fmt=x=>Number(x).toLocaleString("en-US",{maximumFractionDigits:2});
const controls=["simBetaPreset","simBetaIterations","simBetaDuration","simEnvironment","simTarget","simLust",
  "simHeroicPresence","simConsumes","simReaction","simProf1","simProf2","simSeeds"];
const fixedInExport=new Set(["simEnvironment","simTarget","simLust","simHeroicPresence","simConsumes","simReaction","simProf1","simProf2"]);
let template=null,worker=null,serial=0,timeout=null,loaded=null,lastSignature=null,busy=false,lastCharacter=null;
let inFlight=null,fileSequence=0;
const cache=new Map();
function status(t,error=false){
 $("simBetaStatus").textContent=t;
 $("simBetaStatus").style.color=error?"var(--red)":"";
}
function useFull(s){
 return $("simBetaPreset").value==="auto"&&!s?.manualSpec&&s?.full?.player?.rotation?.priorityList?.length&&s.player.talentsString;
}
function importedProfessions(s){
 return [...new Set((s?.professions||[]).map(x=>enumValue(x?.name??x,professions,"profession")).filter(n=>n>0&&n<=11))].slice(0,2);
}
for(const id of ["simProf1","simProf2"]){
 $(id).add(new Option("Not specified","0"));
 for(const [name,n] of Object.entries(professions))$(id).add(new Option(name[0].toUpperCase()+name.slice(1),String(n)));
}
function getSnapshot(){
 const s=window.gearLabSimInputs?.();
 if(!s?.name)throw Error("Import a character first.");
 if(Number(s.level)&&Number(s.level)!==80)throw Error("Combat presets require level 80.");
 if(s.unassigned)throw Error("Resolve all equipment slots before simulating.");
 if(!s.valid)throw Error("Resolve incompatible weapons, duplicate unique items or gem restrictions.");
 if(!s.equipped?.items?.some(x=>x.id)||!s.candidate?.items?.some(x=>x.id))throw Error("No equipment to simulate.");
 return s;
}
function signature(s){
 const pool=Object.values(s.pool||{}).map(rows=>rows.map(i=>[i?.id,i?.gems,i?.enchant]));
 return JSON.stringify([s.name,s.realm,s.classKey,s.race,s.spec,s.level,s.professions,s.manualSpec,s.player,s.full,pool,
   s.equipped,s.candidate,controls.map(id=>$(id).type==="checkbox"?$(id).checked:$(id).value)]);
}
function terminate(){
 if(worker)worker.terminate();
 worker=null;
 clearTimeout(timeout);
 timeout=null;
}
function syncControls(){
 const s=window.gearLabSimInputs?.(),chosen=$("simBetaPreset").value;
 const external=chosen==="custom"||useFull(s);
 const solo=$("simEnvironment").value==="solo";
 for(const id of controls)$(id).disabled=busy||!!(external&&fixedInExport.has(id))||(solo&&["simLust","simHeroicPresence"].includes(id));
 $("simBetaRun").disabled=$("simPool").disabled=$("simBetaFile").disabled=busy;
 $("simBetaCancel").disabled=!busy;
 $("simProgress").hidden=!busy;
 let text="Import a level 80 character to select a build.";
 if(s){
   const selected=chosen==="auto"?presetFor(s):chosen;
   const option=Array.from($("simBetaPreset").options).find(o=>o.value===selected);
   const build=external?"Full simulator export":option?.textContent||"Choose a damage profile for "+s.spec;
   const count=gear=>gear.items.reduce((n,x)=>n+(x.id?1:0),0);
   text=s.name+" · "+build+" · "+count(s.equipped)+" → "+count(s.candidate)+" items";
   if(!external&&chosen==="auto"&&!s.manualSpec&&s.player?.talentsString)text+=" · imported talents";
   if(!external&&s.assumed&&chosen==="auto")text+=" · verify assumed spec";
 }
 $("simBetaSetup").textContent=text;
}
function stop(){
 serial++;busy=false;inFlight=null;
 terminate();syncControls();
}
function invalidate(){
 syncControls();
 if(!lastSignature&&!inFlight)return;
 let now;
 try{now=signature(getSnapshot());}catch(_){now=null;}
 if((inFlight&&inFlight!==now)||(lastSignature&&lastSignature!==now)){
   if(busy)stop();
   $("simBetaResults").hidden=true;
   lastSignature=null;
   status("Gear or settings changed. Run a new comparison.");
 }
}
function syncCharacter(){
 const s=window.gearLabSimInputs?.();
 if(!s){invalidate();return;}
 const key=JSON.stringify([s.name,s.realm,s.classKey,s.race,s.spec,s.professions,s.player?.talentsString]);
 if(key!==lastCharacter){
   if(busy)stop();
   fileSequence++;
   template=null;$("simBetaFile").value="";$("simBetaPreset").value="auto";
   const prof=importedProfessions(s);
   $("simProf1").value=String(prof[0]||0);$("simProf2").value=String(prof[1]||0);
   $("simBetaResults").hidden=true;lastSignature=null;
   lastCharacter=key;
   status("Ready · select gear, then run a comparison.");
   for(const o of $("simBetaPreset").options){
     if(o.value==="auto"||o.value==="custom")continue;
     o.hidden=o.disabled=!o.value.startsWith(s.classKey+":");
   }
 }
 invalidate();
}
new MutationObserver(syncCharacter).observe($("gearRows"),{childList:true});
syncCharacter();
for(const id of controls)$(id).addEventListener("change",invalidate);
$("simBetaFile").addEventListener("change",async e=>{
 const file=e.target.files?.[0],ticket=++fileSequence;
 if(!file)return;
 try{
  if(file.size>15*1024*1024)throw Error("Settings file exceeds 15 MB.");
  const x=JSON.parse(await file.text());
  if(ticket!==fileSequence||busy)return;
  requestFromTemplate(x);
  template=x;$("simBetaPreset").value="custom";
  $("simBetaResults").hidden=true;lastSignature=null;
  syncControls();status("Loaded "+file.name+". Check the rotation and talents before running.");
 }catch(error){status(error.message,true);}
});
function requestFromTemplate(x){
 x=x.request??x;
 if(x.raid){const a=copy(x);const parties=a.raid.parties||[];const players=parties.flatMap(p=>p.players||[]).filter(p=>p&&enumValue(p.class,classes,"class"));if(players.length!==1||parties[0]?.players?.[0]!==players[0])throw Error("Import a single-player RaidSimRequest (first player in first party).");if(!a.encounter)throw Error("Missing encounter settings.");return a;}
 if(!x.player||!x.encounter)throw Error("Full individual settings must include player and encounter.");
 return {raid:{parties:[{players:[copy(x.player)],buffs:copy(x.partyBuffs||{})}],numActiveParties:1,buffs:copy(x.raidBuffs||{}),debuffs:copy(x.debuffs||{}),tanks:copy(x.tanks||[]),targetDummies:Number(x.targetDummies)||0},encounter:copy(x.encounter),simOptions:{}};
}
function selectedOptions(){
 return {
  environment:$("simEnvironment").value,mobType:$("simTarget").value,
  bloodlust:$("simLust").checked,heroicPresence:$("simHeroicPresence").checked,
  consumes:$("simConsumes").value,reaction:Number($("simReaction").value),
  professions:[$("simProf1"),$("simProf2")].map(x=>Number(x.value)).filter(Boolean)
 };
}
async function requestFor(s){
 const choice=$("simBetaPreset").value;
 let req,label;
 if(choice==="custom"||useFull(s)){
   const source=choice==="custom"?template:s.full;
   if(!source)throw Error("Open advanced settings and select a full Poli93 JSON file.");
   req=requestFromTemplate(source);label="Imported build, APL and raid settings";
 }else{
   const selected=choice==="auto"?presetFor(s):choice;
   if(!loaded){
     const response=await fetch("./sim-presets.json?v="+BUILD,{signal:AbortSignal.timeout(20000)});
     if(!response.ok)throw Error("Preset download failed (HTTP "+response.status+")");
     loaded=await response.json();
   }
   const preset=loaded.presets[selected];
   if(!preset)throw Error("No DPS rotation for "+s.spec+". Select a damage profile or import a matching APL. This tool does not measure healing.");
   const player=copy(preset.player);
   if(player.class!==classes[s.classKey])throw Error("Selected preset is for a different class.");
   player.race=enumValue(s.race,races,"race");
   if(!player.race)throw Error("Character race missing. Import a character including race or use full settings.");
   const options=selectedOptions();
   if(options.professions.length===2&&options.professions[0]===options.professions[1])throw Error("Select two different professions.");
   [player.profession1,player.profession2]=options.professions;
   player.reactionTimeMs=options.reaction;
   let source="preset talents, glyphs and APL";
   if(choice==="auto"&&!s.manualSpec&&s.player?.talentsString){
     player.talentsString=s.player.talentsString;
     if(s.player.glyphs)player.glyphs=copy(s.player.glyphs);
     source="imported talents · "+(s.player.glyphs?"imported":"preset")+" glyphs";
     // Reuse the matching specialization options only, never gear, bonus stats or databases.
     const specField=Object.keys(player).find(k=>player[k]?.options&&s.player[k]?.options);
     if(specField)player[specField]=copy(s.player[specField]);
     if(s.player.rotation?.priorityList?.length){
       player.rotation=copy(s.player.rotation);source+=" · imported APL";
     }else source+=" · preset APL";
   }
   req={raid:{parties:[{players:[player]}],numActiveParties:1},encounter:copy(loaded.encounter),simOptions:{}};
   configureEncounter(req,preset,selected,options);
   const buffs=[$("simEnvironment").selectedOptions[0].textContent];
   if(options.environment!=="solo"&&options.bloodlust)buffs.push("Bloodlust");
   if(options.environment!=="solo"&&options.heroicPresence)buffs.push("Heroic Presence");
   if(options.consumes)buffs.push($("simConsumes").selectedOptions[0].textContent);
   label=preset.name+" · "+source+" · "+$("simTarget").selectedOptions[0].textContent+" · "+buffs.join(" + ");
 }
 const p=req.raid.parties[0].players[0];
 if(enumValue(p.class,classes,"class")!==classes[s.classKey])throw Error("Simulation class does not match the character.");
 const knownRace=enumValue(s.race,races,"race"),presetRace=enumValue(p.race,races,"race");
 if(!presetRace)throw Error("Simulation race missing.");
 if(knownRace&&knownRace!==presetRace)throw Error("Simulation race does not match the character.");
 p.class=classes[s.classKey];p.race=presetRace;
 for(const field of ["profession1","profession2"])if(p[field])p[field]=enumValue(p[field],professions,"profession");
 if(!p.talentsString||!p.rotation?.priorityList?.length)throw Error("Choose an explicit rotation and talents in Poli93 and export Full Settings.");
 if(!req.encounter.targets?.length)throw Error("Encounter has no target.");
 p.name=s.name;p.enableItemSwap=false;delete p.itemSwap;delete p.database;
 const duration=Number($("simBetaDuration").value),iterations=Number($("simBetaIterations").value);
 if(![60,120,180,300,600].includes(duration)||![100,500,1000,3000,6000,10000].includes(iterations))throw Error("Invalid simulation settings");
 Object.assign(req.encounter,{duration,durationVariation:0,useHealth:false});
 const seed=$("simSeeds").value==="new"?1+crypto.getRandomValues(new Uint32Array(1))[0]:20261207;
 req.simOptions={saveAllValues:true,iterations,randomSeed:String(seed)};
 return {req,label,duration,iterations,seed};
}
// The same seed schedules matching iterations. Use the observed variance
// of their differences, including covariance between the two runs.
function pairedInterval(a,b,n,comparisons=1){
 if(a?.length!==n||b?.length!==n||n<2)return null;
 let mean=0,m2=0;
 for(let i=0;i<n;i++){
  const diff=b[i]-a[i],delta=diff-mean;
  if(!Number.isFinite(diff))return null;
  mean+=delta/(i+1);
  m2+=delta*(diff-mean);
 }
 const critical=[0,1.95996,2.2414,2.39398,2.49771,2.57583,2.63826,2.69011,2.73437,2.77292,2.80703,2.8376,2.86526,2.89051,2.91373,2.9352,2.95517,2.97382,2.99132,3.00779,3.02334];
 const half=critical[comparisons]*Math.sqrt(Math.max(0,m2)/(n*(n-1)));
 return {low:mean-half,high:mean+half};
}
const signed=n=>(n>0?"+":"")+n.toFixed(2);
function verdict(ci){
 if(!ci)return "Uncertainty unavailable";
 if(ci.low===0&&ci.high===0)return "No observed difference";
 return ci.low>0?"Likely gain":ci.high<0?"Likely loss":"Too close to call";
}
function present(rows,setup,s,pool,sig,excluded){
 const first=rows[0].metrics;
 for(const r of rows){
   r.delta=r.metrics.avg-first.avg;
   r.ci=pairedInterval(first.values,r.metrics.values,setup.iterations,rows.length-1);
 }
 if(pool)rows.sort((a,b)=>b.metrics.avg-a.metrics.avg);
 const top=pool?rows[0]:rows[1],delta=top.delta;
 const uncertain=!top.ci||(top.ci.low<=0&&top.ci.high>=0);
 const color=uncertain||!delta?"var(--text)":delta>0?"var(--green)":"var(--red)";
 $("simBetaEquipped").textContent=fmt(first.avg);
 $("simBetaCandidate").previousElementSibling.textContent=pool?"Highest mean DPS":"Simulated Candidate DPS";
 $("simBetaCandidate").textContent=fmt(top.metrics.avg);
 $("simBetaGain").textContent=signed(100*delta/first.avg)+"%";
 $("simBetaDelta").textContent=signed(delta)+" DPS";
 $("simBetaGain").style.color=$("simBetaDelta").style.color=color;
 const adjusted=rows.length>2?"adjusted for "+(rows.length-1)+" comparisons":"paired";
 $("simBetaSpread").textContent=(pool&&top.metrics===first?"Equipped has the highest observed mean. See alternatives below.":verdict(top.ci)+(top.ci?" · Approx. 95% interval "+intervalText(top.ci)+" DPS vs Equipped.":""))+
   " Sampling noise only ("+adjusted+").";
 $("simBetaResultLabel").textContent=[s.name,setup.label,fmt(setup.iterations)+" fights/set",setup.duration+" s","seed "+setup.seed].join(" · ");
 showAudit(first,top.metrics,pool?"Top set":"Candidate");
 const ranking=$("simRanking");ranking.replaceChildren();
 if(pool){
   const table=document.createElement("table");
   const head=table.createTHead().insertRow();
   for(const name of ["Changes","DPS","Δ DPS","95% interval vs equipped","Result",""])head.append(element("th",name));
   const body=table.createTBody();
   for(const row of rows){
     const tr=body.insertRow(),base=row.metrics===first;
     for(const value of [row.label,fmt(row.metrics.avg),signed(row.delta),base?"—":intervalText(row.ci),base?"Baseline":verdict(row.ci)])tr.insertCell().textContent=value;
     const button=element("button","Apply","compact");
     button.onclick=()=>{if(signature(getSnapshot())===sig)window.gearLabApplySet(row.gear);};
     tr.insertCell().append(button);
   }
   ranking.append(table);
   if(excluded.length){
     const box=element("details");
     box.append(element("summary",excluded.length+" incompatible combinations excluded"));
     for(const msg of excluded)box.append(element("p",msg));
     ranking.append(box);
   }
 }
 lastSignature=sig;$("simBetaResults").hidden=false;
 status("Finished · "+rows.length+" sets compared"+(excluded.length?" · "+excluded.length+" incompatible sets excluded":"")+".");
}
function intervalText(ci){return ci?"["+signed(ci.low)+", "+signed(ci.high)+"]":"—";}
function element(tag,text,cls){
 const el=document.createElement(tag);
 if(text!=null)el.textContent=text;
 if(cls)el.className=cls;
 return el;
}
function showAudit(a,b,label){
 const panel=$("simAudit");
 panel.replaceChildren();
 if(a.gemCount>b.gemCount||a.enchantCount>b.enchantCount)
   panel.append(element("p",label+" has fewer gems or enchants. Verify the replacement before interpreting its DPS.","simWarning"));
 for(const [name,m] of [["Equipped",a],[label,b]]){
   const notes=m.notes.filter(v=>v.includes("inactive")||v.includes("Requires"));
   if(notes.length)panel.append(element("p",name+" · "+notes.join(" "),"simWarning"));
 }
 if(!a.gemCount&&!b.gemCount)panel.append(element("p","No gem IDs reported. Simulation uses empty sockets.","simWarning"));
 const details=element("details");
 details.append(element("summary","Combat stats, set bonuses and gear checks"));
 const table=element("table"),head=table.createTHead().insertRow();
 for(const h of ["Engine values","Equipped",label,"Δ"])head.append(element("th",h));
 const body=table.createTBody();
 function add(name,v,w){
   if(!Number.isFinite(v)||!Number.isFinite(w))return;
   const tr=body.insertRow();
   for(const x of [name,fmt(v),fmt(w),Math.abs(w-v)<.005?"—":signed(w-v)])tr.insertCell().textContent=x;
 }
 add("Gems",a.gemCount,b.gemCount);
 add("Enchants",a.enchantCount,b.enchantCount);
 if(a.petDps||b.petDps)add("Pet DPS (included)",a.petDps,b.petDps);
 if(a.dtps||b.dtps)add("Damage taken / s",a.dtps,b.dtps);
 if(a.oom||b.oom)add("Seconds out of mana",a.oom,b.oom);
 if(a.misses||b.misses)add("Misses / resists per fight",a.misses,b.misses);
 if(a.dodges||b.dodges)add("Dodges per fight",a.dodges,b.dodges);
 if(a.parries||b.parries)add("Parries per fight",a.parries,b.parries);
 const fields={0:"Strength",1:"Agility",2:"Stamina",3:"Intellect",4:"Spirit",5:"Spell power",7:"Spell hit rating",
  8:"Spell crit rating",9:"Spell haste rating",11:"Attack power",12:"Melee hit rating",13:"Melee crit rating",
  14:"Melee haste rating",15:"Armor penetration",16:"Expertise rating",20:"Armor",21:"Ranged attack power",28:"Health"};
 for(const [i,name] of Object.entries(fields)){
  const v=a.finalStats?.[i],w=b.finalStats?.[i];
  if(v||w)add(name,v,w);
 }
 details.append(table,element("p","Character stats include selected buffs and talents before temporary combat effects.","hint"));
 for(const [name,m] of [["Equipped",a],[label,b]]){
   details.append(element("strong",name),element("p",(m.sets||[]).join(" · ")||"No active set bonus"),element("p",m.notes.join(" "),"hint"));
 }
 const warnings=new Set([...(a.rotationWarnings||[]),...(b.rotationWarnings||[])]);
 if(warnings.size){
   const info=element("details");
   info.append(element("summary","Rotation diagnostics ("+warnings.size+")"),
    element("p","Some optional actions depend on race, profession, gear, available targets or consumables."));
   for(const warning of warnings)info.append(element("p",warning,"hint"));
   details.append(info);
 }
 panel.append(details);
 const sources=element("details"),damageTable=element("table"),damageHead=damageTable.createTHead().insertRow();
 sources.append(element("summary","DPS by ability and pet"));
 const names=new Set([...Object.keys(a.sources),...Object.keys(b.sources)]);
 for(const h of ["Source","Equipped",label,"Δ DPS"])damageHead.append(element("th",h));
 const damageBody=damageTable.createTBody();
 const order=name=>(a.sources[name]||0)+(b.sources[name]||0);
 for(const name of [...names].sort((x,y)=>order(y)-order(x))){
   const tr=damageBody.insertRow(),v=a.sources[name]||0,w=b.sources[name]||0;
   for(const value of [name,fmt(v),fmt(w),signed(w-v)])tr.insertCell().textContent=value;
 }
 sources.append(damageTable,element("p","Averages per second across all fights. Pet damage is included in total DPS.","hint"));
 panel.append(sources);
}
// Run sequential batches with disjoint seed ranges. A subsequent comparison
// can reuse exact matching batches, including the equipped baseline.
function aggregate(parts){
 const m={...parts[0]};
 m.values=parts.flatMap(p=>p.values);
 m.avg=m.values.reduce((n,x)=>n+x,0)/m.values.length;
 for(const key of ["petDps","dtps","oom","misses","dodges","parries"])
   m[key]=parts.reduce((sum,p)=>sum+(p[key]||0)*p.values.length,0)/m.values.length;
 m.sources=Object.create(null);
 for(const part of parts)for(const [name,value] of Object.entries(part.sources)){
   m.sources[name]=(m.sources[name]||0)+value*part.values.length/m.values.length;
 }
 return m;
}
async function run(pool){
 syncCharacter();if(busy)return;
 $("simBetaResults").hidden=true;lastSignature=null;busy=true;
 $("simProgress").value=0;
 const generation=++serial;
 clearTimeout(timeout);
 syncControls();
 try{
   const s=getSnapshot(),sig=signature(s);inFlight=sig;
   const rows=pool?window.gearLabPool():[{equipment:s.equipped},{equipment:s.candidate}];
   if(rows.length<2||JSON.stringify(rows[0].equipment)!==JSON.stringify(s.equipped))
     throw Error("Check equipped gear and choose at least one valid alternative.");
   status("Preparing "+rows.length+" gear sets…");
   const setup=await requestFor(s);if(serial!==generation)return;
   if(!window.Worker||!window.WebAssembly||!window.isSecureContext)throw Error("A secure browser with WebAssembly and Web Workers is required.");
   const valid=[],excluded=[];
   let index=0,offset=0,parts=[],pendingId=null,pendingKey=null;
   const chunk=Math.min(500,Math.max(100,Math.floor(90000/setup.duration)));
   const total=setup.iterations*rows.length;
   function fail(t){if(serial!==generation)return;stop();status(t,true);}
   function deadline(){
     clearTimeout(timeout);
     timeout=setTimeout(()=>fail("Simulator timed out. Check the network and try fewer iterations."),240000);
   }
   function next(){
     if(serial!==generation)return;
     while(index<rows.length){
       const row=rows[index];
       const request=copy(setup.req);
       request.raid.parties[0].players[0].equipment=row.equipment;
       const batch=Math.min(chunk,setup.iterations-offset);
       request.simOptions.iterations=batch;
       request.simOptions.randomSeed=String(setup.seed+offset);
       const key=JSON.stringify(request);
       const hit=cache.get(key);
       if(!hit){
         pendingKey=key;
         pendingId=generation+"-"+index+"-"+offset;
         deadline();
         worker.postMessage({kind:"run",id:pendingId,request});
         return;
       }
       parts.push(hit);offset+=batch;
       $("simProgress").value=(index*setup.iterations+offset)/total;
       if(offset===setup.iterations){
         row.metrics=aggregate(parts);valid.push(row);
         parts=[];offset=0;index++;
       }
     }
     if(valid.length<2)throw Error(excluded[0]||"No compatible alternatives.");
     if(signature(getSnapshot())!==sig)throw Error("Gear or settings changed. Run again.");
     present(valid,setup,s,pool,sig,excluded);
     busy=false;inFlight=null;syncControls();
     clearTimeout(timeout);
     worker.onmessage=null;worker.onerror=terminate;
     timeout=setTimeout(terminate,45000);
   }
   const warm=!!worker;
   if(!warm)worker=new Worker("./sim-worker.js?v="+BUILD);
   worker.onerror=e=>fail("Worker error: "+(e.message||"Unable to load engine"));
   worker.onmessage=e=>{
     if(serial!==generation)return;
     const d=e.data;
     try{
       if(d.kind==="error"){
         if(pool&&index>0&&d.invalidGear){
           excluded.push(rows[index].label+" · "+d.message);
           index++;parts=[];offset=0;next();return;
         }
         throw Error("Set "+(index+1)+" · "+d.message);
       }
       if(d.kind==="status"){
         status("Set "+(index+1)+"/"+rows.length+" · "+fmt(offset)+"/"+fmt(setup.iterations)+" · "+d.message);
         return;
       }
       if(d.kind==="ready"){if(d.build!==BUILD)throw Error("Outdated worker. Reload and retry.");next();return;}
       if(d.kind==="result"&&d.id===pendingId){
         cache.set(pendingKey,d.metrics);
         if(cache.size>80)cache.delete(cache.keys().next().value);
         next();
       }
     }catch(error){fail(error.message);}
   };
   deadline();if(warm)next();
 }catch(e){if(serial===generation){stop();status(e.message||String(e),true);}}
}
$("simBetaRun").addEventListener("click",()=>run(false));
$("simPool").addEventListener("click",()=>run(true));
$("simBetaCancel").addEventListener("click",()=>{stop();status("Simulation cancelled.");});
})();
