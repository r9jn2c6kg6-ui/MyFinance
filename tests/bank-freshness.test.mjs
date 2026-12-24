import {test} from 'node:test';
import assert from 'node:assert/strict';
import {applicationConnectionStatus,collectBookedRows,mergeManualSyncStatus} from '../supabase/functions/myfinance/bank-server.mjs';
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
