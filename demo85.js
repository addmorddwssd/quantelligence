(()=>{const base95=new URL('./',document.currentScript.src);
(() => {
 'use strict';
   const base58 = '123456789ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz';

  function sizedBase58(value, bytes) {
    if (value.length < bytes || value.length > (bytes === 64 ? 88 : 44)) return false;
    let n = 0n;
    for (const ch of value) {
      const digit = base58.indexOf(ch);
      if (digit < 0) return false;
      n = n * 58n + BigInt(digit);
    }
    let length = value.match(/^1*/)[0].length;
    while (n > 0n) {
      n >>= 8n;
      ++length;
    }
    return length === bytes;
  }

  function units(value, eth) {
    const places = eth ? 18 : 9;
    if (value.length > 100 || !/^[0-9]+(?:\.[0-9]+)?$/.test(value)) return null;
    const [whole, fraction = ''] = value.split('.');
    if (fraction.length > places) return null;
    const n = BigInt(whole + fraction.padEnd(places, '0'));
    if (n === 0n || n >= (1n << (eth ? 256n : 64n))) return null;
    return n;
  }

  function decimal(amount, eth) {
    const places = eth ? 18 : 9;
    const digits = amount.toString().padStart(places + 1, '0');
    const fraction = digits.slice(-places).replace(/0+$/, '');
    return digits.slice(0, -places) + (fraction ? '.' + fraction : '') + (eth ? ' ETH' : ' SOL');
  }

  function sample(eth) {
    const id = eth ? '0x' + 'deadc0de'.repeat(8) : '3'.repeat(87);
    const to = eth ? '0x' + 'abcd'.repeat(10) : '4'.repeat(44);
    return [id, to, '0.125', id, to, eth ? '0.125000000000000001' : '0.125000001'];
  }

  function compare(raw, eth) {
    const errors = Array(6).fill('');
    const values = raw.map(x => x.trim());
    for (const i of [0, 3]) {
      if (eth) {
        if (!/^0x[0-9a-f]{64}$/i.test(values[i]) || /^0x0+$/i.test(values[i]))
          errors[i] = 'Enter a public transaction hash with 0x and 64 hex digits. The zero hash is a placeholder.';
        if (!/^0x[0-9a-f]{40}$/i.test(values[i+1]))
          errors[i+1] = 'Enter a receiving address with 0x and 40 hex digits.';
        values[i] = values[i].toLowerCase();
        values[i+1] = values[i+1].toLowerCase();
      } else {
        if (!sizedBase58(values[i], 64) || /^1+$/.test(values[i]))
          errors[i] = 'Enter the first public signature of the transaction, encoded in base58 (64 bytes).';
        if (!sizedBase58(values[i+1], 32))
          errors[i+1] = 'Enter a Solana receiving address encoded in base58 (32 bytes).';
      }
      values[i+2] = units(values[i+2], eth);
      if (values[i+2] === null)
        errors[i+2] = 'Use a positive ' + (eth ? 'ETH' : 'SOL') + ' amount within range, with a decimal point if needed and up to ' + (eth ? 18 : 9) + ' decimal places.';
    }
    if (errors.some(Boolean)) return { errors };
    const differences = [0, 1, 2].map(i => values[i] !== values[i+3]);
    const gap = values[2] - values[5];
    const demoID = sample(eth)[0];
    const demo = values[0] === demoID || values[3] === demoID;
    const pair = [values.slice(0,3).join('|'), values.slice(3).join('|')].sort().join(';');
    return { errors, differences, demo, pair, gap: gap ? decimal(gap < 0n ? -gap : gap, eth) : '' };
  }


 const networks=[
  {name:'Bitcoin',ticker:'BTC',unit:'sat',link:new URL('bitcoin/index.html#btc-review',base95).href,tool:'Compare BTC amounts'},
  {name:'Ethereum',ticker:'ETH',unit:'wei',link:new URL('compare/index.html#ethereum',base95).href,tool:'Compare ETH records'},
  {name:'Solana',ticker:'SOL',unit:'lamport',link:new URL('compare/index.html#solana',base95).href,tool:'Compare SOL records'}
 ];
 function explorerExample(){
   const block=850000,tipA=850005,tipB=850004;
   const count=tip=>tip-block+1;
   const gap=tipA-tipB;
   const number=n=>n.toLocaleString('en-US');
   const delta=gap+' block apart';
   const rows=[
     ['Block height',number(block),number(block)],
     ['Tip height',number(tipA),number(tipB)],
     ['Confirmations',String(count(tipA)),String(count(tipB))]
   ];
   const flags=rows.map(([,a,b])=>a!==b);
   const arithmetic=[tipA,tipB].map((tip,i)=>['Explorer '+(i?'B':'A'),number(tip)+' - '+number(block)+' + 1 = '+count(tip)]);
   const summary='Both explorers place this transaction in the same block. B shows a lower chain tip. Refresh both sources and check the block hash and tip in your own node before relying on either count.';
   const sections=[{title:'Same transaction block',rows:[['Block height',number(block)],['Tip difference',gap+' block']]},
     ...[1,2].map(n=>({title:n===1?'Explorer A':'Explorer B',rows:rows.slice(1).map(row=>[row[0],row[n]])})),
     {title:'Confirmations on the same chain',rows:arithmetic}];
   const spec={network:'Bitcoin',title:'Bitcoin explorer delay',status:'Confirmation counts differ',tone:'warn',demo:true,summary,sections,
     note:'Fictional example. The example uses two simulated explorer readings. No lookup was made. This report does not verify a payment.'};
   return {spec,rows,flags,link:new URL('bitcoin/confirmations/index.html',base95).href,tool:'Check confirmations',delta,arithmetic};
 }
 function model(index,scenario){
   if(index===0&&scenario==='lag')return explorerExample();
   const {name,ticker,unit,link,tool}=networks[index];
   const same=scenario==='same',address=scenario==='address';
   const raw=index?sample(index===1):['TX-042','DEST-07','0.00050000','TX-042','DEST-07','0.00049999'];
   if(same||address)raw[5]=raw[2];
   if(address)raw[4]=raw[4].slice(0,-1)+(index?'5':'8');
   let flags;
   if(index){
     const result=compare(raw,index===1);
     if(result.errors.some(Boolean))throw new Error('Invalid example');
     flags=result.differences;
   }else{
     const sat=v=>BigInt(v.replace('.',''));
     flags=[raw[0]!==raw[3],raw[1]!==raw[4],sat(raw[2])!==sat(raw[5])];
   }
   const places=[8,18,9][index];
   const normalized=v=>v.split('.')[0]+'.'+v.split('.')[1].padEnd(places,'0');
   const a=normalized(raw[2]),b=normalized(raw[5]);
   const diff=BigInt(b.replace('.',''))-BigInt(a.replace('.',''));
   const gap=(diff<0n?-diff:diff).toString()+' '+unit;
   const rows=[['Transfer ID','TX-042','TX-042'],['Recipient',address?'DEMO7a18C4m9K2':'DEST-07',address?'DEMO7a19C4m9K2':'DEST-07'],['Amount ('+ticker+')',a,b]];
   const status=flags[1]?'Recipient differs':flags[2]?'Amount differs':'All fields match';
   const delta=flags[2]?gap+(diff<0n?' less':' more'):flags[1]?'Different destination':'No difference';
   const summary=flags[1]?'Both labels look like DEMO7a...m9K2 when shortened. Character 8 differs. Check the full destination with the intended recipient.':flags[2]?'Record B shows '+delta+' than record A. Check the unit and the exact amount before accepting a payment.':'The transfer ID, recipient and amount agree. You still need to verify the payment in your wallet or node.';
   const sections=[{title:'Comparison',rows:rows.map(([label],i)=>[label,flags[i]?(i===2?delta:'Different'):'Match'])},...[1,2].map(n=>({title:n===1?'Record A':'Record B',rows:rows.map(row=>[row[0],row[n]])}))];
   const spec={network:name,title:'Transfer comparison',status,tone:flags.some(Boolean)?'warn':'ok',demo:true,summary,sections,
     note:'Fictional example. Transfer IDs and recipients are labels. No blockchain lookup was made. This report cannot establish ownership, confirmation or settlement.'};
   return {spec,rows,flags,link,tool,delta};
 }
 /* VIEW */
 const doc=id=>document.getElementById(id);
 const nets=[...document.querySelectorAll('[data-net80]')],scenarios=[...document.querySelectorAll('[data-case80]')];
 const names=networks.map(item=>item.name.toLowerCase());
 const validCase=(index,mode)=>['amount','address','same'].includes(mode)||(index===0&&mode==='lag');
 const query=new URLSearchParams(location.search);
 const key=names.indexOf(query.get('network'));
 const requested=query.get('scenario');
 let net=Math.max(0,key),mode=validCase(net,requested)?requested:'amount',current,revision=0;
 function linkForDemo(){
   // Construct a clean link from a fixed public origin and the supported selections only.
   const chosen=names[net]||'bitcoin';
   const example=validCase(net,mode)?mode:'amount';
   return location.href.split('?')[0].split('#')[0]+'?network='+chosen+'&scenario='+example;
 }
 let tiny85=false;
 const native85=doc('coin85'),base85=doc('small85');
 native85.addEventListener('click',()=>{tiny85=false;update()});
 base85.addEventListener('click',()=>{tiny85=true;update()});
 const status=doc('copyStatus84'),field=doc('copyText84');
 doc('copy84').addEventListener('click',async()=>{
   const address=linkForDemo(),id=++revision;
   field.hidden=true;field.value='';status.textContent='';
   try{
     if(!navigator.clipboard?.writeText)throw new Error('Clipboard unavailable');
     await navigator.clipboard.writeText(address);
     if(id===revision)status.textContent='Demo link copied.';
   }catch{
     if(id!==revision)return;
     status.textContent='Copy the selected link below.';
     field.value=address;field.hidden=false;field.focus();field.select();
   }
 });
 field.addEventListener('click',()=>field.select());
 function cell(parent,tag,text){const el=document.createElement(tag);el.textContent=text;parent.append(el);return el}
 function update(){
   if(!validCase(net,mode))mode='amount';
   const {spec,rows,flags,link,tool,delta,arithmetic}=model(net,mode);
   const lag=!!arithmetic;
   const unit=['sats','wei','lamports'][net];
   doc('units85').hidden=lag;
   native85.textContent=networks[net].ticker;
   base85.textContent=unit;
   native85.setAttribute('aria-pressed',String(!tiny85));
   base85.setAttribute('aria-pressed',String(tiny85));
   // Only the visible example changes. Its PDF uses the original coin and full precision.
   if(tiny85&&!lag){
     const fmt=value=>BigInt(value.replace('.','')).toString().replace(/\B(?=(\d{3})+(?!\d))/g,',');
     rows[2]=['Amount ('+unit+')',fmt(rows[2][1]),fmt(rows[2][2])];
   }
   revision++;field.hidden=true;field.value='';status.textContent='';
   doc('state80').classList.toggle('delay84',lag);
   doc('try80').classList.toggle('bitcoin84',net===0);
   doc('table84').setAttribute('aria-label',lag?'Fictional Bitcoin explorer readings':'Fictional transfer records');
   doc('colA84').textContent=lag?'Explorer A':'Record A';
   doc('colB84').textContent=lag?'Explorer B':'Record B';
   doc('math84').hidden=!lag;doc('math84').open=false;
   const calc=doc('calc84');
   calc.textContent='';
   if(lag)arithmetic.forEach(([label,equation])=>{
     const row=cell(calc,'div','');
     cell(row,'span',label);
     cell(row,'code',equation);
   });
   current=spec;
   nets.forEach((v,i)=>v.setAttribute('aria-pressed',String(i===net)));
   scenarios.forEach(v=>{
     v.hidden=!validCase(net,v.dataset.case80);
     v.setAttribute('aria-pressed',String(v.dataset.case80===mode));
   });
   doc('state80').dataset.tone=spec.tone;
   doc('netname80').textContent=spec.network;
   doc('summary80').textContent=spec.summary;
   doc('status80').textContent=spec.status;
   doc('out80').textContent=delta;
   const body=doc('body80');
   body.textContent='';
   rows.forEach((row,i)=>{
     const tr=cell(body,'tr','');
     if(flags[i])tr.classList.add('changed80');
     cell(tr,'th',row[0]).scope='row';
     for(let j=1;j<=2;j++){
       const td=cell(tr,'td','');
       const pair=row[j],other=row[j===1?2:1];
       if(flags[i]){
         let start=0;
         while(start<pair.length&&pair[start]===other[start])start++;
         let end=pair.length;
         if(i===1&&pair.length===other.length){
           while(end>start&&pair[end-1]===other[end-1])end--;
         }
         td.append(pair.slice(0,start));cell(td,'mark',pair.slice(start,end));
         if(end<pair.length)td.append(pair.slice(end));
       }else td.textContent=pair;
     }
   });
   doc('open80').href=mode==='address'?new URL('index.html#address-'+networks[net].ticker.toLowerCase(),base95).href:link;
   doc('open80').textContent=mode==='address'?'Compare addresses':tool;
   doc('pdfnote80').textContent='';
 }
 nets.forEach((v,i)=>v.addEventListener('click',()=>{if(net!==i)tiny85=false;net=i;update()}));
 scenarios.forEach(v=>v.addEventListener('click',()=>{mode=v.dataset.case80;update()}));
 doc('download80').addEventListener('click',()=>{
   try{window.QAIReport80.download(current);doc('pdfnote80').textContent='Sample PDF requested. Check your downloads.'}
   catch{doc('pdfnote80').textContent='Could not create the PDF. You can still review the example here.'}
 });
 update();
 doc('try80').hidden=false;
 doc('state80').hidden=false;
 doc('wait80').hidden=true;
})();

})();