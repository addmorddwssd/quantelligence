/* An example may only populate a blank tool. Recheck at activation even for autofill. */
(() => {
 'use strict';
 const by=id=>document.getElementById(id);
 const options=[
   ['demo','tx','target','expected','agree'],
   ['sample','identifier','wire','expected'],
   ['btc-sample','btc-expected','btc-received'],
   ['open-demo','upload','match']
 ];
 const spec=options.find(([id])=>by(id));
 if(!spec)return;
 const [id,...ids]=spec, example=by(id),fields=ids.map(by);
 const file=id==='open-demo',clear=by(id==='btc-sample'?'btc-erase':'erase');
 const original=example.textContent;
 const description=id==='btc-sample'?'Reset to use the example':'Clear to use the example';
 let pending=false;
 const locked=()=>fields.some(f=>f&&(f.type==='checkbox'?f.checked:f.value.length>0))||
   (file&&(pending||!clear.hidden||!by('results').hidden))||(id==='demo'&&by('ask').disabled);
 const refresh=()=>{
   const busy=locked();
   example.disabled=busy;
   example.title=busy?description:'';
   example.setAttribute('aria-label',busy?description:original);
   if(by('len83')){
     const length=by('tx').value.trim().length;
     by('len83').textContent=length+' / 64';
     by('len83').toggleAttribute('data-excess',length>64);
   }
 };
 const after=()=>queueMicrotask(refresh);
 example.addEventListener('click',e=>{
   if(locked()){e.preventDefault();e.stopImmediatePropagation();refresh();return}
   after();
 },true);
 for(const field of fields){
   if(!field)continue;
   field.addEventListener('input',refresh);
   field.addEventListener('change',()=>{
     if(file&&field.type==='file'&&field.files.length)pending=true;
     after();
   },true);
 }
 if(file){
   const watch=new MutationObserver(()=>{
     if(!by('results').hidden||!by('error').hidden||!clear.hidden)pending=false;
     refresh();
   });
   for(const target of [by('results'),by('error'),clear])watch.observe(target,{attributes:true,attributeFilter:['hidden']});
 }
 if(id==='demo')new MutationObserver(refresh).observe(by('ask'),{attributes:true,attributeFilter:['disabled']});
 clear.addEventListener('click',()=>{pending=false;after()});
 document.addEventListener('click',after);
 document.addEventListener('change',after);
 window.addEventListener('pageshow',()=>{pending=false;after()});
 refresh();
})();
