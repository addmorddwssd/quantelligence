/* Only a short window is needed to locate a mismatch. All data stays in this page. */
(() => {
 'use strict';
 function node(parent,tag,text='',cls=''){
   const n=document.createElement(tag);
   if(cls)n.className=cls;
   if(text)n.textContent=text;
   parent.append(n);
   return n;
 }
 function samePreview(a,b){
   return a!==b && a.length>=14 && b.length>=14 &&
     a.slice(0,6)===b.slice(0,6) && a.slice(-4)===b.slice(-4);
 }
 function snippet(parent,a,b,label='',names=['Trusted','Other']){
   if(!parent||a===b)return;
   let i=0;
   while(a[i]===b[i])i++;
   const area=node(parent,'div','','inset83');
   if(label)node(area,'strong',(label?label+' · ':'')+'First difference at character '+(i+1),'title83');
   if((!label||label==='Recipient')&&samePreview(a,b)){
     const note=node(area,'div','','similar85');
     node(note,'strong','Same short view, different text');
     node(note,'code',a.slice(0,6)+'…'+a.slice(-4)).dir='ltr';
     node(note,'p','The first 6 and last 4 characters match. Check the full destination with the recipient before sending.');
   }
   const left=Math.max(i-5,0);
   [a,b].forEach((value,k)=>{
     const row=node(area,'div','','pair83');
     node(row,'span',names[k]);
     const code=node(row,'code');
     code.dir='ltr';
     code.append((left?'…':'')+value.slice(left,i));
     node(code,'mark',value[i]||'end');
     code.append(value.slice(i+1,i+6)+(i+6<value.length?'…':''));
   });
 }
 function render(box,fields,match,eth){
   if(!box)return;
   box.replaceChildren();
   const diff=match.differences;
   if(diff[2]){
     const area=node(box,'div','','inset83');
     node(area,'strong','Record B is '+(match.tiny?match.tiny+' ':'')+match.direction+' than A','title83');
     const parts=match.formatted.map(v=>v.split('.'));
     const precision=Math.max(...parts.map(p=>(p[1]||'').length));
     const values=parts.map(([int,f=''])=>int+(precision?'.'+f.padEnd(precision,'0'):''));
     let i=0;
     while(values[0][i]===values[1][i])i++;
     values.forEach((value,k)=>{
       const row=node(area,'div','','pair83 units83');
       node(row,'span',k?'B':'A');
       const code=node(row,'code');
       code.dir='ltr';
       code.append(value.slice(0,i));
       node(code,'mark',value.slice(i));
       code.append(eth?' ETH':' SOL');
     });
   }
   for(const i of [0,1]){
     if(!diff[i])continue;
     const v=j=>eth?fields[j].value.trim().toLowerCase():fields[j].value.trim();
     snippet(box,v(i),v(i+3),i?'Recipient':eth?'Hash':'Signature',['A','B']);
   }
   const actions=node(box,'div','','revise83');
   for(const index of [0,3]){
     const button=node(actions,'button',index?'Edit record B':'Edit record A','edit83');
     button.type='button';
     button.addEventListener('click',()=>{
       const f=fields[index+Math.max(0,diff.indexOf(true))];
       f.focus({preventScroll:true});
       f.scrollIntoView({block:'center'});
     });
   }
 }
 window.QAIDetails83=Object.freeze({snippet,render,samePreview});
})();
