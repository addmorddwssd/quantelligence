(() => {
 'use strict';
 const by=id=>document.getElementById(id+'87');
 const [link,addr,value,check,sample,clear,result,error,guide,save,note]=
   ['link','address','value','inspect','example','clear','result','error','guide','pdf','pdfnote'].map(by);
 const inputs=[link,addr,value], defaultNote=note.textContent;
 const values=()=>inputs.map(input=>input.value);
 const display=(id,text)=>{by(id).textContent=text};
 const sats=x=>x.toLocaleString('en-US')+(x===1n?' sat':' sats');
 const btc=x=>(x/100000000n)+'.'+(x%100000000n).toString().padStart(8,'0')+' BTC';
 const api=window.QAIPayment87;
 let serial=0,report=null;
 function focus(el){
   el.focus({preventScroll:true});
   el.scrollIntoView({block:el===result && window.innerWidth<=860?'start':'nearest'});
 }
 function reset(){
   serial++;
   report=null;
   check.disabled=false;
   sample.disabled=values().some(Boolean);
   by('sample').hidden=!api || ![addr.value,link.value.slice(8).split('?')[0]].some(v=>v.toLowerCase()===api.example);
   error.hidden=result.hidden=true;
   guide.hidden=false;
   for (const id of ['out','type','btc','sats','expected','aMatch','bMatch','status','action','mode']) display(id,'');
   for(const input of inputs) {
     input.removeAttribute('aria-invalid');
     input.removeAttribute('aria-errormessage');
   }
   note.textContent=defaultNote;
 }
 function wipe(){
   for(const input of inputs) input.value='';
   reset();
 }
 function render(r,raw){
   const {amount,delta,matchAddress:match}=r;
   const bad=match===false || delta!==null && delta!==0n;
   const status=bad?'Details differ':amount===null?'No amount specified':match && delta===0n?'Both details match':match?'Address matches':delta===0n?'Amount matches':'Link details';
   const next=bad?'Pause and confirm the full address and amount through a separate, trusted channel.':
       amount===null?'The link leaves the amount open. Confirm the exact amount with the recipient.':
       match && delta===0n?'The supplied values agree. Confirm the recipient independently and review the full address on your wallet screen.':
       match?'Confirm the amount separately with the recipient.':delta===0n?'Confirm the full address separately with the recipient.':
       'Compare both details with a separate source you trust. A valid checksum cannot identify the recipient.';
   const action=(r.demo?'Example only. Never send funds. ':'')+next;
   const a=match===null?'Not compared':match?'Match':'Mismatch';
   const b=amount===null?'No amount in link':delta===null?'Not compared':delta===0n?'Match':sats(delta<0n?-delta:delta)+(delta<0n?' less':' more')+' than expected';
   const requested=amount===null?'Open amount':btc(amount);
   const type=r.type+' · Mainnet checksum passed';
   display('mode',r.demo?'Example result':'Local result');
   display('status',status);
   display('action',action);
   display('out',r.address);
   display('type',type);
   display('btc',requested);
   display('sats',amount===null?'':sats(amount));
   by('expectedRow').hidden=r.expected===null;
   display('expected',r.expected===null?'':sats(r.expected));
   display('aMatch',a);
   display('bMatch',b);
   by('aMatch').classList.toggle('warn87',match===false);
   by('bMatch').classList.toggle('warn87',delta!==0n&&delta!==null || amount===null);
   by('meta').hidden=!r.labels;
   result.classList.toggle('caution87',bad||amount===null);
   const rows=[['Address format',r.type+' (mainnet checksum passed)'],['Requested amount',amount===null?requested:requested+' / '+sats(amount)]];
   if(r.expected!==null)rows.push(['Expected amount',btc(r.expected)+' / '+sats(r.expected)]);
   rows.push(['Address comparison',a],['Amount comparison',b]);
   const spec={title:'Bitcoin payment link',network:'Bitcoin',createdAt:new Date().toISOString(),status,summary:action,demo:r.demo,
     tone:bad||amount===null?'warn':'neutral',sections:[{title:'Local check',rows}],
     note:'Addresses and link text omitted. This check cannot establish ownership, payment or settlement.'};
   report={spec,raw};
   guide.hidden=true;
   result.hidden=false;
   focus(result);
 }
 async function run(){
   reset();
   if (!api || !window.QAIAddress87) {
     error.textContent='The checker could not load. Reload this page and try again.';
     error.hidden=false;return;
   }
   const turn=serial,raw=values();
   check.disabled=true;
   try{
     const r=await api.inspect(...raw);
     if(serial===turn && raw.every((v,i)=>v===inputs[i].value)) render(r,raw);
   }catch(e){
     if(serial!==turn)return;
     const target=e.field?document.getElementById(e.field):link;
     target.setAttribute('aria-invalid','true');
     target.setAttribute('aria-errormessage','error87');
     error.textContent=e.field?e.message:'This check could not finish. Reload the page and try again.';
     error.hidden=false;
     focus(error);
   }finally{if(serial===turn)check.disabled=false}
 }
 inputs.forEach(input=>input.addEventListener('input',reset));
 check.addEventListener('click',run);
 clear.addEventListener('click',()=>{wipe();focus(link)});
 by('edit').addEventListener('click',()=>focus(link));
 sample.addEventListener('click',()=>{
   if(values().some(Boolean)) return;
   if(api){
     link.value='bitcoin:'+api.example+'?amount=0.00024999';
     addr.value=api.example;
     value.value='0.00025';
   }
   run();
 });
 save.addEventListener('click',()=>{
   if(!report || !report.raw.every((v,i)=>v===inputs[i].value)) {reset();return}
   try{window.QAIReport80.download(report.spec)}catch{note.textContent='The PDF could not be saved in this browser.'}
 });
 window.addEventListener('pagehide',wipe);
 error.tabIndex=-1;
 wipe();
})();
