import assert from 'node:assert/strict';
import {test} from 'node:test';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';
import {webcrypto} from 'node:crypto';
import {accountPolicies,partitionAccountData,bankHandler,seal} from '../supabase/functions/myfinance/bank-server.mjs';
const a='11111111-1111-4111-8111-111111111111',b='22222222-2222-4222-8222-222222222222',c='33333333-3333-4333-8333-333333333333';
const rows=[{id:'one',accountId:a,source:'Vivid · Konto A'},{id:'two',accountId:b,source:'Vivid · Konto B'},{id:'three',accountId:c,source:'Haspa'},{id:'four',source:'Vivid'}];
const cover=rows.map(t=>({source:t.source,from:'2026-12-01',to:'2026-12-30'}));
const policies=accountPolicies({[a]:{mode:'excluded',stable:'hash',sources:[rows[0].source]}});
test('exclusion moves only the selected account and coverage to hidden archive, preserves other Vivid accounts and CSV',()=>{
 const state=partitionAccountData({tx:rows,coverage:cover},null,policies);
 assert.deepEqual(state.tx.map(t=>t.id),['two','three','four']);assert.deepEqual(state.hiddenAccountTx.map(t=>t.id),['one']);
 assert.equal(state.coverage.length,3);assert.equal(state.hiddenAccountCoverage.length,1);
 const later=partitionAccountData({tx:state.tx,coverage:state.coverage},state,{});
 assert.equal(later.tx.length,4);assert.deepEqual(later.hiddenAccountTx,[]);assert.equal(later.coverage.length,4);
});
test('purging never restores deleted rows or coverage from stale client saves',()=>{
 const state=partitionAccountData({tx:rows,coverage:cover},null,policies);
 const purge=accountPolicies({[a]:{mode:'purged',stable:'hash',sources:[rows[0].source]}});
 const purged=partitionAccountData({tx:state.tx,coverage:state.coverage},state,purge);
 assert.equal(purged.tx.length,3);assert.equal(purged.hiddenAccountTx.length,0);assert.equal(purged.hiddenAccountCoverage.length,0);
 const old=partitionAccountData({tx:rows,coverage:cover},purged,purge);
 assert.deepEqual(old.tx.map(t=>t.id),['two','three','four']);assert.equal(old.hiddenAccountTx.length,0);
 assert.equal(old.coverage.length,3);
});
function setup(){const stub={addEventListener(){},querySelector(){return stub},hidden:true};const cache=new Map();const ctx=vm.createContext({document:stub,window:stub,location:{search:''},localStorage:{getItem:k=>cache.get(k),setItem:(k,v)=>cache.set(k,v)},crypto:webcrypto,TextEncoder,TextDecoder,Intl,URL,URLSearchParams,btoa,atob,setTimeout,clearTimeout,console});vm.runInContext(readFileSync(new URL('../public/app.js',import.meta.url),'utf8').replace('void initializeApp(callbackResult);',''),ctx);return s=>vm.runInContext(s,ctx)}
test('client excludes the selected balance and transaction rows from both sums and source filter, stale snapshots are filtered',()=>{
 const run=setup();run(`st.accountPolicies=${JSON.stringify(policies)};bank.status={accounts:[{id:'${a}',bank:'Vivid',name:'Konto A',mask:'1111',currency:'EUR',mode:'excluded',balanceAccess:true},{id:'${b}',bank:'Vivid',name:'Konto B',mask:'2222',currency:'EUR',mode:'active',balanceAccess:true}]};bank.balances={'${a}':{status:'ok',amount:1000,currency:'EUR'},'${b}':{status:'ok',amount:25,currency:'EUR'}};st.tx=[{...makeTx('2026-12-30','Hidden',-50,'','','','Vivid · Konto A'),accountId:'${a}'},{...makeTx('2026-12-30','Visible',-10,'','','','Vivid · Konto B'),accountId:'${b}'}];st.coverage=${JSON.stringify(cover)};st=applyLocalAccountPolicies(st);`);
 assert.equal(run('selectedTx().length'),1);assert.equal(run('balanceSummary(bank.status.accounts,bank.balances).totals.EUR'),25);
 assert.doesNotMatch(run('availableBalanceCard()'),/Konto A/);assert.doesNotMatch(run('sourceSelect()'),/Konto A/);assert.match(run('bankPage()'),/Ausgeschlossen/);
 const kept=run('JSON.stringify(st.accountPolicies)');assert.equal(JSON.parse(kept)[a].mode,'excluded');
 run(`let local=validateSnapshot(archiveSnapshot());local.tx.push({...makeTx('2026-12-30','old excluded',-50,'','','','Vivid · Konto A'),accountId:'${a}'});let remote=validateSnapshot(archiveSnapshot());st=mergeArchiveData(remote,local);`);
 assert.equal(run('st.tx.length'),1);
});
test('source labels shared with another active transaction are not discarded',()=>{
 const state=partitionAccountData({tx:[{id:'one',source:'shared',accountId:a},{id:'two',source:'shared',accountId:b}],coverage:[{source:'shared',from:'2026-12-01',to:'2026-12-30'}]},null,accountPolicies({[a]:{mode:'purged',sources:['shared']}}));
 assert.equal(state.tx.length,1);assert.equal(state.coverage.length,1);
});

test('encrypted archive API persists exclusion, denies bank reads, restores hidden history, and purges only after confirmation',async()=>{
 const user='test-owner',env={MYFINANCE_BANK_SEAL_KEY:'01'.repeat(32)},revision='55555555-5555-4555-8555-555555555555';
 const snapshot={version:1,state:{tx:[{id:'44444444-4444-4444-8444-444444444444',accountId:a,source:rows[0].source,date:'2026-12-30',amount:-20,name:'Example A',category:'Sonstiges',purpose:''},{id:'66666666-6666-4666-8666-666666666666',accountId:b,source:rows[1].source,date:'2026-12-30',amount:-5,name:'Example B',category:'Sonstiges',purpose:''}],coverage:cover.slice(0,2),records:{},customCategories:[],subCategories:[]},bank:{}};
 let head={revision,updated_at:1,part_count:1},parts=[{revision,part:0,sealed:await seal(env,user,'archive:'+revision+':0',JSON.stringify(snapshot))}];
 const sessionId='77777777-7777-4777-8777-777777777777',ss={id:sessionId,sealed:await seal(env,user,'session:'+sessionId,{bank:'Vivid',validUntil:'2099-12-30T12:00:00Z',balanceAccess:true,accounts:[{id:a,uid:'88888888-8888-4888-8888-888888888888',stable:'a-hash',name:'Konto A',mask:'1111',currency:'EUR'},{id:b,uid:'99999999-9999-4999-8999-999999999999',stable:'b-hash',name:'Konto B',mask:'2222',currency:'EUR'}]})},config={sealed:await seal(env,user,'config',{appId:sessionId,pem:'test-not-used'})};
 const exec=(sql,p)=>{let results=[],changes=0;if(sql.startsWith('INSERT OR IGNORE INTO finance_archive_head')){}else if(sql.startsWith('SELECT revision,updated_at'))results=[head];else if(sql.startsWith('SELECT part,sealed'))results=parts.filter(x=>x.revision===head.revision).map(({part,sealed})=>({part,sealed}));else if(sql.startsWith('SELECT id,sealed FROM bank_session'))results=[ss];else if(sql.startsWith('SELECT sealed FROM bank_config'))results=[config];else if(sql.startsWith('UPDATE finance_archive_head')){if(head.revision===p[4]){head={revision:p[0],updated_at:p[1],part_count:p[2]};changes=1}}else if(sql.startsWith('INSERT INTO finance_archive_part')){if(head.revision===p[5])parts.push({revision:p[1],part:p[2],sealed:p[3]});}else if(sql.startsWith('DELETE FROM finance_archive_part')){if(head.revision===p[3])parts=parts.filter(x=>x.revision===head.revision)}else throw Error('Unexpected SQL '+sql);return {results,meta:{changes}}};
 const stmt=(sql,p=[])=>({sql,p,bind:(...args)=>stmt(sql,args),all:async()=>exec(sql,p),first:async()=>exec(sql,p).results[0]||null,run:async()=>exec(sql,p)});
 env.DB={prepare:stmt,batch:async stmts=>stmts.map(s=>exec(s.sql,s.p))};
 const call=async(path,body)=>{const r=await bankHandler(new Request('https://myfinance-murex-eight.vercel.app/api/bank/'+path,{method:body===undefined?'GET':'POST',headers:{origin:'https://myfinance-murex-eight.vercel.app','content-type':'application/json','oai-authenticated-user-id':user},...(body===undefined?{}:{body:JSON.stringify(body)})}),env);return {status:r.status,...await r.json()}};
 assert.equal((await call('account-policy',{accountId:a,mode:'excluded'})).status,200);
 let hidden=await call('archive');assert.equal(hidden.snapshot.state.tx.length,1);assert.equal(hidden.snapshot.state.hiddenAccountTx,undefined);
 assert.equal((await call('status')).accounts[0].mode,'excluded');assert.equal((await call('balance',{accountId:a})).status==='excluded',true);
 assert.equal((await call('transactions',{accountId:a,from:'2026-12-01',to:'2026-12-30'})).status,409);
 assert.equal((await call('account-policy',{accountId:a,mode:'active'})).status,200);
 assert.equal((await call('archive')).snapshot.state.tx.length,2);
 assert.equal((await call('account-policy',{accountId:a,mode:'purged'})).status,400);
 assert.equal((await call('account-policy',{accountId:a,mode:'purged',confirm:true})).status,200);
 let purged=await call('archive');assert.equal(purged.snapshot.state.tx.length,1);assert.equal(purged.snapshot.state.tx[0].accountId,b);
 assert.equal((await call('archive-save',{revision:purged.revision,snapshot})).status,200);
 assert.equal((await call('archive')).snapshot.state.tx.length,1);
});
