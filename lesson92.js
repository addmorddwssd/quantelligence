'use strict';
(()=>{
 const api=window.QAIClaims91;
 if(!api)return;
 const records=[{"txid":"aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa","vin":[{"txid":"1111111111111111111111111111111111111111111111111111111111111111","vout":0,"prevout":{"value":101000}}],"vout":[{"value":50000},{"value":50000}],"fee":1000},{"txid":"bbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbb","vin":[{"txid":"aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa","vout":1,"prevout":{"value":50000}}],"vout":[{"value":49500}],"fee":500}];
 const report=api.parseFiles([JSON.stringify(records)]);
 const choices=document.querySelectorAll('#options button');
 const area=document.getElementById('finding');
 const label=document.getElementById('label');
 const reason=document.getElementById('reason');
 const titles={supported:'Supported by these records',contradicted:'Contradicted by these records',missing:'Missing evidence',invalid:'Unable to check'};
 const source=records[0].txid;
 for(const btn of choices){
   btn.addEventListener('click',()=>{
     const who=btn.dataset.who;
     const dest=who==='B'?records[1].txid:'c'.repeat(64);
     const result=api.check(report,source,Number(btn.dataset.index),dest);
     for(const other of choices)other.setAttribute('aria-pressed',String(other===btn));
     area.dataset.state=result.state;
     label.textContent=titles[result.state];
     reason.textContent=result.reason;
   });
 }
 document.getElementById('options').hidden=false;
 area.hidden=false;
})();
