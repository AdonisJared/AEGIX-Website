// Bounded, aggregate limiter: no visitor identifiers stored and no proxy IP trust.
export function createLimiter({limit=1800,windowMs=60000}={}){
 let start=0,count=0;
 return (now=Date.now())=>{
  if(now-start>=windowMs||now<start){start=now;count=0;}
  count++;
  return {allowed:count<=limit,retryAfter:Math.max(1,Math.ceil((start+windowMs-now)/1000))};
 };
}
export function createStatusProbe(fetcher=fetch){
 let cache={bot:"unknown",checkedAt:null},expires=0,pending=null;
 return async (now=Date.now())=>{
  if(now<expires)return cache;
  if(pending)return pending;
  pending=(async()=>{
   let bot="unknown";
   try{
    const response=await fetcher("https://aegix.up.railway.app/health",{redirect:"error",signal:AbortSignal.timeout(2500),headers:{Accept:"application/json"}});
    if(response.ok){
     const reader=response.body?.getReader();
     if(reader){
      let bytes=0;const chunks=[];
      try{while(true){const {done,value}=await reader.read();if(done)break;bytes+=value.byteLength;if(bytes>16384)throw Error("oversized");chunks.push(Buffer.from(value));}
      const data=JSON.parse(Buffer.concat(chunks).toString("utf8"));if(data.botReady===true&&data.ready===true)bot="online";
      }finally{await reader.cancel().catch(()=>{});reader.releaseLock();}
     }
    }else await response.body?.cancel();
   }catch{/* An unavailable upstream does not establish that the bot is offline. */}
   cache={bot,checkedAt:new Date().toISOString()};expires=Date.now()+60000;return cache;
  })();
  try{return await pending;}finally{pending=null;}
 };
}
