import {feedbackHandler} from './feedback-server.mjs';
import {bankHandler,dailyStatus,runDailySync,prepareOwnerImport} from './bank-server.mjs';
const BASE=Deno.env.get('SUPABASE_URL')!, SERVICE=Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!, OWNER='private-owner-v1',ORIGIN='https://myfinance-murex-eight.vercel.app';
const json=(data:unknown,status=200)=>new Response(JSON.stringify(data),{status,headers:{'Content-Type':'application/json; charset=utf-8','Cache-Control':'private, no-store','X-Content-Type-Options':'nosniff'}});
async function rpc(name:string,args:unknown={}){const r=await fetch(BASE+'/rest/v1/rpc/'+name,{method:'POST',headers:{apikey:SERVICE,Authorization:'Bearer '+SERVICE,'Content-Type':'application/json'},body:JSON.stringify(args)});if(!r.ok)throw new Error('Datenbankoperation fehlgeschlagen ('+r.status+').');return r.json();}
function stmt(sql:string,params:unknown[]=[]):any{return {sql,params,bind:(...p:unknown[])=>stmt(sql,p),all:async()=> (await rpc('mf_db',{ops:[{sql,params}]}))[0],run:async()=> (await rpc('mf_db',{ops:[{sql,params}]}))[0],first:async()=> (await rpc('mf_db',{ops:[{sql,params}]}))[0].results[0]||null};}
const db={prepare:stmt,batch:async(stmts:any[])=>rpc('mf_db',{ops:stmts.map(s=>({sql:s.sql,params:s.params}))})};
function equal(a:string|null,b:string|null){if(!a||!b||a.length!==64||b.length!==64)return false;let d=0;for(let i=0;i<64;i++)d|=a.charCodeAt(i)^b.charCodeAt(i);return d===0;}
function decodeJWT(token:string){try{return JSON.parse(new TextDecoder().decode(Uint8Array.from(atob(token.split('.')[1].replace(/-/g,'+').replace(/_/g,'/')),c=>c.charCodeAt(0))))}catch{return {}}}
async function verifiedUser(req:Request){let token=req.headers.get('authorization')||'';if(!token.startsWith('Bearer '))return null;const res=await fetch(BASE+'/auth/v1/user',{headers:{apikey:SERVICE,Authorization:token}});if(!res.ok)return null;const user=await res.json(),claims=decodeJWT(token.slice(7));return {...user,aal:claims.aal};}
const un64=(s:string)=>Uint8Array.from(atob(s),x=>x.charCodeAt(0));
Deno.serve(async req=>{try{
 const url=new URL(req.url),path=url.pathname.replace(/^\/functions\/v1\/myfinance\/?/,'').replace(/^\/myfinance\/?/,'');
 if(path==='health'&&req.method==='GET')return json({ok:true});
 if(path==='transfer'&&req.method==='POST'){
  const settings=await rpc('mf_settings');if(!settings||settings.migration_done||!equal(req.headers.get('x-myfinance-transfer'),settings.transfer_key))return json({error:'Transfer nicht autorisiert.'},403);
  const length=Number(req.headers.get('content-length')||0);if(length>15*1024*1024)return json({error:'Transfer zu groß.'},413);const raw=await req.text();if(raw.length>15*1024*1024)return json({error:'Transfer zu groß.'},413);
  const packet=JSON.parse(raw),key=await crypto.subtle.importKey('raw',Uint8Array.from(settings.transfer_key.match(/../g), (x:string)=>parseInt(x,16)),{name:'AES-GCM'},false,['decrypt']);
  const plain=await crypto.subtle.decrypt({name:'AES-GCM',iv:un64(packet.iv),additionalData:new TextEncoder().encode('MyFinance transfer v1')},key,un64(packet.data));const payload=JSON.parse(new TextDecoder().decode(plain));
  const prepared=await prepareOwnerImport({DB:db,MYFINANCE_BANK_SEAL_KEY:settings.seal_key},OWNER,payload);const summary=await rpc('mf_import',{payload:prepared});return json({ok:true,...summary});
 }
 if(path==='cron'&&req.method==='POST'){
  const settings=await rpc('mf_settings');if(!settings?.migration_done||!equal(req.headers.get('x-myfinance-cron'),settings.cron_token))return json({error:'Nicht autorisiert.'},403);
  const env={DB:db,MYFINANCE_BANK_SEAL_KEY:settings.seal_key};const body=await req.json();if(body?.action==='status')return json(await dailyStatus(env,OWNER));if(body?.action!=='run'||!settings.cron_enabled)return json({error:'Zeitplan nicht aktiviert.'},403);
  const hour=new Intl.DateTimeFormat('en-GB',{timeZone:'Europe/Berlin',hour:'2-digit',hourCycle:'h23'}).format(new Date());if(hour!=='07')return json({status:'outside_schedule'});return json(await runDailySync(env,OWNER));
 }
 if(!path.startsWith('bank/'))return json({error:'Unbekannter Endpunkt.'},404);
 const user=await verifiedUser(req);if(!user?.email_confirmed_at||user.aal!=='aal2')return json({error:'Bitte anmelden und Zwei-Faktor-Authentifizierung bestätigen.'},401);
 const settings=await rpc('mf_settings');if(!settings?.migration_done||String(user.email).toLowerCase()!==String(settings.owner_email).toLowerCase())return json({error:'Keine Berechtigung oder Umzug noch nicht abgeschlossen.'},403);
 if(/^bank\/feedback-(create|list|detail|resolve)$/.test(path))return feedbackHandler(req,path.slice(5),{DB:db,MYFINANCE_BANK_SEAL_KEY:settings.seal_key},OWNER,rpc);
 // The request identity header is synthesized only after validating the Auth JWT and verified owner email.
 const h=new Headers({'oai-authenticated-user-id':OWNER,'oai-authenticated-user-full-name':'','content-type':req.headers.get('content-type')||'application/json'});if(req.method==='POST')h.set('origin',ORIGIN);if(path==='bank/balance'){for(const k of ['ip-address','user-agent','accept','accept-language','accept-encoding','accept-charset','referer']){const v=req.headers.get('x-mf-psu-'+k);if(v&&v.length<=500)h.set('x-mf-psu-'+k,v)}}const full=ORIGIN+'/api/'+path+url.search;const input=new Request(full,{method:req.method,headers:h,...(req.method==='POST'?{body:await req.text()}: {})});return bankHandler(input,{DB:db,MYFINANCE_BANK_SEAL_KEY:settings.seal_key,BALANCE_CACHE:(p_action:string,p_user:string,p_account:string|null=null,p_sealed:string|null=null,p_now=0,p_retry=0)=>rpc('mf_balance_cache',{p_action,p_user,p_account,p_sealed,p_now,p_retry})});
}catch(e){return json({error:'Der Vorgang konnte nicht abgeschlossen werden. Bestehende Daten bleiben unverändert.'},500)}});
