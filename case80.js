(()=>{
'use strict';
const q=selector=>document.querySelector(selector);
const answers=[
 'Output #0 contains 10 BTC. Check the full destination, too. If it belongs to someone else, the amount alone is not enough.',
 'Output #1 contains 40 BTC. It could be change or another payment. It does not match the expected 10 BTC.',
 'The 50 BTC are split between two outputs. Adding them together does not tell you what each destination received.'
];
const buttons=[...document.querySelectorAll('[data-choice]')];
q('#exercise').hidden=false;
q('.case').dataset.focus='2';
q('#answer').textContent='Choose an option to see what the amounts can tell you.';
buttons.forEach((b,i)=>b.onclick=()=>{
 buttons.forEach(x=>x.setAttribute('aria-pressed',String(x===b)));
 q('.case').dataset.focus=String(i);
 q('#answer').textContent=answers[i];
});
const copy=q('#copy');
if(navigator.clipboard && navigator.clipboard.writeText){
 copy.hidden=false;
 copy.onclick=async()=>{
  try{await navigator.clipboard.writeText(q('#txid').textContent);copy.textContent='Copied'}
  catch{copy.textContent='Select the text'}
 };
}
const field=q('#query'),links=q('#providers'),msg=q('#message');
function reset(){
 links.hidden=true;
 for(const a of links.children)a.removeAttribute('href');
 msg.textContent='';
 field.removeAttribute('aria-invalid');
}
function clear(){field.value='';reset()}
field.oninput=reset;
q('#clear').onclick=()=>{clear();field.focus()};
window.addEventListener('pagehide',clear);
window.addEventListener('pageshow',clear);
q('#prepare').onclick=()=>{
 reset();
 const v=field.value.trim();
 if(!/^[a-fA-F0-9]{64}$/.test(v)){
  field.setAttribute('aria-invalid','true');
  msg.textContent='Use only the public Bitcoin TXID, with 64 characters from 0 to 9 or a to f.';
  return;
 }
 const bases=['https://mempool.space/tx/','https://blockstream.info/tx/'];
 bases.forEach((url,i)=>links.children[i].href=url+v.toLowerCase());
 msg.textContent='Valid format. You still need to check that the transaction exists and matches your payment.';
 links.hidden=false;
};
q('#controls').hidden=false;
})();

(()=>{
'use strict';
const q=id=>document.getElementById(id);
if(typeof BigInt!=='function')return;
const expected=q('btc-expected'), received=q('btc-received'), entries=[expected,received];
const how=q('btc-feedback'), quantity=q('btc-delta'), info=q('btc-note'), widget=q('btc-review');
const scale=BigInt('100000000'), max=BigInt('21000000')*scale;
const sats=n=>n.toString().replace(/\B(?=(\d{3})+(?!\d))/g,'\u202f')+' sat';
function parse(input){
 const z=input.value.trim(), inBtc=q(input.id+'-unit').value==='BTC';
 if(z.length>26 || !(inBtc?/^[0-9]{1,8}(?:[.,][0-9]{1,8})?$/:/^[0-9]{1,16}$/).test(z))return null;
 const [whole,fraction='']=z.split(/[.,]/);
 const n=inBtc?BigInt(whole)*scale+BigInt(fraction.padEnd(8,'0')):BigInt(whole);
 return n<=max?n:null;
}
const pdf80=window.QAIExport80?.bind('export80');
function resetResult(){
 pdf80?.();
 widget.removeAttribute('data-state');
 quantity.textContent='';
 info.textContent='';
 how.hidden=true;
 for(const el of entries)el.removeAttribute('aria-invalid');
}
function resetAll(){
 resetResult();
 entries.forEach((el,i)=>{el.value='';q(el.id+'-unit').value=i?'sat':'BTC'});
}
function compare(){
 const repeatAnalysis=['equal','less','more'].includes(widget.dataset.state);
 resetResult();
 const [wanted,got]=entries.map(parse);
 const bad=[wanted===null||wanted===BigInt(0),got===null];
 how.hidden=false;
 if(bad.some(Boolean)){
  quantity.textContent='Check the amounts';
  info.textContent='Enter a positive request. Use up to 8 decimal places in BTC or whole satoshis, without thousands separators. The maximum is 21 million BTC.';
  entries.forEach((el,i)=>{if(bad[i])el.setAttribute('aria-invalid','true')});
  entries[bad.indexOf(true)].focus();
  widget.dataset.state='invalid';return;
 }
 const diff=got-wanted;
 const gap=diff<BigInt(0)?-diff:diff;
 const same=diff===BigInt(0);
 widget.dataset.state=same?'equal':got<wanted?'less':'more';
 quantity.textContent=same?'Amounts match':sats(gap)+(got<wanted?' short':' over');
 info.textContent='Requested '+sats(wanted)+' and output of '+sats(got)+'. '+
  (same?'Also check the full address and confirmations in your wallet.':
  'Check the unit and the selected output before marking the payment as received.');
 const sample=wanted===50000n&&got===49999n;
 pdf80?.(()=>parse(expected)===wanted&&parse(received)===got?{
   title:'Amount comparison',network:'Bitcoin',demo:sample,status:same?'Amounts match':got<wanted?'Below request':'Above request',tone:same?'ok':'warn',
   summary:same?'The two amounts are equal in satoshis.':'The selected output is '+gap.toString()+' sat '+(got<wanted?'below':'above')+' the requested amount.',
   sections:[{title:'Compared amounts',rows:[['Requested',wanted.toString()+' sat'],['Selected output',got.toString()+' sat'],['Output minus request',diff.toString()+' sat']]}],
   note:'Local arithmetic only. Verify the destination, selected output and confirmation count separately. No explorer lookup was made.'
 }:null);
 if(!repeatAnalysis&&!(wanted===BigInt(50000)&&got===BigInt(49999)))try{window.qaiCount?.('btc-compare')}catch{}
}
for(const input of entries){
 input.addEventListener('input',resetResult);
 input.addEventListener('keydown',e=>{if(e.key==='Enter'){e.preventDefault();compare()}});
 q(input.id+'-unit').addEventListener('change',()=>{resetResult();input.value='';input.focus()});
}
q('btc-compare').onclick=compare;
q('btc-erase').onclick=()=>{resetAll();expected.focus()};
q('btc-sample').onclick=()=>{resetAll();expected.value='0.0005';received.value='49999';compare()};
window.addEventListener('pagehide',resetAll);
window.addEventListener('pageshow',resetAll);
resetAll();widget.hidden=false;q('btc-jump').hidden=false;
})();
