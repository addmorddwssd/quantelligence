(()=>{const base95=new URL('./',document.currentScript.src);
'use strict';
(()=>{
 const get=id=>document.getElementById(id);
 const old={'#network':'tools','#shield':'address-check','#checks':'address-check','#wallet':'tools','#vault':'tools','#guide':'scope','#check':'tools','#project':'tools'};
 function anchor(){
  const target=old[location.hash];
  if(typeof target==='string'){
   history.replaceState(null,'','#'+target);
   get(target).scrollIntoView();
  }
 }
 window.addEventListener('hashchange',anchor);anchor();
 const form=get('match67'),ref=get('ref67'),value=get('check67'),out=get('result67'),demo=get('sample67');
 const clear=()=>{out.textContent='';out.removeAttribute('data-state')};
 const show=(state,msg)=>{out.dataset.state=state;out.textContent=msg};
 form.addEventListener('input',()=>{clear();demo.hidden=Boolean(ref.value||value.value)});
 form.addEventListener('reset',()=>{clear();demo.hidden=false});
 window.addEventListener('pagehide',()=>form.reset());
 function compare(e){
  if(e)e.preventDefault();
  const a=ref.value,b=value.value;
  for(const field of [ref,value]){
   if(!field.value){show('warn','Enter both public addresses.');field.focus();return}
   if(!/^[a-zA-Z0-9]{14,90}$/.test(field.value)){
    show('warn','Check for missing characters, spaces or hidden symbols. Enter only the public address.');field.focus();return
   }
  }
  if(a===b){show('match','Exact text match. Confirm the network and recipient independently.');return}
  let i=0;
  while(a[i]===b[i])i++;
  const at=v=>i===v.length?'end of text':'“'+v[i]+'”';
  const size=a.length===b.length?'Both entries have '+a.length+' characters.':'Lengths differ ('+a.length+' and '+b.length+').';
  show('warn','Mismatch at character '+(i+1)+'. Trusted address shows '+at(a)+', compared with '+at(b)+'. '+size);
 }
 // A single-line input normally removes pasted line breaks. Reject the
 // whole value before that can turn two lines into an apparent match.
 for(const field of [ref,value])field.addEventListener('paste',event=>{
  if(!event.clipboardData)return;
  const text=event.clipboardData.getData('text/plain');
  if(!text)return;
  const length=field.value.length-(field.selectionEnd-field.selectionStart)+text.length;
  if(length<=90 && /^[A-Za-z0-9]+$/.test(text))return;
  event.preventDefault();
  field.value='';
  demo.hidden=Boolean(ref.value||value.value);
  show('warn','Paste one public address only, with no spaces or line breaks. The field has been cleared.');
 });
 form.addEventListener('submit',compare);
 demo.addEventListener('click',()=>{
  if(ref.value||value.value)return;
  ref.value='DEMOabc1234ABC5678';value.value='DEMOabc1234ABC5679';demo.hidden=true;compare();
  out.textContent='Example · '+out.textContent
 });
})();

(()=>{
 const find=id=>document.getElementById(id);
 const group=document.querySelector('.network71');
 const options=[
  [
    "Check a payment.",
    "Trace its outputs.",
    "Compare confirmations from two Bitcoin explorers. Your expected amount and address stay on this device.",
    "Check Bitcoin",
    new URL('bitcoin/confirmations/index.html',base95).href,
    "Bitcoin · Live lookup"
  ],
  [
    "Compare ETH.",
    "Spot a mismatch.",
    "Check the ID, recipient and amount in two ETH records on this device. This cannot confirm settlement.",
    "Compare ETH",
    new URL('compare/index.html#ethereum',base95).href,
    "Ethereum · Local comparison"
  ],
  [
    "Compare SOL.",
    "Spot a mismatch.",
    "Check the ID, recipient and amount in two SOL records on this device. This cannot confirm settlement.",
    "Compare SOL",
    new URL('compare/index.html#solana',base95).href,
    "Solana · Local comparison"
  ]
];
 if(!group)return;
 const items=[...group.querySelectorAll('button')],go=find('open71');
 function select(index){
  const [title,line,text,action,url,mode]=options[index];
  items.forEach((v,i)=>v.setAttribute('aria-pressed',String(i===index)));
  find('headline71').textContent=title;
  find('mode79').textContent=mode;
  find('subline71').textContent=line;
  go.querySelector('b').textContent=action;
  go.href=url;
  find('description71').textContent=text;
 }
 items.forEach((b,i)=>b.addEventListener('click',()=>select(i)));
 group.hidden=false;
})();

})();