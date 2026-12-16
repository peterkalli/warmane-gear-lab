import assert from 'node:assert/strict';
import {once} from 'node:events';
import {gearServer} from '../server.mjs';
import '../sim-gems.js';
import '../sim-rules.js';

const {itemRecord,readArmory,fetchCharacter,armoryUrl}=GearImport;
const {catalog,recommend}=GearGems;
const link='|cffa335ee|Hitem:50661:3820:3627:3531:0:0:-14:100:80|h[Crown]|h|r';
const rel='item=50661&amp;ench=3820&amp;gems=3627:3531:0&amp;transmog=32016';
const expected={id:50661,name:'',enchant:3820,gems:[41401,40128]};
for(const input of [link,rel,'https://www.wowhead.com/wotlk/item=50661?ench=3820&gems=3627%3A3531%3A0']){
 assert.deepEqual(itemRecord(input),expected);
}
for(const input of [
 {item:'50661',rel},{item:{id:50661,itemLink:link}},{item:link},
 {item_id:50661,gemIds:[{item:41401},{id:40128}],enchant:{effectId:3820}},
 {id:50661,gems:[{id:1,gemId:41401},{gem:{id:40128}}],enchant_id:'3820'},
 {id:50661,gems:'3627, 3531, 0',ench:3820},
 {id:50661,gem_1:41401,gem_2:40128,enchantID:3820},
 {id:50661,gem0:41401,gem1:40128,enchant:3820},
 {id:50661,gems:{0:41401,1:40128},enchant:3820},
 {id:50661,gems:{1:41401,2:40128},enchant:3820},
 {id:50661,gems:{socket_2:40128,socket_1:41401},enchant:3820},
 {id:50661,gems:{first:41401,second:40128},enchant:3820},
 {id:50661,gem_id_1:3627,gem_id_2:3531,enchant:3820},
 {id:50661,sockets:[{color:1,gem:3627},{color:4,gemId:3531}],enchants:[3820]},
 {id:50661,sockets:[41401,40128],ench:3820},
 {id:50661,link,gems:expected.gems,enchant:3820}
]){
 const {id,gems,enchant}=itemRecord(input);
 assert.deepEqual({id,gems,enchant},{id:50661,gems:expected.gems,enchant:3820});
}
for(const input of [
 'item:50661:0:0:3531:0:0:40128:12:80',
 'item=50661&gems=:3531:0',
 {id:50661,gems:{2:40128}},{id:50661,gem2:40128},
 {id:50661,gems:{slot2:3531}},{id:50661,gems:{socket0:0,socket1:3531}},
 {id:50661,gems:[{socketIndex:1,gemId:40128}]},
 {id:50661,gems:{socket_index:1,gemId:3531}},
 {id:50661,sockets:[{socketIndex:1,color:4,gemId:3531}]},
 {id:50661,gems:'0, 40128, 0'},{id:50661,gems:[null,40128]},
 {id:50661,sockets:[{color:1},{color:4,gemId:3531}]}
])assert.deepEqual(itemRecord(input).gems,[0,40128]);
assert.deepEqual(itemRecord({item:50661,sockets:[1,4]}).gems,[]);
assert.deepEqual(itemRecord({item:50661,gemSockets:[1,4],rel,gems:[]}).gems,[]);
assert.equal(itemRecord({item:50661,rel,enchant:0}).enchant,0);
assert.deepEqual(itemRecord({item:50661,link:'item=50997&gems=3531'}).gems,[]);
assert.deepEqual(itemRecord('item=50997&gems=3582:3563:3531').gems,[40174,40155,40128]);
assert.deepEqual(itemRecord('item=50997&gems=9999:0:3879').gems,[9999,0,49110]);
assert.deepEqual(itemRecord('item=50997&gems=0:0:0').gems,[]);
assert.deepEqual(itemRecord('item:50997:0:0:0:0:0:3582:3563:3531').gems,[]);
assert.throws(()=>itemRecord({id:42,gems:[0,0,0,0,40111]}),/at most four/);
assert.throws(()=>itemRecord({id:42,gems:{socket5:40111}}),/at most four/);
assert.throws(()=>itemRecord({id:42,gems:[{socketIndex:1,gemId:3531},40111]}),/Conflicting gems/);
assert.equal(itemRecord({transmog:50661}),null);

// Synthetic 19-slot summary. Preserve empty positions and skip the cosmetic slots.
export function summary(links,identity='Level 80 Human Priest, Icecrown'){
 const slots=Array.from({length:19},(_,i)=>{
   const row=links[i];
   const tag=row?'<a href="https://example.test/item='+row[0]+'" rel="item='+row[0]+
     '&amp;ench='+row[1]+'&amp;gems='+row[2]+'&amp;transmog=32016"><img src="local.png"></a>':
     '<a href="https://example.test/summary#self"></a>';
   return '<div class="item-slot"><div class="icon-quality">'+tag+'</div></div>';
 });
 return '<!DOCTYPE html><title>Warmane Armory | Character Test @ Icecrown</title>'+
  '<div class="level-race-class"> '+identity+' </div>'+
  '<script>throw new Error("never execute")</script><!-- <div class="item-slot"> -->'+
  '<div class="specialization"><div class="text">Shadow<span>13 / 0 / 58</span></div></div><h3>Professions</h3>'+
  '<div class="profskills"><div class="text">Tailoring<span>450 / 450</span></div></div>'+slots.join('');
}
const page=summary({0:[50661,3820,'3627:3531:0'],5:[52019,0,''],6:[38,0,''],
  9:[50997,0,'3582:3563:3531'],16:[50735,3827,'3525:0:3525'],18:[50733,3608,'3525']});
const sample=readArmory(page);
assert.equal(sample.slotScheme,'sim0');
assert.deepEqual(sample.equipment,[
 {slot:0,item:50661,gems:[41401,40128],enchant:3820},
 {slot:7,item:50997,gems:[40174,40155,40128],enchant:0},
 {slot:14,item:50735,gems:[40117,0,40117],enchant:3827},
 {slot:16,item:50733,gems:[40117],enchant:3608}
]);
assert.deepEqual(sample.talents,[{tree:'Shadow',points:[13,0,58]}]);
assert.deepEqual(sample.professions,[{name:'Tailoring',skill:450}]);
for(const race of ['Orc','Night Elf','Blood Elf']){
 const x=readArmory(page.replace('Human Priest',race+' Death Knight'));
 assert.equal(x.class,'Death Knight');assert.equal(x.race,race);
}
assert.throws(()=>readArmory(page.replace('item-slot"><div','removed"><div')),/Incomplete/);
assert.throws(()=>readArmory(page.replace('example.test/item=50661','example.test/item=12345')),/Conflicting/);
assert.throws(()=>readArmory(summary({})),/No equipped/);
assert.throws(()=>readArmory('<title>Login</title>'),/summary page/);
assert.throws(()=>armoryUrl(null,'Icecrown'),/valid character/);
assert.throws(()=>armoryUrl('Test','../Icecrown'),/valid character/);
assert.throws(()=>armoryUrl('name?key=1','Icecrown'),/valid character/);
const url=armoryUrl('Test','Icecrown');
assert.equal(url,'https://armory.warmane.com/character/Test/Icecrown/summary');
const api={name:'Test',realm:'Icecrown',equipment:[{item:'50661'}]};
const fallback=await fetchCharacter('Test','Icecrown',async href=>href===url?new Response('unavailable'):Response.json(api));
assert.match(fallback.source,/unreported/);
assert.deepEqual(fallback.equipment,api.equipment);
await assert.rejects(fetchCharacter('Other','Icecrown',async href=>href.includes('/api/')?Response.json(api):new Response(page)),/matching/);
const requested=[];
const server=gearServer(async (href,options)=>{
 requested.push([href,options.credentials,options.redirect]);
 return href===url?new Response(page):new Response('',{status:404});
});
try{
 server.listen(0,'127.0.0.1');
 await once(server,'listening');
 const visit=(path,options)=>fetch('http://127.0.0.1:'+server.address().port+path,options);
 for(const file of ['/','/sim-import.js?v=test','/sim-gems.js','/api/status'])assert.equal((await visit(file)).status,200);
 for(const file of ['/server.mjs','/.git/config','/tests/gems.mjs'])assert.equal((await visit(file)).status,404);
 assert.equal((await visit('/api/armory?name=Test&realm=Icecrown',{method:'POST'})).status,405);
 assert.equal((await visit('/api/armory?name=Test&realm=Other')).status,400);
 assert.equal((await visit('/api/armory?name=..%2fother&realm=Icecrown')).status,400);
 assert.deepEqual(await (await visit('/api/armory?name=Test&realm=Icecrown')).json(),sample);
 assert.deepEqual(requested,[[url,'omit','error'],[GearImport.talentsUrl('Test','Icecrown'),'omit','error']]);
 assert.equal((await visit('/api/armory?name=Missing&realm=Icecrown')).status,502);
}finally{server.close();}
console.log('PASS: item links, indexed gems, saved Armory pages, API fallback and local sync');

const piece=(colors,ids=[],bonus={},natural=colors.length,slot=0)=>({slot,name:'Example',colors,ids,natural,bonus});
const strength={meta:41398,relevant:['str'],score:s=>s.str||0,baseStats:{}};
const spell={meta:41285,relevant:['sp'],score:s=>s.sp||0,baseStats:{}};
const plan=(pieces,opts={})=>recommend({...strength,pieces,...opts});
const ids=p=>p.sockets.map(s=>s.recommended);
const filled=[piece([1,4],[41398,49110]),piece([2,4,8],[40111,0,40111],{str:20},2,7)];
const before=structuredClone(filled);
const partial=plan(filled,{emptyOnly:true});
assert.equal(partial.changes,1);
assert.deepEqual(ids(partial),[41398,49110,40111,40142,40111]);
assert.deepEqual(plan(filled,{emptyOnly:true}),partial);
assert.deepEqual(filled,before);
assert.equal(partial.score,80,'natural socket bonus applied once and extra socket filled');
assert.deepEqual(ids(plan([piece([1,2])])),[41398,49110]);
assert.deepEqual(ids(plan([piece([1,2])],spell)),[41398,49110],'only one blue possible');
const twoBlues=plan([piece([1,2]),piece([3,3],[],{sp:9},2,1)],spell);
assert.equal(ids(twoBlues)[0],41285);
assert.equal(ids(twoBlues).filter(id=>[3,5,7,8].includes(catalog[id].color)).length,2);
assert.throws(()=>plan([piece([1,4],[41285,49110])],{...spell,emptyOnly:true}),/locked/);
assert.throws(()=>plan([piece([2,4],[9999])]),/Unknown gem/);
assert.throws(()=>plan([piece([2],[40111,40111])]),/layout/);
assert.throws(()=>plan([piece([2,4],[49110,49110])],{emptyOnly:true}),/locked/);
assert.throws(()=>plan([piece([1,1])]),/Multiple meta/);
const many=[piece([2,2,2,2])];
assert.deepEqual(ids(plan(many)),[40111,40111,40111,40111]);
assert.equal(plan(many,{jewelcrafting:true}).eyes,3);
assert.equal(ids(plan(many,{jewelcrafting:true})).filter(id=>id===42142).length,3);
const originalEyes=[40111,42142,42142,42142];
assert.deepEqual(ids(plan([piece([2,2,2,2],originalEyes)],{jewelcrafting:true})),originalEyes);
assert.equal(ids(plan(many,{relevant:['agi','str','int'],score:s=>(s.agi||0)+(s.str||0)+(s.int||0)})).filter(id=>id===49110).length,1);
const cap={relevant:['hit','str'],score:s=>Math.min(s.hit||0,263)*4+(s.str||0)};
assert.deepEqual(ids(plan([piece([4])],{...cap,baseStats:{hit:243}})),[40125]);
assert.deepEqual(ids(plan([piece([4])],{...cap,baseStats:{hit:253}})),[40143]);
assert.deepEqual(ids(plan([piece([4])],{...cap,baseStats:{hit:263}})),[40111]);
assert.equal(plan([piece([4],[40111],{str:5})]).changes,0,'do not chase a weak socket bonus');
assert.equal(plan([piece([4],[40111],{str:15})]).changes,1);
const caps=(key,opts={})=>GearGems.ratingCaps(key,opts);
assert.equal(Math.ceil(caps('hunter:mm').hit),197,'default 2/3 Focused Aim');
assert.equal(Math.ceil(caps('hunter:mm',{talents:'-00'}).hit),263,'custom build without Focused Aim');
assert.equal(Math.ceil(caps('hunter:mm',{race:2,heroicPresence:true}).hit),164,'Draenei party hit only once');
assert.equal(Math.ceil(caps('priest:shadow').spellHit),289);
assert.equal(Math.ceil(caps('priest:shadow',{raid:true}).spellHit),289,'Misery and raid debuff do not stack');
assert.equal(Math.ceil(caps('deathknight:blood').hit),263);
assert.equal(Math.ceil(caps('deathknight:frost',{offHand:1}).hit),164);
const orc={mainHand:1,offHand:3,race:7};
assert.ok(caps('rogue:combat',orc).expertise<caps('rogue:combat',{...orc,offHand:9}).expertise);
const hunter=GearGems.damageModel('hunter:mm',{});
assert.equal(hunter.score({hit:197}),hunter.score({hit:263}),'ignore overcapped hit');
const frostfire=GearGems.damageModel('mage:frostfire',{raid:true});
const critAt=GearGems.builds['mage:frostfire'][2].critAt;
const critScore=rating=>frostfire.score({spellCrit:rating});
assert.ok(critScore(critAt+20)-critScore(critAt)<critScore(critAt)-critScore(critAt-20));
const rogue=GearGems.damageModel('rogue:assassination',{raid:true});
const hitScore=hit=>rogue.score({hit});
assert.ok(hitScore(660)-hitScore(640)<hitScore(500)-hitScore(480),'white hit loses value near its cap');
assert.equal(hitScore(800),hitScore(900),'no benefit beyond the white hit cap');
for(const factory of [gearRulesFactory,gearImportFactory,gearGemsFactory]){
 assert.doesNotMatch(factory.toString(),/<\/script/i);
 assert.ok(new Function('return ('+factory.toString()+')()')(),'portable HTML factory');
}
console.log('PASS: meta activation, color tradeoffs, locks, rating caps, profession limits and portable gem modules');
