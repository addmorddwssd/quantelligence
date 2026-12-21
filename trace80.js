/* Quantelligence AI · local inspection of linked Esplora transactions, derived from flow58.js.
   Labels from the file are untrusted. No account identification or settlement. */
'use strict';
(()=>{
 // Exclude the historical example and the two records in Bitcoin-trace-exercise.json.
 const exampleIds=new Set(['f4184fc596403b9d638783cf57adfe4c75c605f6356fbc91338530e9831e9e16','a'.repeat(64),'b'.repeat(64)]);
 const MAX=2100000000000000n, BYTES=2*1024*1024, ROWS=512, PAGE=6, COUNT=48, LIMIT=4096, PACK=BYTES*4;
 const own=(object,key)=>Object.prototype.hasOwnProperty.call(object,key);
 const object=x=>x!==null&&typeof x==='object'&&!Array.isArray(x);
 function check(ok,code='shape'){if(!ok)throw new Error(code)}
 // Decode strings with the native JSON parser. Check duplicate keys and number
 // tokens before conversion so an invalid fraction can never round to a satoshi.
 function parse(text){
  check(typeof text==='string'&&text.length>0&&text.length<=BYTES,'size');
  let i=0,nodes=0;
  const skip=()=>{while(i<text.length&&' \t\r\n'.includes(text[i]))i++};
  function quoted(){
   const start=i;
   check(text[i++]==='"','json');
   while(i<text.length){
    const c=text[i++];
    if(c==='"'){try{return JSON.parse(text.slice(start,i))}catch{throw new Error('json')}}
    if(c==='\\')i++;
   }
   throw new Error('json');
  }
  function value(depth){
   check(depth<=24&&++nodes<=100000,'limit');skip();
   const c=text[i];
   if(c==='"')return quoted();
   if(c==='{'||c==='['){
    const array=c==='[',end=array?']':'}',d=array?[]:Object.create(null);
    i++;skip();
    if(text[i]===end){i++;return d}
    for(;;){
     if(array)d.push(value(depth+1));
     else{
      skip();const key=quoted();check(!own(d,key),'duplicate');skip();
      check(text[i++]===':','json');d[key]=value(depth+1);
     }
     skip();if(text[i]===end){i++;return d}
     check(text[i++]===',','json');
    }
   }
   if(text.startsWith('null',i)){i+=4;return null}
   if(text.startsWith('false',i)){i+=5;return false}
   if(text.startsWith('true',i)){i+=4;return true}
   const start=i;
   if(c==='-')i++;
   const first=i;
   while(i<text.length&&text[i]>='0'&&text[i]<='9')i++;
   check(i>first&&!(text[first]==='0'&&i>first+1),'json');
   check(!['.','e','E'].includes(text[i]),'integer');
   const number=Number(text.slice(start,i));
   check(Number.isSafeInteger(number)&&!Object.is(number,-0),'integer');
   return number;
  }
  const doc=value(0);skip();check(i===text.length,'json');return doc;
 }
 const isID=x=>typeof x==='string'&&x.length===64&&/^[a-fA-F0-9]+$/.test(x)&&!/^0+$/.test(x);
 function sat(x){check(Number.isSafeInteger(x)&&x>=0&&!Object.is(x,-0)&&BigInt(x)<=MAX,'integer');return BigInt(x)}
 function total(items){const v=items.reduce((a,b)=>a+b.value,0n);check(v<=MAX,'totals');return v}
 function summary(raw,demo=false){
  check(object(raw)&&isID(raw.txid)&&Array.isArray(raw.vin)&&Array.isArray(raw.vout),'shape');
  check(raw.vin.length&&raw.vout.length,'shape');
  check(raw.vin.length<=ROWS&&raw.vout.length<=ROWS,'limit');
  const id=raw.txid.toLowerCase(),used=new Set();
  function row(out,index){
   check(object(out)&&own(out,'value'),'prevout');
   const address=out.scriptpubkey_address??'';
   const hex=out.scriptpubkey;
   if(own(out,'scriptpubkey'))check(typeof hex==='string'&&hex.length%2===0&&/^[0-9a-fA-F]*$/.test(hex),'script');
   if(own(out,'scriptpubkey_type'))check(typeof out.scriptpubkey_type==='string'&&/^[a-zA-Z0-9_-]{1,48}$/.test(out.scriptpubkey_type),'script');
   const data=out.scriptpubkey_type==='op_return'||/^6a/i.test(hex||'');
   if(address!==''||out.scriptpubkey_address===''){
    const legacy=/^[13][1-9A-HJ-NP-Za-km-z]{25,34}$/;
    const witness=/^bc1[ac-hj-np-z02-9]{11,87}$/;
    check(typeof address==='string'&&!data&&address.length<=90&&
      (demo?/^DEMO-[ABCD]$/.test(address):legacy.test(address)||(
       (address===address.toLowerCase()||address===address.toUpperCase())&&witness.test(address.toLowerCase()))),'address');
   }
   return {index,value:sat(out.value),address,data,script:hex?.toLowerCase()??null};
  }
  const inputs=raw.vin.map((input,i)=>{
   check(object(input),'shape');
   check(input.is_coinbase!==true,'coinbase');
   check(!own(input,'is_coinbase')||input.is_coinbase===false,'shape');
   check(isID(input.txid)&&input.txid.toLowerCase()!==id&&Number.isSafeInteger(input.vout)&&input.vout>=0&&input.vout<4294967295,'input');
   const prev=input.txid.toLowerCase()+':'+input.vout;
   check(!used.has(prev),'reuse');used.add(prev);
   const item=row(input.prevout,i);check(!item.data,'input');
   return {...item,prev,sourceIndex:input.vout};
  });
  const outputs=raw.vout.map(row),incoming=total(inputs),outgoing=total(outputs);
  check(incoming>=outgoing,'totals');
  const fee=incoming-outgoing;
  if(own(raw,'fee'))check(sat(raw.fee)===fee,'fee');
  return {id,demo,inputs,outputs,incoming,outgoing,fee,declared:own(raw,'fee')};
 }
 // A link always identifies one consumed outpoint. Even external parents must
 // have at most one consumer for each output across the whole file set.
 function graph(records,demo){
  check(records.length>0&&records.length<=COUNT,'count');
  let rows=0;
  const byID=new Map(),claimed=new Set(),pending=new Map(),edges=new Map();
  for(const raw of records){
   const node=summary(raw,demo);
   rows+=node.inputs.length+node.outputs.length; check(rows<=LIMIT,'rows');
   check(!byID.has(node.id),'repeatedID');
   byID.set(node.id,node);edges.set(node.id,[]);pending.set(node.id,0);
   node.outputs.forEach(out=>{out.spent=null});
  }
  let links=0,external=0,unknown=0,burn=0;
  for(const node of byID.values()){
   for(const input of node.inputs){
    const from=input.prev.slice(0,64),parent=byID.get(from);
    check(!claimed.has(input.prev),'conflict');claimed.add(input.prev);
    input.parent=parent?from:null;
    if(!parent){external++;continue}
    const out=parent.outputs[input.sourceIndex];
    check(out&&!out.data,'index');
    check(input.value===out.value,'amount');
    check(!input.address||!out.address||input.address===out.address,'label');
    check(input.script===null||out.script===null||input.script===out.script,'scripts');
    out.spent={id:node.id,index:input.index};
    edges.get(from).push(node.id);
    pending.set(node.id,pending.get(node.id)+1);
    links++;
   }
  }
  // Stable topological order, independent of the order selected in the picker.
  const queue=[...byID.keys()].filter(id=>pending.get(id)===0).sort(),nodes=[];
  while(queue.length){
   const id=queue.shift(),node=byID.get(id);
   node.depth=1+Math.max(0,...node.inputs.map(r=>r.parent?byID.get(r.parent).depth:0));
   for(const out of node.outputs)if(out.data)burn++;else if(!out.spent)unknown++;
   nodes.push(node);
   for(const child of edges.get(id)){
    pending.set(child,pending.get(child)-1);if(pending.get(child)===0)queue.push(child);
   }
   queue.sort();
  }
  check(nodes.length===records.length,'loop');
  return {nodes,links,external,unknown,burn,demo};
 }
 function link(texts){
  check(Array.isArray(texts)&&texts.length&&texts.length<=COUNT,'count');
  let bytes=0; const records=[];
  for(const source of texts){
   check(typeof source==='string'&&source.length<=BYTES,'size');
   const n=new TextEncoder().encode(source).length;
   check(n>0&&n<=BYTES&&(bytes+=n)<=PACK,'size');
   const data=parse(source),list=Array.isArray(data)?data:[data];
   check(list.length>0&&list.length+records.length<=COUNT,'count');
   records.push(...list);
  }
  return graph(records,false);
 }
 function example(){
  const ref=n=>n.repeat(64),out=(value,letter)=>({value,scriptpubkey_address:'DEMO-'+letter}),
   input=(key,vout,value,letter)=>({txid:ref(key),vout,prevout:out(value,letter)});
  return graph([
   {txid:ref('a'),vin:[input('1',0,200000,'A')],vout:[out(120000,'B'),out(79000,'C')],fee:1000},
   {txid:ref('b'),vin:[input('a',0,120000,'B')],vout:[out(70000,'D'),out(49500,'C')],fee:500},
   {txid:ref('c'),vin:[input('a',1,79000,'C')],vout:[out(78000,'B')],fee:1000},
   {txid:ref('d'),vin:[input('b',0,70000,'D'),input('c',0,78000,'B')],
    vout:[out(147000,'A'),{value:0,scriptpubkey:'6a'}],fee:1000}
  ],true)
 }
 function matches(node,q){
  return !q||node.id===q.toLowerCase()||[...node.inputs,...node.outputs].some(r=>r.address===q);
 }
 function report(g){
  // Strict allowlist. No source JSON, paths, file names, scripts or witness.
  const fields=r=>({index:r.index,value_sat:Number(r.value),address_label:r.address||null});
  return JSON.stringify({
   format:'Quantelligence AI / local transaction links / 59',
   scope:g.demo?'fictional':'unverified_files_only',verified_on_chain:false,
   labels_are_unverified:true,ownership_and_change_unknown:true,
   links:g.links,external_inputs:g.external,outputs_with_unknown_spend:g.unknown,
   op_return_outputs:g.burn,
   transactions:g.nodes.map(n=>({
    txid:n.id,fee_sat:Number(n.fee),input_sat:Number(n.incoming),output_sat:Number(n.outgoing),
    inputs:n.inputs.map(r=>({...fields(r),previous_txid:r.prev.slice(0,64),previous_vout:r.sourceIndex,linked:!!r.parent})),
    outputs:n.outputs.map(r=>({...fields(r),status:r.data?'op_return':r.spent?'spent_in_sample':'unknown',
     spending_txid:r.spent?.id??null,spending_vin:r.spent?.index??null}))
   }))
  },null,2);
 }
 if(typeof document==='undefined'){
  if(typeof module!=='undefined')module.exports={link,example,matches,report};
  return;
 }
 const $=id=>document.getElementById(id);
 const messages={
  size:'Choose a nonempty JSON file up to 2 MiB.',
  limit:'File too complex. The limit is 512 inputs and 512 outputs.',
  json:'The file does not contain valid UTF-8 JSON.',
  duplicate:'The JSON contains duplicate fields.',
  integer:'Use integer satoshi amounts within the allowed range.',
  shape:'Use a single Esplora transaction with txid, vin and vout. The confirmations report is a different format.',
  input:'An input reference is invalid.',
  coinbase:'Coinbase transactions are unsupported.',
  prevout:'An output is missing data. Each input must include prevout with its value.',
  reuse:'Two inputs spend the same previous output.',
  script:'Invalid script format.',
  address:'An address label is outside the supported Bitcoin format.',
  totals:'Totals do not balance or exceed the supported limit.',
  fee:'The file fee differs from inputs minus outputs.',
  read:'Unable to read the file. Try another export.'
 };
 const showSat=n=>n.toString().replace(/\B(?=(\d{3})+(?!\d))/g,'\u202f')+' sat';
 const make=(tag,cls,txt)=>{const a=document.createElement(tag);a.className=cls;if(txt!==undefined)a.textContent=txt;return a};
 Object.assign(messages,{
  count:'Select 1 to 48 transactions.',
  size:'Use nonempty files up to 2 MiB each and 8 MiB overall.',
  rows:'The set exceeds 4,096 combined inputs and outputs.',
  repeatedID:'Duplicate TXID. Include each transaction only once.',
  conflict:'Conflict. Several transactions claim the same output. Check your files before proceeding.',
  index:'An input refers to a missing or OP_RETURN output.',
  amount:'An input amount differs from the previous output.',
  label:'The two address labels on a link disagree.',
  scripts:'The scripts on a linked output disagree.',
  loop:'The transactions contain circular references.',
  shape:'Open Esplora transaction JSON with txid, vin and vout. Reports are unsupported.',
  download:'This device could not save the report.'
 });
 const sides=['inputs','outputs'],position={inputs:0,outputs:0};
 let current=null,graphData=null,epoch=0,focusRow='',url='';
 const number=id=>'T'+String(graphData.nodes.findIndex(n=>n.id===id)+1).padStart(2,'0');
 const brief=id=>id.slice(0,7)+'…'+id.slice(-7);
 function forgetURL(){if(url){URL.revokeObjectURL(url);url=''}}

 // Count each boundary amount once. Linked outputs reappear as inputs in the
 // set, so simply adding all transaction totals would count them twice.
 const pdfSat=value=>value.toString().replace(/\B(?=(\d{3})+(?!\d))/g,',')+' sat';
 function pdfSpec(g){
  let incoming=0n,unknown=0n,marked=0n,fees=0n;
  const sequence=new Map(g.nodes.map((n,i)=>[n.id,'T'+String(i+1).padStart(2,'0')]));
  const details=g.nodes.map(node=>{
   fees+=node.fee;
   const sourceIDs=new Set();
   for(const input of node.inputs){
    if(input.parent)sourceIDs.add(sequence.get(input.parent));
    else incoming+=input.value;
   }
   for(const output of node.outputs){
    if(output.data)marked+=output.value;
    else if(!output.spent)unknown+=output.value;
   }
   const parents=sourceIDs.size>5?String(sourceIDs.size)+' transactions':Array.from(sourceIDs).sort().join(', ')||'None';
   return {title:sequence.get(node.id)+' / Transaction',rows:[
    ['TXID',node.id],
    ['Sources in this set',parents],
    ['Inputs / outputs',pdfSat(node.incoming)+'  /  '+pdfSat(node.outgoing)],
    ['Fee',pdfSat(node.fee)]
   ]};
  });
  const origin=g.demo?'Fictional example. ':'Local files only. ';
  return {
   network:'Bitcoin',title:'Transaction trace',status:g.links?'Local analysis':'No links found',tone:'neutral',demo:g.demo,
   summary:origin+'All loaded transactions are included, regardless of the filter. The set totals exclude amounts passed between these transactions.',
   sections:[
    {title:'Full set',rows:[
     ['Transactions',String(g.nodes.length)],
     ['Linked outputs',String(g.links)],
     ['External inputs',String(g.external)+' / '+pdfSat(incoming)],
     ['Unknown spends',String(g.unknown)+' / '+pdfSat(unknown)],
     ['Marked as data',String(g.burn)+' / '+pdfSat(marked)],
     ['Combined fees',pdfSat(fees)]
    ]},...details
   ],
   note:'Links reflect file contents only. An unknown spend means no spend appears in this set. These records cannot prove settlement or ownership. No blockchain lookup was made.'
  };
 }

 const pdfBox=$('export80');
 const pdfButton=pdfBox?.querySelector?.('button');
 const pdfStatus=pdfBox?.querySelector?.('[role="status"]');
 const pdfNote=pdfStatus?.textContent||'';
 function syncPDF(){
  if(!pdfButton)return;
  pdfBox.hidden=!graphData||typeof window.QAIReport80?.download!=='function';
  pdfButton.disabled=false;
  if(pdfStatus)pdfStatus.textContent=pdfNote;
 }
 if(pdfButton)pdfButton.onclick=async()=>{
  const record=graphData;
  if(!record||pdfBox.hidden||pdfButton.disabled)return;
  pdfButton.disabled=true;
  if(pdfStatus)pdfStatus.textContent=pdfNote;
  try{
   await window.QAIReport80.download(pdfSpec(record));
  }catch{
   if(record===graphData&&pdfStatus)pdfStatus.textContent='Cannot create the PDF on this device. Please try again.';
  }finally{
   if(record===graphData)pdfButton.disabled=false;
  }
 };
 function clear(){
  epoch++;current=null;graphData=null;focusRow='';forgetURL();syncPDF();
  for(const id of ['inputs','outputs','nodes','transaction','summary','nav-inputs','nav-outputs'])$(id).replaceChildren();
  for(const id of ['match','upload'])$(id).value='';
  for(const id of ['error','message','matches','origin','selection','inputs-sum','outputs-sum','hint'])$(id).textContent='';
  for(const id of ['results','erase','error'])$(id).hidden=true;
  $('open-demo').hidden=false;$('welcome').hidden=false;
 }
 function warn(code){
  $('error').hidden=false;$('error').textContent=own(messages,code)?messages[code]:messages.read;
 }
 function btn(title,action,cl=''){
  const b=make('button',cl,title);b.type='button';b.onclick=action;return b;
 }
 function pageButtons(side,length){
  const nav=$('nav-'+side),page=position[side],count=Math.ceil(length/PAGE);
  nav.hidden=count<=1;nav.replaceChildren();if(nav.hidden)return;
  function step(dir){
   return ()=>{
    position[side]+=dir;focusRow='';lane(side);$(side+'-title').focus();
   }
  }
  const prev=btn('Previous',step(-1)),next=btn('Next',step(1));
  prev.disabled=page===0;next.disabled=page===count-1;
  nav.append(prev,make('span','',(page+1)+' / '+count),next);
 }
 function lane(side){
  const incoming=side==='inputs',box=$(side),items=current[side],offset=position[side]*PAGE;
  box.replaceChildren();$(side+'-sum').textContent=showSat(incoming?current.incoming:current.outgoing);
  for(const row of items.slice(offset,offset+PAGE)){
   const marker=(incoming?'vin':'vout')+' ['+row.index+']';
   const item=make('li','entry'+(focusRow===side+row.index?' active':''));
   const top=make('div','meta');
   top.append(make('code','index',marker),make('strong','sat',showSat(row.value)));
   item.append(top);
   const id=incoming?row.parent:row.spent?.id;
   if(row.address){
    const address=btn(row.address,()=>{$('match').value=row.address;filter(current.id);$('match').focus()},'address');
    address.title='Find this label in the set';item.append(address);
   }else item.append(make('div','unlabelled',row.data?'OP_RETURN':'No address in file'));
   if(id){
    const idx=incoming?row.sourceIndex:row.spent.index,tag=(incoming?'vout':'vin')+' ['+idx+']';
    const title=incoming?'← Source':'Spent in';
    const follow=btn(title+' '+number(id)+' · '+tag+(incoming?'':' →'),()=>{
     $('match').value='';filter(id,incoming?'outputs':'inputs',idx);
     $('selection').focus();$('message').textContent=number(id)+' · '+tag;
    },'follow');
    item.append(follow);
   }else{
    item.append(make('div','unknown',incoming?'Source outside set':row.data?'Unspendable data':'Spend unknown'));
    if(incoming)item.append(make('code','prev',row.prev));
   }
   box.append(item);
  }
  pageButtons(side,items.length);
 }
 function focusTx(id,side='',index=0){
  const n=graphData.nodes.find(n=>n.id===id);current=n;
  $('detail').hidden=!n;
  if(!n){
   for(const name of ['selection','transaction','inputs','outputs','inputs-sum','outputs-sum','nav-inputs','nav-outputs'])$(name).replaceChildren();
   return;
  }
  focusRow=side?side+index:'';
  position.inputs=position.outputs=0;
  if(side)position[side]=Math.floor(index/PAGE);
  $('selection').textContent=number(id)+'  ·  '+'Fee'+' '+showSat(n.fee);
  $('transaction').textContent=n.id;
  for(const key of sides)lane(key);
 }
 function filter(preferred='',side='',index=0){
  if(!graphData)return;
  const q=$('match').value.trim(),found=graphData.nodes.filter(n=>matches(n,q));
  $('reset').disabled=!$('match').value;
  $('matches').textContent=found.length?(q?'Matching transactions':'Pick a transaction. Use a source or spend button to follow a link.')+
   (q?' · '+found.length+' / '+graphData.nodes.length:''):'No exact matches.';
  const pick=found.find(n=>n.id===preferred)||found[0];
  $('nodes').replaceChildren();
  for(const n of found){
   const b=btn(number(n.id),()=>{
    for(const entry of $('nodes').children)entry.setAttribute('aria-pressed',String(entry===b));
    focusTx(n.id);$('selection').focus();
   },'chip');
   b.setAttribute('aria-pressed',String(n===pick));
   b.setAttribute('aria-label',number(n.id)+' · '+brief(n.id));b.title=n.id;
   $('nodes').append(b);
  }
  focusTx(pick?.id,side,index);
 }
 function render(g){
  graphData=g;$('results').hidden=false;syncPDF();$('welcome').hidden=true;$('open-demo').hidden=g.demo;
  $('erase').hidden=false;
  $('origin').textContent=g.demo?'Fictional example · invented labels and TXIDs':'Unverified local files';
  $('message').textContent=$('origin').textContent;
  $('summary').replaceChildren();
  for(const [label,value] of [
   ['Transactions',g.nodes.length],['Links',g.links],
   ['External inputs',g.external],['Unknown spends',g.unknown]
  ]){
   const tile=make('div','');tile.append(make('dt','',label),make('dd','',String(value)));$('summary').append(tile);
  }
  $('hint').textContent=!g.links?'These transactions do not link to one another. Include the relevant source or spend when reopening the files.':
   g.demo?'Try both outputs of T01. Both branches reach T04.':
    'Ordered by dependencies. T codes are local references.';
  filter();
 }
 $('upload').onchange=async e=>{
  const files=Array.from(e.target.files);if(!files.length)return;
  clear();const mark=epoch;$('erase').hidden=false;
  try{
   check(files.length<=COUNT,'count');
   check(files.every(f=>f.size>0&&f.size<=BYTES)&&files.reduce((s,f)=>s+f.size,0)<=PACK,'size');
   $('message').textContent='Reading files…';
   const texts=[];
   for(const file of files){
    const b=await file.arrayBuffer();if(mark!==epoch)return;
    check(b.byteLength===file.size,'read');
    try{texts.push(new TextDecoder('utf-8',{fatal:true}).decode(b))}catch{throw new Error('json')}
   }
   const g=link(texts);if(mark===epoch){render(g);if(!g.demo&&g.nodes.some(n=>!exampleIds.has(n.id)))try{window.qaiCount?.('btc-trace')}catch{}}
  }catch(err){
   if(mark!==epoch)return;clear();warn(err.message);
  }
 };
 $('open-demo').onclick=()=>{clear();render(example())};
 $('erase').onclick=()=>{clear();$('upload').focus();$('message').textContent='View cleared.'};
 $('match').oninput=()=>filter(current?.id);
 $('reset').onclick=()=>{$('match').value='';filter(current?.id);$('match').focus()};
 $('save').onclick=()=>{
  if(!graphData)return;
  try{
   forgetURL();
   url=URL.createObjectURL(new Blob([report(graphData)],{type:'application/json'}));
   const a=make('a','');a.href=url;a.download='Quantelligence-'+(graphData.demo?'example-':'')+'trace-59.json';
   a.hidden=true;document.body.append(a);
   try{a.click()}finally{a.remove()}
   const captured=url;setTimeout(()=>{if(captured===url)forgetURL()},30000);
  }catch{forgetURL();warn('download')}
 };
 window.addEventListener('pagehide',clear);window.addEventListener('pageshow',clear);
 clear();$('loading').hidden=true;$('tool').hidden=false;
})();
