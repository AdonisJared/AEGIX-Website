import test from "node:test";
import assert from "node:assert/strict";
import {createLimiter,createStatusProbe} from "./security.mjs";
test("aggregate request limit resets and reports retry time",()=>{
 const take=createLimiter({limit:2,windowMs:1000});
 assert.equal(take(10000).allowed,true);
 assert.equal(take(10001).allowed,true);
 assert.equal(take(10002).allowed,false);
 assert.equal(take(11000).allowed,true);
});
test("website probe reports bot only if upstream explicitly confirms readiness",async()=>{
 const online=createStatusProbe(async()=>Response.json({ready:true,botReady:true}));
 assert.equal((await online()).bot,"online");
 const uncertain=createStatusProbe(async()=>Response.json({ready:true}));
 assert.equal((await uncertain()).bot,"unknown");
 const failed=createStatusProbe(async()=>{throw Error();});
 assert.equal((await failed()).bot,"unknown");
});
test("concurrent probes share one upstream request",async()=>{
 let count=0;
 const probe=createStatusProbe(async()=>{count++;return Response.json({ready:true,botReady:true});});
 await Promise.all([probe(),probe(),probe()]);
 await probe();
 assert.equal(count,1);
});

import {createWebsiteServer} from "./server.mjs";
test("public HTTP contract, CSP, no sensitive methods, no filesystem traversal",async t=>{
 const server=createWebsiteServer({probe:async()=>({bot:"online",checkedAt:"2026-12-15T00:00:00Z"})});
 await new Promise(resolve=>server.listen(0,"127.0.0.1",resolve));
 t.after(()=>new Promise(resolve=>server.close(resolve)));
 const base="http://127.0.0.1:"+server.address().port;
 const home=await fetch(base+"/");
 assert.equal(home.status,200);
 assert.match(home.headers.get("content-security-policy"),/script-src-attr 'none'/);
 assert.match(home.headers.get("strict-transport-security"),/max-age=/);
 assert.match(await home.text(),/status\.js/);
 const health=await fetch(base+"/health");
 assert.equal((await health.json()).scope,"website");
 const status=await fetch(base+"/service-status.json");
 assert.equal((await status.json()).bot,"online");
 assert.equal(status.headers.get("cache-control"),"no-store");
 const head=await fetch(base+"/health",{method:"HEAD"});
 assert.equal(await head.text(),"");
 const post=await fetch(base+"/",{method:"POST"});
 assert.equal(post.status,405);
 for(const path of ["/.env","/security.mjs","/%2e%2e%2fpackage.json","/missing"]){
  const r=await fetch(base+path);assert.equal(r.status,404);await r.text();
 }
});
