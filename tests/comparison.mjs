import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {runInNewContext} from 'node:vm';
import '../sim-comparison.js';

const {aggregate,criticalValue,pairedInterval,rankSets,verdict}=GearComparison;
// Independent reference quantiles from scipy.stats.t.isf(.025 / pairs, n-1).
for(const [n,pairs,expected] of [
  [2,1,12.70620473617],[3,6,10.88586661916],[100,1,1.98421695159],
  [100,190,3.78540552245],[1000,3,2.39801886312],[10000,190,3.65040925556]
])assert.ok(Math.abs(criticalValue(n,pairs)-expected)<1e-8);
assert.throws(()=>criticalValue(1,1));
assert.throws(()=>criticalValue(10,0));

const a=Array.from({length:100},(_,i)=>i*100);
const critical=criticalValue(a.length,1);
const compare=b=>verdict(pairedInterval(a,b,a.length,critical));
assert.equal(compare(a),'No observed difference');
assert.equal(compare(a.map(v=>v+3)),'Likely gain');
assert.equal(compare(a.map(v=>v-3)),'Likely loss');
const noisy=a.map((v,i)=>v+(i%2?10:-10));
assert.equal(compare(noisy),'Too close to call');
assert.equal(compare([]),'Uncertainty unavailable');
assert.equal(compare([...a.slice(1),NaN]),'Uncertainty unavailable');
assert.equal(compare([...a.slice(1),null]),'Uncertainty unavailable');
const ci=pairedInterval(a,noisy,a.length,critical);
assert.ok(Math.abs(ci.high-10*critical/Math.sqrt(99))<1e-10);
assert.ok(pairedInterval(a,noisy,a.length,criticalValue(100,190)).high>ci.high);

// Two upgrades beat Equipped but neither beats the other with confidence.
const row=values=>({metrics:aggregate([{values,sources:{}}])});
const baseline=row(a),one=row(a.map(v=>v+100)),two=row(noisy.map(v=>v+101));
const source=[baseline,one,two];
const result=rankSets(source,100);
assert.equal(source[0],baseline,'ranking must not change the baseline');
assert.equal(result.comparisons,3);
assert.deepEqual(result.ranked,[two,one,baseline]);
assert.deepEqual(result.close,[one]);
assert.equal(verdict(result.interval(baseline,one)),'Likely gain');
assert.equal(verdict(result.interval(baseline,two)),'Likely gain');
assert.equal(verdict(result.interval(one,two)),'Too close to call');
assert.equal(result.interval(one,two).low,-result.interval(two,one).high);
assert.equal(result.interval(two,one).mean,-1);
assert.equal(result.interval(baseline,baseline),undefined);
assert.throws(()=>rankSets([baseline,row([1,2])],100),/paired fights/);
const tied=rankSets([baseline,row(a)],100);
assert.equal(tied.ranked[0],baseline);
assert.equal(tied.close.length,1);
const many=rankSets(Array.from({length:20},(_,i)=>row(a.map(v=>v-i))),100);
assert.equal(many.comparisons,190);
assert.equal(many.close.length,0);
assert.equal(verdict(many.interval(many.ranked[0],many.ranked[19])),'Likely loss');
// Leader vs runner-up alone is insufficient if a lower-ranked set has high variance.
const third=row(a.map((x,i)=>x+(i%2?80:-80)));
const higher=row(a.map(v=>v+5)),highest=row(a.map(v=>v+10));
assert.deepEqual(rankSets([highest,higher,third],100).close,[third]);

const summary=aggregate([
  {avg:2,values:[1,3],sources:{Strike:2},petDps:0,spells:[1],notes:['a']},
  {avg:5,values:[5],sources:{Strike:2,Pet:3},petDps:3,spells:[2],notes:['a','b']}
]);
assert.equal(summary.avg,3);
assert.equal(summary.stdev,2);
assert.equal(summary.petDps,1);
assert.equal(summary.sources.Pet,1);
assert.equal(summary.sources.Strike,2);
assert.deepEqual(summary.spells,[1,2]);
assert.deepEqual(summary.notes,['a','b']);
assert.throws(()=>aggregate([{values:[1,NaN],sources:{}}]),/Invalid fight/);
console.log('PASS: paired Student intervals, all pairs, close leaders and uneven batches');

const html=await readFile(new URL('../index.html',import.meta.url),'utf8');
const pool=html.slice(html.indexOf('function simItem('),html.indexOf('window.gearLabApplySet='));
const copy=html.slice(html.indexOf('function poolAdd('),html.indexOf('function apply('));
const base=Array(17).fill(null);
base[14]={id:1};base[15]={id:2};
const state={base,candidate:structuredClone(base),pool:{14:[{id:3,twoHand:true}]},profile:{}};
const context={state,window:{},slots:base.map((_,i)=>String(i)),signature:JSON.stringify,
  validCombo:()=>true,gemIssues:()=>({errors:[]}),clone:structuredClone,enrich:x=>x,
  titanGripMode:()=>false,isTwoHand:x=>x?.twoHand};
runInNewContext(copy+pool,context);
const generate=context.window.gearLabPool;
const poolResult=generate();
assert.equal(poolResult.length,2);
assert.equal(poolResult[1].gear[15],null);
assert.equal(state.base[15].id,2);
assert.equal(generate([],true)[1].gear[15].id,2,'Titan’s Grip from the simulation build');
state.candidate[14]=state.pool[14][0];
state.candidate[15]=null;
state.pool[15]=[{id:4}];
assert.equal(context.poolCount(),3);
assert.deepEqual(Array.from(generate(),r=>[r.gear[14].id,r.gear[15]?.id]),[[1,2],[1,4],[3,undefined]]);
state.candidate=structuredClone(base);
state.pool={1:Array.from({length:19},(_,id)=>({id:id+100}))};
assert.equal(generate().length,20);
state.pool[1].push({id:119});
assert.throws(generate,/More than 20/);
const excluded=[];
context.gemIssues=g=>({errors:g[1]?.id===110?['Bad socket']:[]});
assert.equal(generate(excluded).length,20,'filter incompatible choices before the limit');
assert.match(excluded[0],/#110.*Bad socket/);
context.gemIssues=()=>({errors:['Bad socket']});
assert.throws(generate,/Equipped.*Bad socket/);
context.gemIssues=()=>({errors:[]});
context.validCombo=()=>false;
assert.throws(generate,/equipped/i);
context.validCombo=()=>true;
console.log('PASS: weapon combinations, fixed baseline, incompatible choices and pool limit');

base[1]={id:5,gems:[10]};
state.candidate[1]={id:6,gems:[10]};
state.pool={1:[{id:5,gems:[10,0]},{id:'6',gems:[10,0,0],extraSockets:1},
  {id:6,gems:[0,10]},{id:6,gems:[10],enchant:7},{id:6}]};
const choices=context.poolGroups()[1];
assert.equal(choices.length,5,'drop duplicate and trailing zero sockets only');
assert.ok(choices[0].base&&choices[1].candidate);
assert.match(generate()[2].label,/gems 0, 10/);
assert.match(generate()[3].label,/enchant 7/);
const beforeFilter=structuredClone(state.pool);
state.profile.topGearOff=choices.slice(0,3).map(c=>c.key);
assert.equal(generate().length,3);
assert.equal(generate()[0].label,'Equipped');
assert.equal(generate()[1].gear[1].enchant,7);
assert.deepEqual(state.pool,beforeFilter);
state.profile.topGearOff=choices.map(c=>c.key);
assert.equal(generate().length,1);
state.profile.topGearOff=[];
assert.equal(generate().length,5);
console.log('PASS: distinct gem and enchant variants, unchecked choices and reselection');

state.pool={1:[{id:6}]};
const beforeCopy=structuredClone(state.candidate);
beforeCopy[1]={id:6};
const added=context.saveCopiedChoices(beforeCopy,state.candidate);
assert.equal(added.length,1);
assert.deepEqual(state.pool[1][1],state.candidate[1]);
assert.notEqual(state.pool[1][1],state.candidate[1]);
assert.equal(context.saveCopiedChoices(beforeCopy,state.candidate).length,0);
context.undoCopiedChoices(added);
assert.deepEqual(state.pool[1],[{id:6}]);
const readded=context.saveCopiedChoices(beforeCopy,state.candidate);
state.pool[1][1]=structuredClone(state.candidate[1]);
context.undoCopiedChoices(readded);
assert.equal(state.pool[1].length,2,'undo must leave independently saved copies in place');
console.log('PASS: saving and undoing copied upgrades');
