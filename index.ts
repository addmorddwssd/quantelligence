// Public reads. Writes require both proof of work and an Ed25519 signature.
const response=(body:unknown,status=200)=>Response.json(body,{status,headers:{"Cache-Control":"no-store"}});
const bytes=(s:string)=>Uint8Array.from(s.match(/../g)!,x=>parseInt(x,16));
async function rpc(name:string,args:unknown){
  const token=Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
  const res=await fetch(Deno.env.get("SUPABASE_URL")+"/rest/v1/rpc/"+name,{
    method:"POST",headers:{apikey:token,Authorization:"Bearer "+token,"Content-Type":"application/json"},
    body:JSON.stringify(args),signal:AbortSignal.timeout(6000)
  });
  if(!res.ok)throw Error("database");
  return await res.json();
}
Deno.serve(async req=>{
 try{
  if(req.method==="GET"){
   const at=new URL(req.url).searchParams.get("start");
   if(at!==null&&(!/^\d{1,5}$/.test(at)||Number(at)>10000))return response({error:"start"},400);
   return response(await rpc("q95_view",{start_at:at===null?null:Number(at)}));
  }
  if(req.method!=="POST")return response({error:"method"},405);
  const size=Number(req.headers.get("content-length"));
  if(!Number.isInteger(size)||size<=0||size>1024)return response({error:"size"},413);
  let args;
  try {
   const {h,parent,who,n,signature}=await req.json();
   if(!Number.isInteger(h)||h<1||h>10000||[parent,who,n,signature].some((x,i)=>typeof x!=="string"||x.length!==[64,64,16,128][i]||!/^[a-f0-9]+$/.test(x)))throw Error();
   const msg=new TextEncoder().encode(["Q95-test-v1",h,parent,who,n].join("|"));
   const hash=new Uint8Array(await crypto.subtle.digest("SHA-256",msg));
   if(hash[0]||hash[1]||hash[2]>15)throw Error();
   const key=await crypto.subtle.importKey("raw",bytes(who),"Ed25519",false,["verify"]);
   if(!await crypto.subtle.verify("Ed25519",key,bytes(signature),msg))throw Error();
   args={h,parent,who,n,signature};
  }catch{return response({error:"invalid"},400)}
  return response({result:await rpc("q95_submit",args)});
 }catch{return response({error:"unavailable"},503)}
});
