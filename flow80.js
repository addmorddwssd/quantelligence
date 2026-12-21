/* Quantelligence AI · local inspection of a single Esplora-style transaction.
   Labels from the file are untrusted. No account identification or settlement. */
'use strict';
(()=>{
 // Exclude the historical example and the two records in Bitcoin-trace-exercise.json.
 const exampleIds=new Set(['f4184fc596403b9d638783cf57adfe4c75c605f6356fbc91338530e9831e9e16','a'.repeat(64),'b'.repeat(64)]);
 const MAX=2100000000000000n, BYTES=2*1024*1024, ROWS=512, PAGE=8;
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
   return {index,value:sat(out.value),address,data};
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
 function example(){
  const entry=(n,a)=>({value:n,scriptpubkey_address:'DEMO-'+a});
  return summary({txid:'f'.repeat(64),vin:[
   {txid:'1'.repeat(64),vout:1,prevout:entry(150000,'A')},
   {txid:'2'.repeat(64),vout:0,prevout:entry(100000,'B')}],
   vout:[entry(90000,'C'),entry(139250,'D'),entry(20000,'C')],fee:750},true);
 }
 function select(report,term){
  const q=term.trim();
  const match=items=>q?items.filter(x=>x.address===q):items;
  const inputs=match(report.inputs),outputs=match(report.outputs);
  return {inputs,outputs,incoming:total(inputs),outgoing:total(outputs),active:!!q};
 }
 function units(n){
  const full=n.toString().padStart(9,'0');
  return full.slice(0,-8)+'.'+full.slice(-8)+' BTC';
 }
 if(typeof document==='undefined'){
  if(typeof module!=='undefined')module.exports={parse,inspect:txt=>summary(parse(txt)),example,select,units};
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
 let data=null,stamp=0;
 const page={inputs:0,outputs:0};

 // PDF values come from the validated record, never the active filter or a file name.
 const pdfSat=value=>value.toString().replace(/\B(?=(\d{3})+(?!\d))/g,',')+' sat';
 function pdfSpec(r){
  const money=n=>pdfSat(n)+'  /  '+units(n);
  const marked=r.outputs.filter(out=>out.data);
  const dataSum=marked.reduce((sum,o)=>sum+o.value,0n);
  const unlabeled=r.outputs.filter(out=>!out.data&&!out.address).length;
  return {
   network:'Bitcoin',title:'Transaction flow',status:'Local analysis',tone:'neutral',demo:r.demo,
   summary:r.demo?'Fictional example with invented transaction data. Totals include every input and output.':
    'All inputs and outputs from one local file are included, even when the screen is filtered.',
   sections:[
    {title:'Transaction',rows:[
     ['TXID',r.id],
     ['Input count',String(r.inputs.length)],
     ['Output count',String(r.outputs.length)]
    ]},
    {title:'Amounts',rows:[
     ['Inputs',money(r.incoming)],
     ['Outputs',money(r.outgoing)],
     ['Fee',money(r.fee)],
     ['Fee comparison',r.declared?'The stated fee matches inputs minus outputs.':'No fee stated. Calculated from inputs minus outputs.']
    ]},
    {title:'Output details',rows:[
     ['Marked as data',String(marked.length)+' / '+pdfSat(dataSum)],
     ['Unlabeled (non-data)',String(unlabeled)]
    ]}
   ],
   note:'File values and labels are unverified. This summary cannot establish confirmation, ownership or change. No blockchain lookup was made.'
  };
 }

 const pdfBox=$('export80');
 const pdfButton=pdfBox?.querySelector?.('button');
 const pdfStatus=pdfBox?.querySelector?.('[role="status"]');
 const pdfNote=pdfStatus?.textContent||'';
 function syncPDF(){
  if(!pdfButton)return;
  pdfBox.hidden=!data||typeof window.QAIReport80?.download!=='function';
  pdfButton.disabled=false;
  if(pdfStatus)pdfStatus.textContent=pdfNote;
 }
 if(pdfButton)pdfButton.onclick=async()=>{
  const record=data;
  if(!record||pdfBox.hidden||pdfButton.disabled)return;
  pdfButton.disabled=true;
  if(pdfStatus)pdfStatus.textContent=pdfNote;
  try{
   await window.QAIReport80.download(pdfSpec(record));
  }catch{
   if(record===data&&pdfStatus)pdfStatus.textContent='Cannot create the PDF on this device. Please try again.';
  }finally{
   if(record===data)pdfButton.disabled=false;
  }
 };
 function clear(){
  ++stamp;data=null;syncPDF();
  $('upload').value='';$('match').value='';
  $('results').hidden=true;$('open-demo').hidden=false;$('erase').hidden=true;
  $('welcome').hidden=false;
  for(const name of ['inputs','outputs']){
   $(name).replaceChildren();$(name+'-page').textContent='';$(name+'-count').textContent='';
  }
  for(const key of ['origin','report-id','incoming','outgoing','fee','fee-label','message','matches','error'])$(key).textContent='';
  $('error').hidden=true;
 }
 function draw(name,rows,active){
  const list=$(name),count=rows.length,pages=Math.ceil(count/PAGE);
  const here=page[name],start=here*PAGE;
  list.replaceChildren();$(name+'-count').textContent=count;
  if(!count)list.append(make('li','empty','No matches on this side.'));
  for(const item of rows.slice(start,start+PAGE)){
   const card=make('li',active?'entry selected':'entry');
   const meta=make('div','meta');
   meta.append(make('span','num',(name==='inputs'?'vin':'vout')+' ['+item.index+']'),make('strong','sat',showSat(item.value)));
   card.append(meta);
   card.append(make('span','amount',units(item.value)));
   const meter=make('meter','bar');meter.min=0;meter.max=Number(data.incoming)||1;meter.value=Number(item.value);
   meter.setAttribute('aria-hidden','true');card.append(meter);
   if(item.address){
    const button=make('button','address',item.address);button.type='button';
    button.title='View exact matches';
    button.onclick=()=>{$('match').value=item.address;$('match').focus();resetPage()};
    card.append(button);
   }else card.append(make('span','unlabelled',item.data?'Script data without address':'No address in file'));
   if(name==='inputs'){
    if(data.demo)card.append(make('span','muted','Fictional previous output '+'#'+item.sourceIndex));
    else{
     const more=make('details','source');more.append(make('summary','','View previous output'+' #'+item.sourceIndex),make('code','outpoint',item.prev));card.append(more);
    }
   }
   list.append(card);
  }
  $(name+'-nav').hidden=pages<=1;
  $(name+'-page').textContent=(here+1)+' / '+pages;
  $(name+'-prev').disabled=here===0;$(name+'-next').disabled=here+1>=pages;
 }
 function filter(){
  if(!data)return;
  const shown=select(data,$('match').value);
  const a=shown.inputs.length,b=shown.outputs.length;
  $('matches').textContent=shown.active?
   a+b?'Exact matches on inputs and outputs'+' · '+a+' ('+showSat(shown.incoming)+')  /  '+b+' ('+showSat(shown.outgoing)+')':
   'No exact address label matches this text.':
   'Select an address to highlight every exact match.';
  $('reset').disabled=!$('match').value;
  draw('inputs',shown.inputs,shown.active);draw('outputs',shown.outputs,shown.active);
 }
 function resetPage(){page.inputs=page.outputs=0;filter()}
 function render(r){
  data=r;$('welcome').hidden=true;syncPDF();$('results').hidden=false;$('erase').hidden=false;
  $('open-demo').hidden=r.demo;
  $('origin').textContent=r.demo?'Fictional example':'Unverified local file';
  $('report-id').textContent=r.demo?'DEMO-A through DEMO-D are invented labels. Try selecting DEMO-C.':'TXID  '+r.id;
  for(const key of ['incoming','outgoing','fee']){
   $(key).replaceChildren(make('strong','',showSat(r[key])),make('span','amount',units(r[key])));
  }
  $('fee-label').textContent=r.declared?'Matches file':'Calculated by difference';
  $('message').textContent=r.demo?'Example loaded.':'File read on this device.';
  resetPage();
 }
 $('upload').onchange=async e=>{
  const f=e.target.files[0];if(!f)return;
  clear();const mark=stamp;
  try{
   check(f.size>0&&f.size<=BYTES,'size');
   $('message').textContent='Reading file…';
   const bytes=await f.arrayBuffer();if(mark!==stamp)return;
   check(bytes.byteLength===f.size,'read');
   let source;
   try{source=new TextDecoder('utf-8',{fatal:true}).decode(bytes)}catch{throw new Error('json')}
   const r=summary(parse(source));source=null;
   if(mark===stamp){render(r);if(!r.demo&&!exampleIds.has(r.id))try{window.qaiCount?.('btc-flow')}catch{}}
  }catch(err){
   if(mark!==stamp)return;
   clear();$('error').hidden=false;
   $('error').textContent=own(messages,err.message)?messages[err.message]:messages.read;
  }
 };
 $('open-demo').onclick=()=>{clear();render(example())};
 $('erase').onclick=()=>{clear();$('upload').focus();$('message').textContent='Data cleared.'};
 $('match').oninput=resetPage;
 $('reset').onclick=()=>{$('match').value='';$('match').focus();resetPage()};
 for(const name of ['inputs','outputs'])for(const kind of ['prev','next']){
  $(name+'-'+kind).onclick=()=>{if(!data)return;page[name]+=kind==='next'?1:-1;filter()};
 }
 window.addEventListener('pagehide',clear);window.addEventListener('pageshow',clear);
 clear();$('loading').hidden=true;$('tool').hidden=false;
})();
