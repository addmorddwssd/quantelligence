/* Integer arithmetic for BTC, sats and minor currency units. */
(() => {
 'use strict';
 if(typeof BigInt!=='function')return;
 const el=id=>document.getElementById(id+'86');
 const market=el('market'), amount=el('amount'), unit=el('unit'), details=el('convert');
 const refresh=el('refresh'),source=el('source'),asof=el('asof'),error=el('error');
 const coins=100000000n, fiat=['USD','EUR'], labels=['BTC','sats',...fiat];
 const round=(n,d)=>(n+d/2n)/d;
 const group=n=>String(n).replace(/\B(?=(\d{3})+(?!\d))/g,',');
 const fixed=(n,f)=>group(n/f)+'.'+String(n%f).padStart(String(f).length-1,'0');
 const money=(code,n)=> (code==='USD'?'$':'€')+fixed(n,100n);
 const fraction=value=>{
   const [whole,tail='']=value.split('.');
   return [BigInt(whole+tail),10n**BigInt(tail.length)];
 };
 function conversion(raw,key,quote){
   const places={BTC:8,sats:0,USD:2,EUR:2}[key];
   if(!raw)return {};
   if(!Number.isInteger(places)||raw.length>32||!/^\d+(?:\.\d+)?$/.test(raw))
     return {error:'Use digits and a decimal point only. Leave out spaces and commas.'};
   const decimals=(raw.split('.')[1]||'').length;
   if(decimals>places)return {error:places?'Use at most '+places+' decimal places for '+key+'.':'Satoshis must be whole numbers.'};
   const [n,d]=fraction(raw);
   if(n===0n)return {error:'Enter an amount greater than zero.'};
   const fromFiat=fiat.includes(key);
   if(fromFiat&&!quote)return {error:'A price is needed for this unit. You can still convert BTC and sats.'};
   let top=n,bottom=d;
   if(key==='sats')bottom*=coins;
   if(fromFiat){
     const [a,b]=fraction(quote[key.toLowerCase()]);
     top*=b;bottom*=a;
   }
   if(top>21000000n*bottom)return {error:'This amount exceeds 21 million BTC.'};
   const sats=round(top*coins,bottom);
   const result={BTC:sats?fixed(sats,coins)+' BTC':'< 0.00000001 BTC',sats:sats?group(sats):'< 1'};
   if(quote)for(const currency of fiat){
     const [a,b]=fraction(quote[currency.toLowerCase()]);
     const cents=round(top*a*100n,bottom*b);
     result[currency]=cents?money(currency,cents):'< '+money(currency,1n);
   }
   return result;
 }
 /* VIEW */
 let current=null,observed=0,lastAttempt=0,controller=null,visible=true,timeout,lock,serial=0;
 const validRate=v=>typeof v==='string'&&/^[1-9]\d{0,8}(?:\.\d{1,20})?$/.test(v);
 function usable(q,elapsed=0){
   if(!q||!validRate(q.usd)||!validRate(q.eur)||!Number.isSafeInteger(q.at)||!Number.isSafeInteger(q.served))return false;
   const age=q.served-q.at+Math.max(0,elapsed);
   return q.source==='coinlore'?age>=-60000&&age<900000:
    q.source==='daily'&&age>=0&&age<129600000&&q.at%86400000===0;
 }
 function calculate(){
   if(current&&!usable(current,Date.now()-observed)){render(null);return}
   const view=conversion(amount.value,unit.value,current);
   for(const name of labels)el('out'+name).textContent=view[name]||'—';
   error.textContent=view.error||'';error.hidden=!view.error;
   if(view.error)amount.setAttribute('aria-invalid','true');else amount.removeAttribute('aria-invalid');
 }
 function render(q){
   current=q;
   clearTimeout(timeout);
   for(const name of fiat){
     const rate=q&&fraction(q[name.toLowerCase()]);
     el(name.toLowerCase()).textContent=q?money(name,round(100n*rate[0],rate[1])):'—';
   }
   const daily=q?.source==='daily';
   market.dataset.state=!q?'unavailable':daily?'daily':'recent';
   source.hidden=!q;
   source.href=daily?'https://github.com/fawazahmed0/exchange-api':'https://www.coinlore.com/';
   source.textContent=daily?'Exchange API':'CoinLore';
   asof.textContent=!q?'Price unavailable':daily?'Daily · '+new Date(q.at).toISOString().slice(0,10):new Date(q.at).toISOString().slice(11,16)+' UTC';
   if(q){
     const expiry=(daily?129600000:900000)-(q.served-q.at)-Math.max(0,Date.now()-observed);
     timeout=setTimeout(()=>{if(current&&!usable(current,Date.now()-observed))render(null)},Math.max(1,expiry+50));
   }
   el('basis').textContent=!q?'BTC and satoshis work without a quote. Refresh the price to estimate dollar and euro values.':
     (daily?'Daily reference only. ':'')+'1 BTC equals 100,000,000 satoshis. Estimates exclude fees and use the unrounded rate. Fiat input rounds to the nearest satoshi.';
   calculate();
 }
 async function update(manual=false){
   if(document.hidden||controller)return;
   const id=++serial;
   lastAttempt=Date.now();
   clearTimeout(lock);
   refresh.disabled=true;
   refresh.setAttribute('aria-busy','true');
   if(manual)el('notice').textContent='Checking the Bitcoin price.';
   const active=new AbortController();controller=active;
   const stop=setTimeout(()=>active.abort(),11000);
   try{
     const response=await fetch('https://api.coinlore.net/api/v2/price/?ids=bitcoin&vs=usd,eur',{method:'GET',mode:'cors',credentials:'omit',cache:'no-store',redirect:'error',referrerPolicy:'no-referrer',signal:active.signal});
     if(!response.ok||!response.body||Number(response.headers.get('content-length'))>65536)throw Error('Unavailable');
     const reader=response.body.getReader(),decoder=new TextDecoder();
     let raw='',size=0;
     for(;;){const part=await reader.read();if(part.done)break;size+=part.value.byteLength;if(size>65536){await reader.cancel();throw Error('Response too large');}raw+=decoder.decode(part.value,{stream:true});}
     const data=JSON.parse(raw+decoder.decode()),coin=data.data?.bitcoin,dt=data.meta?.synced_at;
     if(!coin||coin.symbol!=='BTC'||String(coin.id)!=='90'||typeof dt!=='string'||!/^\d{4}-\d\d-\d\dT\d\d:\d\d:\d\d(?:\.\d{1,6})?(?:Z|\+00:00)$/.test(dt))throw Error('Invalid asset');
     const at=Date.parse(dt),served=Date.now();
     if(!Number.isFinite(at)||new Date(at).toISOString().slice(0,19)!==dt.slice(0,19))throw Error('Invalid date');
     const q={at,served,source:'coinlore',usd:coin.prices?.USD,eur:coin.prices?.EUR};
     if(serial!==id)return;
     if(!usable(q))throw Error('Invalid quote');
     if(!current||q.at>=current.at||!usable(current,Date.now()-observed)){
       observed=Date.now();render(q);
     }
     if(manual)el('notice').textContent='Bitcoin reference at '+asof.textContent+'. '+el('usd').textContent+' and '+el('eur').textContent+'.';
   }catch{
     if(serial!==id)return;
     if(!usable(current,Date.now()-observed))render(null);
     if(manual)el('notice').textContent=current?'Refresh failed. Showing the previous price.':'Price unavailable. BTC and satoshi conversion still works.';
   }finally{
     clearTimeout(stop);
     if(serial===id){
       controller=null;
       refresh.removeAttribute('aria-busy');
       if(manual)lock=setTimeout(()=>refresh.disabled=false,2500);
       else refresh.disabled=false;
     }
   }
 }
 function resume(){
   if(document.hidden)return;
   if(current&&!usable(current,Date.now()-observed))render(null);
   if(visible&&(Date.now()-lastAttempt>=180000||!lastAttempt))void update();
 }
 function reveal(){
   if(location.hash==='#convert86'){details.open=true;market.scrollIntoView({block:'start'});}
 }
 function clear(){amount.value='';calculate()}
 el('clear').addEventListener('click',()=>{clear();amount.focus()});
 amount.addEventListener('input',calculate);
 unit.addEventListener('change',()=>{amount.inputMode=unit.value==='sats'?'numeric':'decimal';calculate()});
 amount.addEventListener('paste',event=>{
   const v=event.clipboardData?.getData('text/plain');
   if(v && /[\r\n]/.test(v)){
     event.preventDefault();clear();error.hidden=false;
     error.textContent='Paste a single amount without line breaks.';amount.setAttribute('aria-invalid','true');
   }
 });
 market.querySelectorAll('button[data-amount]').forEach(button=>button.addEventListener('click',()=>{
   amount.value=button.dataset.amount;unit.value=button.dataset.unit;
   amount.inputMode=unit.value==='sats'?'numeric':'decimal';calculate();
 }));
 details.addEventListener('keydown',e=>{if(e.key==='Escape'&&details.open){details.open=false;details.querySelector('summary').focus()}});
 refresh.addEventListener('click',()=>void update(true));
 document.addEventListener('visibilitychange',resume);
 window.addEventListener('hashchange',reveal);
 document.querySelectorAll('a[href="#convert86"]').forEach(a=>a.addEventListener('click',()=>{details.open=true}));
 window.addEventListener('pagehide',()=>{
   serial++;controller?.abort();controller=null;clearTimeout(lock);clearTimeout(timeout);
   refresh.disabled=false;refresh.removeAttribute('aria-busy');clear();lastAttempt=0;
 });
 window.addEventListener('pageshow',e=>{if(e.persisted){render(null);resume()}});
 market.hidden=false;
 calculate();reveal();resume();
 if('IntersectionObserver' in window)new IntersectionObserver(items=>{visible=items.some(item=>item.isIntersecting);resume()},{rootMargin:'140px'}).observe(market);
 setInterval(resume,30000);
})();
