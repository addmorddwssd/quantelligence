/* Native links remain usable without scripting. Search stays within this dialog. */
(() => {
 'use strict';
 const panel = document.getElementById('tools79');
 if (!panel || typeof panel.showModal !== 'function') return;
 const menu = document.querySelector('header details#menu');
 const close = panel.querySelector('.cap79 button');
 const buttons = [...panel.querySelectorAll('[data-view]')];
 const rows = [...panel.querySelectorAll('a[data-modes]')];
 const list = panel.querySelector('.rows79');
 const input = panel.querySelector('#find97');
 const status = panel.querySelector('#hits97');
 const empty = panel.querySelector('#empty97');
 const reset = panel.querySelector('#reset97');
 const clear = panel.querySelector('#clear97');
 const address = panel.querySelector('[data-tool="address"]');
 const demo = panel.querySelector('[data-tool="demo"]');
 const addressBase = address.getAttribute('href').split('#')[0];
 const demoBase = demo.getAttribute('href');
 const networks = {btc:'bitcoin',eth:'ethereum',sol:'solana'};
 const names = Object.keys(networks);
 const identify = word => names.find(key => word===key || word===networks[key]);
 const words = text => text.toLowerCase().match(/[a-z0-9]+/g) || [];
 const index = rows.map(a => {
   const modes = a.dataset.modes.split(' ');
   const text = [...a.querySelectorAll('b,small')].map(e=>e.textContent).join(' ');
   return {a, modes, terms:words([text,a.dataset.tags,...modes,...modes.map(k=>networks[k])].join(' '))};
 });
 let selected='all', prior='', visible=[];
 function context(){
   const mode = document.querySelector('[data-net80][aria-pressed="true"]')?.dataset.net80;
   const chain = document.getElementById('chain88')?.value;
   if(chain) return identify(prior.split('#address-')[1]) || identify(chain);
   return identify(mode) || identify(panel.dataset.network);
 }
 function refresh(){
   const text=input.value.trim();
   const query=words(text);
   const mentioned=names.filter(k=>query.some(w=>identify(w)===k));
   const chain=identify(selected) || (mentioned.length===1 ? mentioned[0] : context());
   const suffix=chain || 'check';
   address.setAttribute('href',addressBase+'#address-'+suffix);
   demo.setAttribute('href',demoBase+(chain?'?network='+networks[chain]:''));
   for(const b of buttons)b.setAttribute('aria-pressed',String(b.dataset.view===selected));
   visible=[];
   for(const {a,modes,terms} of index){
     const filtered=selected!=='all' && (!modes.includes(selected) || mentioned.some(k=>k!==selected));
     const matches=!text || (query.length>0 && query.every(q=>terms.some(term=>term.startsWith(q))));
     a.hidden=filtered || !matches;
     if(!a.hidden)visible.push(a);
   }
   status.textContent=visible.length+(visible.length===1?' tool':' tools');
   clear.hidden=!input.value;
   empty.hidden=visible.length!==0;
   list.scrollTop=0;
 }
 function view(which){
   selected=which;
   refresh();
 }
 function clearAll(){
   input.value='';
   view('all');
 }
 function open(){
   if(panel.open)return;
   prior=address.getAttribute('href');
   clearAll();
   panel.showModal();
   panel.scrollTop=0;
   // Avoid opening the virtual keyboard until a touch user requests it.
   (matchMedia('(pointer: fine)').matches ? input : close).focus({preventScroll:true});
 }
 for(const button of buttons)button.addEventListener('click',()=>view(button.dataset.view));
 input.addEventListener('input',refresh);
 clear.addEventListener('click',()=>{input.value='';refresh();input.focus()});
 reset.addEventListener('click',()=>{clearAll();input.focus()});
 input.addEventListener('keydown',e=>{
   if(e.isComposing || e.ctrlKey || e.metaKey || e.altKey || !visible.length)return;
   if(e.key==='ArrowDown' || e.key==='Enter'){
     e.preventDefault();
     if(e.key==='Enter' && visible.length===1)visible[0].click();
     else visible[0].focus();
   }
 });
 list.addEventListener('keydown',e=>{
   if(e.ctrlKey||e.altKey||e.metaKey||!['ArrowDown','ArrowUp'].includes(e.key))return;
   const i=visible.indexOf(e.target);
   if(i<0)return;
   e.preventDefault();
   const dest=i+(e.key==='ArrowDown'?1:-1);
   if(dest<0)input.focus();else visible[Math.min(visible.length-1,dest)].focus();
 });
 const launchers=document.querySelectorAll('a[href="#tools"],a[href$="index.html#tools"]');
 for(const link of launchers){
   if(link.matches('.skip,.skip67'))continue;
   link.setAttribute('aria-haspopup','dialog');
   link.setAttribute('aria-controls',panel.id);
   link.addEventListener('click',e=>{
     if(e.defaultPrevented || e.ctrlKey || e.shiftKey || e.altKey || e.metaKey || e.button!==0)return;
     if(menu?.open && menu.contains(link)){
       menu.open=false;
       menu.querySelector('summary').focus({preventScroll:true});
     }
     open();
     e.preventDefault();
   });
 }
 close.addEventListener('click',()=>panel.close());
 panel.addEventListener('click',e=>{
   if(e.target.closest('a') && !e.ctrlKey && !e.metaKey && !e.shiftKey && !e.altKey)panel.close();
   else if(e.target===panel){
     const b=panel.getBoundingClientRect();
     if(e.clientX<b.left || e.clientX>b.right || e.clientY<b.top || e.clientY>b.bottom)panel.close();
   }
 });
 panel.addEventListener('close',()=>{
   if(panel.open)return;
   input.value='';
   if(prior)address.setAttribute('href',prior);
   demo.setAttribute('href',demoBase);
 });
 window.addEventListener('pagehide',()=>{input.value='';if(panel.open)panel.close()});
})();
