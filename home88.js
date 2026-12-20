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
})();

(()=>{
 const find=id=>document.getElementById(id);
 const group=document.querySelector('.network71');
 const options=[
  [
    "Check a payment.",
    "Spot a mismatch.",
    "Review a Bitcoin address on this device or compare a payment across two explorers.",
    "Check payment",
    new URL('bitcoin/confirmations/index.html',base95).href,
    "Bitcoin · Two explorers"
  ],
  [
    "Compare ETH.",
    "Spot the change.",
    "Check an address or compare two records of an ETH transfer on this device.",
    "Compare ETH",
    new URL('compare/index.html#ethereum',base95).href,
    "Ethereum · Local comparison"
  ],
  [
    "Compare SOL.",
    "Spot the change.",
    "Check an address or compare two records of a SOL transfer on this device.",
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
  find('before88').href='#address-'+['btc','eth','sol'][index];
  find('launch80').href=[new URL('demo/index.html',base95).href,new URL('demo/index.html?network=ethereum',base95).href,new URL('demo/index.html?network=solana',base95).href][index];
  find('description71').textContent=text;
 }
 items.forEach((b,i)=>b.addEventListener('click',()=>select(i)));
 group.hidden=false;
})();

})();