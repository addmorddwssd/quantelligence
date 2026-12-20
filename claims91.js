/* Quantelligence AI · local inspection of linked Esplora transactions, derived from flow58.js.
   Labels from the file are untrusted. No account identification or settlement. */
'use strict';
(()=>{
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
 // A review is bound to the exact, immutable, local parser result. Never
 // accept an exported result as transaction evidence. No raw files persist.
 const parsedReports=new WeakSet();
 function freezeTree(value){
  if(value!==null&&typeof value==='object'){
   for(const v of Object.values(value))freezeTree(v);
   Object.freeze(value);
  }
  return value;
 }
 function parseFiles(texts){
  const result=freezeTree(JSON.parse(report(link(texts))));
  parsedReports.add(result);
  return result;
 }
 function txid(value){
  if(typeof value!=='string'||value.length>96)return null;
  const id=value.trim();
  return isID(id)?id.toLowerCase():null;
 }
 function outputIndex(value){
  if(typeof value==='string'&&value.length<=32){
   const text=value.trim();
   if(!/^(?:0|[1-9][0-9]{0,9})$/.test(text))return null;
   value=Number(text);
  }
  return Number.isSafeInteger(value)&&!Object.is(value,-0)&&value>=0&&value<4294967295?value:null;
 }
 function verdict(state,reason,vin=null){return {state,reason,vin}}
 function checkClaim(records,from,index,to){
  if(!parsedReports.has(records)){
   return verdict('invalid','Open the original Bitcoin transaction files before checking a claim.');
  }
  const a=txid(from),b=txid(to),n=outputIndex(index);
  if(!a||!b)return verdict('invalid','Enter two full Bitcoin transaction IDs, each with 64 hexadecimal characters.');
  if(a===b)return verdict('invalid','The source and spending transactions must have different IDs.');
  if(n===null)return verdict('invalid','Enter the output number in whole digits starting at 0, without leading zeros.');
  const source=records.transactions.find(t=>t.txid===a);
  const spend=records.transactions.find(t=>t.txid===b);
  if(!source){
   return verdict('missing',spend?'The source record is missing. Load both full transactions to check this link.':'Neither transaction was found. Load both full transactions to check this link.');
  }
  const output=source.outputs[n];
  if(!output)return verdict('contradicted','The source record has no output #'+n+'. Output numbers start at 0.');
  if(output.status==='op_return')return verdict('contradicted','The source record marks output #'+n+' as an unspendable OP_RETURN output.');
  if(!spend)return verdict('missing','The spending record is missing. These files cannot establish whether the claimed transaction spent that output.');
  const inputs=spend.inputs.filter(i=>i.previous_txid===a);
  const hit=inputs.find(i=>i.previous_vout===n);
  if(!hit){
   if(inputs.length===1)return verdict('contradicted','The spending record refers to output #'+inputs[0].previous_vout+' of this source. It does not reference output #'+n+'.');
   return verdict('contradicted','None of the supplied inputs for the spending transaction references this source TXID and output #'+n+' together.');
  }
  // Check both sides. A matching amount, timestamp or address is insufficient.
  if(!hit.linked||output.spending_txid!==b||output.spending_vin!==hit.index){
   return verdict('invalid','The records do not agree. Reopen the original files.');
  }
  return verdict('supported','Input #'+hit.index+' in the spending record references this source TXID and output #'+n+'. This link is supported by the supplied files only.',hit.index);
 }
 const api=Object.freeze({parseFiles,check:checkClaim});
 if(typeof module!=='undefined'&&module.exports)module.exports=api;
 if(typeof window!=='undefined')window.QAIClaims91=api;
})();
