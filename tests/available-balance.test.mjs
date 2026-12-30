import assert from 'node:assert/strict';
import {test} from 'node:test';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';
import {webcrypto} from 'node:crypto';
import {selectAvailableBalance,mergeDashboardPreference,balancePsuHeaders,balanceRetryAt} from '../supabase/functions/myfinance/bank-server.mjs';
function row(type,amount,currency='EUR',date='2026-12-30'){return {balance_type:type,balance_amount:{amount,currency},reference_date:date}}
test('chooses a genuine available balance rather than booked, forward or opening balance',()=>{
 assert.deepEqual(selectAvailableBalance({balances:[row('CLBD','500'),row('ITAV','-12.40'),row('CLAV','50'),row('ITBD','600')]},'EUR'),{amount:-12.4,currency:'EUR',type:'ITAV',referenceDate:'2026-12-30'});
 assert.equal(selectAvailableBalance({balances:[row('CLBD','15'),row('FWAV','9'),row('OPAV','10')]},'EUR'),null);
 assert.equal(selectAvailableBalance({balances:[row('CLAV','0')]},'EUR').amount,0);
 assert.equal(selectAvailableBalance({balances:[row('ITAV','12.3','USD'),row('CLAV','') ]},'EUR'),null);
});
test('prefers newer available balances',()=>{
 assert.equal(selectAvailableBalance({balances:[row('ITAV','20','EUR','2026-12-29'),row('CLAV','30')]},'EUR').amount,30);
});
function setup(){const stub={addEventListener(){},querySelector(){return stub},hidden:true};const cache=new Map();const ctx=vm.createContext({document:stub,window:stub,location:{search:''},localStorage:{getItem:k=>cache.get(k),setItem:(k,v)=>cache.set(k,v)},crypto:webcrypto,TextEncoder,TextDecoder,Intl,URL,URLSearchParams,btoa,atob,setTimeout,clearTimeout,console});vm.runInContext(readFileSync(new URL('../public/app.js',import.meta.url),'utf8').replace('void initializeApp(callbackResult);',''),ctx);return s=>vm.runInContext(s,ctx)}
test('sums available balances once per account, including negative and zero; does not add currencies',()=>{
 const run=setup();run("bank.status={accounts:[{id:'one',currency:'EUR',bank:'A',name:'A',balanceAccess:true},{id:'two',currency:'EUR',bank:'B',name:'B',balanceAccess:true},{id:'three',currency:'USD',bank:'C',name:'C',balanceAccess:true},{id:'four',currency:'EUR',bank:'D',name:'D',balanceAccess:true},{id:'one',currency:'EUR'}]};bank.balances={one:{status:'ok',currency:'EUR',amount:100.25},two:{status:'ok',currency:'EUR',amount:-20.1},three:{status:'ok',currency:'USD',amount:8},four:{status:'ok',currency:'EUR',amount:0}}");
 const s=JSON.parse(run("JSON.stringify(balanceSummary(bank.status.accounts,bank.balances))"));assert.equal(s.totals.EUR,80.15);assert.equal(s.totals.USD,8);assert.equal(s.count,4);assert.equal(s.complete,true);
 assert.match(run('availableBalanceCard()'),/Gesamtes verfügbares Guthaben/);assert.match(run('availableBalanceCard()'),/80,15/);assert.match(run('availableBalanceCard()'),/8,00/);
 run("bank.balances.two={status:'consent_required'};bank.status.accounts[2].expired=true");
 const partial=JSON.parse(run("JSON.stringify(balanceSummary(bank.status.accounts,bank.balances))"));assert.equal(partial.complete,false);assert.equal(partial.count,2);assert.equal(partial.totals.USD,undefined);
 assert.match(run('availableBalanceCard()'),/Teilsumme/);assert.match(run('availableBalanceCard()'),/Kontostand erneut freigeben/);
});
test('dashboard balance option is independently configurable and preserved by backend',()=>{
 const run=setup();assert.match(run('dashboard()'),/Gesamtes verfügbares Guthaben/);run("st.dashboardLayout=dashboardLayoutFromVisible(['income'])");assert.doesNotMatch(run('dashboard()'),/Gesamtes verfügbares Guthaben/);assert.deepEqual(mergeDashboardPreference(undefined,{hidden:['availableBalance'],updatedAt:10}),{hidden:['availableBalance'],updatedAt:10});
});

import {interactiveBalanceHeaders} from '../api/bank.js';
test('last known balances stay through errors, refresh and reload, visibly marked stale',()=>{
 const run=setup();run(`bank.status={accounts:[{id:'one',currency:'EUR',bank:'A',name:'A',balanceAccess:true},{id:'two',currency:'EUR',bank:'B',name:'B',balanceAccess:true}]};bank.balances={one:{status:'ok',currency:'EUR',amount:123.45,fetchedAt:123},two:{status:'ok',currency:'EUR',amount:50,fetchedAt:123}};bank.balances.one=mergeBalanceRecord(bank.status.accounts[0],bank.balances.one,{status:'rate_limited',retryAt:Date.now()+900000});`);
 assert.equal(run('balanceSummary(bank.status.accounts,bank.balances).totals.EUR'),173.45);assert.equal(run('balanceSummary(bank.status.accounts,bank.balances).stale'),1);assert.match(run('availableBalanceCard()'),/Zuletzt verfügbares Guthaben/);assert.match(run('availableBalanceCard()'),/Abruflimit/);assert.match(run('availableBalanceCard()'),/123,45/);
 run(`bank.status.balances={one:{status:'rate_limited',lastGood:bank.balances.one.lastGood,retryAt:Date.now()+900000},two:{status:'cached',lastGood:bank.balances.two}};bank.balances={};mergeRemoteBalances()`);assert.equal(run('balanceSummary(bank.status.accounts,bank.balances).totals.EUR'),173.45);assert.equal(run('balanceSummary(bank.status.accounts,bank.balances).stale'),2);
 run(`bank.balances.one=mergeBalanceRecord(bank.status.accounts[0],bank.balances.one,{status:'ok',currency:'EUR',amount:0,fetchedAt:456})`);assert.equal(run('balanceSummary(bank.status.accounts,bank.balances).totals.EUR'),50);assert.equal(run('balanceSummary(bank.status.accounts,bank.balances).stale'),1);
});
test('only actual interactive browser headers are relayed; background fetches carry none',()=>{
 const req={body:{interactive:true,ip:'9.9.9.9'},headers:{'sec-fetch-site':'same-origin','x-vercel-forwarded-for':'203.0.113.1','user-agent':'Example browser','accept-language':'de-DE','accept':'application/json'}};
 const headers=interactiveBalanceHeaders(req);assert.equal(headers['x-mf-psu-ip-address'],'203.0.113.1');assert.equal(headers['x-mf-psu-user-agent'],'Example browser');assert.equal(balancePsuHeaders(new Request('https://example.test',{headers}))['Psu-Ip-Address'],'203.0.113.1');assert.deepEqual(interactiveBalanceHeaders({...req,body:{interactive:false}}),{});assert.deepEqual(interactiveBalanceHeaders({...req,headers:{...req.headers,'sec-fetch-site':'cross-site'}}),{});assert.deepEqual(balancePsuHeaders(new Request('https://example.test',{headers:{'x-mf-psu-user-agent':'Example'}})),{});
 assert.equal(balanceRetryAt({retryAfter:1800},true,1000),1801000);assert.equal(balanceRetryAt({},false,1000),21601000);
});
import {generateKeyPairSync} from 'node:crypto';
import {bankHandler,seal,unseal} from '../supabase/functions/myfinance/bank-server.mjs';
test('server keeps encrypted successful balance when a subsequent provider request returns 429',async()=>{
 const user='synthetic-owner',id='11111111-1111-4111-8111-111111111111',sessionId='22222222-2222-4222-8222-222222222222';const env={MYFINANCE_BANK_SEAL_KEY:'01'.repeat(32)};
 const pem=generateKeyPairSync('rsa',{modulusLength:2048,privateKeyEncoding:{type:'pkcs8',format:'pem'},publicKeyEncoding:{type:'spki',format:'pem'}}).privateKey;
 const config={sealed:await seal(env,user,'config',{appId:sessionId,pem})},session={id:sessionId,sealed:await seal(env,user,'session:'+sessionId,{bank:'Test',balanceAccess:true,validUntil:'2099-12-30T12:00:00Z',accounts:[{id,uid:id,stable:'test',currency:'EUR'}]})};
 const stmt=(sql,p=[])=>({sql,p,bind:(...args)=>stmt(sql,args),all:async()=>({results:sql.includes('bank_session')?[session]:sql.includes('SELECT revision,updated_at')?[{revision:'abc',part_count:0,updated_at:0}]:[]}),first:async()=>sql.includes('bank_config')?config:null,run:async()=>({meta:{changes:1}})});env.DB={prepare:stmt,batch:async stmts=>Promise.all(stmts.map(s=>s.all()))};
 let record=null;env.BALANCE_CACHE=async(op,owner,account,sealed,now,retry)=>{assert.equal(owner,user);if(op==='list')return record?[record]:[];if(op==='claim'){record||={account_id:id};record.attempted_at=now;return {claimed:true}}if(op==='save'){Object.assign(record,{sealed,fetched_at:now,retry_at:0});return {ok:true}}if(op==='rate'){record.retry_at=retry;return {ok:true}}throw Error(op)};
 let calls=0;const actual=globalThis.fetch;globalThis.fetch=async(url,opts)=>{assert.match(url,/\/balances$/);assert.equal(opts.headers['Psu-Ip-Address'],'203.0.113.1');calls++;return calls===1?Response.json({balances:[row('ITAV','120.50')]}):Response.json({error:'ASPSP_RATE_LIMIT_EXCEEDED'},{status:429,headers:{'Retry-After':'600'}})};
 const call=async(path,data)=>{const r=await bankHandler(new Request('https://myfinance-murex-eight.vercel.app/api/bank/'+path,{method:data?'POST':'GET',headers:{origin:'https://myfinance-murex-eight.vercel.app','content-type':'application/json','oai-authenticated-user-id':user,'x-mf-psu-ip-address':'203.0.113.1','x-mf-psu-user-agent':'Test browser'},...(data?{body:JSON.stringify(data)}:{})}),env);return r.json()};
 try{const first=await call('balance',{accountId:id});assert.equal(first.amount,120.5);assert.equal(first.status,'ok');assert.equal((await unseal(env,user,'balance:'+id,record.sealed)).amount,120.5);assert.ok(!record.sealed.includes('120.50'));const second=await call('balance',{accountId:id});assert.equal(second.status,'rate_limited');assert.equal(second.lastGood.amount,120.5);assert.ok(second.retryAt>Date.now());const status=await call('status');assert.equal(status.balances[id].lastGood.amount,120.5);assert.equal(status.balances[id].status,'rate_limited');assert.equal((await call('balance',{accountId:id})).status,'rate_limited');assert.equal(calls,2)}finally{globalThis.fetch=actual}
});
