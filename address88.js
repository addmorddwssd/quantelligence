/* Address comparison runs here. Navigation fragments identify networks only. */
(() => {
 'use strict';
 const get=id=>document.getElementById(id);
 const form=get('match67'),candidate=get('check67'),ref=get('ref67'),choose=get('chain88');
 const sample=get('sample67'),warning=get('sampleNotice88'),error=get('error88'),submit=get('submit88');
 const review=get('review88'),details=get('details88'),peek=get('peek83'),save=window.QAIExport80?.bind('export80');
 const network={
   btc:['Bitcoin','Mainnet format and checksum. No wallet lookup.','Use a full Bitcoin mainnet address. Check the network and copy it again.'],
   eth:['Ethereum','0x and 40 hex characters. No capitalization checksum or network lookup.','Use 0x followed by 40 hexadecimal characters.'],
   sol:['Solana','Base58 encoding and 32-byte length. No account lookup.','Use a Solana address that decodes to 32 bytes. Check for missing or changed characters.'],
   text:['Text only','Compare two addresses exactly, including capitalization. No format check.','Enter two public addresses.']
 };
 const fixtures={
   btc:['bc1qqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqq9e75rs','bc1qqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqq9e75rs'],
   eth:['0x'+'abcd'.repeat(10),'0x'+'abcd'.repeat(10)],
   sol:['4'.repeat(44),'4'.repeat(44)],
   text:['DEMOabc1234ABC5678Q7K2P','DEMOabc1234ABC5679Q7K2P']
 };
 const change=(s,i,c)=>s.slice(0,i)+c+s.slice(i+1);
 fixtures.btc[0]=change(fixtures.btc[1],20,'p');
 fixtures.eth[0]=change(fixtures.eth[1],21,'e');
 fixtures.sol[0]=change(fixtures.sol[1],22,'5');
 const examples=new Set(Object.values(fixtures).flat().map(x=>x.toLowerCase()));
 const isExample=()=>[candidate,ref].some(el=>el.value.length<=90 && examples.has(el.value.toLowerCase()));
 let run=0,loaded=false;
 function reset(){
   run++;save?.();submit.disabled=false;review.hidden=true;error.hidden=true;
   for(const node of [details,peek,error,get('outcome88'),get('scope88'),get('next88')])node.textContent='';
   for(const field of [candidate,ref]){
     field.removeAttribute('aria-invalid');field.removeAttribute('aria-errormessage');
   }
   sample.hidden=!!(candidate.value||ref.value);
   warning.hidden=!isExample();
 }
 function mode(){
   const key=choose.value;
   if(loaded){candidate.value=ref.value='';loaded=false}
   reset();
   get('hint88').textContent=network[key][1];
   ref.required=key==='text';
   get('optional88').textContent=ref.required?'Required':'Optional';
   get('link88').hidden=key!=='btc';
   submit.textContent=key==='text'?'Compare':'Check';
 }
 function navigate(){
   const match=/^#address-(btc|eth|sol)$/.exec(location.hash);
   if(match && choose.value!==match[1]){choose.value=match[1];mode()}
 }
 function present(node){
   node.focus({preventScroll:true});
   const box=node.getBoundingClientRect();
   if(box.top<60 || box.bottom>window.innerHeight-15)node.scrollIntoView({block:'start'});
 }
 function reject(field,text){
   field.setAttribute('aria-invalid','true');field.setAttribute('aria-errormessage','error88');
   error.textContent=text;error.hidden=false;present(error);
 }
 function failure(r,key){
   if(r.reason==='network')return 'Different network';
   if(r.reason==='unsupported')return 'Unsupported format';
   if(r.reason==='unavailable')return 'Check unavailable';
   return key==='btc'?'Format or checksum failed':'Format failed';
 }
 function describe(r,key){
   if(!r.ok)return failure(r,key);
   if(r.zero)return key==='sol'?'System Program address':'All-zero payload';
   if(key==='btc')return r.type+' · Checksum passed';
   return key==='eth'?'20 bytes · Hex format':'32 bytes · Base58';
 }
 function outputs(key,a,b,results){
   const comparing=!!b,example=isExample(),match=a===b;
   const bad=results.some(r=>!r.ok),zero=results.some(r=>r.zero);
   const preview=comparing&&!match&&window.QAIDetails83?.samePreview(b,a);
   const caseOnly=comparing&&!match&&a.toLowerCase()===b.toLowerCase();
   const rows=[],name=network[key][0];
   let title,action,idx=0;
   if(key!=='text'){
     rows.push(['Address to check',describe(results[0],key)]);
     if(comparing)rows.push(['Trusted copy',describe(results[1],key)]);
   }
   if(comparing){
     if(!match){while(a[idx]===b[idx])idx++}
     rows.push(['Exact text',match?'Match':caseOnly?'Letter case differs':'Mismatch at character '+(idx+1)]);
     if(preview)rows.push(['First 6 and last 4','Identical despite mismatch']);
   }
   if(key==='btc' && a===fixtures.btc[0] && b===fixtures.btc[1] && results[0].reason==='format' && results[1].zero){
     title='One character changed';
     action='The address fails its checksum even though both ends match. Check the highlighted character against your trusted copy.';
   }else if(zero){
     title='Review the destination';
     action=key==='sol'?'One entry is the Solana System Program. Stop and request a personal receiving address.':'An address contains an all-zero payload. Stop and confirm the intended destination independently.';
   }else if(bad){
     const problem=results.find(r=>!r.ok);
     title=failure(problem,key);
     action=problem.reason==='unavailable'?'The browser could not complete the check. Try a current browser over HTTPS.':problem.reason==='unsupported'?'This format is outside the supported address types. Confirm it with your wallet.':network[key][2];
     if(comparing&&match)action='Both copies contain the same text. '+action;
   }else if(comparing&&!match){
     title=caseOnly?'Letter case differs':'Addresses differ';
     action=caseOnly && key==='sol'?'Solana addresses are case-sensitive. Check the full destination with the recipient.':
       caseOnly && key==='eth'?'The hex digits agree, but this check cannot confirm the Ethereum capitalization checksum. Verify the original address.':
       preview?'The shortened versions look identical. Confirm the full address through a separate channel.':'Pause and confirm the full receiving address through a separate channel.';
   }else{
     title=comparing?'Exact text match':key==='btc'?'Checksum passed':'Format matches';
     action=comparing?'Both copies are identical. Confirm the recipient and network separately.':'Confirm the network and recipient independently. Add a trusted copy to compare every character.';
   }
   if(example)action='Example only. Never send funds. '+action;
   const caution=bad||zero||comparing&&!match||example;
   const note=key==='eth'?'Ethereum capitalization checksum and network not verified.':key==='sol'?'No Solana account or network lookup.':key==='btc'?'Bitcoin mainnet encoding only.':'Case-sensitive text comparison only.';
   get('scope88').textContent=(example?'Example · ':'')+name+' · Local result';
   get('outcome88').textContent=title;
   get('next88').textContent=action;
   review.dataset.state=caution?'caution':'neutral';
   for(const [label,value] of rows){
      const pair=document.createElement('div'),dt=document.createElement('dt'),dd=document.createElement('dd');
      dt.textContent=label;dd.textContent=value;pair.append(dt,dd);details.append(pair);
   }
   if(comparing&&!match)window.QAIDetails83?.snippet(peek,b,a,'',['Trusted','To check']);
   review.hidden=false;
   const stamp=new Date().toISOString();
   save?.(()=>{
     if(candidate.value!==a||ref.value!==b||choose.value!==key||review.hidden)return null;
     return {title:'Receiving address check',network:name,status:title,createdAt:stamp,tone:caution?'warn':'neutral',demo:example,summary:action,
       sections:[{title:'Checks performed',rows}],note:note+' Address text omitted. The check cannot establish ownership, spendability or payment.'};
   });
   present(review);
 }
 async function inspect(event){
   event?.preventDefault();reset();
   const key=choose.value,a=candidate.value,b=ref.value,seq=run;
   if(!a)return reject(candidate,'Enter the public address you want to check.');
   if(!b&&key==='text')return reject(ref,'Add a trusted copy for a text comparison.');
   for(const field of [candidate,ref]){
     const v=field.value;if(!v)continue;
     if(v.length<14||v.length>90||/[^A-Za-z0-9]/.test(v)||/^(?:0x)?[0-9a-f]{64}$/i.test(v)||/^(?:[KL5][1-9A-HJ-NP-Za-km-z]{50,51}|6P[1-9A-HJ-NP-Za-km-z]{56})$/.test(v)){
       return reject(field,'Use one complete public address per field, without spaces or line breaks. Never enter private keys or transaction IDs.');
     }
   }
   submit.disabled=true;
   try{
     const values=b?[a,b]:[a];
     const results=key==='text'?[]:await Promise.all(values.map(v=>window.QAIFormat88.check(key,v)));
     if(seq!==run||key!==choose.value||candidate.value!==a||ref.value!==b)return;
     outputs(key,a,b,results);
   }catch{
     if(seq===run){reset();reject(candidate,'The check could not finish. Refresh the page and try again.')}
   }finally{if(seq===run)submit.disabled=false}
 }
 choose.addEventListener('change',mode);
 for(const field of [candidate,ref])field.addEventListener('input',()=>{loaded=false;reset()});
 form.addEventListener('submit',inspect);
 function clear(){candidate.value=ref.value='';loaded=false;reset()}
 form.addEventListener('reset',e=>{e.preventDefault();clear();candidate.focus()});
 window.addEventListener('pagehide',clear);
 sample.addEventListener('click',()=>{
   if(candidate.value||ref.value)return;
   [candidate.value,ref.value]=fixtures[choose.value];loaded=true;inspect();
 });
 window.addEventListener('hashchange',navigate);
 document.addEventListener('click',event=>{
   const a=event.target.closest('a[href^="#address-"]');if(!a||event.ctrlKey||event.metaKey||event.altKey||event.shiftKey)return;
   const m=/^#address-(btc|eth|sol)$/.exec(a.hash);
   if(m&&choose.value!==m[1]){choose.value=m[1];mode()}
 });
 mode();navigate();
})();
