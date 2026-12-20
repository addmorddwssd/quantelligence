(()=>{const base95=new URL('./',document.currentScript.src);
/* Fictional data only. Convert the fixed-width decimal strings to integer
   units without passing them through floating point. */
(() => {
 'use strict';
 const el=id=>document.getElementById(id);
 const section=el('sample82'),trigger=el('reveal82'),answer=el('answer82');
 const buttons=Array.from(document.querySelectorAll('.network71 button'));
 if(!section||!trigger||buttons.length!==3||typeof BigInt!=='function')return;
 const cases=[
   ['BTC','0.00050000','0.00049999','sat','sats'],
   ['ETH','0.125000000000000000','0.125000000000000001','wei','wei'],
   ['SOL','0.125000000','0.125000001','lamport','lamports']
 ];
 const native=el('coin85'), base=el('small85');
 let net=0,result='';
 function paint(node,value,start){
   node.textContent=value.slice(0,start);
   const accent=document.createElement('span');
   accent.textContent=value.slice(start);
   node.append(accent);
 }
 function reveal(visible){
   section.classList.toggle('seen82',visible);
   trigger.setAttribute('aria-expanded',String(visible));
   trigger.querySelector('span').textContent=visible?'Hide difference':'Reveal difference';
   answer.textContent=visible?result:'';
   el('follow83').hidden=!visible;
 }
 function display(fine){
   const [ticker,first,second,unit,plural]=cases[net];
   const aa=BigInt(first.replace('.','')),bb=BigInt(second.replace('.',''));
   const show=n=>n.toString().replace(/\B(?=(\d{3})+(?!\d))/g,',');
   const a=fine?show(aa):first,b=fine?show(bb):second;
   let start=0;
   while(start<a.length&&a[start]===b[start])start++;
   paint(el('first82'),a,start);paint(el('second82'),b,start);
   section.querySelectorAll('small').forEach(n=>n.textContent=fine?plural:ticker);
   result='B shows '+String(bb<aa?aa-bb:bb-aa)+' '+unit+(bb<aa?' less':' more');
   native.textContent=ticker;base.textContent=plural;
   native.setAttribute('aria-pressed',String(!fine));base.setAttribute('aria-pressed',String(fine));
 }
 function select(i){
   net=i;
   el('follow83').href=[new URL('demo/index.html',base95).href,new URL('demo/index.html?network=ethereum',base95).href,new URL('demo/index.html?network=solana',base95).href][i];
   el('asset82').textContent=buttons[i].textContent.trim()+' example';
   display(false);
   reveal(false);
 }
 native.addEventListener('click',()=>display(false));base.addEventListener('click',()=>display(true));
 trigger.addEventListener('click',()=>reveal(trigger.getAttribute('aria-expanded')!=='true'));
 buttons.forEach((b,i)=>b.addEventListener('click',()=>select(i)));
 select(0);section.hidden=false;
})();

})();