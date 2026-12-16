import http from 'node:http';
import {readFile} from 'node:fs/promises';
import {fileURLToPath,pathToFileURL} from 'node:url';
import {createLimiter,createStatusProbe} from './security.mjs';
const root=new URL('./',import.meta.url);
const routes=new Map([['/',['index.html','text/html; charset=utf-8']],['/style.css',['style.css','text/css; charset=utf-8']],['/site.js',['site.js','text/javascript; charset=utf-8']],['/manual.html',['manual.html','text/html; charset=utf-8']],['/manual.js',['manual.js','text/javascript; charset=utf-8']],['/community.json',['community.json','application/json; charset=utf-8']],['/community.js',['community.js','text/javascript; charset=utf-8']],['/assets/celestial-hero.webp',['assets/celestial-hero.webp','image/webp']],['/assets/guardian.avif',['assets/guardian.avif','image/avif']],['/assets/clouds.avif',['assets/clouds.avif','image/avif']]]);
routes.set('/status.js',['status.js','text/javascript; charset=utf-8']);
const headers={'X-Content-Type-Options':'nosniff','Referrer-Policy':'strict-origin-when-cross-origin','X-Frame-Options':'DENY','Permissions-Policy':'camera=(), microphone=(), geolocation=()','Content-Security-Policy':"default-src 'none'; script-src 'self'; script-src-attr 'none'; connect-src 'self' https://aegix.up.railway.app; style-src 'self'; img-src 'self'; font-src 'self'; object-src 'none'; base-uri 'none'; frame-ancestors 'none'; form-action 'none'",'Strict-Transport-Security':'max-age=31536000','X-Permitted-Cross-Domain-Policies':'none','Cross-Origin-Opener-Policy':'same-origin'};
export function createWebsiteServer({probe=createStatusProbe(),log=console.error}={}){
 const allowStatus=createLimiter({limit:300,windowMs:60000});
 return http.createServer({maxHeaderSize:8192,requestTimeout:10000,headersTimeout:8000,keepAliveTimeout:5000},async(req,res)=>{
  const method=req.method;
  const send=(code,extra={},body='')=>res.writeHead(code,{...headers,'Cache-Control':'no-store',...extra}).end(method==='HEAD'?undefined:body);
  if(method!=='GET'&&method!=='HEAD'){send(405,{Allow:'GET, HEAD'});return;}
  const target=req.url||'/';
  if(target.length>2048){send(414);return;}
  const path=target.split('?')[0];
  if(path==='/health'){send(200,{'Content-Type':'application/json; charset=utf-8'},JSON.stringify({status:'ok',scope:'website'}));return;}
  if(path==='/service-status.json'){
   const limit=allowStatus();if(!limit.allowed){send(429,{'Retry-After':String(limit.retryAfter)});return;}
   try{const state=await probe();send(200,{'Content-Type':'application/json; charset=utf-8'},JSON.stringify({bot:state.bot==='online'?'online':'unknown',checkedAt:state.checkedAt||null}));}
   catch{log(JSON.stringify({event:'status_probe_failed'}));send(503,{'Content-Type':'application/json; charset=utf-8'},'{"bot":"unknown"}');}return;
  }
  const route=routes.get(path);if(!route){send(404);return;}
  try{const data=await readFile(fileURLToPath(new URL(route[0],root)));send(200,{'Content-Type':route[1],'Content-Length':data.length,'Cache-Control':route[1].startsWith('text/html')?'no-cache':'public, max-age=300'},data);}
  catch{log(JSON.stringify({event:'static_asset_unavailable'}));send(503);}
 });
}
if(process.argv[1]&&pathToFileURL(process.argv[1]).href===import.meta.url){
 const server=createWebsiteServer();
 server.listen(Number(process.env.PORT||8080),'0.0.0.0');
}
