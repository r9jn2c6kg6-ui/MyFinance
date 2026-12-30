import assert from 'node:assert/strict';
import {test} from 'node:test';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';
import {webcrypto} from 'node:crypto';
import {selectAvailableBalance,mergeDashboardPreference} from '../supabase/functions/myfinance/bank-server.mjs';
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
