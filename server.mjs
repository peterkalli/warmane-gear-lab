// Optional local server for browsers that block cross-origin Armory reads.
// Only public character summaries and the application files are served.
import {createServer} from 'node:http';
import {readFile} from 'node:fs/promises';
import {pathToFileURL} from 'node:url';
import './sim-import.js';

const assets=new Map([
  ['/index.html','text/html'],['/icon.svg','image/svg+xml'],
  ['/manifest.webmanifest','application/manifest+json'],['/sim-presets.json','application/json'],
  ...['sw','sim-rules','sim-import','sim-gems','sim-comparison','sim-beta','sim-worker']
    .map(name=>['/'+name+'.js','text/javascript'])
]);

export function gearServer(request=fetch){
  return createServer(async (req,res)=>{
    const send=(status,body,type='application/json')=>{
      res.writeHead(status,{'Content-Type':type+'; charset=utf-8','Cache-Control':'no-store',
        'X-Content-Type-Options':'nosniff'});
      res.end(Buffer.isBuffer(body)?body:JSON.stringify(body));
    };
    if(!['GET','HEAD'].includes(req.method))return send(405,{error:'GET required.'});
    try{
      const {pathname,searchParams}=new URL(req.url,'http://localhost');
      if(pathname==='/api/status')return send(200,{local:true});
      if(pathname==='/api/armory'){
        const name=searchParams.get('name')?.trim()||'',realm=searchParams.get('realm');
        try{GearImport.armoryUrl(name,realm);}catch(e){return send(400,{error:e.message});}
        try{
          const character=await GearImport.fetchCharacter(name,realm,(url,opts)=>request(url,{...opts,redirect:'error'}));
          return send(200,character);
        }catch(_){return send(502,{error:'Could not read the public character summary. Check the name and realm.'});}
      }
      const path=pathname==='/'?'/index.html':pathname;
      if(!assets.has(path))return send(404,{error:'Not found.'});
      send(200,await readFile(new URL('.'+path,import.meta.url)),assets.get(path));
    }catch(_){send(400,{error:'Unable to serve this request.'});}
  });
}

if(process.argv[1]&&pathToFileURL(process.argv[1]).href===import.meta.url){
  const host=process.env.HOST||'127.0.0.1',port=Number(process.env.PORT||3000);
  gearServer().listen(port,host,()=>console.log('Warmane Gear Lab at http://'+host+':'+port+'/'));
}
