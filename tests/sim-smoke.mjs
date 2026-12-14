import { Worker, isMainThread, parentPort } from 'node:worker_threads';
import { readFile } from 'node:fs/promises';
import { runInThisContext } from 'node:vm';
import assert from 'node:assert/strict';
if (!isMainThread) {
  globalThis.self = globalThis;
  globalThis.postMessage = value => parentPort.postMessage(value);
  parentPort.on('message', data => globalThis.onmessage?.({data}));
  runInThisContext(await readFile(new URL('../sim-worker.js',import.meta.url),'utf8'),{filename:'sim-worker.js'});
} else {
  const presets=JSON.parse(await readFile(new URL('../sim-presets.json',import.meta.url),'utf8'));
  const player=structuredClone(presets.presets['priest:shadow'].player);
  player.name='Database regression';player.race=5;
  player.equipment={items:[50661,50182,51175,50468,51176,50032,51179,50997,51177,49893,53490,49990,50366,47041,51803,50423,50033].map(id=>({id}))};
  const request={raid:{parties:[{players:[player]}],numActiveParties:1},encounter:{...presets.encounter,duration:60,durationVariation:0,useHealth:false},simOptions:{saveAllValues:true,iterations:5,randomSeed:'20261207'}};
  const worker=new Worker(new URL(import.meta.url));
  let verified=false;
  const cases=[['demo',request]];
  // A small synthetic loadout per spec exercises the real APL and equipment path.
  for(const [key,preset] of Object.entries(presets.presets)){
    const p=structuredClone(preset.player);
    p.name=key;
    p.race=key.startsWith('druid')?6:/hunter|shaman/.test(key)?7:5;
    const hands=key.includes('rogue')?[50426,50183]:
      key.includes('protection')?[49997,50065]:
      key==='warrior:fury'?[49888,50603]:
      ['shaman:enhancement','deathknight:frost'].includes(key)?[50012,50411]:
      key.includes('hunter')?[50425,0,50733]:
      /deathknight|warrior|retribution/.test(key)?[49888]:
      key.includes('feral')?[50425]:[49968,50423];
    const ids=[50661,50182,0,50468,0,50032,0,50997,0,49893,53490,49990,50366,47041,...hands];
    p.equipment={items:Array.from({length:17},(_,i)=>ids[i]?{id:ids[i]}:{})};
    if(key==='warrior:fury')Object.assign(p.equipment.items[14],{enchant:44492,gems:[40111]});
    const req=structuredClone(request);
    req.raid.parties[0].players[0]=p;
    cases.push([key,req]);
  }
  assert.equal(cases.length,26);
  let index=0;
  function next(){
    const [id,request]=cases[index];
    worker.postMessage({kind:'run',id,request});
  }
  try {
    await new Promise((resolve,reject)=>{
      const timer=setTimeout(()=>reject(Error('WASM smoke test timed out')),180000);
      const finish=(error)=>{clearTimeout(timer);error?reject(error):resolve();};
      worker.on('error',finish);
      worker.on('message',d=>{
        console.log(d);
        try{
          if(d.kind==='status'&&d.message.includes('Verified 17 items'))verified=true;
          if(d.kind==='error')throw Error(d.message);
          if(d.kind==='ready'){assert.equal(d.build,'simdb-4');next();}
          if(d.kind==='result'){assert.ok(verified);assert.ok(d.metrics.avg>0);
            assert.equal(d.id,cases[index][0]);
            assert.equal(d.metrics.values.length,5);
            assert.ok(Math.abs(d.metrics.values.reduce((a,b)=>a+b)/5-d.metrics.avg)<1e-6);
            if(++index===cases.length)finish();else next();}
        }catch(e){finish(e);}
      });
    });
    console.log('PASS: actual WASM simulation with item 50661 and all 25 presets');
  } finally {await worker.terminate();}
}
