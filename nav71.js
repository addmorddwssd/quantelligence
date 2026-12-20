'use strict';
(()=>{
 const menu=document.getElementById('menu');
 if(!menu)return;
 document.addEventListener('keydown',e=>{if(e.key==='Escape'&&menu.open){menu.open=false;menu.querySelector('summary').focus()}});
 document.addEventListener('click',e=>{
  if(!menu.contains(e.target)||e.target.closest('a'))menu.open=false;
  const privacy=document.querySelector('details#privacy');if(privacy&&e.target.closest('a[href="#privacy"]'))privacy.open=true;
 });
 document.addEventListener('focusin',e=>{if(!menu.contains(e.target))menu.open=false});
})();
