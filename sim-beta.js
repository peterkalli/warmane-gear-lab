/* Warmane Gear Lab · comparison controller for the pinned Poli93 engine. */
(function(){
"use strict";
const $=id=>document.getElementById(id);
const BUILD="simdb-8";
if(!$("simBeta"))return;
if(!globalThis.GearRules||!globalThis.GearComparison){$("simBetaStatus").textContent="Simulation rules unavailable. Reload the online app.";return;}
const {classes,races,professions,enumValue,presetFor,configureEncounter}=GearRules;
const {aggregate,rankSets,verdict}=GearComparison;
const copy=x=>JSON.parse(JSON.stringify(x));
const fmt=x=>Number(x).toLocaleString("en-US",{maximumFractionDigits:2});
const controls=["simBetaPreset","simBetaIterations","simBetaDuration","simEnvironment","simTarget","simLust",
  "simHeroicPresence","simConsumes","simReaction","simProf1","simProf2","simSeeds","simCustomSeed"];
const fixedInExport=new Set(["simEnvironment","simTarget","simLust","simHeroicPresence","simConsumes","simReaction","simProf1","simProf2"]);
let template=null,worker=null,serial=0,timeout=null,loaded=null,lastSignature=null,busy=false,lastCharacter=null;
let inFlight=null,fileSequence=0,checkingGems=false;
const cache=new Map();
function status(t,error=false){
 $("simBetaStatus").textContent=t;
 $("simBetaStatus").style.color=error?"var(--red)":"";
 if(busy&&lastSignature)$("simRecheckProgress").textContent=t;
}
function useFull(s){
 return $("simBetaPreset").value==="auto"&&!s?.manualSpec&&s?.full?.player?.rotation?.priorityList?.length&&s.player.talentsString;
}
// A manual specialization still identifies a specific Armory tree. A
// manually chosen simulation profile always uses the preset instead.
function selectedBuild(s){
 if($("simBetaPreset").value!=="auto")return null;
 if(!s.manualSpec&&s.player?.talentsString)return s.player;
 return s.armoryBuild||null;
}
function buildLabel(s,player){
 const source=player===s.armoryBuild?"Armory":"imported";
 return source+" talents"+(player===s.armoryBuild?" "+player.points.join("/"):"")+" · "+
   (player.glyphs?source:"preset")+" glyphs";
}
function importedProfessions(s){
 return [...new Set((s?.professions||[]).map(x=>enumValue(x?.name??x,professions,"profession")).filter(n=>n>0&&n<=11))].slice(0,2);
}
for(const id of ["simProf1","simProf2"]){
 $(id).add(new Option("Not specified","0"));
 for(const [name,n] of Object.entries(professions))$(id).add(new Option(name[0].toUpperCase()+name.slice(1),String(n)));
}
function getSnapshot(pool=false){
 const s=window.gearLabSimInputs?.();
 if(!s?.name)throw Error("Import a character first.");
 if(Number(s.level)&&Number(s.level)!==80)throw Error("Combat presets require level 80.");
 if(s.unassigned)throw Error("Resolve all equipment slots before simulating.");
 if(!s.equipped?.items?.some(x=>x.id)||!pool&&!s.candidate?.items?.some(x=>x.id))throw Error("No equipment to simulate.");
 return s;
}
function signature(s){
 const pool=Object.entries(s.pool||{}).map(([slot,rows])=>[slot,rows.map(i=>[i?.id,i?.gems,i?.enchant])]);
 return JSON.stringify([s.name,s.realm,s.classKey,s.race,s.spec,s.level,s.professions,s.manualSpec,s.player,s.armoryBuild,s.full,s.topGearOff,pool,
   s.equipped,s.candidate,checkingGems?window.gearLabGemProposal?.():null,
   controls.map(id=>$(id).type==="checkbox"?$(id).checked:$(id).value)]);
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
 const icc=$("simEnvironment").value==="icc";
 $("simEncounter").hidden=!!external;
 $("simIcc").hidden=icc&&$("simLust").checked;
 $("simIcc").disabled=busy||!!external;
 $("simEncounterInfo").textContent="1 level 83 boss · "+(solo?"Solo, no external raid buffs":
   (icc?"Raid buffs + ICC 30%":"Raid buffs")+($("simLust").checked?" + Bloodlust":" without Bloodlust"));
 const personalLust=solo&&s?.classKey==="shaman";
 $("simLustLabel").textContent=personalLust?"Cast Bloodlust / Heroism in Solo":"Bloodlust / Heroism in raids";
 $("simSeedField").hidden=$("simSeeds").value!=="custom";
 for(const id of controls)$(id).disabled=busy||!!(external&&fixedInExport.has(id))||
   (solo&&(id==="simHeroicPresence"||id==="simLust"&&!personalLust));
 $("simBetaRun").disabled=$("simPool").disabled=$("runChoices").disabled=$("simBetaFile").disabled=busy;
 $("simGemCheck").disabled=$("applyGemPlan").disabled=$("undoGemPlan").disabled=busy;
 for(const id of ["simReference","simInspect","simRecheck","simRecheckFights"])$(id).disabled=busy;
 $("simRecheck").hidden=busy&&!!lastSignature;
 $("simCancelRecheck").hidden=$("simRecheckProgress").hidden=!busy||!lastSignature;
 $("simRanking").inert=busy;
 $("simBetaCancel").disabled=!busy;
 $("simProgress").hidden=!busy;
 let text="Import a level 80 character to select a build.";
 const warnings=[];
 if(s){
   const selected=chosen==="auto"?presetFor(s):chosen;
   const option=Array.from($("simBetaPreset").options).find(o=>o.value===selected);
   const build=external?"Full simulator export":option?.textContent||"Choose a damage profile for "+s.spec;
   const count=gear=>gear.items.reduce((n,x)=>n+(x.id?1:0),0);
   text=s.name+" · "+build+" · "+count(s.equipped)+" → "+count(s.candidate)+" items";
   if(!external&&chosen==="auto"&&s.fromShield)text+=" · Auto used the equipped shield";
   const player=selectedBuild(s);
   if(!external&&option)text+=" · "+(player?buildLabel(s,player):"preset talents and glyphs");
   if(!external&&s.assumed&&chosen==="auto")text+=" · verify assumed spec";
   if(!external){
     const equipped=GearRules.offHandWarning(selected,s.equippedOffHand);
     const candidate=GearRules.offHandWarning(selected,s.candidateOffHand);
     if(equipped)warnings.push((equipped===candidate?"Both sets":"Equipped")+" · "+equipped);
     if(candidate&&equipped!==candidate)warnings.push("Candidate · "+candidate);
   }
   if(count(s.equipped)&&!s.equipped.items.some(i=>i.enchant||i.gems?.some(Boolean)))
     warnings.push("Equipped has no reported gems or enchants. Sync Armory or import the saved Armory summary HTML to include them.");
 }
 $("simBetaSetup").textContent=text;
 $("simGearAlert").textContent=warnings.join(" ");
 $("simGearAlert").hidden=!warnings.length;
 window.gearLabRefreshGems?.();
}
function stop(){
 serial++;busy=false;inFlight=null;
 terminate();syncControls();
}
function invalidate(){
 syncControls();
 if(!lastSignature&&!inFlight)return;
 let now;
 try{now=signature(getSnapshot(true));}catch(_){now=null;}
 if((inFlight&&inFlight!==now)||(lastSignature&&lastSignature!==now)){
   if(busy)stop();
   clearGemVerdict();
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
   clearGemVerdict();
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
$("simIcc").addEventListener("click",()=>{
 $("simEnvironment").value="icc";
 $("simLust").checked=true;
 invalidate();
});
$("simBetaFile").addEventListener("change",async e=>{
 const file=e.target.files?.[0],ticket=++fileSequence;
 if(!file)return;
 try{
  if(file.size>15*1024*1024)throw Error("Settings file exceeds 15 MB.");
  const x=JSON.parse(await file.text());
  if(ticket!==fileSequence||busy)return;
  requestFromTemplate(x);
  template=x;$("simBetaPreset").value="custom";
  clearGemVerdict();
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
window.gearLabGemContext=()=>{
 const s=window.gearLabSimInputs?.(),choice=$("simBetaPreset").value;
 if(!s)return null;
 const source=choice==="custom"?template:useFull(s)?s.full:null;
 if(choice==="custom"&&!source)throw Error("Import a simulator settings file or select a build first.");
 if(source){
   const {raid}=requestFromTemplate(source),party=raid.parties[0],player=party.players[0];
   if(enumValue(player.class,classes,"class")!==classes[s.classKey])throw Error("Simulation class does not match the character.");
   const race=enumValue(player.race,races,"race"),knownRace=enumValue(s.race,races,"race");
   if(knownRace&&race&&knownRace!==race)throw Error("Simulation race does not match the character.");
   const spec=player.talentsString?window.gearLabPlayerSpec(player):s.spec;
   const debuff=raid.debuffs?.misery||[2,"TristateEffectImproved"].includes(raid.debuffs?.faerieFire);
   return {profile:presetFor({...s,player,spec}),race,professions:[player.profession1,player.profession2]
     .map(v=>enumValue(v,professions,"profession")).filter(Boolean),
     talents:player.talentsString,glyphs:player.glyphs,spellDebuff:debuff?3:0,
     vengeance:!player.retributionPaladin?.options?.seal,
     heroicPresence:!!party.buffs?.heroicPresence,raid:!!raid.buffs&&Object.values(raid.buffs).some(Boolean),
     icc:!!raid.buffs?.strengthOfWrynn,external:true};
 }
 const opts=selectedOptions();
 const player=selectedBuild(s);
 return {profile:choice==="auto"?presetFor(s):choice,professions:opts.professions,
   talents:player?.talentsString,glyphs:player?.glyphs,vengeance:!player?.retributionPaladin?.options?.seal,
   heroicPresence:opts.environment!=="solo"&&opts.heroicPresence,
   raid:opts.environment!=="solo",icc:opts.environment==="icc"};
};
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
   const build=selectedBuild(s);
   if(build){
     player.talentsString=build.talentsString;
     if(build.glyphs)player.glyphs=copy(build.glyphs);
     source=buildLabel(s,build);
     // Reuse the matching specialization options only, never gear, bonus stats or databases.
     const specField=Object.keys(player).find(k=>player[k]?.options&&build[k]?.options);
     if(specField)player[specField]=copy(build[specField]);
     if(build.rotation?.priorityList?.length){
       player.rotation=copy(build.rotation);source+=" · imported APL";
     }else source+=" · preset APL";
   }
   req={raid:{parties:[{players:[player]}],numActiveParties:1},encounter:copy(loaded.encounter),simOptions:{}};
   configureEncounter(req,preset,selected,options);
   const buffs=[$("simEnvironment").selectedOptions[0].textContent];
   if(options.bloodlust){
     if(options.environment!=="solo")buffs.push("Bloodlust");
     else if(s.classKey==="shaman")buffs.push("self-cast Bloodlust");
   }
   if(options.environment!=="solo"&&options.heroicPresence)buffs.push("Heroic Presence");
   if(options.consumes)buffs.push($("simConsumes").selectedOptions[0].textContent);
   label=preset.name+" · "+source+" · 1 level 83 "+$("simTarget").selectedOptions[0].textContent+" · "+buffs.join(" + ");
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
 const mode=$("simSeeds").value;
 const seed=mode==="new"?randomSeed():mode==="custom"?Number($("simCustomSeed").value):20261207;
 if(!Number.isInteger(seed)||seed<1||seed>2**32)throw Error("Starting seed must be an integer from 1 to 4294967296.");
 req.simOptions={saveAllValues:true,iterations,randomSeed:String(seed)};
 return {req,label,duration,iterations,seed};
}
function randomSeed(){return 1+crypto.getRandomValues(new Uint32Array(1))[0];}
const signed=n=>Math.abs(n)<.005?"0.00":(n>0?"+":"")+n.toFixed(2);
function clearGemVerdict(){
 $("gemVerdict").hidden=true;
 $("applyGemPlan").textContent="Apply gems to Candidate";
}
function showGemVerdict(ci,iterations){
 const note=$("gemVerdict");
 const message=ci.high<0?"Keep your current gems for this encounter.":
   ci.low>0?"The proposed gems improved simulated DPS.":
   "No clear DPS improvement. Consider keeping your gems.";
 note.textContent=message+" "+signed(ci.mean)+" DPS · 95% interval "+intervalText(ci)+
   " · "+fmt(iterations)+" fights per set.";
 note.style.color=ci.low>0?"var(--green)":ci.high<0?"var(--red)":"var(--gold)";
 note.hidden=false;
 if(ci.high<0)$("applyGemPlan").textContent="Apply anyway to Candidate";
}
function present(rows,setup,s,pool,sig,excluded){
 const {ranked,comparisons,interval,close}=rankSets(rows,setup.iterations);
 const equipped=rows[0],leader=ranked[0];
 const rank=row=>"#"+(ranked.indexOf(row)+1);
 const name=row=>pool?rank(row)+(row===equipped?" Equipped":""):row.label||(row===equipped?"Equipped":"Candidate");
 const reference=$("simReference"),inspect=$("simInspect"),ranking=$("simRanking");
 $("simBetaResultLabel").textContent=[s.name,setup.label,fmt(setup.iterations)+" fights/set",setup.duration+" s","seed "+setup.seed].join(" · ");
 $("simPair").hidden=!pool;
 $("simLeader").hidden=!pool;
 $("simRecheckBox").hidden=!pool;
 $("simRecheckFights").value=String(Math.max(1000,setup.iterations));
 $("simRecheck").onclick=null;
 reference.onchange=inspect.onchange=null;
 ranking.replaceChildren();
 let base=equipped,selected=pool?ranked.find(row=>row!==base):rows[1];
 function compare(){
   status("Finished · "+rows.length+" sets compared"+(excluded.length?" · "+excluded.length+" incompatible sets excluded":"")+".");
   $("simRecheckResult").replaceChildren();
   const a=base.metrics,b=selected.metrics,ci=interval(base,selected);
   const color=ci.low>0?"var(--green)":ci.high<0?"var(--red)":"var(--text)";
   $("simBetaEquipped").previousElementSibling.textContent=name(base)+" DPS";
   $("simBetaCandidate").previousElementSibling.textContent=name(selected)+" DPS";
   $("simBetaEquipped").textContent=fmt(a.avg);
   $("simBetaCandidate").textContent=fmt(b.avg);
   $("simBetaGain").textContent=signed(100*ci.mean/a.avg)+"%";
   $("simBetaDelta").textContent=signed(ci.mean)+" DPS";
   $("simBetaGain").style.color=$("simBetaDelta").style.color=color;
   $("simBetaSpread").textContent=verdict(ci)+" · "+name(selected)+" vs "+name(base)+
     " · Approx. 95% interval "+intervalText(ci)+" DPS. Sampling noise only"+
     (comparisons>1?" (adjusted for all "+comparisons+" pairs).":".");
   showAudit(a,b,name(base),name(selected));
   if(checkingGems)showGemVerdict(ci,setup.iterations);
   if(pool){
     reference.value=ranked.indexOf(base);
     inspect.value=ranked.indexOf(selected);
     showRanking();
   }
 }

 function showRanking(){
   const table=document.createElement("table");
   table.setAttribute("aria-label","Top Gear ranked by average DPS");
   const head=table.createTHead().insertRow();
   for(const title of ["Rank","Changes from equipped","Mean DPS","Δ DPS vs "+name(base)+" · 95% interval","Result","Actions"])
     head.append(element("th",title));
   const body=table.createTBody();
   const extent=Math.max(1,...ranked.filter(r=>r!==base).flatMap(r=>{
     const ci=interval(base,r);
     return [Math.abs(ci.low),Math.abs(ci.high)];
   }));
   for(const row of ranked){
     const tr=body.insertRow(),ci=interval(base,row);
     if(row===selected)tr.className="simSelected";
     tr.insertCell().textContent=rank(row);
     const changes=tr.insertCell();
     changes.append(element("div",row.label));
     if(row===leader)changes.append(element("span","Highest mean","blue"));
     else if(close.includes(row))changes.append(element("span","Too close to #1","gold"));
     const issues=gearChecks(row.metrics);
     if(issues.length)changes.append(element("small",issues.join(" "),"gold"));
     tr.insertCell().textContent=fmt(row.metrics.avg);
     const diff=tr.insertCell();
     if(ci){
       diff.append(element("strong",signed(ci.mean))," ",element("span",intervalText(ci),"muted"));
       diff.append(intervalPlot(ci,extent));
     }else diff.textContent="—";
     tr.insertCell().textContent=ci?verdict(ci):"Reference";
     const actions=tr.insertCell();
     if(ci){
       const review=element("button",row===selected?"Inspecting":"Inspect","compact");
       review.disabled=row===selected;
       review.setAttribute("aria-label","Inspect set "+rank(row));
       review.onclick=()=>{
         selected=row;compare();
         inspect.focus({preventScroll:true});
         $("simPair").scrollIntoView({block:"nearest"});
       };
       actions.append(review);
     }
     const apply=element("button","Apply","compact");
     apply.setAttribute("aria-label","Apply set "+rank(row)+" to Candidate");
     apply.onclick=()=>{
       if(signature(getSnapshot(true))===sig)window.gearLabApplySet(row.gear);
     };
     actions.append(apply);
   }
   ranking.replaceChildren(table);
   if(excluded.length){
     const box=element("details");
     box.append(element("summary",excluded.length+" incompatible sets excluded"));
     for(const msg of excluded)box.append(element("p",msg));
     ranking.append(box);
   }
 }

 if(pool){
   $("simLeader").textContent=name(leader)+" has the highest mean at "+fmt(leader.metrics.avg)+" DPS. "+
     (close.length?close.length+(close.length===1?" other set is":" other sets are")+" too close to call. Try more fights with a new sample.":
       "Its 95% intervals show a gain over each other tested set.");
   for(const select of [reference,inspect]){
     select.replaceChildren();
     ranked.forEach((row,i)=>select.add(new Option(rank(row)+" · "+row.label,String(i))));
   }
   $("simRecheck").onclick=()=>{
     const iterations=Number($("simRecheckFights").value);
     if(![1000,3000,6000,10000].includes(iterations))return;
     // Keep the new confirmation sample disjoint from the ranking sample.
     let seed;
     do{seed=randomSeed();}while(seed<setup.seed+setup.iterations&&seed+iterations>setup.seed);
     const pair=[base,selected].map(row=>({equipment:row.equipment,label:name(row)}));
     $("simRecheckResult").replaceChildren();
     run(false,{sig,pair,setup:{...setup,iterations,seed}});
   };
   reference.onchange=()=>{
     const next=ranked[Number(reference.value)];
     if(next===selected)selected=base;
     base=next;compare();
   };
   inspect.onchange=()=>{
     const next=ranked[Number(inspect.value)];
     if(next===base)base=selected;
     selected=next;compare();
   };
 }
 compare();
 lastSignature=sig;$("simBetaResults").hidden=false;
}

function intervalPlot(ci,extent){
 const plot=element("div",null,"intervalPlot");
 plot.setAttribute("aria-hidden","true");
 const line=element("span"),dot=element("i");
 plot.style.color=ci.low>0?"var(--green)":ci.high<0?"var(--red)":"var(--gold)";
 line.style.left=50+50*ci.low/extent+"%";
 line.style.width=50*(ci.high-ci.low)/extent+"%";
 dot.style.left=50+50*ci.mean/extent+"%";
 plot.append(line,dot);
 return plot;
}
function gearChecks(m){
 const notes=m.notes.filter(v=>v.includes("inactive")||v.includes("Requires")||v.includes("empty")||v.includes("No enchants"));
 if(m.weaponWarning)notes.unshift(m.weaponWarning);
 return notes;
}
function intervalText(ci){return ci?"["+signed(ci.low)+", "+signed(ci.high)+"]":"—";}
function element(tag,text,cls){
 const el=document.createElement(tag);
 if(text!=null)el.textContent=text;
 if(cls)el.className=cls;
 return el;
}
function showAudit(a,b,base,label){
 const panel=$("simAudit");
 panel.replaceChildren();
 if(a.gemCount>b.gemCount||a.enchantCount>b.enchantCount)
   panel.append(element("p",label+" has fewer gems or enchants. Verify the replacement before interpreting its DPS.","simWarning"));
 const alreadyShown=$("simGearAlert").textContent;
 for(const [name,m] of [[base,a],[label,b]]){
   const notes=gearChecks(m).filter(note=>note!==m.weaponWarning||!alreadyShown.includes(note));
   if(notes.length)panel.append(element("p",name+" · "+notes.join(" "),"simWarning"));
 }
 if(!a.gemCount&&!b.gemCount)panel.append(element("p","No gem IDs reported. Simulation uses empty sockets.","simWarning"));
 const details=element("details");
 details.append(element("summary","Combat stats, set bonuses and gear checks"));
 const table=element("table"),head=table.createTHead().insertRow();
 for(const h of ["Engine values",base,label,"Δ"])head.append(element("th",h));
 const body=table.createTBody();
 function add(name,v,w){
   if(!Number.isFinite(v)||!Number.isFinite(w))return;
   const tr=body.insertRow();
   for(const x of [name,fmt(v),fmt(w),Math.abs(w-v)<.005?"—":signed(w-v)])tr.insertCell().textContent=x;
 }
 add("Fight DPS standard deviation",a.stdev,b.stdev);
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
 for(const [name,m] of [[base,a],[label,b]]){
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
 for(const h of ["Source",base,label,"Δ DPS"])damageHead.append(element("th",h));
 const damageBody=damageTable.createTBody();
 const order=name=>(a.sources[name]||0)+(b.sources[name]||0);
 for(const name of [...names].sort((x,y)=>order(y)-order(x))){
   const tr=damageBody.insertRow(),v=a.sources[name]||0,w=b.sources[name]||0;
   for(const value of [name,fmt(v),fmt(w),signed(w-v)])tr.insertCell().textContent=value;
 }
 sources.append(damageTable,element("p","Averages per second across all fights. Pet damage is included in total DPS.","hint"));
 panel.append(sources);
}
function presentRecheck(rows,setup){
 const [a,b]=rows;
 const ci=rankSets(rows,setup.iterations).interval(a,b);
 $("simRecheckResult").replaceChildren(
   element("strong",verdict(ci)+" · "+signed(ci.mean)+" DPS"),
   document.createTextNode(" · Approx. 95% interval "+intervalText(ci)+" DPS"),
   element("div",a.label+" "+fmt(a.metrics.avg)+" DPS → "+b.label+" "+fmt(b.metrics.avg)+
     " DPS · "+fmt(setup.iterations)+" fresh fights/set · seed "+setup.seed,"hint")
 );
 status("Pair recheck finished. The ranking still uses the original fights.");
}
// Run sequential batches with disjoint seed ranges. A subsequent comparison
// can reuse exact matching batches, including the equipped baseline.
async function run(pool,recheck=null,gems=false){
 syncCharacter();if(busy)return;
 if(recheck&&lastSignature!==recheck.sig)return;
 if(!recheck){clearGemVerdict();checkingGems=gems;$("simBetaResults").hidden=true;lastSignature=null;}
 busy=true;
 $("simProgress").value=0;
 const generation=++serial;
 clearTimeout(timeout);
 syncControls();
 try{
   const s=getSnapshot(pool||recheck),sig=signature(s);inFlight=sig;
   if(recheck&&recheck.sig!==sig)throw Error("Gear or settings changed. Run again.");
   status("Preparing simulation profile…");
   const setup=recheck?recheck.setup:await requestFor(s);if(serial!==generation)return;
   const valid=[],excluded=[];
   const canDual=GearRules.hasTitansGrip(setup.req.raid.parties[0].players[0]);
   const proposal=gems&&window.gearLabGemProposal();
   if(gems&&!proposal)throw Error("Refresh the gem recommendations first.");
   const rows=recheck?recheck.pair:pool?window.gearLabPool(excluded,canDual):
     gems?[{equipment:s.candidate,label:"Current Candidate"},{equipment:proposal,label:"Recommended gems"}]:
       [{equipment:s.equipped},{equipment:s.candidate}];
   if(rows.length<2||(pool&&JSON.stringify(rows[0].equipment)!==JSON.stringify(s.equipped)))
     throw Error(excluded[0]||"Check equipped gear and choose at least one valid alternative.");
   status("Preparing "+rows.length+" gear sets…");
   if(!window.Worker||!window.WebAssembly||!window.isSecureContext)throw Error("A secure browser with WebAssembly and Web Workers is required.");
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
     if(signature(getSnapshot(true))!==sig)throw Error("Gear or settings changed. Run again.");
     if(recheck)presentRecheck(valid,setup);
     else present(valid,setup,s,pool,sig,excluded);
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
$("simGemCheck").addEventListener("click",()=>{
 run(false,null,true);
 $("simBetaStatus").scrollIntoView({block:"start"});
});
$("simPool").addEventListener("click",()=>run(true));
$("simBetaCancel").addEventListener("click",()=>{stop();status("Simulation cancelled.");});
$("simCancelRecheck").addEventListener("click",()=>$("simBetaCancel").click());
})();
