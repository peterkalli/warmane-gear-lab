// Optional reference run for sim-gems.js. Use the same seeds on both sides
// of a finite difference. These ICC examples rank cuts, never individual DPS.
const columns={
  str:[0],agi:[1],sta:[2],int:[3],spi:[4],sp:[5],hit:[7,12],crit:[8,13],
  haste:[9,14],ap:[11,21],arp:[15],expertise:[16]
};
export async function measureGemWeights(profile,request,simulate,totals){
  request.encounter.duration=120;
  request.simOptions.iterations=1000;
  const player=request.raid.parties[0].players[0];
  const {avg,finalStats:stats}=await simulate(request);
  const caster=/^(priest|mage|warlock|druid:balance|shaman:elemental)/.test(profile);
  const hunter=profile.startsWith('hunter:');
  const dual=/^(rogue|shaman:enhancement|deathknight:(frost|unholydw)|warrior:fury)/.test(profile);
  const attrs=caster?['sp','int','spi','hit','crit','haste']:
    hunter?['agi','sta','int','ap','hit','crit','haste','arp']:['str','agi','ap','hit','crit','haste','arp','expertise'];
  async function sample(stat,delta){
    if(!delta)return avg;
    player.bonusStats={stats:Array(40).fill(0)};
    for(const i of columns[stat])player.bonusStats.stats[i]=delta;
    return (await simulate(request)).avg;
  }
  async function slope(stat,low,high){
    const a=await sample(stat,low),b=await sample(stat,high);
    return Math.max(0,(b-a)/(high-low));
  }
  const weights={};
  const gear=totals({player});
  if(gear.missing.length)throw Error('Missing reference stats for '+profile);
  const bands={critAt:gear.stats[caster?'spellCrit':'crit']||0};
  for(const key of attrs){
    // Probe below the cap even if the reference set already reaches it.
    let high=180,low=0;
    if(key==='hit'){
      high=Math.round((caster?202:259)-stats[caster?7:12]);low=high-144;
    }else if(key==='expertise'){
      high=Math.round(176-stats[16]);low=high-144;
    }else if(key==='arp'){
      high=Math.round(Math.min(180,(profile==='warrior:arms'?1258:1398)-stats[15]));low=high-180;
    }else if(key==='crit'){high=0;low=-180;}
    const stat=caster&&['hit','haste','crit'].includes(key)?'spell'+key[0].toUpperCase()+key.slice(1):key;
    weights[stat]=await slope(key,low,high);
    // Measure both sides. A point lost below a well-geared reference can
    // be worth more than a point gained above it, especially near crit caps.
    if(key==='crit')bands.critAbove=await slope(key,0,180);
    if(dual&&key==='hit'){
      weights.extraHit=await slope(key,Math.round(300-stats[12]),Math.round(490-stats[12]));
      const split=Math.round(GearGems.whiteHitSplit-stats[12]);
      weights.whiteHit=await slope(key,Math.round(535-stats[12]),split);
      bands.whiteHitAbove=await slope(key,split,Math.round(875-stats[12]));
    }
  }
  // Normalize to 1 EP per point of spell power or attack power.
  const reference=caster?weights.sp:weights.ap;
  if(!(reference>0))throw Error('Invalid EP reference for '+profile);
  const ep=v=>Math.round(100*v/reference)/100;
  for(const key of ['critAbove','whiteHitAbove'])if(key in bands)bands[key]=ep(bands[key]);
  return {weights:Object.fromEntries(Object.entries(weights).map(([k,v])=>[k,ep(v)]).filter(([,v])=>v>0)),bands};
}
