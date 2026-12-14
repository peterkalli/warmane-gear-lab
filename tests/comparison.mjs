import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {runInNewContext} from 'node:vm';
const source=await readFile(new URL('../sim-beta.js',import.meta.url),'utf8');
const {pairedInterval,verdict}=runInNewContext(
  source.slice(source.indexOf('function pairedInterval'),source.indexOf('function present('))+
  '\n({pairedInterval,verdict})');
const a=Array.from({length:100},(_,i)=>i*100);
const compare=b=>verdict(pairedInterval(a,b,a.length));
assert.equal(compare(a),'No observed difference');
assert.equal(compare(a.map(v=>v+3)),'Likely gain');
assert.equal(compare(a.map(v=>v-3)),'Likely loss');
assert.equal(compare(a.map((v,i)=>v+(i%2?10:-10))),'Too close to call');
assert.equal(compare([]),'Uncertainty unavailable');
const html=await readFile(new URL('../index.html',import.meta.url),'utf8');
const pool=html.slice(html.indexOf('window.gearLabPool='),html.indexOf('window.gearLabApplySet='));
const base=Array(17).fill(null);
base[14]={id:1};base[15]={id:2};
const state={base,candidate:structuredClone(base),pool:{14:[{id:3,twoHand:true}]}};
const context={state,window:{},slots:base.map((_,i)=>String(i)),signature:JSON.stringify,
  validCombo:()=>true,gemIssues:()=>({errors:[]}),clone:structuredClone,enrich:x=>x,
  simSet:structuredClone,titanGripMode:()=>false,isTwoHand:x=>x?.twoHand};
runInNewContext(pool,context);
const result=context.window.gearLabPool();
assert.equal(result.length,2);
assert.equal(result[1].gear[15],null);
assert.equal(state.base[15].id,2);
state.pool[1]=Array.from({length:21},(_,id)=>({id:id+100}));
assert.throws(context.window.gearLabPool,/More than 20/);
console.log('PASS: paired intervals, two-hand alternatives, pool limit');
