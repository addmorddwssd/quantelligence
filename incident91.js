'use strict';
(()=>{
 const $=id=>document.getElementById(id);
 const api=window.QAIClaims91;
 const form=$('claim'),fs=$('files'),ds=$('txs'),fields=['from','vout','to'].map($);
 const risks=[...$('risks').querySelectorAll('input')],defaultOffer=$('offer').textContent;
 function risk(){
  const any=risks.some(el=>el.checked);
  $('offer').textContent=any?'Warning sign. Pause contact. Do not send funds or give access. Keep the messages and verify the claim directly with your provider or local authorities.':defaultOffer;
  $('offer').classList.toggle('caution',any);
 }
 risks.forEach(el=>el.addEventListener('change',risk));
 if(!api)return;
 let record=null,ticket=0,edges=[],page=0,url=null;
 const size=6, MiB=1024*1024;
 function stale(){
  if(url)URL.revokeObjectURL(url);
  url=null;
  $('result').hidden=$('findings').hidden=true;$('findings').open=false;
  $('statement').textContent=$('verdict').textContent=$('reason').textContent='';
 }
 function invalidate(){
  ++ticket;record=null;edges=[];page=0;ds.replaceChildren();stale();
  $('links').hidden=true;$('links').open=false;$('map').replaceChildren();$('link-title').textContent='View linked outputs';
  $('check').disabled=false;
 }
 function reset(){
  invalidate();form.reset();
  $('file-status').textContent='Use only public transaction records. Never select keys or wallet backups.';
 }
 function show(state,title,reason){
  $('result').dataset.state=state;$('verdict').textContent=title;$('reason').textContent=reason;
  $('result').hidden=false;
 }
 function rowNode(tag,text){const el=document.createElement(tag);el.textContent=text;return el}
 function render(){
  const root=$('map');root.replaceChildren();
  const ids=new Map(record.transactions.map((t,i)=>[t.txid,'T'+(i+1)]));
  for (const [from,o] of edges.slice(page*size,(page+1)*size)){
   const row=document.createElement('div'),target=o.spending_txid;
   row.className='edge';
   const label=rowNode('strong',ids.get(from)+' · output '+o.index+' → '+ids.get(target)+' · input '+o.spending_vin);
   const detail=document.createElement('details');
   detail.append(rowNode('summary',o.value_sat.toLocaleString('en-US')+' sats · Show TXIDs'),rowNode('code',ids.get(from)+'  '+from),rowNode('code',ids.get(target)+'  '+target));
   row.append(label,detail);root.append(row);
  }
  $('prev').disabled=page===0;$('next').disabled=(page+1)*size>=edges.length;
  $('position').textContent=(page+1)+' / '+Math.ceil(edges.length/size);
  $('pages').hidden=edges.length<=size;
 }
 $('prev').onclick=()=>{if(page>0){page--;render()}};
 $('next').onclick=()=>{if((page+1)*size<edges.length){page++;render()}};
 const errmsg={size:'Select nonempty JSON files, each up to 2 MiB.',count:'Use 1–48 transaction records.',pack:'Choose up to 8 MiB in total.',prevout:'Include previous output data for every input.',coinbase:'Coinbase records are unsupported.',conflict:'Multiple records claim the same output.',amount:'The input and previous output amounts disagree.',fee:'The stated fee does not balance.',repeatedID:'The same TXID appears more than once.',integer:'Use whole satoshi amounts.',index:'An input refers to a nonexistent output.',loop:'The records form a cycle.',duplicate:'A JSON field is repeated.',limit:'Too many inputs or outputs. Check the file limits.'};
 fs.onchange=async()=>{
  invalidate();const serial=ticket,files=Array.from(fs.files||[]);
  if(!files.length){reset();return}
  $('check').disabled=true;$('file-status').textContent='Reading files on this device…';
  try{
   if(files.length>48)throw Error('count');
   if(files.some(f=>!f.size||f.size>2*MiB))throw Error('size');
   if(files.reduce((a,f)=>a+f.size,0)>8*MiB)throw Error('pack');
   const texts=[];
   for(const f of files){
    const data=await f.arrayBuffer();if(ticket!==serial)return;
    texts.push(new TextDecoder('utf-8',{fatal:true}).decode(data));
   }
   record=api.parseFiles(texts);
   record.transactions.forEach((tx,i)=>{
    const option=document.createElement('option');option.value=tx.txid;option.label='T'+(i+1);ds.append(option);
    for(const o of tx.outputs)if(o.spending_txid)edges.push([tx.txid,o]);
   });
   $('file-status').textContent='Loaded records: '+record.transactions.length+'. Linked outputs: '+edges.length+'.';
   if(edges.length){$('links').hidden=false;render()}
  }catch(e){
   if(ticket!==serial)return;
   invalidate();fs.value='';$('file-status').textContent='No records loaded.';
   show('invalid','Cannot read these records',Object.prototype.hasOwnProperty.call(errmsg,e.message)?errmsg[e.message]:'Check the Esplora JSON format and record consistency. Use full transactions with previous outputs.');
  }finally{if(ticket===serial)$('check').disabled=false}
 };
 form.onsubmit=e=>{
  e.preventDefault();stale();
  if($('check').disabled)return;
  const [a,n,b]=fields.map(el=>el.value.trim().toLowerCase());
  const r=api.check(record,a,n,b);
  const title={missing:'Missing evidence',supported:'Supported by these records',contradicted:'Contradicted by these records',invalid:'Check the details'}[r.state];
  show(r.state,title,r.reason);
  if(r.state==='invalid')return;
  $('statement').textContent=['Quantelligence AI | Bitcoin trace review','Local file comparison · version 91','','Claimed source TXID',a,'Claimed output number '+n,'Claimed spending TXID',b,'',title,r.reason,'','Unverified source files. No blockchain lookup. This comparison cannot prove ownership, theft or recovery. Keep identifiers private.'].join('\n');
  $('findings').hidden=false;
 };
 $('save').onclick=()=>{
  if($('findings').hidden||!$('statement').textContent)return;
  if(url)URL.revokeObjectURL(url);
  url=URL.createObjectURL(new Blob([$('statement').textContent],{type:'text/plain;charset=utf-8'}));
  const link=document.createElement('a');link.download='Bitcoin-trace-review.txt';link.href=url;document.body.append(link);link.click();link.remove();
 };
 $('clear-trace').onclick=reset;fields.forEach(el=>el.oninput=stale);
 function leave(){reset();risks.forEach(el=>el.checked=false);risk()}
 window.addEventListener('pagehide',leave);leave();form.hidden=false;
})();
