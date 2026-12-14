/* Paired combat results. Independent of the DOM and WebAssembly worker. */
globalThis.GearComparison=(()=>{
  "use strict";

  // P(-t <= T <= t) for Student's t with integer degrees of freedom.
  // Substitute x = sqrt(df) tan(theta) in the density. Integrate the resulting
  // cos^(df-1)(theta) by parts down to the df = 1 or df = 2 base case.
  function centralProbability(t,df){
    const theta=Math.atan(t/Math.sqrt(df));
    const s=Math.sin(theta),c=Math.cos(theta);
    let series=1;
    for(let k=df-2;k>1;k-=2)series=1+(k-1)/k*c*c*series;
    if(df%2===0)return s*series;
    return (2/Math.PI)*(theta+(df===1?0:s*c*series));
  }

  // Invert once per ranking. Cover every pair, including a leader or a
  // reference picked after seeing the results, at family-wise alpha = 0.05.
  function criticalValue(n,comparisons){
    if(!Number.isSafeInteger(n)||n<2||!Number.isSafeInteger(comparisons)||comparisons<1)
      throw Error("Invalid sample size or number of comparisons.");
    const target=1-.05/comparisons;
    let low=0,high=2;
    while(centralProbability(high,n-1)<target)high*=2;
    for(let i=0;i<42;i++){
      const mid=(low+high)/2;
      if(centralProbability(mid,n-1)<target)low=mid;
      else high=mid;
    }
    return high;
  }

  // Welford's algorithm keeps the covariance between fights with the same seed.
  function pairedInterval(a,b,n,critical){
    if(a?.length!==n||b?.length!==n||n<2)return null;
    let mean=0,m2=0;
    for(let i=0;i<n;i++){
      if(!Number.isFinite(a[i])||!Number.isFinite(b[i]))return null;
      const diff=b[i]-a[i],delta=diff-mean;
      mean+=delta/(i+1);
      m2+=delta*(diff-mean);
    }
    const half=critical*Math.sqrt(Math.max(0,m2)/(n*(n-1)));
    if(!Number.isFinite(half))return null;
    return {mean,low:mean-half,high:mean+half};
  }

  function verdict(ci){
    if(!ci)return "Uncertainty unavailable";
    if(ci.low===0&&ci.high===0)return "No observed difference";
    return ci.low>0?"Likely gain":ci.high<0?"Likely loss":"Too close to call";
  }

  function rankSets(rows,n){
    const ranked=[...rows].sort((a,b)=>b.metrics.avg-a.metrics.avg);
    const comparisons=rows.length*(rows.length-1)/2;
    const critical=criticalValue(n,comparisons);
    const pairs=new Map(rows.map(row=>[row,new Map()]));
    for(let i=0;i<ranked.length;i++){
      const a=ranked[i];
      for(const b of ranked.slice(i+1)){
        const ci=pairedInterval(a.metrics.values,b.metrics.values,n,critical);
        if(!ci)throw Error("Missing or invalid paired fights. Run a new comparison.");
        pairs.get(a).set(b,ci);
        pairs.get(b).set(a,{mean:-ci.mean,low:-ci.high,high:-ci.low});
      }
    }
    const interval=(reference,row)=>pairs.get(reference).get(row);
    const close=ranked.slice(1).filter(row=>interval(ranked[0],row).high>=0);
    return {ranked,comparisons,interval,close};
  }

  // A short final batch contributes exactly its number of completed fights.
  function aggregate(parts){
    const values=parts.flatMap(p=>p.values);
    if(!values.length||!values.every(Number.isFinite))throw Error("Invalid fight results.");
    const avg=values.reduce((sum,x)=>sum+x,0)/values.length;
    const variance=values.reduce((sum,x)=>sum+(x-avg)**2,0)/Math.max(1,values.length-1);
    const m={...parts[0],values,avg,stdev:Math.sqrt(variance),sources:Object.create(null)};
    for(const key of ["petDps","dtps","oom","misses","dodges","parries"])
      m[key]=parts.reduce((sum,p)=>sum+(p[key]||0)*p.values.length,0)/values.length;
    for(const part of parts)for(const [name,value] of Object.entries(part.sources)){
      m.sources[name]=(m.sources[name]||0)+value*part.values.length/values.length;
    }
    for(const key of ["spells","rotationWarnings","notes"])
      m[key]=[...new Set(parts.flatMap(p=>p[key]||[]))];
    return m;
  }

  return {aggregate,criticalValue,pairedInterval,rankSets,verdict};
})();
