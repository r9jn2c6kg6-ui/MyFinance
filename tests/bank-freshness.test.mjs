import {test} from 'node:test';
import vm from 'node:vm';
import {readFileSync} from 'node:fs';
import {webcrypto} from 'node:crypto';
import assert from 'node:assert/strict';
import {applicationConnectionStatus,collectBookedRows,mergeManualSyncStatus,isTrustedBankAuthUrl} from '../supabase/functions/myfinance/bank-server.mjs';
import {dailyRange} from '../supabase/functions/myfinance/bank-background.mjs';
const date='2026-12-24',ac={id:'a',bank:'Testbank',name:'Test',mask:'•••• 1234'};
const row={status:'BOOK',booking_date:date,transaction_amount:{currency:'EUR',amount:'7.25'},credit_debit_indicator:'DBIT',creditor:{name:'Example'}};
test('missing Vercel redirect is recognized even if the application and old domain are active',()=>{
 const app={active:true,environment:'PRODUCTION',services:['AIS'],redirect_urls:['https://old.example/api/bank/callback']};
 const a=applicationConnectionStatus(app);
 assert.equal(a.redirectRegistered,false);assert.equal(a.active,true);
 assert.equal(applicationConnectionStatus({...app,redirect_urls:[a.redirectUrl]}).redirectRegistered,true);
});
test('count all provider rows, separately identify pending, invalid, foreign, and outside; only BOOK EUR becomes a transaction',()=>{
 const rows=[row,{...row,status:'PDNG'},{...row,status:'HOLD'},{...row,status:'RJCT'},{...row,transaction_amount:{currency:'USD',amount:'8'}},{...row,booking_date:'2026-12-01'},{...row,booking_date:undefined}];
 const result=collectBookedRows(rows,new Map(),ac,date,date);
 assert.equal(result.received,7);assert.equal(result.tx.length,1);assert.equal(result.tx[0].amount,-7.25);assert.equal(result.skipped,6);
 assert.deepEqual(result.skippedReasons,{pending:2,otherStatus:1,currency:1,invalid:1,outside:1});
 assert.throws(()=>collectBookedRows(undefined,new Map(),ac,date,date),/keine gültige Umsatzliste/);
});
test('incremental background refresh overlaps seven calendar days and always includes today',()=>{
 assert.deepEqual(dailyRange({coverage:[{source:'Testbank · Test •••• 1234',from:'2026-12-01',to:date,partial:false}],tx:[]},ac,date),{from:'2026-12-18',to:date});
});
test('stale device cannot replace the most recent verified manual retrieval',()=>{
 const latest={lastSyncAt:200,lastSync:'24.12.2026, 16:51:01',syncMessage:'21 geprüft',syncLog:['ok'],failed:0,autoSync:{day:'today'}};
 const old={lastSyncAt:100,syncMessage:'0 geprüft',autoSync:{day:'tomorrow'}};
 assert.equal(mergeManualSyncStatus(latest,old).syncMessage,'21 geprüft');
 assert.equal(mergeManualSyncStatus(latest,{...old,lastSyncAt:300}).syncMessage,'0 geprüft');
 assert.equal(mergeManualSyncStatus(latest,old).autoSync.day,'tomorrow');
});

test('official bank authorization endpoints are allowed without permitting unrelated, insecure or deceptive URLs',()=>{
 const valid=['https://auth.enablebanking.com/start','https://tilisy.enablebanking.com/ais/start?sessionid=73100c65-c54d-46a1-87d1-aa3effde435a'];
 const invalid=['http://tilisy.enablebanking.com/ais/start','https://tilisy.enablebanking.com/other','https://tilisy.enablebanking.com.evil.example/ais/start','https://auth.enablebanking.com@evil.example/start','https://fake.enablebanking.com/ais/start','https://user@tilisy.enablebanking.com/ais/start','https://tilisy.enablebanking.com:444/ais/start','javascript:alert(1)','https://tilisy.enablebanking.com/ais/start#redirect'];
 for(const u of valid)assert.equal(isTrustedBankAuthUrl(u),true,u);
 for(const u of invalid)assert.equal(isTrustedBankAuthUrl(u),false,u);
});

test('browser and server use the same allowlist for the PayPal authorization address',()=>{
 const stub={addEventListener(){},querySelector(){return stub},hidden:true};const cache=new Map();
 const ctx=vm.createContext({document:stub,window:stub,location:{search:''},localStorage:{getItem:k=>cache.get(k),setItem:(k,v)=>cache.set(k,v)},crypto:webcrypto,TextEncoder,TextDecoder,Intl,URL,URLSearchParams,btoa,atob,setTimeout,clearTimeout,console});
 vm.runInContext(readFileSync(new URL('../public/app.js',import.meta.url),'utf8').replace('void initializeApp(callbackResult);',''),ctx);
 for(const url of ['https://tilisy.enablebanking.com/ais/start?sessionid=example','https://auth.enablebanking.com/start','https://evil.example/ais/start','http://tilisy.enablebanking.com/ais/start','https://tilisy.enablebanking.com/elsewhere']){
  assert.equal(vm.runInContext('isTrustedBankAuthUrl('+JSON.stringify(url)+')',ctx),isTrustedBankAuthUrl(url));
 }
});
