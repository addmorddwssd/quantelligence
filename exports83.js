/* Each provider reads a verified result on demand. No URLs or document content
   are used as actions in the report. Nothing is sent to a conversion service. */
(() => {
 'use strict';
 function bind(id){
   const container=document.getElementById(id);
   if(!container || !window.QAIReport80)return ()=>{};
   const button=container.querySelector('button'), status=container.querySelector('[role=status]');
   const hint=status.textContent;
   let current=null;
   button.addEventListener('click',()=>{
     status.textContent=hint;
     if(!current)return;
     try{
       const spec=current();
       if(!spec){
         status.textContent='The inputs have changed. Run the check again before saving.';
         return;
       }
       window.QAIReport80.download(spec);
       status.textContent='PDF requested. Review the saved file before sharing it.';
     }catch{
       status.textContent='Could not create the PDF. You can still review the result on this page.';
     }
   });
   return fn=>{current=fn||null;container.hidden=!current;status.textContent=hint};
 }
 const section=(title,rows)=>({title,rows});
 function confirmation(snap,sample,why,titles,statuses) {
   const {tx,dest,typed,info,comparison}=snap;
   const payout=info.payout;
   const status=info.state==='agree'?'Sources agree':info.state==='unmatched'?'TXID found by one explorer':titles[info.state]||'Review sources';
   const warn=info.state!=='agree'||(dest&&(!payout?.count||payout.unparsed||payout.amount==='0'))||(comparison&&comparison.state!=='exact');
   const main=[['TXID',tx],['Lookup time (UTC)',info.checked_utc],['Confirmations',info.confirmations==null?'No reliable count':String(info.confirmations)]];
   if(info.block_height!=null)main.push(['Block height',String(info.block_height)]);
   const sections=[section('Transaction',main)];
   if(dest){
     const rows=[['Address checked',dest],['Destination',!payout?'Not cross-checked':payout.count?'Matching output found':payout.unparsed?'Inconclusive':'No matching output']];
     if(payout?.count)rows.push(['Matching outputs',String(payout.count)],['Amount to address',payout.amount+' sat']);
     if(payout?.unparsed)rows.push(['Unresolved outputs',String(payout.unparsed)]);
     if(typed)rows.push(['Expected amount',typed.replace(',', '.')+' BTC']);
     if(comparison)rows.push(['Amount check',({exact:'Exact amount',below:'Below the expected amount',above:'Above the expected amount',unavailable:'Unavailable'})[comparison.state]]);
     if(comparison?.difference_satoshis!=null)rows.push(['Observed minus expected',comparison.difference_satoshis+' sat']);
     sections.push(section('Payment details',rows));
   }
   for(const p of info.sources){
     const rows=[['Observation',statuses[p.state]||'Unavailable']];
     if(p.confirmations!=null)rows.push(['Confirmations',String(p.confirmations)]);
     if(p.block_height!=null)rows.push(['Block height',String(p.block_height)],['Tip height',String(p.tip_height)],['Block hash',p.block_hash]);
     sections.push(section(p.source,rows));
   }
   return {title:'Confirmation check',network:'Bitcoin',status:info.state==='agree'&&comparison?.state==='below'?'Amount below request':info.state==='agree'&&comparison?.state==='above'?'Amount above request':info.state==='agree'&&dest&&!payout?.count?'Check destination':status,tone:warn?'warn':'neutral',demo:tx===sample,
     summary:why[info.state]+(dest?' Review the destination and amount separately.':' The destination and amount were not checked.'),sections,
     note:'Point-in-time explorer observations. Recheck in your wallet or node before relying on a count. Ownership, signatures and finality are outside this check.'};
 }
 function hex(data){
   const r=data.r, count=r.rows.length;
   const rows=[['Recalculated TXID',r.txid],['Analysis time (UTC)',data.stamp],['Output count',String(count)],['Unresolved outputs',String(r.unparsed)]];
   if(r.destination){
    rows.push(['Address checked',r.destination],['Matching outputs',String(r.count)]);
    if(r.count)rows.push(['Amount to address',r.amount+' sat']);
   }
   const selected=r.rows.filter(item=>!r.destination||item.match);
   const sections=[section('Decoded transaction',rows)];
   if(selected.length)sections.push(section(r.destination?'Matching outputs':'Outputs',selected.map(item=>['Output #'+item.index,item.sat+' sat  /  '+item.type])));
   return {title:'Raw transaction review',network:'Bitcoin',demo:data.example,
    status:r.destination?(r.count?'Address found':r.unparsed?'Inconclusive':'Address not found'):'TXID matches',
    tone:r.destination&&!r.count?'warn':'neutral',summary:'The recalculated transaction ID matches the supplied ID. '+(r.destination?'Only outputs matching the entered address are listed.':'No destination was checked. Output addresses are omitted.'),
    sections,note:'Local decoding assumes Bitcoin mainnet. This check does not establish broadcast, confirmations, ownership or payment validity.'};
 }
 function transfer(eth,values,match,demo){
   const labels=[eth?'Transaction hash':'Signature','Recipient','Amount'];
   const ticker=eth?'ETH':'SOL';
   const changed=labels.filter((_,i)=>match.differences[i]);
   const summary=changed.length?'Fields that differ include '+changed.map(x=>x.toLowerCase()).join(', ')+'.':'The transaction identifier, recipient and amount match in both records.';
   const results=labels.map((label,i)=>[label,match.differences[i]?'Different':'Match']);
   if(match.gap&&match.direction)results.push(['Record B',match.direction==='higher'?'Higher than A':'Lower than A']);
   if(match.gap)results.push(['Absolute difference',match.gap]);
   const sections=[section('Comparison',results)];
   for(const start of [0,3])sections.push(section(start?'Record B':'Record A',labels.map((label,i)=>[label,values[start+i].trim()+(i===2?' '+ticker:'')])));
   return {title:'Transfer comparison',network:eth?'Ethereum':'Solana',status:changed.length?'Records differ':'Fields match',
    tone:changed.length?'warn':'ok',demo,summary,sections,note:'Local comparison of native '+ticker+' records, excluding fees. '+(eth?'Address and hash comparisons ignore letter case. ':'')+'No network lookup, ownership check or settlement verification.'};
 }
 window.QAIExport80=Object.freeze({bind,confirmation,hex,transfer});
})();
