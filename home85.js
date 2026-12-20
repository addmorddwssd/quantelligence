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
 const pdf80=window.QAIExport80?.bind('export80');
 const peek=get('peek83');
 const clear=()=>{peek.textContent='';pdf80?.();out.textContent='';out.removeAttribute('data-state')};
 const show=(state,msg)=>{peek.textContent='';out.dataset.state=state;out.textContent=msg};
 form.addEventListener('input',()=>{clear();demo.hidden=Boolean(ref.value||value.value)});
 form.addEventListener('reset',()=>{clear();demo.hidden=false});
 window.addEventListener('pagehide',()=>form.reset());
 function compare(e){
  if(e)e.preventDefault();
  pdf80?.();
  const a=ref.value,b=value.value;
  for(const field of [ref,value]){
   if(!field.value){show('warn','Enter both public addresses.');field.focus();return}
   if(!/^[a-zA-Z0-9]{14,90}$/.test(field.value)){
    show('warn','Check for missing characters, spaces or hidden symbols. Enter only the public address.');field.focus();return
   }
  }
  const same=a===b;
  pdf80?.(()=>{
   if(ref.value!==a||value.value!==b)return null;
   const rows=[['Trusted address length',String(a.length)],['Other address length',String(b.length)]];
   if(!same)rows.push(['First mismatch','Character '+String(i+1)]);
   if(window.QAIDetails83?.samePreview(a,b))rows.push(['First 6 and last 4 characters','Match despite different text']);
   return {title:'Address comparison',network:'Multi-network',status:same?'Text matches':'Text differs',
     tone:same?'ok':'warn',demo:[a,b].some(s=>s==='DEMOabc1234ABC5678Q7K2P'||s==='DEMOabc1234ABC5679Q7K2P'),
     summary:same?'Both strings are identical, including letter case.':'The two strings differ. Recheck the full destination through a trusted channel.',
     sections:[{title:'Case-sensitive check',rows}],
     note:'Address contents are omitted for privacy. This text check cannot validate an address, network or owner.'};
  });
  if(a===b){show('match','Exact text match. Confirm the network and recipient independently.');return}
  let i=0;
  while(a[i]===b[i])i++;
  const at=v=>i===v.length?'end of text':'“'+v[i]+'”';
  const size=a.length===b.length?'Both entries have '+a.length+' characters.':'Lengths differ ('+a.length+' and '+b.length+').';
  show('warn','Mismatch at character '+(i+1)+'. Trusted address shows '+at(a)+', compared with '+at(b)+'. '+size);
  if(window.QAIDetails83?.samePreview(a,b))out.textContent+=' The short versions look identical.';
  window.QAIDetails83?.snippet(peek,a,b);
 }
 // A single-line input normally removes pasted line breaks. Reject the
 // whole value before that can turn two lines into an apparent match.
 for(const field of [ref,value])field.addEventListener('paste',event=>{
  if(!event.clipboardData)return;
  const text=event.clipboardData.getData('text/plain');
  if(!text)return;
  const length=field.value.length-(field.selectionEnd-field.selectionStart)+text.length;
  if(length<=90 && /^[A-Za-z0-9]+$/.test(text))return;
  event.preventDefault();pdf80?.();
  field.value='';
  demo.hidden=Boolean(ref.value||value.value);
  show('warn','Paste one public address only, with no spaces or line breaks. The field has been cleared.');
 });
 form.addEventListener('submit',compare);
 demo.addEventListener('click',()=>{
  if(ref.value||value.value)return;
  ref.value='DEMOabc1234ABC5678Q7K2P';value.value='DEMOabc1234ABC5679Q7K2P';demo.hidden=true;compare();
  out.textContent='Example · '+out.textContent
 });
})();

(()=>{
 const find=id=>document.getElementById(id);
 const group=document.querySelector('.network71');
 const options=[
  [
    "Check a payment.",
    "Spot a mismatch.",
    "Check a public transaction ID with two Bitcoin explorers. Compare the address and amount on this device.",
    "Check Bitcoin",
    new URL('bitcoin/confirmations/index.html',base95).href,
    "Bitcoin · Two explorers"
  ],
  [
    "Compare ETH.",
    "Spot the change.",
    "Compare two ETH records on this device. Check the hash, recipient and amount without a network lookup.",
    "Compare ETH",
    new URL('compare/index.html#ethereum',base95).href,
    "Ethereum · Local comparison"
  ],
  [
    "Compare SOL.",
    "Spot the change.",
    "Compare two SOL records on this device. Check the signature, recipient and amount without a network lookup.",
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
  find('launch80').href=[new URL('demo/index.html',base95).href,new URL('demo/index.html?network=ethereum',base95).href,new URL('demo/index.html?network=solana',base95).href][index];
  find('description71').textContent=text;
 }
 items.forEach((b,i)=>b.addEventListener('click',()=>select(i)));
 group.hidden=false;
})();

})();