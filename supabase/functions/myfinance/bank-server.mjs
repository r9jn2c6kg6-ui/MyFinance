import {accountSource,berlinDay,shiftDay,dailyRange,mergeBackgroundRows,recordBackgroundCoverage,newestAutoStatus,mergeCategoryRules,mergeProtectedCategory} from './bank-background.mjs';
const ORIGIN='https://myfinance-murex-eight.vercel.app';
const REDIRECT=ORIGIN+'/api/bank/callback';
const API='https://api.enablebanking.com';
const enc=new TextEncoder(),dec=new TextDecoder(), uuid=/^[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$/i;
const head={'Cache-Control':'private, no-store, max-age=0','Pragma':'no-cache','Referrer-Policy':'no-referrer','X-Content-Type-Options':'nosniff','Content-Type':'application/json; charset=utf-8'};
const out=(o,code=200)=>new Response(JSON.stringify(o),{status:code,headers:head});
function fail(message,status=400){const e=new Error(message);e.status=status;throw e;}
const text=(v,max=2048)=>typeof v==='string'?v.slice(0,max):'';
const norm=v=>text(v,128).replace(/\s/g,'').toUpperCase();
function b64(a){let s='';let b=new Uint8Array(a);for(let i=0;i<b.length;i+=16000)s+=String.fromCharCode(...b.subarray(i,i+16000));return btoa(s);}
const un64=s=>Uint8Array.from(atob(s),x=>x.charCodeAt(0));
const b64url=a=>b64(a).replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/g,'');
async function master(env){let key=env.MYFINANCE_BANK_SEAL_KEY;if(!/^[a-f0-9]{64}$/i.test(key||''))fail('Die serverseitige Verschlüsselung ist nicht konfiguriert.',503);return crypto.subtle.importKey('raw',Uint8Array.from(key.match(/../g),x=>parseInt(x,16)),{name:'AES-GCM'},false,['encrypt','decrypt']);}
export async function seal(env,user,scope,value){let iv=crypto.getRandomValues(new Uint8Array(12));let key=await master(env),data=await crypto.subtle.encrypt({name:'AES-GCM',iv,additionalData:enc.encode(user+'|'+scope)},key,enc.encode(JSON.stringify(value)));return b64(iv)+'.'+b64(data);}
export async function unseal(env,user,scope,sealed){try{let [iv,data]=sealed.split('.');let key=await master(env),plain=await crypto.subtle.decrypt({name:'AES-GCM',iv:un64(iv),additionalData:enc.encode(user+'|'+scope)},key,un64(data));return JSON.parse(dec.decode(plain));}catch{fail('Die gespeicherten Verbindungsdaten konnten nicht entschlüsselt werden.',503);}}
function derLen(n){if(n<128)return [n];let a=[];while(n){a.unshift(n&255);n>>>=8;}return [128+a.length,...a];}
function tlv(tag,data){return new Uint8Array([tag,...derLen(data.length),...data]);}
async function privateKey(pem){try{let m=pem.trim().match(/^-----BEGIN (RSA PRIVATE KEY|PRIVATE KEY)-----\s+([A-Za-z0-9+/=\r\n\s]+)-----END \1-----$/);if(!m)throw Error();let bytes=un64(m[2].replace(/\s/g,''));if(m[1]==='RSA PRIVATE KEY'){let algo=[0x30,0x0d,0x06,0x09,0x2a,0x86,0x48,0x86,0xf7,0x0d,0x01,0x01,0x01,0x05,0x00];bytes=tlv(0x30,new Uint8Array([2,1,0,...algo,...tlv(4,bytes)]));}let key=await crypto.subtle.importKey('pkcs8',bytes,{name:'RSASSA-PKCS1-v1_5',hash:'SHA-256'},false,['sign']);if(key.algorithm.modulusLength<2048)throw Error();return key;}catch{fail('Die Datei ist kein unterstützter RSA-Private-Key. Bitte die unveränderte PEM-Datei aus Enable Banking auswählen.');}}
async function jwt(c){const key=await privateKey(c.pem),now=Math.floor(Date.now()/1000),body=b64url(enc.encode(JSON.stringify({iss:'enablebanking.com',aud:'api.enablebanking.com',iat:now,exp:now+300}))),header=b64url(enc.encode(JSON.stringify({typ:'JWT',alg:'RS256',kid:c.appId}))),content=header+'.'+body;return content+'.'+b64url(await crypto.subtle.sign('RSASSA-PKCS1-v1_5',key,enc.encode(content)));}
async function provider(c,path,method='GET',body,psuHeaders={}){let res;try{res=await fetch(API+path,{method,headers:{'Authorization':'Bearer '+await jwt(c),'Accept':'application/json',...psuHeaders,...(body?{'Content-Type':'application/json'}:{})},...(body?{body:JSON.stringify(body)}:{}),redirect:'error',signal:AbortSignal.timeout(30000)});}catch(e){if(e.status)throw e;fail('Enable Banking ist momentan nicht erreichbar. Bitte später erneut versuchen.',502);}let result;try{result=await res.json();}catch{if(res.ok&&method==='DELETE')return {};if(res.ok)fail('Enable Banking lieferte eine unerwartete Antwort.',502);result={};}if(!res.ok){const providerCode=typeof result?.error==='string'&&/^[A-Z][A-Z0-9_]{2,64}$/.test(result.error)?result.error:'';const msg=({400:'Enable Banking hat die Anfrage abgelehnt. Prüfe App-Registrierung, Redirect-URL und Bankfreigabe.',401:'Die API-Anwendung oder der Schlüssel wurde nicht akzeptiert. Prüfe App-ID, PEM-Datei und Freischaltung.',403:'Keine Berechtigung. Aktiviere die Production-Anwendung und verknüpfe dieses eigene Konto zuerst im Enable-Banking-Control-Panel.',404:'Bank, Sitzung oder Konto ist nicht verfügbar.',408:'Zeitüberschreitung beim Bankabruf.',422:'Die Bank oder Enable Banking konnten die Anfrage nicht verarbeiten.',429:'Zu viele Anfragen. Bitte etwas warten.'})[res.status]||'Der Bankdienst meldet einen technischen Fehler.';const message=providerCode==='WRONG_TRANSACTIONS_PERIOD'?'Der gewünschte Buchungszeitraum ist für dieses Konto nicht verfügbar. Wähle z. B. die letzten 30 Tage.':providerCode==='WRONG_DATE_INTERVAL'?'Der angegebene Datumsbereich ist ungültig.':msg;if(path.includes('/transactions?'))console.warn('Bank transaction request rejected',{status:res.status,code:providerCode||'UNSPECIFIED'});const err=new Error(message);err.status=res.status>=500?502:res.status;err.code=providerCode;let after=res.headers.get('Retry-After');if(after){let seconds=Number(after);err.retryAfter=Number.isFinite(seconds)?Math.max(0,Math.ceil(seconds)):Math.max(0,Math.ceil((Date.parse(after)-Date.now())/1000))||0;}throw err;}return result;}
// Live preflight checks the actual registered redirect, not just locally saved configuration.
export function applicationConnectionStatus(application){
 return {active:application?.active===true,production:application?.environment==='PRODUCTION',ais:Array.isArray(application?.services)&&application.services.includes('AIS'),redirectRegistered:Array.isArray(application?.redirect_urls)&&application.redirect_urls.includes(REDIRECT),redirectUrl:REDIRECT};
}
// Enable Banking documents tilisy.enablebanking.com/ais/start as an AIS
// authorization endpoint. Trust only the precise official origins and HTTPS.
export function isTrustedBankAuthUrl(value){
 try{const u=new URL(value);return u.protocol==='https:'&&!u.username&&!u.password&&!u.port&&!u.hash&&(u.hostname==='auth.enablebanking.com'||(u.hostname==='tilisy.enablebanking.com'&&u.pathname==='/ais/start'))}catch{return false}
}
function requireConnectionReady(application){
 const check=applicationConnectionStatus(application);
 if(!check.active||!check.production||!check.ais)fail('Die Enable-Banking-Production-Anwendung ist nicht für Kontoinformationen aktiv.',403);
 if(!check.redirectRegistered){const e=new Error('Die neue MyFinance-Rücksprungadresse fehlt bei Enable Banking. Bitte die Redirect-URL im Control Panel ergänzen. Bestehende Konten nicht trennen.');e.status=409;e.code='REDIRECT_NOT_REGISTERED';throw e;}
 return check;
}
async function body(req){const ct=req.headers.get('content-type')||'';if(!ct.startsWith('application/json'))fail('JSON erwartet.',415);const len=Number(req.headers.get('content-length')||0);if(len>30000)fail('Anfrage zu groß.',413);let raw=await req.text();if(raw.length>30000)fail('Anfrage zu groß.',413);try{return JSON.parse(raw);}catch{fail('Ungültige Anfrage.');}}
async function config(env,user,required=true){let row=await env.DB.prepare('SELECT sealed FROM bank_config WHERE user_id = ?').bind(user).first();if(!row){if(required)fail('Bitte zuerst die Enable-Banking-Anwendung einrichten.',409);return null;}return unseal(env,user,'config',row.sealed);}
async function sessions(env,user){let {results}=await env.DB.prepare('SELECT id,sealed FROM bank_session WHERE user_id = ? ORDER BY updated_at DESC LIMIT 50').bind(user).all();return Promise.all(results.map(async r=>({id:r.id,...await unseal(env,user,'session:'+r.id,r.sealed)})));}
function accountList(ss){let seen=new Set(),a=[];for(let s of ss){for(let ac of s.accounts||[]){const stable=ac.stable;if(seen.has(stable))continue;seen.add(stable);a.push({...ac,connectionId:s.id,bank:s.bank,balanceAccess:s.balanceAccess===true,validUntil:s.validUntil,expired:!s.validUntil||Date.parse(s.validUntil)<=Date.now()});}}return a;}
async function digest(s){return b64url(await crypto.subtle.digest('SHA-256',enc.encode(s)));}
// Account preferences are stored with the encrypted archive, never inferred from bank or account name.
export function accountPolicies(value){
 const result={};for(const [id,p] of Object.entries(value||{})){if(!uuid.test(id)||!p||!['excluded','purged'].includes(p.mode))continue;result[id]={mode:p.mode,stable:text(p.stable,200),sources:[...new Set((Array.isArray(p.sources)?p.sources:[]).filter(x=>typeof x==='string'&&x.length<=400))].slice(0,100)};}return result;
}
function excludedAccount(policies,id){return !!policies[id]}
function accountPolicyMode(policies,id){return policies[id]?.mode||'active'}
export function partitionAccountData(state,previous,policies){
 // The previous encrypted hidden archive is authoritative; normal client saves cannot edit it.
 const tx=new Map();for(const t of state.tx)tx.set(t.id,t);for(const t of previous?.hiddenAccountTx||[])tx.set(t.id,t);
 const active=[],hidden=[];for(const t of tx.values()){const mode=accountPolicyMode(policies,t.accountId);if(mode==='active')active.push(t);else if(mode==='excluded')hidden.push(t);}
 const hiddenSources=new Set(Object.values(policies).flatMap(p=>p.sources)),activeSources=new Set(active.map(t=>t.source));
 const purgeSources=new Set(Object.values(policies).filter(p=>p.mode==='purged').flatMap(p=>p.sources));
 const coverage=new Map();for(const c of [...(previous?.hiddenAccountCoverage||[]),...state.coverage])coverage.set(JSON.stringify([c.source,c.from,c.to,!!c.partial]),c);
 const visibleCoverage=[],hiddenCoverage=[];for(const c of coverage.values()){if(!hiddenSources.has(c.source)||activeSources.has(c.source))visibleCoverage.push(c);else if(!purgeSources.has(c.source))hiddenCoverage.push(c);}
 state.tx=active;state.coverage=visibleCoverage;state.hiddenAccountTx=hidden;state.hiddenAccountCoverage=hiddenCoverage;state.accountPolicies=policies;return state;
}
function publicArchive(archive){
 if(!archive.snapshot)return archive;
 const {hiddenAccountTx,hiddenAccountCoverage,...state}=archive.snapshot.state;
 return {...archive,snapshot:{...archive.snapshot,state}};
}
function publicAccount(a,policies={}){return {mode:accountPolicyMode(policies,a.id),id:a.id,connectionId:a.connectionId,bank:a.bank,name:a.name,mask:a.mask,currency:a.currency,balanceAccess:a.balanceAccess===true,validUntil:a.validUntil,expired:a.expired};}
// Only available balance types, never a booked balance or a sum of transactions.
// Persist only successful bank-reported balances, encrypted separately from the transaction archive.
export function balancePsuHeaders(req){const h={};for(const [name,header] of [['ip-address','Psu-Ip-Address'],['user-agent','Psu-User-Agent'],['accept','Psu-Accept'],['accept-language','Psu-Accept-Language'],['accept-encoding','Psu-Accept-Encoding'],['accept-charset','Psu-Accept-Charset'],['referer','Psu-Referer']]){const value=req.headers.get('x-mf-psu-'+name);if(value&&value.length<=500&&!/[\x00-\x1f\x7f]/.test(value)&&(name!=='ip-address'||/^[0-9a-fA-F:.]{3,45}$/.test(value)))h[header]=value;}return h['Psu-Ip-Address']&&h['Psu-User-Agent']?h:{};}
export function balanceRetryAt(error,interactive,now=Date.now()){const seconds=Number(error?.retryAfter);return now+Math.max(Number.isFinite(seconds)&&seconds>0?Math.min(seconds,86400)*1000:0,interactive?15*60000:6*3600000);}
async function cachedBalances(env,user,accounts){const rows=await env.BALANCE_CACHE('list',user),result={};for(const a of accounts){const r=rows.find(x=>x.account_id===a.id);if(!r)continue;let lastGood=null;if(r.sealed){try{const v=await unseal(env,user,'balance:'+a.id,r.sealed);if(v.currency===a.currency&&Number.isFinite(v.amount)&&['ITAV','CLAV'].includes(v.type)&&Number.isFinite(v.fetchedAt))lastGood={...v,status:'ok'};}catch{console.warn('MyFinance balance cache decryption failed')}}const retryAt=Number(r.retry_at)||0;result[a.id]={status:a.expired?'expired':!a.balanceAccess?'consent_required':retryAt>Date.now()?'rate_limited':'cached',lastGood,retryAt,lastAttemptAt:Number(r.attempted_at)||0};}return result;}
async function readBalanceCache(env,user,accounts){try{return await cachedBalances(env,user,accounts)}catch{console.warn('MyFinance balance cache unavailable');return {}}}
async function clearBalanceCache(env,user,id){try{await env.BALANCE_CACHE('delete',user,id)}catch{console.warn('MyFinance balance cache cleanup failed')}}

export function selectAvailableBalance(result,currency){
 const list=Array.isArray(result?.balances)?result.balances:[];
 const candidates=list.filter(b=>['ITAV','CLAV'].includes(b?.balance_type)&&b.balance_amount?.currency===currency&&typeof b.balance_amount.amount==='string'&&/^-?\d+(?:\.\d+)?$/.test(b.balance_amount.amount)&&Number.isFinite(Number(b.balance_amount.amount)));
 const date=b=>Date.parse(b.last_change_date_time||b.reference_date||'')||0;
 candidates.sort((a,b)=>date(b)-date(a)||Number(b.balance_type==='ITAV')-Number(a.balance_type==='ITAV'));
 const b=candidates[0];if(!b)return null;
 return {amount:Number(b.balance_amount.amount),currency,type:b.balance_type,referenceDate:typeof b.reference_date==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(b.reference_date)?b.reference_date:null};
}
function bankList(result,country,psu){return (Array.isArray(result.aspsps)?result.aspsps:[]).filter(a=>a.country===country&&(!Array.isArray(a.psu_types)||a.psu_types.includes(psu))).map(a=>({name:text(a.name,180),country,maximum:Number(a.maximum_consent_validity)||3600,beta:!!a.beta})).filter(a=>a.name);}
function redirectHome(status){return new Response(null,{status:303,headers:{...head,Location:ORIGIN+'/?bank='+status}});}
async function callback(req,env,user){let url=new URL(req.url),state=url.searchParams.get('state'),code=url.searchParams.get('code');if(!state||!uuid.test(state))return redirectHome('invalid');let pending=await env.DB.prepare('DELETE FROM bank_pending WHERE state = ? AND user_id = ? AND expires_at > ? RETURNING bank, country, psu_type').bind(state,user,Date.now()).first();if(!pending)return redirectHome('invalid');if(url.searchParams.has('error')||!code||code.length>2000)return redirectHome('cancelled');try{let c=await config(env,user),r=await provider(c,'/sessions','POST',{code});if(!uuid.test(r.session_id||''))fail('Ungültige Sitzung.',502);let ss=await sessions(env,user),old=accountList(ss),policies=accountPolicies((await readArchive(env,user)).snapshot?.state?.accountPolicies),acc=[];for(let a of (Array.isArray(r.accounts)?r.accounts:[]).slice(0,30)){if(!uuid.test(a.uid||''))continue;let iban=norm(a.account_id?.iban),stable=await digest(pending.country+'|'+pending.bank+'|'+(iban||a.identification_hash||a.uid)),last=old.find(x=>x.stable===stable)||Object.entries(policies).map(([id,p])=>({id,...p})).find(x=>x.stable===stable);acc.push({id:last?.id||crypto.randomUUID(),uid:a.uid,iban,stable,name:text(a.name||a.product||a.details||'Konto',120),mask:iban?'•••• '+iban.slice(-4):'Keine IBAN',currency:text(a.currency||'EUR',8)});}if(!acc.length)fail('Keine Konten freigegeben.',400);let id=crypto.randomUUID(),record={sessionId:r.session_id,bank:pending.bank,country:pending.country,psuType:pending.psu_type,balanceAccess:r.access?.balances===true,validUntil:text(r.access?.valid_until,80),accounts:acc};if(!record.validUntil||!Number.isFinite(Date.parse(record.validUntil)))fail('Keine gültige Berechtigungsdauer.',502);let sealed=await seal(env,user,'session:'+id,record);await env.DB.prepare('INSERT INTO bank_session (user_id,id,sealed,updated_at) VALUES (?,?,?,?)').bind(user,id,sealed,Date.now()).run();return redirectHome('connected');}catch(e){return redirectHome(e.status===403?'not-authorized':'failed');}}
const personNorm=v=>text(v,250).toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/[^a-z0-9]/g,'');
const dateRE=/^\d{4}-\d{2}-\d{2}$/;
const ymd=d=>d.toISOString().slice(0,10);
function transaction(row,own,ac,ownerName=''){if(row.status!=='BOOK')return null;let date=text(row.booking_date||row.value_date||row.transaction_date,10),currency=row.transaction_amount?.currency;if(!dateRE.test(date)||!Number.isFinite(Date.parse(date))||currency!=='EUR')return null;let n=Number(row.transaction_amount?.amount);if(!Number.isFinite(n)||Math.abs(n)>1e10||!['CRDT','DBIT'].includes(row.credit_debit_indicator))return null;let outgoing=row.credit_debit_indicator==='DBIT',party=outgoing?row.creditor:row.debtor,other=outgoing?row.creditor_account:row.debtor_account,agent=outgoing?row.creditor_agent:row.debtor_agent,iban=norm(other?.iban);let purpose=(Array.isArray(row.remittance_information)?row.remittance_information.map(v=>text(v,250)).filter(Boolean).join(' '):'')||text(row.note||row.bank_transaction_code?.description,400);return {date,name:text(party?.name||row.bank_transaction_code?.description||'Unbekannter Empfänger',250),amount:Math.round(Math.abs(n)*(outgoing?-1:1)*100)/100,purpose:text(purpose,1200),iban,bic:text(agent?.bic_fi,30),reference:text(row.entry_reference||row.transaction_id,180),ownParty:!!ownerName&&ownerName===personNorm(party?.name),accountId:ac.id,source:ac.bank+' · '+ac.name+' '+ac.mask,ownTransfer:!!iban&&iban!==ac.iban&&own.has(iban),ownAccountId:iban&&iban!==ac.iban?own.get(iban)||'':''};}
// Report counts only; unbooked or incomplete rows are never included in the financial archive.
export function collectBookedRows(rows,own,ac,from,to,ownerName=''){
 if(!Array.isArray(rows))fail('Enable Banking lieferte keine gültige Umsatzliste. Abruf nicht als erfolgreich gewertet.',502);
 const tx=[],skippedReasons={pending:0,otherStatus:0,currency:0,invalid:0,outside:0};
 for(const row of rows){
  if(!row||typeof row!=='object'){skippedReasons.invalid++;continue}
  if(row.status==='PDNG'||row.status==='HOLD'||row.status==='SCHD'){skippedReasons.pending++;continue}
  if(row.status!=='BOOK'){skippedReasons.otherStatus++;continue}
  if(row.transaction_amount?.currency&&row.transaction_amount.currency!=='EUR'){skippedReasons.currency++;continue}
  const parsed=transaction(row,own,ac,ownerName);
  if(!parsed){skippedReasons.invalid++;continue}
  if(parsed.date<from||parsed.date>to){skippedReasons.outside++;continue}
  tx.push(parsed);
 }
 return {tx,received:rows.length,skipped:rows.length-tx.length,skippedReasons};
}
// The archive is bound to the authenticated Site user, and encrypted using the existing server secret.
// A revision token and atomic D1 batch prevent concurrent or interrupted writes from deleting history.
const ARCHIVE_MAX=10*1024*1024,ARCHIVE_PART=220000;
async function archiveBody(req){
 if(!(req.headers.get('content-type')||'').startsWith('application/json'))fail('JSON erwartet.',415);
 if(Number(req.headers.get('content-length')||0)>ARCHIVE_MAX)fail('Archiv ist zu groß. Bitte exportiere eine Sicherung.',413);
 const raw=await req.text();if(raw.length>ARCHIVE_MAX)fail('Archiv ist zu groß. Bitte exportiere eine Sicherung.',413);
 try{return JSON.parse(raw)}catch{fail('Ungültige Archivanfrage.')}
}
function validateArchive(v){
 const d=v?.state;
 if(v?.version!==1||!d||!Array.isArray(d.tx)||d.tx.length>100000||!d.records||typeof d.records!=='object'||Array.isArray(d.records)||!Array.isArray(d.coverage)||!Array.isArray(d.customCategories)||d.customCategories.length>200)fail('Ungültiger Archivbestand.');
 const ids=new Set();
 for(const t of d.tx){if(!t||!uuid.test(t.id||'')||ids.has(t.id)||!dateRE.test(t.date||'')||!Number.isFinite(t.amount)||typeof t.name!=='string'||typeof t.category!=='string'||t.category.length>100||typeof t.purpose!=='string')fail('Ungültige Buchung im Archiv.');ids.add(t.id)}
 return v;
}
async function archiveHead(env,user){
 await env.DB.prepare('INSERT OR IGNORE INTO finance_archive_head (user_id,revision,updated_at,part_count) VALUES (?,?,?,0)').bind(user,crypto.randomUUID(),0).run();
}
async function readArchive(env,user){
 await archiveHead(env,user);
 const [h,p]=await env.DB.batch([
  env.DB.prepare('SELECT revision,updated_at,part_count FROM finance_archive_head WHERE user_id=?').bind(user),
  env.DB.prepare('SELECT part,sealed FROM finance_archive_part WHERE user_id=? AND revision=(SELECT revision FROM finance_archive_head WHERE user_id=?) ORDER BY part').bind(user,user)
 ]);
 const head=h.results?.[0],parts=p.results||[];
 if(!head||parts.length!==head.part_count||parts.some((x,i)=>x.part!==i))fail('Das Archiv konnte nicht vollständig geladen werden. Bestehende Daten bleiben unverändert.',503);
 let snapshot=null;
 if(parts.length){const chunks=await Promise.all(parts.map(x=>unseal(env,user,'archive:'+head.revision+':'+x.part,x.sealed)));try{snapshot=validateArchive(JSON.parse(chunks.join('')))}catch{fail('Das Archiv konnte nicht gelesen werden. Es wird nicht überschrieben.',503)}}
 return {revision:head.revision,updatedAt:head.updated_at,snapshot};
}
// Preserve the newest cockpit choice even when an older device or background task saves the archive.
function normalizeReportLayout(value){
 const valid=value&&Array.isArray(value.views)&&Number.isSafeInteger(value.updatedAt)&&value.updatedAt>=0;
 if(!valid)return {views:[{id:'overview',title:'Einnahmen & Ausgaben',group:'month',type:'bar',series:[{metric:'in',category:'all',sub:'all',source:'all'},{metric:'out',category:'all',sub:'all',source:'all'}]}],updatedAt:0};
 const str=(v,max,fallback)=>typeof v==='string'&&v.trim()&&v.length<=max&&!/[\x00-\x1f\x7f]/.test(v)?v:fallback,seen=new Set(),views=[];
 for(const raw of value.views.slice(0,6)){if(!raw||typeof raw!=='object')continue;const id=str(raw.id,80,'');if(!id||seen.has(id))continue;const group=['month','category','subcategory','account','total'].includes(raw.group)?raw.group:'month';const type=raw.type==='table'?'table':raw.type==='line'&&group==='month'?'line':'bar';
 const series=(Array.isArray(raw.series)?raw.series:[]).slice(0,3).filter(s=>s&&['in','out','net'].includes(s.metric)).map(s=>({metric:s.metric,category:str(s.category,100,'all'),sub:str(s.sub,250,'all'),source:str(s.source,300,'all')}));
 if(!series.length)continue;seen.add(id);views.push({id,title:str(raw.title,80,'Meine Auswertung'),group,type,series})}
 return {views,updatedAt:value.updatedAt};
}
function newestReportLayout(a,b){const x=normalizeReportLayout(a),y=normalizeReportLayout(b);return y.updatedAt>x.updatedAt?y:x}

export {normalizeReportLayout,newestReportLayout};
const DASHBOARD_KEYS=['availableBalance','income','expenses','surplus','reports','cashflow','categories','analysis','recent','obligations','contractCosts','deadlines','contractOpen','bankStatus','dailySync','archive','transfers'];
function validDashboardPreference(v){
 if(!v||!Array.isArray(v.hidden)||!Number.isSafeInteger(v.updatedAt)||v.updatedAt<0)return null;
 return {hidden:DASHBOARD_KEYS.filter(id=>v.hidden.includes(id)),updatedAt:v.updatedAt,...(v.layoutVersion===2?{layoutVersion:2}:{})};
}
export function mergeDashboardPreference(oldValue,newValue){
 const old=validDashboardPreference(oldValue),next=validDashboardPreference(newValue);
 return next&&(!old||next.updatedAt>old.updatedAt)?next:old;
}
// Keep the newest completed manual retrieval when another device saves an older snapshot.
export function mergeManualSyncStatus(oldBank={},nextBank={}){
 const b={...nextBank};
 if(Number(oldBank?.lastSyncAt||0)>Number(nextBank?.lastSyncAt||0)){
  for(const field of ['lastSyncAt','lastSync','lastRange','lastMode','syncMessage','syncLog','failed','shortened','failedIds','cooldowns'])b[field]=oldBank[field];
 }
 return b;
}
async function saveArchive(env,user,expected,snapshot,clear=false,policyOverride=null){
 const current=await readArchive(env,user);
 if(expected!==current.revision)fail('Das Archiv wurde in einem anderen Fenster geändert. Bitte neu laden.',409);
 if(!clear){
  validateArchive(snapshot);
  // Never discard older transactions even if a stale browser sends a shorter snapshot.
  if(current.snapshot){
   const old=current.snapshot.state,newState=snapshot.state,byId=new Set(newState.tx.map(t=>t.id)),oldById=new Map(old.tx.map(t=>[t.id,t]));
   newState.tx=newState.tx.map(t=>mergeProtectedCategory(oldById.get(t.id),t));
   newState.tx=[...newState.tx,...old.tx.filter(t=>!byId.has(t.id))];
   const categories=new Map(old.customCategories.map(c=>[c.name,c]));for(const c of newState.customCategories)categories.set(c.name,c);
   newState.customCategories=[...categories.values()];const subs=new Map();for(const c of [...(Array.isArray(old.subCategories)?old.subCategories:[]),...(Array.isArray(newState.subCategories)?newState.subCategories:[])])if(c&&typeof c.parent==='string'&&typeof c.name==='string')subs.set(JSON.stringify([c.parent,c.name.toLocaleLowerCase('de-DE')]),c);newState.subCategories=[...subs.values()];const records={...old.records};for(const [k,v] of Object.entries(newState.records)){if(!records[k]||Number(v?.updatedAt||0)>=Number(records[k]?.updatedAt||0))records[k]={...records[k],...v}}newState.records=records;
   const coverage=new Map();for(const c of [...old.coverage,...newState.coverage])coverage.set(JSON.stringify([c.source,c.from,c.to,!!c.partial]),c);newState.coverage=[...coverage.values()];
  }
  const policies=policyOverride===null?accountPolicies(current.snapshot?.state?.accountPolicies):accountPolicies(policyOverride);
  partitionAccountData(snapshot.state,current.snapshot?.state,policies);
  snapshot.state.categoryRules=mergeCategoryRules(current.snapshot?.state?.categoryRules,snapshot.state.categoryRules);
  const layout=mergeDashboardPreference(current.snapshot?.state?.dashboardLayout,snapshot.state.dashboardLayout);
  if(layout)snapshot.state.dashboardLayout=layout;else delete snapshot.state.dashboardLayout;
  snapshot.state.reportLayout=newestReportLayout(current.snapshot?.state?.reportLayout,snapshot.state.reportLayout);
  snapshot.bank={...mergeManualSyncStatus(current.snapshot?.bank,snapshot.bank),autoSync:newestAutoStatus(current.snapshot?.bank?.autoSync,snapshot.bank?.autoSync)};
  validateArchive(snapshot);
 }
 // A reset clears all booking data, but the explicit exclusion must survive it.
 if(clear&&Object.keys(accountPolicies(current.snapshot?.state?.accountPolicies)).length){snapshot=freshArchive();snapshot.state.accountPolicies=accountPolicies(current.snapshot.state.accountPolicies);}
 const raw=clear&&!snapshot?'':JSON.stringify(snapshot);
 if(raw.length>ARCHIVE_MAX)fail('Archivgröße erreicht. Datenbestand wurde nicht überschrieben.',413);
 const revision=crypto.randomUUID(),now=Date.now(),chunks=[];
 for(let i=0;i<raw.length;i+=ARCHIVE_PART)chunks.push(raw.slice(i,i+ARCHIVE_PART));
 const encrypted=await Promise.all(chunks.map((x,i)=>seal(env,user,'archive:'+revision+':'+i,x)));
 const statements=[env.DB.prepare('UPDATE finance_archive_head SET revision=?,updated_at=?,part_count=? WHERE user_id=? AND revision=?').bind(revision,now,chunks.length,user,expected)];
 for(let i=0;i<encrypted.length;i++)statements.push(env.DB.prepare('INSERT INTO finance_archive_part (user_id,revision,part,sealed) SELECT ?,?,?,? WHERE EXISTS (SELECT 1 FROM finance_archive_head WHERE user_id=? AND revision=?)').bind(user,revision,i,encrypted[i],user,revision));
 statements.push(env.DB.prepare('DELETE FROM finance_archive_part WHERE user_id=? AND revision<>? AND EXISTS (SELECT 1 FROM finance_archive_head WHERE user_id=? AND revision=?)').bind(user,revision,user,revision));
 const result=await env.DB.batch(statements);
 if(!result[0]?.meta?.changes)fail('Das Archiv wurde in einem anderen Fenster geändert. Bitte neu laden.',409);
 return {revision,updatedAt:now,count:clear?0:snapshot.state.tx.length};
}

export async function bankHandler(req,env){try{
 const url=new URL(req.url),path=url.pathname.replace(/^\/api\/bank\/?/,''),user=req.headers.get('oai-authenticated-user-id');if(!user)return out({error:'Bitte melde dich bei MyFinance an.'},401);if(!env.DB)return out({error:'Die Bankdatenbank ist noch nicht verfügbar.'},503);
 if(req.method==='POST'&&(req.headers.get('origin')!==ORIGIN&&req.headers.get('origin')!==url.origin))return out({error:'Anfrage stammt nicht von dieser App.'},403);
 if(path==='archive'&&req.method==='GET')return out(publicArchive(await readArchive(env,user)));
 if(path==='archive-save'&&req.method==='POST'){let b=await archiveBody(req);return out(await saveArchive(env,user,b.revision,b.snapshot));}
 if(path==='archive-clear'&&req.method==='POST'){let b=await body(req);return out(await saveArchive(env,user,b.revision,null,true));}
 if(path==='callback'&&req.method==='GET')return callback(req,env,user);
 if(path==='status'&&req.method==='GET'){let c=await config(env,user,false),ss=c?await sessions(env,user):[],policies=accountPolicies((await readArchive(env,user)).snapshot?.state?.accountPolicies);const accounts=accountList(ss),balances=await readBalanceCache(env,user,accounts.filter(a=>!excludedAccount(policies,a.id)));return out({configured:!!c,appId:c?.appId||'',redirectUrl:REDIRECT,accounts:accounts.map(a=>publicAccount(a,policies)),balances,connections:ss.map(s=>({id:s.id,bank:s.bank,validUntil:s.validUntil,accountCount:s.accounts.length,expired:Date.parse(s.validUntil)<=Date.now()}))});}
 if(path==='account-policy'&&req.method==='POST'){
  const b=await body(req),ac=accountList(await sessions(env,user)).find(a=>a.id===b.accountId);
  if(!ac)fail('Dieses Unterkonto ist nicht verbunden.',404);
  if(!['active','excluded','purged'].includes(b.mode))fail('Ungültige Kontoeinstellung.');
  if(b.mode==='purged'&&b.confirm!==true)fail('Bitte die Löschung ausdrücklich bestätigen.');
  for(let attempt=0;attempt<4;attempt++){
   const ar=await readArchive(env,user),snap=ar.snapshot||freshArchive(),policies=accountPolicies(snap.state.accountPolicies),prior=policies[ac.id];
   // A purged account remains excluded; existing device caches cannot re-add deleted transactions.
   if(prior?.mode==='purged'&&b.mode!=='purged')fail('Dieses Konto wurde mit seinen Umsätzen dauerhaft aus MyFinance entfernt.',409);
   if(b.mode==='active')delete policies[ac.id];
   else policies[ac.id]={mode:b.mode,stable:ac.stable,sources:[...new Set([accountSource(ac),...(prior?.sources||[]),...snap.state.tx.filter(t=>t.accountId===ac.id).map(t=>t.source),...(snap.state.hiddenAccountTx||[]).filter(t=>t.accountId===ac.id).map(t=>t.source)].filter(Boolean))]};
   try{await saveArchive(env,user,ar.revision,snap,false,policies);if(b.mode!=='active')await clearBalanceCache(env,user,ac.id);return out({ok:true,mode:b.mode})}catch(e){if(e.status!==409||attempt===3)throw e;}
  }
 }
 if(path==='setup'&&req.method==='POST'){let b=await body(req),appId=text(b.appId,60),pem=text(b.pem,20000);if(!uuid.test(appId)||!pem)fail('Gültige Application-ID und die zugehörige PEM-Datei werden benötigt.');if((await sessions(env,user)).length)fail('Trenne zuerst die vorhandenen Bankverbindungen, bevor du den API-Schlüssel änderst.',409);let c={appId,pem};await privateKey(pem);let application=await provider(c,'/application');if(application.environment!=='PRODUCTION')fail('Bitte registriere eine Production-Anwendung. Sandbox liefert ausschließlich Testdaten.');if(!application.active)fail('Aktiviere die Anwendung zuerst über „Activate by linking accounts“ bei Enable Banking.',403);if(!Array.isArray(application.redirect_urls)||!application.redirect_urls.includes(REDIRECT))fail('Die MyFinance-Redirect-URL ist noch nicht bei Enable Banking hinterlegt.');if(!Array.isArray(application.services)||!application.services.includes('AIS'))fail('Die Anwendung verfügt nicht über Kontoinformationszugriff (AIS).',403);let sealed=await seal(env,user,'config',c);await env.DB.prepare('INSERT INTO bank_config (user_id,sealed,updated_at) VALUES (?,?,?) ON CONFLICT(user_id) DO UPDATE SET sealed=excluded.sealed,updated_at=excluded.updated_at').bind(user,sealed,Date.now()).run();return out({ok:true});}
 if(path==='reset'&&req.method==='POST'){let ss=await sessions(env,user);if(ss.length)fail('Bitte zuerst die vorhandenen Bankverbindungen trennen.',409);await env.DB.batch([env.DB.prepare('DELETE FROM bank_config WHERE user_id=?').bind(user),env.DB.prepare('DELETE FROM bank_pending WHERE user_id=?').bind(user)]);return out({ok:true});}
 if(path==='connection-check'&&req.method==='GET'){let c=await config(env,user);return out(applicationConnectionStatus(await provider(c,'/application')));}
 if(path==='banks'&&req.method==='GET'){let c=await config(env,user),country=(url.searchParams.get('country')||'DE').toUpperCase(),psu=url.searchParams.get('psuType')||'personal';if(!/^[A-Z]{2}$/.test(country)||!['personal','business'].includes(psu))fail('Land bzw. Kontotyp ungültig.');let r=await provider(c,'/aspsps?country='+country+'&psu_type='+psu+'&service=AIS');return out({banks:bankList(r,country,psu)});}
 if(path==='start'&&req.method==='POST'){let b=await body(req),c=await config(env,user);if((await sessions(env,user)).length>=50)fail('Bitte trenne alte Bankverbindungen, bevor du weitere hinzufügst.');let country=text(b.country,2).toUpperCase(),psu=text(b.psuType,12),name=text(b.name,180);if(!/^[A-Z]{2}$/.test(country)||!['personal','business'].includes(psu)||!name)fail('Wähle eine Bank aus.');requireConnectionReady(await provider(c,'/application'));let list=bankList(await provider(c,'/aspsps?country='+country+'&psu_type='+psu+'&service=AIS'),country,psu),chosen=list.find(x=>x.name===name);if(!chosen)fail('Die ausgewählte Bank wird für diesen Kontotyp nicht angeboten.',404);let max=Math.max(60,Math.min(chosen.maximum-10,180*86400)),state=crypto.randomUUID(),valid=new Date(Date.now()+max*1000).toISOString();await env.DB.prepare('DELETE FROM bank_pending WHERE user_id=? AND expires_at <= ?').bind(user,Date.now()).run();await env.DB.prepare('INSERT INTO bank_pending (state,user_id,bank,country,psu_type,expires_at) VALUES (?,?,?,?,?,?)').bind(state,user,name,country,psu,Date.now()+30*60000).run();let response=await provider(c,'/auth','POST',{access:{valid_until:valid,balances:true,transactions:true,transactions_extended_history:true},aspsp:{name,country},state,redirect_url:REDIRECT,psu_type:psu,language:'de'});let auth;try{auth=new URL(response.url);}catch{fail('Keine gültige Autorisierungsseite erhalten.',502);}if(!isTrustedBankAuthUrl(auth.href))fail('Unerwartete Autorisierungsadresse. Vorgang abgebrochen.',502);return out({url:auth.href});}
 if(path==='balance'&&req.method==='POST'){
  const b=await body(req),c=await config(env,user),ac=accountList(await sessions(env,user)).find(a=>a.id===b.accountId);
  if(!ac)fail('Dieses Konto ist nicht verbunden.',404);
  if(excludedAccount(accountPolicies((await readArchive(env,user)).snapshot?.state?.accountPolicies),ac.id))return out({status:'excluded'});
  const prior=(await readBalanceCache(env,user,[ac]))[ac.id]||{status:'cached',lastGood:null,retryAt:0,lastAttemptAt:0},now=Date.now();
  if(ac.expired)return out({...prior,status:'expired'});
  if(!ac.balanceAccess)return out({...prior,status:'consent_required'});
  if(prior.retryAt>now)return out({...prior,status:'rate_limited'});
  const claim=await env.BALANCE_CACHE('claim',user,ac.id,null,now);if(!claim?.claimed)return out({...prior,status:'cached'});
  const headers=balancePsuHeaders(req);try{
   const data=await provider(c,'/accounts/'+encodeURIComponent(ac.uid)+'/balances','GET',undefined,headers),balance=selectAvailableBalance(data,ac.currency);
   if(!balance)return out({...prior,status:'unavailable'});
   const value={status:'ok',...balance,fetchedAt:Date.now()};
   try{await env.BALANCE_CACHE('save',user,ac.id,await seal(env,user,'balance:'+ac.id,value),value.fetchedAt)}catch{console.warn('MyFinance balance cache save failed')}
   return out(value);
  }catch(e){const status=e.status===429?'rate_limited':e.status===403?'consent_required':e.status===401||e.status===404?'connection_error':e.code==='PSU_HEADER_NOT_PROVIDED'?'headers_required':'error';let retryAt=0;
   if(status==='rate_limited'){retryAt=balanceRetryAt(e,Object.keys(headers).length>0);await env.BALANCE_CACHE('rate',user,ac.id,null,0,retryAt)}
   console.warn('Bank balance request rejected',{status:e.status||502,code:e.code||'UNSPECIFIED'});return out({...prior,status,retryAt});
  }
 }
 if(path==='transactions'&&req.method==='POST'){let b=await body(req),c=await config(env,user),ss=await sessions(env,user),aa=accountList(ss),ac=aa.find(a=>a.id===b.accountId);if(!ac)fail('Dieses Konto ist nicht verbunden.',404);if(excludedAccount(accountPolicies((await readArchive(env,user)).snapshot?.state?.accountPolicies),ac.id))fail('Dieses Unterkonto ist in MyFinance ausgeschlossen.',409);if(ac.expired)fail('Die Bankfreigabe ist abgelaufen. Bitte erneut verbinden.',409);let from=text(b.from,10),to=text(b.to,10),today=berlinDay();if(!dateRE.test(from)||!dateRE.test(to)||!Number.isFinite(Date.parse(from))||!Number.isFinite(Date.parse(to))||to>today||from>to||Date.parse(to)-Date.parse(from)>367*864e5)fail('Wähle einen Zeitraum von maximal zwölf Monaten bis heute.');let query=new URLSearchParams({date_from:from,date_to:to,transaction_status:'BOOK'});if(b.cursor){if(typeof b.cursor!=='string'||b.cursor.length>16000)fail('Ungültige Fortsetzungskennung.');let cursor=await unseal(env,user,'cursor:'+ac.id,b.cursor);if(cursor.from!==from||cursor.to!==to||cursor.exp<Date.now())fail('Abruf abgelaufen. Bitte neu starten.');query.set('continuation_key',cursor.key);}
 let psuHeaders={};let ip=req.headers.get('cf-connecting-ip'),ua=req.headers.get('user-agent');if(ip&&/^[0-9a-fA-F:.]{3,45}$/.test(ip))psuHeaders['Psu-Ip-Address']=ip;if(ua&&ua.length<=500)psuHeaders['Psu-User-Agent']=ua;let response=await provider(c,'/accounts/'+encodeURIComponent(ac.uid)+'/transactions?'+query.toString(),'GET',undefined,psuHeaders),own=new Map(aa.filter(a=>a.iban).map(a=>[a.iban,a.id])),result=collectBookedRows(response.transactions,own,ac,from,to,personNorm(req.headers.get('oai-authenticated-user-full-name')));let cursor=response.continuation_key?await seal(env,user,'cursor:'+ac.id,{key:text(response.continuation_key,12000),from,to,exp:Date.now()+30*60000}):null;return out({...result,cursor,receivedAt:Date.now(),from,to});}
 if(path==='disconnect'&&req.method==='POST'){let b=await body(req),c=await config(env,user),ss=await sessions(env,user),s=ss.find(s=>s.id===b.id);if(!s)fail('Bankverbindung nicht gefunden.',404);try{await provider(c,'/sessions/'+encodeURIComponent(s.sessionId),'DELETE');}catch(e){if(e.status!==404)throw e;}await env.DB.prepare('DELETE FROM bank_session WHERE user_id=? AND id=?').bind(user,s.id).run();for(const a of s.accounts||[])await clearBalanceCache(env,user,a.id);return out({ok:true});}
 return out({error:'Unbekannter Endpunkt.'},404);
 }catch(e){return out({error:e.status?e.message:'Die Anfrage konnte nicht verarbeitet werden. Bitte erneut versuchen.',...(e.code?{code:e.code}:{}),...(e.retryAfter?{retryAfter:e.retryAfter}:{})},e.status||500);}}

// Background job performs only AIS reads, with no PSU headers (no impersonation of an online user).
// Scope is always the authenticated Site caller; no user or account IDs accepted from callers.
async function dailyStatus(env,user){const c=await config(env,user,false),a=c?accountList(await sessions(env,user)):[],archive=await readArchive(env,user);const info=archive.snapshot?.bank?.autoSync;return {configured:!!c,activeAccounts:a.filter(x=>!x.expired&&!excludedAccount(accountPolicies(archive.snapshot?.state?.accountPolicies),x.id)).length,expiredAccounts:a.filter(x=>x.expired&&!excludedAccount(accountPolicies(archive.snapshot?.state?.accountPolicies),x.id)).length,archivePresent:!!archive.snapshot,...(info?{lastRun:{day:info.day,status:info.status,added:info.added||0,changed:info.changed||0,successful:info.successful||0,failed:info.failed||0,expired:info.expired||0,finishedAt:info.finishedAt||0}}:{})};}
const freshArchive=()=>({version:1,state:{tx:[],records:{},customCategories:[],subCategories:[],coverage:[],range:null,lastGoodRange:null,importName:'Bankabruf & manuelle Importe',person:'',mail:'device',budget:''},bank:{}});
async function runDailySync(env,user){
 const c=await config(env,user),allAccounts=accountList(await sessions(env,user)),day=berlinDay(),initial=await readArchive(env,user),initialState=initial.snapshot||freshArchive(),accounts=allAccounts.filter(a=>!excludedAccount(accountPolicies(initialState.state.accountPolicies),a.id));
 const old=initialState.bank?.autoSync;if(old?.day===day)return {...(await dailyStatus(env,user)).lastRun,status:'already_attempted',day};
 const job={runId:crypto.randomUUID(),day,status:'running',startedAt:Date.now(),updatedAt:Date.now(),finishedAt:0,added:0,changed:0,successful:0,failed:0,expired:accounts.filter(a=>a.expired).length,details:[]};initialState.bank={...(initialState.bank||{}),autoSync:job};
 // The first atomic archive update reserves the once-per-day run. Conflict: no provider calls made.
 try{await saveArchive(env,user,initial.revision,initialState)}catch(e){if(e.status===409)return {status:'archive_busy',day};throw e}
 const own=new Map(allAccounts.filter(a=>a.iban).map(a=>[a.iban,a.id])),active=accounts.filter(a=>!a.expired),throttled=new Set();
 // Persist each account in its own archive CAS transaction. If a browser changes the archive concurrently,
 // rebase on the most recent snapshot; never replace user categories, vaults, or contracts.
 async function persist(account,result){for(let attempt=0;attempt<4;attempt++){
  const a=await readArchive(env,user);if(!a.snapshot||a.snapshot.bank?.autoSync?.runId!==job.runId)fail('Automatischer Abruf wurde abgebrochen, da das Archiv verändert oder gelöscht wurde.',409);
  const snap=a.snapshot,next={...job,details:[...job.details],updatedAt:Date.now()};
  if(account&&result&&excludedAccount(accountPolicies(snap.state.accountPolicies),account.id))return; if(account&&result){const n=mergeBackgroundRows(snap.state,result.rows);next.added+=n.added;next.changed+=n.changed;if(result.complete)next.successful++;else next.failed++;recordBackgroundCoverage(snap.state,account,result.from,day,result.rows,!result.complete);next.details.push({accountId:account.id,source:accountSource(account),status:result.complete?'ok':result.error||'unvollständig',from:result.from,to:day,added:n.added,checked:result.rows.length,received:result.received??result.rows.length,skipped:result.skipped||0,skippedReasons:result.skippedReasons||{},receivedAt:result.receivedAt||null});}
  else{next.status=job.status;next.finishedAt=Date.now()}
  snap.bank={...(snap.bank||{}),autoSync:next};try{await saveArchive(env,user,a.revision,snap);Object.assign(job,next);return}catch(e){if(e.status!==409||attempt===3)throw e}
 }}
 for(const ac of active){
  // Recheck bank consent before each account. A disconnected account must not be accessed.
  const current=accountList(await sessions(env,user)).find(a=>a.id===ac.id&&!a.expired),latestArchive=await readArchive(env,user);if(latestArchive.snapshot?.bank?.autoSync?.runId!==job.runId)fail('Archiv wurde geändert oder gelöscht; Abruf beendet.',409);let from=dailyRange(latestArchive.snapshot.state,ac,day).from,rows=[],continuation='',complete=false,error='',attempts=0,received=0,skipped=0,skippedReasons={},receivedAt=null;
  if(excludedAccount(accountPolicies(latestArchive.snapshot?.state?.accountPolicies),ac.id))continue;
  if(!current){error='Bankfreigabe nicht mehr gültig';await persist(ac,{rows,from,complete,error,received,skipped,skippedReasons,receivedAt});continue;}
  if(throttled.has(ac.bank)){error='Bank-Abruflimit für heute erreicht';await persist(ac,{rows,from,complete,error,received,skipped,skippedReasons,receivedAt});continue;}
  try{while(attempts<4){if(excludedAccount(accountPolicies((await readArchive(env,user)).snapshot?.state?.accountPolicies),ac.id))break;attempts++;const q=new URLSearchParams({date_from:from,date_to:day,transaction_status:'BOOK'});if(continuation)q.set('continuation_key',continuation);
   let r;try{r=await provider(c,'/accounts/'+encodeURIComponent(current.uid)+'/transactions?'+q.toString(),'GET',undefined,{})}catch(e){if(e.code==='WRONG_TRANSACTIONS_PERIOD'&&!continuation&&!rows.length&&attempts<3){const d=(Date.parse(day)-Date.parse(from))/864e5+1,short=d>30?30:d>7?7:0;if(short){from=shiftDay(day,1-short);continue}}throw e;}
   const result=collectBookedRows(r.transactions,own,current,from,day);received+=result.received;skipped+=result.skipped;for(const [k,n] of Object.entries(result.skippedReasons))skippedReasons[k]=(skippedReasons[k]||0)+n;receivedAt=Date.now();
   rows.push(...result.tx);continuation=text(r.continuation_key,12000);if(!continuation){complete=true;break;}
  }if(!complete)error='Weitere Seiten vorhanden; Abruflimit erreicht';}catch(e){error=e.status===429?'Bank-Abruflimit erreicht':e.status===401||e.status===403||e.status===404||e.status===409?'Bankfreigabe oder Verbindung prüfen':'Bankabruf fehlgeschlagen';if(e.status===429)throttled.add(ac.bank);}
  await persist(ac,{rows,from,complete,error,received,skipped,skippedReasons,receivedAt});
 }
 job.status=job.failed||job.expired?'partial':active.length?'ok':'no_accounts';await persist(null,null);
 return {day,status:job.status,added:job.added,changed:job.changed,successful:job.successful,failed:job.failed,expired:job.expired};
}
const dailyTools=[{name:'daily_bank_sync_status',description:'Status des privaten MyFinance-Hintergrundabrufs prüfen (nur Anzahl der Konten und Status, keine Umsätze oder Zugangsdaten).',inputSchema:{type:'object',properties:{},additionalProperties:false}},{name:'sync_connected_bank_accounts',description:'Einmal täglich die gebuchten Umsätze der eigenen freigegebenen Konten im Hintergrund abrufen, ins verschlüsselte Archiv inkrementell einarbeiten und den Status aktualisieren. Keine Zahlungen, keine Zugangsdaten und keine Umsatzdetails als Tool-Ergebnis.',inputSchema:{type:'object',properties:{},additionalProperties:false}}];
export async function dailyBankMcp(req,env){
 const origin=req.headers.get('origin');if(origin&&origin!==new URL(req.url).origin)return out({error:'Ungültiger Anfrageursprung.'},403);let msg;try{msg=await req.json()}catch{return out({jsonrpc:'2.0',id:null,error:{code:-32700,message:'Parse error'}},400)}
 const reply=result=>out({jsonrpc:'2.0',id:msg.id??null,result}),rpcError=(code,message)=>out({jsonrpc:'2.0',id:msg.id??null,error:{code,message}});
 if(msg.method==='server/discover')return reply({supportedVersions:['2026-07-28'],capabilities:{tools:{}}});
 if(msg.method==='initialize')return reply({protocolVersion:msg.params?.protocolVersion||'2026-07-28',capabilities:{tools:{}},serverInfo:{name:'MyFinance daily sync',version:'1.0'}});
 if(msg.method==='notifications/initialized')return new Response(null,{status:202});
 if(msg.method==='tools/list')return reply({tools:dailyTools});
 if(msg.method!=='tools/call')return rpcError(-32601,'Method not found');
 const user=req.headers.get('oai-authenticated-user-id');const response=(value,isError=false)=>reply({content:[{type:'text',text:JSON.stringify(value)}],isError});
 if(!user)return response({error:'Nur mit authentifizierter MyFinance-Benutzeridentität möglich.'},true);
 if(!env.DB)return response({error:'MyFinance-Archiv nicht verfügbar.'},true);
 const args=msg.params?.arguments||{};if(typeof args!=='object'||Array.isArray(args)||Object.keys(args).length)return response({error:'Keine Argumente erlaubt.'},true);
 try{if(msg.params?.name==='daily_bank_sync_status')return response(await dailyStatus(env,user));if(msg.params?.name==='sync_connected_bank_accounts')return response(await runDailySync(env,user));return rpcError(-32602,'Unknown tool')}catch(e){return response({error:e.status?e.message:'Hintergrundabruf konnte nicht abgeschlossen werden; Archiv bleibt erhalten.'},true);}
}


export {dailyStatus,runDailySync};
// Transfer ciphertext is authenticated at the Edge entrypoint; re-encrypt each record using the destination key.
export async function prepareOwnerImport(env,owner,payload){
 const archive=validateArchive(payload.snapshot),c=payload.config,ss=payload.sessions;
 if(!c||!uuid.test(c.appId||'')||typeof c.pem!=='string'||!Array.isArray(ss)||ss.length>50)fail('Ungültiger Transfer.');await privateKey(c.pem);
 const revision=crypto.randomUUID(),now=Date.now(),raw=JSON.stringify(archive);if(raw.length>ARCHIVE_MAX)fail('Archiv zu groß.');
 const parts=[];for(let i=0;i<raw.length;i+=ARCHIVE_PART)parts.push(await seal(env,owner,'archive:'+revision+':'+parts.length,raw.slice(i,i+ARCHIVE_PART)));
 const sessions=[];for(const item of ss){const {id,...record}=item;if(!uuid.test(id||'')||!Array.isArray(record.accounts)||!uuid.test(record.sessionId||''))fail('Ungültige Bankverbindung.');sessions.push({id,sealed:await seal(env,owner,'session:'+id,record),updated_at:Number(item.updatedAt)||now});}
 return {revision,now,config:await seal(env,owner,'config',c),parts,sessions,transactions:archive.state.tx.length,contracts:Object.keys(archive.state.records).length,activeAccounts:accountList(ss).filter(a=>!a.expired).length};
}
