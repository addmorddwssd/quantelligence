/* Progressive enhancement. Unmodified links still go to the full tool list. */
(() => {
 'use strict';
 const panel = document.getElementById('tools79');
 if (!panel || typeof panel.showModal !== 'function') return;
 const menu = document.querySelector('header details#menu');
 const close = panel.querySelector('button');
 const group = panel.querySelector('.filters79');
 const selectors = Array.from(group.querySelectorAll('button'));
 const rows = Array.from(panel.querySelectorAll('[data-modes]'));
 function view(which) {
   for (const btn of selectors) btn.setAttribute('aria-pressed',String(btn.dataset.view === which));
   for (const row of rows) row.hidden = !row.dataset.modes.split(' ').includes(which) && which !== 'all';
   panel.querySelector('.rows79').scrollTop = 0;
 }
 for (const btn of selectors) btn.addEventListener('click',()=>view(btn.dataset.view));
 const launchers = document.querySelectorAll('a[href="#tools"],a[href$="index.html#tools"]');
 for (const link of launchers) {
   link.setAttribute('aria-haspopup','dialog');
   link.setAttribute('aria-controls',panel.id);
   link.addEventListener('click',event=>{
     if (event.defaultPrevented || event.ctrlKey || event.shiftKey || event.altKey || event.metaKey || event.button!==0) return;
     if (menu?.open && menu.contains(link)) {
       menu.open=false;
       menu.querySelector('summary').focus({preventScroll:true});
     }
     view('all');
     panel.showModal();
     event.preventDefault();
     close.focus({preventScroll:true});
   });
 }
 close.addEventListener('click',()=>panel.close());
 panel.addEventListener('click',event=>{
   if (event.target.closest('a') && !event.ctrlKey && !event.metaKey && !event.shiftKey && !event.altKey) {
     panel.close();
   } else if (event.target===panel) {
     const r=panel.getBoundingClientRect();
     if (event.clientX<r.left || event.clientX>r.right || event.clientY<r.top || event.clientY>r.bottom) panel.close();
   }
 });
 window.addEventListener('pagehide',()=>{if(panel.open)panel.close()});
})();
