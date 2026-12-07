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
  const request={raid:{parties:[{players:[player]}],numActiveParties:1},encounter:{...presets.encounter,duration:60,durationVariation:0,useHealth:false},simOptions:{iterations:5,randomSeed:'20261207'}};
  const worker=new Worker(new URL(import.meta.url));
  let verified=false;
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
          if(d.kind==='ready'){assert.equal(d.build,'simdb-3');worker.postMessage({kind:'run',id:'a',request});}
          if(d.kind==='result'){assert.ok(verified);assert.ok(d.metrics.avg>0);finish();}
        }catch(e){finish(e);}
      });
    });
    console.log('PASS: actual WASM simulation with item 50661 and 17 gear definitions');
  } finally {await worker.terminate();}
}
