'use strict';
(() => {
 const web=document.querySelector('#live-status'), bot=document.querySelector('#live-bot-status'), time=document.querySelector('#live-status-time');
 if(!web||!bot||!time)return;
 let busy=false;
 let state=null;
 function render(){
  const en=document.documentElement.lang==='en';
  if(!state){web.textContent=en?'Website status: unverified.':'Estado de la web: sin comprobar.';bot.textContent=en?'Bot status: unverified.':'Estado del bot: sin comprobar.';time.textContent='';return;}
  web.textContent=(en?'Website: responding · ':'Web: operativa · ')+state.latency+' ms';
  bot.textContent=state.bot==='online'?(en?'Bot: online.':'Bot: conectado.'):(en?'Bot: status not confirmed.':'Bot: estado no confirmado.');
  time.textContent=(en?'Last check: ':'Última consulta: ')+new Date(state.at).toLocaleString();
 }
 async function load(){
  if(busy||document.hidden)return;busy=true;
  try{
   const start=performance.now();
   const r=await fetch('./health',{cache:'no-store',credentials:'omit',signal:AbortSignal.timeout(5000)});
   const data=await r.json();
   if(!r.ok||data.status!=='ok'||data.scope!=='website')throw Error();
   state={latency:Math.round(performance.now()-start),bot:'unknown',at:Date.now()};
   render();
   try{const check=await fetch('./service-status.json',{cache:'no-store',credentials:'omit',signal:AbortSignal.timeout(6000)});
   const result=await check.json();
   if(check.ok&&result.bot==='online')state.bot='online';}catch{/* Keep the independently verified website status. */}
  }catch{state=null;}
  finally{busy=false;render();}
 }
 document.querySelector('#language')?.addEventListener('click',render);
 document.addEventListener('visibilitychange',()=>void load());
 void load();setInterval(()=>void load(),60000);
})();
