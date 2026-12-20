/* A self-contained example. No wallet, explorer, user input or check event. */
(() => {
 'use strict';
 const by=id=>document.getElementById(id);
 const block=850000,tipA=850005;
 let tipB=tipA-1;
 const action=by('advance84');
 action.addEventListener('click',()=>{
   tipB=tipB===tipA?tipA-1:tipA;
   const same=tipB===tipA;
   by('lab84').classList.toggle('joined84',same);
   by('count84').textContent=String(tipB-block+1)+' confirmations';
   by('tip84').textContent='Latest block '+tipB.toLocaleString('en-US');
   by('diff84').textContent=same?'Counts match':'1 block apart';
   by('notice84').textContent=same?'B now sees the same six blocks as A. The payment itself has not changed.':'B has yet to show the last block seen by A.';
   action.textContent=same?'Replay the delay':'Let B catch up';
 });
 action.hidden=false;
})();
