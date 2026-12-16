/* Gear Lab · gem recommendations. The planner is independent of the UI. */
globalThis.gearGemsFactory=()=>{
  "use strict";
  // Selected Wrath cuts from Poli93/poli93.github.io, db.json blob
  // 8a0d2f314e34ca49dbba0056725886ccdeefda21. Generic AP counts once.
  const cuts=[
    [36766,"Bright Dragon's Eye",2,{"ap":68},7],
    [36767,"Solid Dragon's Eye",3,{"sta":51},7],
    [40111,"Bold Cardinal Ruby",2,{"str":20}],
    [40112,"Delicate Cardinal Ruby",2,{"agi":20}],
    [40113,"Runed Cardinal Ruby",2,{"sp":23}],
    [40114,"Bright Cardinal Ruby",2,{"ap":40}],
    [40115,"Subtle Cardinal Ruby",2,{"dodge":20}],
    [40116,"Flashing Cardinal Ruby",2,{"parry":20}],
    [40117,"Fractured Cardinal Ruby",2,{"arp":20}],
    [40118,"Precise Cardinal Ruby",2,{"expertise":20}],
    [40119,"Solid Majestic Zircon",3,{"sta":30}],
    [40120,"Sparkling Majestic Zircon",3,{"spi":20}],
    [40121,"Lustrous Majestic Zircon",3,{"mp5":10}],
    [40122,"Stormy Majestic Zircon",3,{"spellPen":25}],
    [40123,"Brilliant King's Amber",4,{"int":20}],
    [40124,"Smooth King's Amber",4,{"spellCrit":20,"crit":20}],
    [40125,"Rigid King's Amber",4,{"spellHit":20,"hit":20}],
    [40126,"Thick King's Amber",4,{"defense":20}],
    [40127,"Mystic King's Amber",4,{"resilience":20}],
    [40128,"Quick King's Amber",4,{"spellHaste":20,"haste":20}],
    [40129,"Sovereign Dreadstone",7,{"str":10,"sta":15}],
    [40130,"Shifting Dreadstone",7,{"agi":10,"sta":15}],
    [40131,"Tenuous Dreadstone",7,{"agi":10,"mp5":5}],
    [40132,"Glowing Dreadstone",7,{"sta":15,"sp":12}],
    [40133,"Purified Dreadstone",7,{"spi":10,"sp":12}],
    [40134,"Royal Dreadstone",7,{"sp":12,"mp5":5}],
    [40135,"Mysterious Dreadstone",7,{"sp":12,"spellPen":13}],
    [40136,"Balanced Dreadstone",7,{"sta":15,"ap":20}],
    [40137,"Infused Dreadstone",7,{"mp5":5,"ap":20}],
    [40138,"Regal Dreadstone",7,{"sta":15,"dodge":10}],
    [40139,"Defender's Dreadstone",7,{"sta":15,"parry":10}],
    [40140,"Puissant Dreadstone",7,{"sta":15,"arp":10}],
    [40141,"Guardian's Dreadstone",7,{"sta":15,"expertise":10}],
    [40142,"Inscribed Ametrine",6,{"str":10,"spellCrit":10,"crit":10}],
    [40143,"Etched Ametrine",6,{"str":10,"spellHit":10,"hit":10}],
    [40144,"Champion's Ametrine",6,{"str":10,"defense":10}],
    [40145,"Resplendent Ametrine",6,{"str":10,"resilience":10}],
    [40146,"Fierce Ametrine",6,{"str":10,"spellHaste":10,"haste":10}],
    [40147,"Deadly Ametrine",6,{"agi":10,"spellCrit":10,"crit":10}],
    [40148,"Glinting Ametrine",6,{"agi":10,"spellHit":10,"hit":10}],
    [40149,"Lucent Ametrine",6,{"agi":10,"resilience":10}],
    [40150,"Deft Ametrine",6,{"agi":10,"spellHaste":10,"haste":10}],
    [40151,"Luminous Ametrine",6,{"int":10,"sp":12}],
    [40152,"Potent Ametrine",6,{"sp":12,"spellCrit":10,"crit":10}],
    [40153,"Veiled Ametrine",6,{"sp":12,"spellHit":10,"hit":10}],
    [40154,"Durable Ametrine",6,{"sp":12,"resilience":10}],
    [40155,"Reckless Ametrine",6,{"sp":12,"spellHaste":10,"haste":10}],
    [40156,"Wicked Ametrine",6,{"spellCrit":10,"ap":20,"crit":10}],
    [40157,"Pristine Ametrine",6,{"spellHit":10,"ap":20,"hit":10}],
    [40158,"Empowered Ametrine",6,{"ap":20,"resilience":10}],
    [40159,"Stark Ametrine",6,{"spellHaste":10,"ap":20,"haste":10}],
    [40160,"Stalwart Ametrine",6,{"defense":10,"dodge":10}],
    [40161,"Glimmering Ametrine",6,{"defense":10,"parry":10}],
    [40162,"Accurate Ametrine",6,{"spellHit":10,"hit":10,"expertise":10}],
    [40163,"Resolute Ametrine",6,{"expertise":10,"defense":10}],
    [40164,"Timeless Eye of Zul",5,{"sta":15,"int":10}],
    [40165,"Jagged Eye of Zul",5,{"sta":15,"spellCrit":10,"crit":10}],
    [40166,"Vivid Eye of Zul",5,{"sta":15,"spellHit":10,"hit":10}],
    [40167,"Enduring Eye of Zul",5,{"sta":15,"defense":10}],
    [40168,"Steady Eye of Zul",5,{"sta":15,"resilience":10}],
    [40169,"Forceful Eye of Zul",5,{"sta":15,"spellHaste":10,"haste":10}],
    [40170,"Seer's Eye of Zul",5,{"int":10,"spi":10}],
    [40171,"Misty Eye of Zul",5,{"spi":10,"spellCrit":10,"crit":10}],
    [40172,"Shining Eye of Zul",5,{"spi":10,"spellHit":10,"hit":10}],
    [40173,"Turbid Eye of Zul",5,{"spi":10,"resilience":10}],
    [40174,"Intricate Eye of Zul",5,{"spi":10,"spellHaste":10,"haste":10}],
    [40175,"Dazzling Eye of Zul",5,{"int":10,"mp5":5}],
    [40176,"Sundered Eye of Zul",5,{"mp5":5,"spellCrit":10,"crit":10}],
    [40177,"Lambent Eye of Zul",5,{"mp5":5,"spellHit":10,"hit":10}],
    [40178,"Opaque Eye of Zul",5,{"mp5":5,"resilience":10}],
    [40179,"Energized Eye of Zul",5,{"mp5":5,"spellHaste":10,"haste":10}],
    [40180,"Radiant Eye of Zul",5,{"spellCrit":10,"spellPen":13,"crit":10}],
    [40181,"Tense Eye of Zul",5,{"spellHit":10,"spellPen":13,"hit":10}],
    [40182,"Shattered Eye of Zul",5,{"spellHaste":10,"spellPen":13,"haste":10}],
    [41285,"Chaotic Skyflare Diamond",1,{"spellCrit":21,"crit":21}],
    [41380,"Austere Earthsiege Diamond",1,{"sta":32}],
    [41398,"Relentless Earthsiege Diamond",1,{"agi":21}],
    [41401,"Insightful Earthsiege Diamond",1,{"int":21}],
    [42142,"Bold Dragon's Eye",2,{"str":34},7],
    [42143,"Delicate Dragon's Eye",2,{"agi":34},7],
    [42144,"Runed Dragon's Eye",2,{"sp":39},7],
    [42145,"Sparkling Dragon's Eye",3,{"spi":34},7],
    [42146,"Lustrous Dragon's Eye",3,{"mp5":17},7],
    [42148,"Brilliant Dragon's Eye",4,{"int":34},7],
    [42149,"Smooth Dragon's Eye",4,{"spellCrit":34,"crit":34},7],
    [42150,"Quick Dragon's Eye",4,{"spellHaste":34,"haste":34},7],
    [42151,"Subtle Dragon's Eye",2,{"dodge":34},7],
    [42152,"Flashing Dragon's Eye",2,{"parry":34},7],
    [42153,"Fractured Dragon's Eye",2,{"arp":34},7],
    [42154,"Precise Dragon's Eye",2,{"expertise":34},7],
    [42155,"Stormy Dragon's Eye",3,{"spellPen":43},7],
    [42156,"Rigid Dragon's Eye",4,{"spellHit":34,"hit":34},7],
    [42157,"Thick Dragon's Eye",4,{"defense":34},7],
    [42158,"Mystic Dragon's Eye",4,{"resilience":34},7],
    [49110,"Nightmare Tear",8,{"str":10,"agi":10,"sta":10,"int":10,"spi":10}]
  ];
  const catalog=Object.fromEntries(cuts.map(([id,name,color,stats,requiredProfession])=>
    [id,{id,name,color,stats,requiredProfession,unique:id===49110,source:'WotLK 3.3.5a gem catalog'}]));
  // Reference talent strings from sim-presets.json. Reference equivalence
  // points (EP) are measured offline by tests/gem-weights.mjs. They only
  // guide the search. Use the combat engine to verify the actual change.
  const builds={
    "deathknight:blood":["2305120530003303231023001351--2302003050032",{"str":2.83,"agi":1.89,"ap":1,"hit":4.63,"crit":2.37,"haste":2.3,"arp":3.88,"expertise":2.37},{"critAt":1081,"critAbove":2.39}],
    "deathknight:frost":["23050005-32005350352203012300033101351",{"str":2.81,"agi":1.63,"ap":1,"hit":2.61,"extraHit":2,"whiteHit":1.39,"crit":1.97,"haste":2.13,"arp":3.7,"expertise":1.64},{"critAt":1128,"critAbove":1.96,"whiteHitAbove":1.23}],
    "deathknight:unholy":["-320050500002-2302003350032052000150013133151",{"str":3.2,"agi":1.41,"ap":1,"hit":3.93,"crit":2.02,"haste":2.85,"arp":2.7,"expertise":1.45},{"critAt":1239,"critAbove":2.14}],
    "deathknight:unholydw":["-320033500002-2301303050032151000150013133151",{"str":3.16,"agi":1.06,"ap":1,"hit":3.92,"extraHit":2.44,"whiteHit":1.86,"crit":1.56,"haste":2.97,"arp":1.9,"expertise":1.69},{"critAt":1221,"critAbove":1.67,"whiteHitAbove":1.68}],
    "druid:balance":["5102223115331303213305311031--205003012",{"sp":1,"int":0.32,"spi":0.34,"spellHit":2.45,"spellCrit":0.53,"spellHaste":0.54},{"critAt":1255,"critAbove":0.51}],
    "druid:feralcombat":["-543202132322010053120030310511-203503012",{"str":2.38,"agi":2.09,"ap":1,"hit":3.31,"crit":1.78,"haste":2.56,"arp":4.11,"expertise":3.57},{"critAt":1033,"critAbove":1.43}],
    "hunter:bm":["51200201505112243120531251-025305101",{"agi":2.01,"int":1.1,"ap":1,"hit":5.55,"crit":1.5,"haste":1.35,"arp":3.58},{"critAt":1154,"critAbove":1.51}],
    "hunter:mm":["502-025335101030013233135031051-5000032",{"agi":2.43,"int":1.14,"ap":1,"hit":5.1,"crit":2.09,"haste":1.87,"arp":3.5},{"critAt":1164,"critAbove":2.03}],
    "hunter:sv":["-005305101-5000032500033330531135301331",{"agi":2.62,"sta":0.45,"int":1.1,"ap":1,"hit":6.56,"crit":1.5,"haste":0.93,"arp":2.89},{"critAt":1154,"critAbove":1.24}],
    "mage:arcane":["23000513310033015032310250532-03-023303001",{"sp":1,"int":0.7,"spi":0.62,"spellHit":2.83,"spellCrit":0.7,"spellHaste":0.91},{"critAt":1095,"critAbove":0.72}],
    "mage:fire":["23000503110003-0055030012303331053120301351",{"sp":1,"int":0.32,"spi":0.61,"spellHit":2.54,"spellCrit":1.1,"spellHaste":0.65},{"critAt":1451,"critAbove":1.02}],
    "mage:frost":["23000503110003--0533030310233100030152231351",{"sp":1,"int":0.15,"spi":0.29,"spellHit":1.85,"spellCrit":0.49,"spellHaste":0.59},{"critAt":1425,"critAbove":0.47}],
    "mage:frostfire":["-2305032012303331053120311351-023303031",{"sp":1,"int":0.28,"spi":0.61,"spellHit":2.38,"spellCrit":1.29,"spellHaste":0.78},{"critAt":1425,"critAbove":1.04}],
    "paladin:retribution":["050501-05-05232051203331302133231331",{"str":2.53,"agi":1.8,"ap":1,"hit":4.22,"crit":1.75,"haste":1.91,"arp":1.65,"expertise":2.34},{"critAt":1100,"critAbove":1.85}],
    "priest:shadow":["05032031--325023051223010323151301351",{"sp":1,"int":0.24,"spi":0.58,"spellHit":2.32,"spellCrit":0.8,"spellHaste":1.04},{"critAt":1251,"critAbove":0.79}],
    "priest:smite":["05332031013005023310001-005551002020152-00502",{"sp":1,"int":0.26,"spi":0.42,"spellHit":2.36,"spellCrit":0.39,"spellHaste":0.43},{"critAt":1251,"critAbove":0.39}],
    "rogue:assassination":["005303104352100520103331051-005005003-502",{"str":1.1,"agi":1.54,"ap":1,"hit":5.08,"extraHit":4.02,"whiteHit":2.11,"crit":1.81,"haste":2,"arp":1.59,"expertise":3.5},{"critAt":1149,"critAbove":1.08,"whiteHitAbove":1.67}],
    "rogue:combat":["00532010414-0252051000035015223100501251",{"str":1.1,"agi":2,"ap":1,"hit":4.38,"extraHit":3.57,"whiteHit":2.2,"crit":1.73,"haste":2.25,"arp":2.94,"expertise":2.9},{"critAt":1132,"critAbove":1.62,"whiteHitAbove":1.97}],
    "rogue:combatcqc":["00532010414-0252051050035010223100501251",{"str":1.1,"agi":1.4,"ap":1,"hit":4.97,"extraHit":4.13,"whiteHit":2.52,"crit":1.39,"haste":2.13,"arp":2.12,"expertise":3.71},{"critAt":1149,"critAbove":0.86,"whiteHitAbove":1.98}],
    "rogue:subtlety":["30532010135--502201203032112135011503122",{"str":1.1,"agi":1.98,"ap":1,"hit":3.64,"extraHit":2.66,"whiteHit":1.86,"crit":1.36,"haste":1.56,"arp":1.55,"expertise":1.86},{"critAt":582,"critAbove":1.24,"whiteHitAbove":1.86}],
    "shaman:elemental":["0533001523213351322301351-005050031",{"sp":1,"int":0.23,"spellHit":2.31,"spellCrit":0.71,"spellHaste":0.59},{"critAt":1245,"critAbove":0.7}],
    "shaman:enhancement":["053030152-30405003105021333031131031051",{"str":1.1,"agi":1.33,"ap":1,"hit":5.98,"extraHit":4.78,"whiteHit":2.88,"crit":1.75,"haste":2.37,"arp":1.76,"expertise":3.76},{"critAt":1085,"critAbove":1.13,"whiteHitAbove":2.03}],
    "warlock:affliction":["2350002030023510253500331151--550000051",{"sp":1,"int":0.18,"spi":0.53,"spellHit":1.66,"spellCrit":0.61,"spellHaste":0.93},{"critAt":1251,"critAbove":0.61}],
    "warlock:demonology":["-203203301035012530135201351-550000052",{"sp":1,"int":0.28,"spi":0.65,"spellHit":2.62,"spellCrit":0.73,"spellHaste":0.92},{"critAt":969,"critAbove":0.74}],
    "warlock:destruction":["-03310030003-05203205210331051335230351",{"sp":1,"int":0.24,"spi":0.63,"spellHit":2.29,"spellCrit":0.75,"spellHaste":0.52},{"critAt":1206,"critAbove":0.76}],
    "warrior:arms":["3022032023335100102012213231251-305-2033",{"str":2.32,"agi":1.71,"ap":1,"hit":4.32,"crit":2.01,"haste":1.58,"arp":3.39,"expertise":1.43},{"critAt":1186,"critAbove":2.11}],
    "warrior:fury":["32002301233-305053000520310053120500351",{"str":2.66,"agi":1.91,"ap":1,"hit":4.4,"extraHit":0.14,"whiteHit":0.02,"crit":2.21,"haste":2.24,"arp":3.64,"expertise":3.72},{"critAt":1377,"critAbove":2.25,"whiteHitAbove":0.03}],
  };
  const priorities={
    tank:{sta:2,defense:1.8,dodge:1.4,parry:1.2,armor:.08},
    healer:{sp:1,int:.55,spi:.35,mp5:.8,spellHaste:.65,spellCrit:.4},
    'paladin:holy':{int:1,sp:.45,mp5:.55,spellHaste:.45,spellCrit:.4}
  };
  // Talent positions and level-80 conversions follow Poli93's 3.3.5a
  // proto/*.proto and sim/core/base_stats_auto_gen.go. Points are zero
  // indexed within each tree. Full imports may override the default build.
  function ratingCaps(key,context){
    const [defaults]=builds[key],cls=key.split(':')[0];
    const trees=String(context.talents||defaults).split('-');
    const rank=(tree,pos)=>Number(trees[tree]?.[pos])||0;
    const {race,mainHand,offHand}=context;
    const presence=Number(!!context.heroicPresence||race===2);
    let melee=0,spell=0,expertise=0,arp=0;
    let debuff=context.spellDebuff??(context.raid?3:0);
    switch(cls){
      case 'hunter':
        melee=rank(1,1); // Focused Aim
        break;
      case 'warrior':
        melee=rank(1,12);
        expertise=2*rank(0,21)+4*rank(0,16); // Strength of Arms and Weapon Mastery
        arp=(key==='warrior:arms'?10:0)+(mainHand===4?3*rank(0,14):0);
        break;
      case 'deathknight':
        melee=offHand?rank(1,5):0; // Nerves of Cold Steel
        spell=rank(2,1);
        expertise=2*rank(0,13)+rank(1,27)+rank(2,29);
        arp=2*rank(0,26);
        break;
      case 'rogue':
        melee=spell=rank(1,5);
        expertise=5*rank(1,16);
        arp=3*rank(2,8)+(mainHand===4?3*rank(1,13):0);
        break;
      case 'paladin': {
        const glyphs=context.glyphs??{major1:43869};
        const vengeance=Object.values(glyphs).some(g=>Number(g)===43869||g==='GlyphOfSealOfVengeance');
        expertise=2*rank(1,19)+(vengeance&&context.vengeance!==false?10:0);
        break;
      }
      case 'shaman':
        melee=offHand?2*rank(1,18):0;
        spell=rank(0,13);
        expertise=3*rank(1,15);
        break;
      case 'druid':
        spell=2*rank(0,16);
        if(key==='druid:balance')debuff=Math.max(debuff,rank(0,19));
        expertise=5*rank(1,11);
        break;
      case 'mage':
        spell=rank(2,5)+(key==='mage:arcane'?rank(0,1):0);
        break;
      case 'priest':
        if(key==='priest:shadow'){
          spell=rank(2,5);
          debuff=Math.max(debuff,rank(2,21)); // Misery does not stack with Improved Faerie Fire.
        }
        break;
      case 'warlock':spell=rank(0,1);break;
    }
    // Use the lower racial bonus when the two weapons get different bonuses.
    const racial=type=>race===5&&[4,9].includes(type)?3:
      (race===3&&type===4||race===7&&[1,3].includes(type))?5:0;
    if(cls!=='druid')expertise+=Math.min(racial(mainHand),racial(offHand||mainHand));
    const rating=(points,per)=>Math.max(0,points*per);
    return {hit:rating(8-melee-presence,32.789989),whiteHit:rating(27-melee-presence,32.789989),
      spellHit:rating(17-spell-debuff-presence,26.231993),expertise:rating(26-expertise,8.197496),
      arp:rating(100-arp,13.99),focusedAim:cls==='hunter'?melee:undefined};
  }
  // Sampling point in total hit rating, including talent equivalents. This
  // separates two measured ranges of white hit value, not an extra hit cap.
  const whiteHitSplit=715;
  function damageModel(key,context){
    if(!builds[key])throw Error('Choose a supported specialization or use your own stat weights.');
    const [,weights,bands]=builds[key],caps=ratingCaps(key,context);
    const critKey=weights.sp?'spellCrit':'crit';
    const boundary=Math.max(caps.hit,caps.spellHit);
    const split=Math.max(boundary,whiteHitSplit-(27*32.789989-caps.whiteHit));
    const relevant=Object.keys(weights).filter(k=>k!=='extraHit'&&k!=='whiteHit');
    const score=stats=>{
      let total=0;
      for(const k of relevant){
        const value=stats[k]||0;
        total+=weights[k]*Math.min(value,caps[k]??Infinity);
      }
      if(bands)total+=Math.max(0,(stats[critKey]||0)-bands.critAt)*(bands.critAbove-weights[critKey]);
      // Dual wield can still benefit from hit after special attacks cap.
      // Separate the spell / poison threshold from the white attack limit.
      if(weights.whiteHit||weights.extraHit){
        const hit=stats.hit||0;
        total+=Math.max(0,Math.min(hit,boundary)-caps.hit)*(weights.extraHit||0);
        const white=Math.min(hit,caps.whiteHit);
        total+=Math.max(0,Math.min(white,split)-boundary)*(weights.whiteHit||0);
        total+=Math.max(0,white-split)*(bands?.whiteHitAbove??weights.whiteHit??0);
      }
      return total;
    };
    return {score,relevant,caps,weights,critKey,critAt:bands?.critAt};
  }
  function addStats(target,values){
    for(const k in values)target[k]=(target[k]||0)+values[k];
  }
  function matches(socket,color){
    if(socket===1||color===1)return socket===color;
    return socket===8||color===8||color===socket||
      (socket===2&&[6,7].includes(color))||(socket===3&&[5,7].includes(color))||
      (socket===4&&[5,6].includes(color));
  }
  // Prefer fewer changes when two arrangements add the same value.
  function order(a,b){
    return Math.abs(a.score-b.score)>1e-8?b.score-a.score:a.changes-b.changes;
  }
  // Keep different routes to the meta and socket bonuses alive, even when
  // a half-complete route is temporarily worse. Distinguish hit, expertise
  // and armor penetration totals so the search can switch cuts near a cap.
  function progress(meta,c){
    if(!meta)return 0;
    if(meta===41285)return Math.min(c[3],2);
    if(meta===41380)return 2*Math.min(c[3],2)+Number(c[2]>0);
    if(meta===41398||meta===41401)return (c[2]>0)*4+(c[3]>0)*2+(c[4]>0);
    return c[2]+64*c[3]+4096*c[4];
  }
  function trim(rows){
    const ranked=[...rows.values()].sort(order);
    const keep=[],seen=new Set();
    for(const row of ranked){
      if(keep.length<40||!seen.has(row.path))keep.push(row);
      seen.add(row.path);
      if(keep.length===96)break;
    }
    return keep;
  }

  // The bounded search can spend the profession allowance on earlier pieces.
  // Exchange equivalent placements back onto their original items. The
  // multiset, meta requirements and every natural socket match stay fixed.
  function keepInstalled(sockets,ids,get){
    const swappable=(s,a,b)=>s.extra||matches(s.color,get(a).color)===matches(s.color,get(b).color);
    for(const restoreBoth of [true,false]){
      for(let i=0;i<ids.length;i++){
        const s=sockets[i];
        if(!s.id||ids[i]===s.id||s.color===1)continue;
        const j=sockets.findIndex((other,k)=>other.color!==1&&ids[k]===s.id&&other.id!==ids[k]&&
          (!restoreBoth||other.id===ids[i])&&swappable(s,ids[i],s.id)&&swappable(other,ids[i],s.id));
        if(j>=0)[ids[i],ids[j]]=[ids[j],ids[i]];
      }
    }
  }

  // Bounded search over whole loadouts. Base stats include gear and enchants
  // but no gem, meta effect or socket bonus. Each is added exactly once here.
  function recommend({pieces,baseStats,score,relevant,meta,critKey,critAt,emptyOnly=false,jewelcrafting=false,
                      known={},rules=globalThis.GearRules}){
    const sockets=[];
    for(const piece of pieces){
      const {slot,colors,natural,ids,bonus}=piece;
      if(colors.length>5||natural>colors.length||ids.slice(colors.length).some(Boolean))
        throw Error('Review the socket layout for '+piece.name+'.');
      colors.forEach((color,index)=>{
        const id=ids[index]||0;
        if(![1,2,3,4,8].includes(color))throw Error('Unknown socket color for '+piece.name+'.');
        if(id&&!(catalog[id]||known[id]))throw Error('Unknown gem #'+id+' on '+piece.name+'. Check its ID or load the item database.');
        sockets.push({slot,index,color,id,bonus,last:index===natural-1,extra:index>=natural});
      });
    }
    const metas=sockets.filter(s=>s.color===1);
    if(metas.length>1)throw Error('Multiple meta sockets. Review the imported socket layouts.');
    const fixedMeta=emptyOnly&&metas[0]?.id;
    const target=metas.length?(fixedMeta||meta):0;
    const useful=new Set(relevant);
    const normal=Object.values(catalog).filter(g=>g.color!==1&&(!g.requiredProfession||jewelcrafting)&&
      (g.id===49110||Object.keys(g.stats).some(k=>useful.has(k))));
    const get=id=>catalog[id]||known[id];
    function search(target){
      let rows=[{stats:baseStats,colors:{2:0,3:0,4:0},eyes:0,tear:false,match:true,
        changes:0,ids:[],score:score(baseStats)}];
      for(const s of sockets){
        const current=get(s.id),locked=emptyOnly&&s.id;
        let choices=locked?[current]:s.color===1?[get(target)]:normal;
        if(!locked&&s.color!==1&&current&&current.color!==1&&!normal.includes(current))
          choices=[...normal,current];
        const best=new Map();
        for(const row of rows)for(const gem of choices){
          if(!gem||(s.color===1)!==(gem.color===1))continue;
          if(gem.id===49110?row.tear:gem.unique&&row.ids.includes(gem.id))continue;
          const eyes=row.eyes+Number(gem.requiredProfession===7);
          if(eyes>3)continue;
          const tear=row.tear||gem.id===49110;
          const colors={...row.colors};
          rules.addColor(colors,gem.color);
          const match=(s.index===0||row.match)&&matches(s.color,gem.color);
          const stats={...row.stats};
          addStats(stats,gem.stats);
          if(gem.color===1&&[41285,41398].includes(gem.id))stats.metaCritDamage=.03;
          if(s.last&&match)addStats(stats,s.bonus);
          const path=((progress(target,colors)*4+eyes)*2+Number(tear))*2+Number(!s.last&&!s.extra&&match);
          const crit=critAt?Math.min(stats[critKey]||0,critAt):0;
          const key=[path,stats.hit||stats.spellHit||0,stats.expertise||0,stats.arp||0,crit].join('/');
          const next={score:score(stats),changes:row.changes+Number(s.id!==gem.id)};
          const prior=best.get(key);
          if(prior&&order(next,prior)>=0)continue;
          best.set(key,{...next,path,stats,colors,eyes,tear,match,ids:[...row.ids,gem.id]});
        }
        rows=trim(best);
        if(!rows.length)break;
      }
      return rows.find(row=>!target||rules.metaActive(target,row.colors));
    }
    let chosen=search(target);
    // A one-blue build may still activate Relentless with a Nightmare Tear.
    if(!chosen&&!fixedMeta&&target===41285)chosen=search(41398);
    if(!chosen)throw Error(emptyOnly?
      'No valid active meta with the current gems locked. Try all sockets or check the gem limits.':
      'No valid gem plan. Check meta sockets, unique gems and profession limits.');
    keepInstalled(sockets,chosen.ids,get);
    const planned=sockets.map((s,i)=>({...s,recommended:chosen.ids[i]}));
    return {score:chosen.score,changes:planned.filter(s=>s.id!==s.recommended).length,eyes:chosen.eyes,sockets:planned};
  }
  return {catalog,builds,priorities,whiteHitSplit,ratingCaps,damageModel,matches,recommend};
};
globalThis.GearGems=globalThis.gearGemsFactory();
