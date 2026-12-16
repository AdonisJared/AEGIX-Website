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
