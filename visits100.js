'use strict';
(()=>{
 const value=document.getElementById('visits100-value');
 const status=document.getElementById('visits100-status');
 if(!value||!status)return;
 let busy=false,loaded=false;
 async function refresh(){
  if(busy||document.hidden||document.prerendering)return;
  busy=true;
  const controller=new AbortController();
  const timer=setTimeout(()=>controller.abort(),8000);
  try{
   const response=await fetch('https://quantelligenceai.pages.dev/usage',{method:'GET',mode:'cors',credentials:'omit',cache:'no-store',redirect:'error',referrerPolicy:'no-referrer',signal:controller.signal});
   if(!response.ok)throw Error('Unavailable');
   const {visits}=await response.json();
   if(typeof visits!=='string'||!/^(0|[1-9][0-9]{0,18})$/.test(visits)||BigInt(visits)>9223372036854775807n)throw Error('Invalid total');
   value.textContent=new Intl.NumberFormat('en').format(BigInt(visits));
   status.textContent='';
   loaded=true;
  }catch{status.textContent=loaded?' · Last known total':' · Unavailable';}
  finally{clearTimeout(timer);busy=false;}
 }
 document.addEventListener('visibilitychange',refresh);
 if(document.prerendering)document.addEventListener('prerenderingchange',refresh,{once:true});
 refresh();
 setInterval(refresh,120000);
})();
