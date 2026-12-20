/* Local Bitcoin case notes. No external requests or persistent browser state. */
'use strict';
(()=>{
 const MiB=1048576;
 const kinds={unknown:'Unclassified incident',access:'Unrecognized transfer',scam:'Suspected scam',recipient:'Unexpected recipient',missing:'Payment not received'};
 const sources={unknown:'Not specified',receipt:'Receipt or account history',explorer:'Public block explorer',claim:'Third-party claim',memory:'Personal recollection'};
 const word=(map,key)=>Object.prototype.hasOwnProperty.call(map,key)?map[key]:map.unknown;
 function fail(field,message){throw Object.assign(new Error(message),{field})}
 function amountBTC(value){
  if(!value)return null;
  if(!/^(?:0|[1-9][0-9]{0,7})(?:[.,][0-9]{1,8})?$/.test(value))fail('amount','Enter BTC with up to eight decimal places, such as 0.00050000.');
  const [whole,part='']=value.split(/[.,]/),padded=part.padEnd(8,'0');
  const sats=BigInt(whole+padded);
  if(sats===0n||sats>2100000000000000n)fail('amount','Enter between 0.00000001 and 21000000 BTC.');
  return whole+'.'+padded+' BTC ('+sats.toString()+' sats)';
 }
 function utc(value,now){
  if(!value)return null;
  const iso=value.replace(' ','T')+':00.000Z';
  if(!/^\d{4}-\d{2}-\d{2} \d{2}:\d{2}$/.test(value)||!Number.isFinite(Date.parse(iso))||new Date(iso).toISOString()!==iso)
   fail('time','Enter a valid UTC time in YYYY-MM-DD HH:MM format.');
  if(Date.parse(iso)<Date.UTC(2009,0,1)||Date.parse(iso)>now)fail('time','Use a past Bitcoin payment time from 2009 onwards, or leave it blank.');
  return value+' UTC';
 }
 function validate(info,count,now){
  const tx=info.tx.trim().toLowerCase(),hash=info.hash.trim().toLowerCase();
  if(tx&&(!/^[a-f0-9]{64}$/.test(tx)||/^0+$/.test(tx)))fail('tx','Enter a full public Bitcoin TXID with 64 hexadecimal characters, or leave it blank.');
  const amount=amountBTC(info.amount.trim()),time=utc(info.time.trim(),now);
  if(hash&&!/^[a-f0-9]{64}$/.test(hash))fail('hash','Use the 64 hexadecimal characters of the previous SHA-256 fingerprint.');
  if(hash&&!count)fail('files','Select the file you want to compare, or clear the previous fingerprint.');
  if(!tx&&!amount&&!time&&!count)fail('tx','Add a public TXID, a payment amount, a UTC time or at least one original file.');
  return {tx,amount,time,hash,kind:word(kinds,info.kind),source:word(sources,info.source)};
 }
 function checkFiles(files){
  if(files.length>5)fail('files','Select up to five files.');
  let total=0;
  for(const file of files){
   if(!Number.isSafeInteger(file.size)||file.size<=0||file.size>10*MiB)fail('files','Each file must be nonempty and no larger than 10 MiB.');
   total+=file.size;
  }
  if(total>30*MiB)fail('files','The combined size exceeds 30 MiB. Choose fewer files.');
 }
 async function fingerprint(files,current,progress){
  checkFiles(files);
  const items=[];
  for(const file of files){
   if(!current())return null;
   progress(items.length+1,files.length);
   try{
    const bytes=await file.arrayBuffer();
    if(!current())return null;
    if(bytes.byteLength!==file.size)throw Error();
    const raw=await crypto.subtle.digest('SHA-256',bytes);
    if(!current())return null;
    const hash=Array.from(new Uint8Array(raw),v=>v.toString(16).padStart(2,'0')).join('');
    items.push({hash,size:file.size});
   }catch{fail('files','A file could not be fingerprinted. Check your selection and use a browser with Web Crypto over HTTPS.')}
  }
  return items;
 }
 function summary(data,items,now){
  const lines=['BITCOIN INCIDENT SUMMARY','Quantelligence AI | Local report','Prepared on this device at '+new Date(now).toISOString(),'',
   'REPORTED DETAILS | UNVERIFIED',data.kind,'Payment data source — '+data.source,'Network — Bitcoin mainnet (reported)',
   'Public TXID — '+(data.tx||'Not supplied'),'Payment amount — '+(data.amount||'Not supplied'),'Payment time — '+(data.time||'Not supplied'),'',
   'LOCAL FILE CHECKS'];
  if(!items.length)lines.push('No file fingerprints included.');
  items.forEach((f,i)=>lines.push('File '+(i+1)+' | '+f.size+' bytes | SHA-256',f.hash));
  if(data.hash){
   const matches=items.map((f,i)=>f.hash===data.hash?i+1:0).filter(Boolean);
   lines.push('','Earlier SHA-256 supplied for comparison',data.hash,matches.length?'Matching file numbers — '+matches.join(', '):'No selected file matches this fingerprint.');
  }
  if(items.length)lines.push('These fingerprints describe file contents. They do not authenticate the source or date. Original files are separate.');
  lines.push('','REQUEST FOR REVIEW','Please compare the supplied information against your records. Confirm which further evidence you require and provide a case reference if available.',
   '','LIMITS','No blockchain lookup or ownership check was performed. The reported amount is not a verified loss. This summary cannot establish theft, identity or recovery. It has not been submitted to any organization.');
  return lines.join('\n');
 }
 if(typeof document==='undefined'){
  if(typeof module!=='undefined')module.exports={amountBTC,utc,validate,checkFiles,fingerprint,summary};
  return;
 }
 const by=id=>document.getElementById('case-'+id+'91');
 const form=document.getElementById('case91');
 if(!form)return;
 const fields=['kind','source','tx','amount','time','hash'],file=by('files'),output=by('output'),preview=by('preview');
 let generation=0,files=[],fingerprints=[],busy=false,issue=null,download='';
 const set=(id,text='')=>{const el=by(id);el.textContent=text;el.hidden=!text};
 function revoke(){if(download)URL.revokeObjectURL(download);download=''}
 function invalidate(){
  revoke();output.hidden=true;preview.textContent='';set('feedback');set('error');
  for(const field of fields.concat('files'))by(field).removeAttribute('aria-invalid');
  by('remove').hidden=!file.value&&!by('hash').value&&!files.length&&!issue;
  if(!busy)set('status');
 }
 function explain(error){
  if(!error.field){set('error','Could not create the summary on this device.');return}
  if(error.field==='files'||error.field==='hash')by('proofs').open=true;
  const el=by(error.field);
  el.setAttribute('aria-invalid','true');set('error',error.message);el.focus();
 }
 function removeFiles(){
  generation++;busy=false;issue=null;files=[];fingerprints=[];
  file.value='';by('hash').value='';by('build').disabled=false;
  set('list');invalidate();
 }
 function clear(){
  form.reset();removeFiles();by('proofs').open=false;
  document.body.classList.remove('case-print91');
 }
 function showList(){
  const ol=by('list');ol.textContent='';
  fingerprints.forEach((item,i)=>{
   const li=document.createElement('li'),bdi=document.createElement('bdi'),code=document.createElement('code');
   bdi.textContent=files[i].name;code.textContent=item.hash;
   li.append(bdi,' · '+item.size+' bytes',document.createElement('br'),code);ol.append(li);
  });
  ol.hidden=!fingerprints.length;
 }
 file.addEventListener('change',async()=>{
  const ticket=++generation;
  busy=false;issue=null;files=Array.from(file.files||[]);fingerprints=[];
  set('list');invalidate();by('build').disabled=false;
  if(!files.length)return;
  busy=true;by('build').disabled=true;
  try{
   const result=await fingerprint(files,()=>ticket===generation,(i,n)=>set('status','Checking file '+i+' of '+n+'…'));
   if(ticket!==generation||!result)return;
   fingerprints=result;showList();set('status','Fingerprints ready. Preview the report to see any comparison.');
  }catch(error){
   if(ticket!==generation)return;
   file.value='';files=[];issue=error;by('remove').hidden=false;set('status');explain(error);
  }finally{if(ticket===generation){busy=false;by('build').disabled=false}}
 });
 for(const key of fields)for(const type of ['input','change'])by(key).addEventListener(type,invalidate);
 by('remove').addEventListener('click',()=>{removeFiles();file.focus()});
 by('clear').addEventListener('click',()=>{clear();by('kind').focus()});
 form.addEventListener('submit',event=>{
  event.preventDefault();
  if(busy)return;
  invalidate();
  if(issue){explain(issue);return}
  try{
   const raw={};for(const key of fields)raw[key]=by(key).value;
   const now=Date.now(),data=validate(raw,fingerprints.length,now);
   preview.textContent=summary(data,fingerprints,now);output.hidden=false;
   by('heading').focus();
  }catch(error){explain(error)}
 });
 by('save').addEventListener('click',()=>{
  if(output.hidden)return;
  try{
   revoke();download=URL.createObjectURL(new Blob([preview.textContent+'\n'],{type:'text/plain;charset=utf-8'}));
   const a=document.createElement('a');a.href=download;a.download='Bitcoin-incident-summary.txt';
   document.body.append(a);a.click();a.remove();
   const url=download;setTimeout(()=>{if(download===url)revoke()},60000);
   set('feedback','Download requested. Check your downloads folder.');
  }catch{set('feedback','Download unavailable. Copy the summary instead.')}
 });
 by('copy').addEventListener('click',async()=>{
  const text=preview.textContent;
  if(output.hidden||!text)return;
  let message='Copy unavailable. Select the report and copy it manually.';
  try{await navigator.clipboard.writeText(text);message='Report copied to the clipboard.'}catch{}
  if(!output.hidden&&text===preview.textContent)set('feedback',message);
 });
 window.addEventListener('afterprint',()=>document.body.classList.remove('case-print91'));
 by('print').addEventListener('click',()=>{
  if(output.hidden)return;
  document.body.classList.add('case-print91');
  try{window.print()}catch{document.body.classList.remove('case-print91');set('feedback','Printing unavailable. Download the text version instead.')}
 });
 window.addEventListener('pagehide',clear);
 clear();form.hidden=false;
})();
