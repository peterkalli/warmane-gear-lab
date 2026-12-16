import {Worker,isMainThread,parentPort} from 'node:worker_threads';
import {readFile} from 'node:fs/promises';
import {runInThisContext} from 'node:vm';
import assert from 'node:assert/strict';
import '../sim-rules.js';
import '../sim-comparison.js';

const json=async path=>JSON.parse(await readFile(new URL(path,import.meta.url),'utf8'));
if(!isMainThread){
  globalThis.self=globalThis;
  globalThis.postMessage=value=>parentPort.postMessage(value);
  // Optional local cache. The production worker still verifies every blob.
  if(process.env.SIM_FIXTURES)globalThis.fetch=async url=>{
    const file=new URL(url).pathname.split('/').pop();
    return new Response(await readFile(process.env.SIM_FIXTURES+'/'+file));
  };
  parentPort.on('message',data=>globalThis.onmessage?.({data}));
  runInThisContext(await readFile(new URL('../sim-worker.js',import.meta.url),'utf8'),{filename:'sim-worker.js'});
}else{
  await Promise.all([import('./rules.mjs'),import('./comparison.mjs'),import('./weapon-stats.mjs'),import('./gems.mjs')]);
  const [data,sets]=await Promise.all([json('../sim-presets.json'),json('./loadouts.json')]);
  const iterations=Number(process.env.SIM_FIGHTS||10);
  assert.ok(Number.isInteger(iterations)&&iterations>=2,'SIM_FIGHTS must be an integer >= 2');
  const worker=new Worker(new URL(import.meta.url));
  let sequence=0;
  function waitFor(kind,id){
    return new Promise((resolve,reject)=>{
      const timer=setTimeout(()=>finish(Error('Timed out waiting for '+kind)),160000);
      const finish=(err,result)=>{
        clearTimeout(timer);
        worker.off('error',finish);
        worker.off('message',receive);
        if(err)reject(err);else resolve(result);
      };
      function receive(data){
        if(data.kind==='error')finish(Object.assign(Error(data.message),{invalidGear:data.invalidGear}));
        if(data.kind===kind&&data.id===id)finish(null,data);
      }
      worker.once('error',finish);
      worker.on('message',receive);
    });
  }
  async function simulate(request){
    const id=String(++sequence);
    const response=waitFor('result',id);
    worker.postMessage({kind:'run',id,request});
    const {metrics:m}=await response;
    assert.ok(m.avg>0&&Number.isFinite(m.avg));
    const breakdown=Object.values(m.sources).reduce((sum,dps)=>sum+dps,0);
    assert.ok(Math.abs(breakdown-m.avg)<.01,request.raid.parties[0].players[0].name+' damage breakdown '+breakdown+' vs '+m.avg);
    assert.equal(m.finalStats.length,40);
    assert.ok(m.finalStats.every(Number.isFinite));
    const n=request.simOptions.iterations;
    assert.equal(m.values.length,n);
    assert.ok(Math.abs(m.values.reduce((a,b)=>a+b)/n-m.avg)<1e-6);
    return m;
  }
  const casts={
    'hunter:mm':53209,'hunter:sv':60053,'hunter:bm':19574,
    'mage:fire':42833,'mage:arcane':42897,'mage:frost':42842,'mage:frostfire':47610,
    'deathknight:blood':55262,'deathknight:frost':51425,'deathknight:unholy':55271,
    'deathknight:unholydw':55271,'deathknight:bloodtank':56815,
    'druid:balance':48461,'druid:feralcombat':48572,'druid:feraltank':48564,
    'paladin:protection':53595,'paladin:retribution':35395,
    'priest:smite':48123,'priest:shadow':48160,
    'rogue:combat':48638,'rogue:combatcqc':48638,'rogue:subtlety':48660,'rogue:assassination':48666,
    'shaman:elemental':60043,'shaman:enhancement':17364,
    'warlock:destruction':17962,'warlock:affliction':59164,'warlock:demonology':47241,
    'warrior:arms':47486,'warrior:fury':23881,'warrior:protection':47488
  };
  const lowerNeck={50633:50421,50728:50180,50682:50023,50647:49989,50724:50182,50658:50005,51890:50852,47433:47272};
  function requestFor(key,options={}){
    const preset=data.presets[key],p=structuredClone(preset.player);
    p.name=key;
    p.race=[0,8,7,9,1,10,7,7,7,7,7][p.class];
    const set=sets[key];
    [p.profession1,p.profession2]=set.professions;
    p.equipment={items:structuredClone(set.items)};
    const req={raid:{parties:[{players:[p]}],numActiveParties:1},
      encounter:{...structuredClone(data.encounter),duration:90},
      simOptions:{saveAllValues:true,iterations,randomSeed:'20261207'}};
    GearRules.configureEncounter(req,preset,key,{environment:'icc',bloodlust:true,consumes:'potions',mobType:'MobTypeUndead',...options});
    return req;
  }
  const items=req=>req.raid.parties[0].players[0].equipment.items;
  async function checkTopGear(){
    const req=requestFor('hunter:mm');
    req.encounter.duration=180;
    req.simOptions.iterations=100;
    const rows=[];
    for(const id of [50452,50421,50633]){
      items(req)[1].id=id;
      rows.push({id,metrics:await simulate(req)});
    }
    const {ranked,interval,close}=GearComparison.rankSets(rows,100);
    assert.deepEqual(ranked.map(r=>r.id),[50633,50421,50452]);
    assert.equal(GearComparison.verdict(interval(rows[0],ranked[0])),'Likely gain');
    assert.equal(GearComparison.verdict(interval(ranked[1],ranked[0])),'Too close to call');
    assert.deepEqual(close.map(r=>r.id),[50421]);
    console.log('PASS: three-way Hunter ranking distinguishes a gain over Equipped from a close lead');
  }
  try{
    assert.equal((await waitFor('ready')).build,'simdb-8');
    if(process.env.SIM_GEM_WEIGHTS){
      const {measureGemWeights}=await import('./gem-weights.mjs');
      const {makePlanner}=await import('./gem-plans.mjs');
      const {totals}=await makePlanner();
      const filter=new RegExp(process.env.SIM_GEM_WEIGHTS);
      for(const [key,preset] of Object.entries(data.presets)){
        if(preset.role==='tank'||!filter.test(key))continue;
        const measured=await measureGemWeights(key,requestFor(key),simulate,totals);
        console.log(JSON.stringify({profile:key,...measured}));
      }
    }else if(process.env.SIM_NECKS==='1'){
      // Keep race, character, socket contents, raid, target and seed fixed.
      for(const key of ['hunter:mm','hunter:sv','hunter:bm']){
        const req=requestFor(key);
        req.encounter.duration=180;
        items(req)[1].id=50452;
        const equipped=await simulate(req);
        items(req)[1].id=50633;
        const candidate=await simulate(req);
        const baseline={metrics:equipped},upgrade={metrics:candidate};
        const {mean:delta,low,high}=GearComparison.rankSets([baseline,upgrade],iterations).interval(baseline,upgrade);
        console.log(key,items(req)[1].gems, '50452 → 50633',equipped.avg.toFixed(2),candidate.avg.toFixed(2),
          'delta',delta.toFixed(2),'95% interval',[low.toFixed(2),high.toFixed(2)]);
      }
    }else{
      const {makePlanner,checkDemo,checkProfile}=await import('./gem-plans.mjs');
      const planner=await makePlanner();
      const {checkArmoryBuilds}=await import('./armory-builds.mjs');
      await checkArmoryBuilds(planner,requestFor,simulate);
      const demo=requestFor('priest:shadow');
      demo.raid.parties[0].players[0].race=GearRules.races.human;
      demo.raid.parties[0].players[0].equipment={items:[50661,50182,51175,50468,51176,50032,51179,50997,51177,49893,53490,49990,50366,47041,51803,50423,50033].map(id=>({id}))};
      await simulate(demo);
      await checkDemo(planner,demo,simulate);
      await checkTopGear();
      assert.deepEqual(Object.keys(data.presets).sort(),Object.keys(casts).sort());
      assert.equal(new Set(Object.values(data.presets).map(p=>p.player.class)).size,10);
      for(const [key,preset] of Object.entries(data.presets)){
        const req=requestFor(key);
        const points=preset.player.talentsString.replaceAll('-','').split('').reduce((n,c)=>n+Number(c),0);
        assert.equal(points,71,key);
        const high=await simulate(req);
        await checkProfile(planner,key,req,simulate);
        assert.ok(high.spells.includes(casts[key]),key+' signature ability');
        assert.ok(high.sets.length>0,key+' set bonus');
        assert.ok(high.notes.some(s=>s.endsWith(' active.')),key+' active meta');
        if(preset.role==='tank')assert.ok(high.dtps>0,key+' boss melee');
        if(key.startsWith('hunter:')||key.startsWith('warlock:'))assert.ok(high.petDps>0,key+' pet');
        if(key==='rogue:combat')assert.ok(high.notes.some(s=>s.includes('off hand')));
        if(key==='rogue:assassination')assert.ok(high.notes.some(s=>s.includes('main hand')));
        const neck=items(req)[1],id=neck.id;
        neck.id=lowerNeck[id];assert.ok(neck.id,key+' lower neck fixture');
        if(neck.id===47272)delete neck.gems;
        const low=await simulate(req);
        assert.notDeepEqual(low.finalStats,high.finalStats,key+' gear change');
        assert.notDeepEqual(low.values,high.values,key+' fights changed');
        console.log(key,neck.id+' → '+id,low.avg.toFixed(1),'→',high.avg.toFixed(1));
      }
      for(const key of ['shaman:elemental','shaman:enhancement']){
        for(const environment of ['solo','raid']){
          const off=await simulate(requestFor(key,{environment,bloodlust:false}));
          assert.ok(!off.spells.includes(2825),key+' disabled Bloodlust in '+environment);
          const on=await simulate(requestFor(key,{environment,bloodlust:true}));
          assert.notDeepEqual(on.values,off.values,key+' Bloodlust in '+environment);
          if(environment==='solo')assert.ok(on.spells.includes(2825),key+' self-cast');
        }
      }
      const hp=requestFor('hunter:mm');
      const full=await simulate(hp);
      const split=Math.ceil(iterations/2);
      const parts=[];
      for(const [offset,count] of [[0,split],[split,iterations-split]]){
        const part=structuredClone(hp);
        part.simOptions.iterations=count;
        part.simOptions.randomSeed=String(Number(hp.simOptions.randomSeed)+offset);
        parts.push(await simulate(part));
      }
      const merged=GearComparison.aggregate(parts);
      assert.deepEqual(merged.values,full.values,'batch boundaries preserve paired fight order');
      for(const name of Object.keys(full.sources)){
        assert.ok(Math.abs(merged.sources[name]-full.sources[name])<1e-6,name+' DPS across batches');
      }
      const same=await simulate(hp);
      assert.deepEqual(full.values,same.values,'matched seed repeatability');
      for(const i of items(hp))if(i.gems)i.gems=i.gems.map(id=>id===49110?40117:id);
      const inactive=await simulate(hp);
      assert.ok(inactive.notes.some(s=>s.includes('inactive')));
      items(hp)[0].gems[0]=0;
      assert.deepEqual(inactive.values,(await simulate(hp)).values,'inactive meta excluded');
      const fury=requestFor('warrior:fury');
      const first=await simulate(fury);
      items(fury)[14].enchant=44492;
      assert.deepEqual(first.finalStats,(await simulate(fury)).finalStats,'Berserking alias');
      items(fury)[14].id=50425;
      await assert.rejects(simulate(fury),/Grip/);
      const rogue=requestFor('rogue:assassination');
      items(rogue)[14]={id:50737};
      await assert.rejects(simulate(rogue),/daggers/);
      const invalid=requestFor('mage:arcane');
      items(invalid)[0]={id:51227};
      await assert.rejects(simulate(invalid),/another class|armor type/);
      const duplicate=requestFor('hunter:mm');
      items(duplicate)[1].gems=[49110];
      await assert.rejects(simulate(duplicate),/unique-equipped/);
      // Bad gear is skippable on alternative rows. Global problems must stop a run.
      const wrongFaction=requestFor('hunter:mm');
      items(wrongFaction)[13]={id:47131};
      await assert.rejects(simulate(wrongFaction),{message:/other faction/,invalidGear:true});
      const noItem=requestFor('hunter:mm');
      items(noItem)[1]={id:99999999};
      await assert.rejects(simulate(noItem),{message:/Unknown item/,invalidGear:true});
      items(noItem)[1]={id:50633,gems:[99999999]};
      await assert.rejects(simulate(noItem),{message:/Unknown gem/,invalidGear:true});
      const profession=requestFor('hunter:mm');
      const p=profession.raid.parties[0].players[0];
      p.profession1=GearRules.professions.mining;
      delete p.profession2;
      await assert.rejects(simulate(profession),{message:/more than two/,invalidGear:true});
      p.race=GearRules.races.gnome;
      await assert.rejects(simulate(profession),{message:/class\/race/,invalidGear:false});
      const jewels=requestFor('hunter:mm');
      items(jewels)[1].gems=[42153];
      await assert.rejects(simulate(jewels),/Dragon/);
      console.log('PASS: demo, '+Object.keys(casts).length+' real-engine gear comparisons, repeatability and invalid gear');
    }
  }finally{await worker.terminate();}
}
