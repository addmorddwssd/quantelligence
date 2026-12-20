(()=>{const base95=new URL('./',document.currentScript.src);
(()=>{
 'use strict';
 const id=x=>document.getElementById(x);
 const address=id('address'),copy=id('copy'),wallet=id('wallet'),msg=id('notice'),qr=id('qr'),img=qr.querySelector('img');
 const field=id('verify-paste'),status=id('paste-result'),check=id('check-copy');
 const original='bc1qz4fumrjgm4kahjefkyyq9pa4s43fe6hzms5adp';
 const guide=msg.textContent;
 let blocked=false,round=0;
 function announce(text,state){msg.textContent=text;msg.dataset.status=state}
 function clear(){field.value='';status.textContent='';status.removeAttribute('data-state');field.removeAttribute('aria-invalid')}
 function same(){
  if(!blocked&&address.textContent===original&&wallet.getAttribute('href')==='bitcoin:'+original&&img.src===new URL('btc-donation43.png',base95).href&&!img.hasAttribute('srcset')&&qr.querySelector('img')===img&&id('address')===address&&id('wallet')===wallet&&id('qr')===qr)return true;
  if(!blocked){
   blocked=true;round++;clear();
   copy.hidden=wallet.hidden=qr.hidden=check.hidden=true;
   wallet.removeAttribute('href');
   announce('Destination mismatch. Do not send funds.','manual');
  }
  return false
 }
 wallet.addEventListener('click',e=>{if(!same())e.preventDefault()});
 function select(){
  try{
   const range=document.createRange(),sel=window.getSelection();
   range.selectNodeContents(address);sel.removeAllRanges();sel.addRange(range)
  }catch{}
  announce('Copy the address manually and check it in your wallet.','manual')
 }
 copy.addEventListener('click',async()=>{
  if(!same())return;
  clear();
  const ticket=++round;
  try{
   await navigator.clipboard.writeText(original);
   if(ticket!==round||!same())return;
   announce('Paste below to check the copy.','ok')
  }catch{if(ticket===round&&same())select()}
 });
 function compare(value){
  clear();
  if(!same())return;
  const yes=value===original;
  status.dataset.state=yes?'match':'different';
  field.setAttribute('aria-invalid',String(!yes));
  status.textContent=yes?'The pasted text matches. Also check the destination in your wallet.':
  'Mismatch. Do not send funds. Check the entire address.'
 }
 field.addEventListener('paste',e=>{
  if(!e.clipboardData)return;
  e.preventDefault();
  compare(e.clipboardData.getData('text/plain'))
 });
 field.addEventListener('input',()=>{
  const text=field.value;
  if(text.length>1)compare(text);
  else clear()
 });
 field.addEventListener('drop',e=>{e.preventDefault();clear()});
 field.addEventListener('keydown',e=>{if(e.key==='Escape')clear()});
 function reset(){round++;clear();if(same())announce(guide,'')}
 window.addEventListener('pageshow',reset);window.addEventListener('pagehide',reset);
 
 if(same()){
  copy.hidden=check.hidden=false;
  const watch=new MutationObserver(records=>{if(records.some(r=>!msg.contains(r.target)&&!status.contains(r.target)))same()});
  watch.observe(document.querySelector('main'),{attributes:true,attributeFilter:['src','srcset','href','id'],characterData:true,childList:true,subtree:true})
 }
})();

})();