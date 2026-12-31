import assert from 'node:assert/strict';
import {test} from 'node:test';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';
import {webcrypto} from 'node:crypto';
function setup(){const stub={addEventListener(){},querySelector(){return stub},hidden:true};const cache=new Map();const ctx=vm.createContext({document:stub,window:stub,location:{search:''},localStorage:{getItem:k=>cache.get(k),setItem:(k,v)=>cache.set(k,v)},crypto:webcrypto,TextEncoder,TextDecoder,Intl,URL,URLSearchParams,btoa,atob,setTimeout,clearTimeout,console});vm.runInContext(readFileSync(new URL('../public/app.js',import.meta.url),'utf8').replace('void initializeApp(callbackResult);',''),ctx);return s=>vm.runInContext(s,ctx)}
test('Trade Republic unknown credits and sale proceeds are never ordinary income; confirmed interest and dividends are',()=>{const run=setup();run(`
let a=makeTx('2026-12-01','Unbekannter Empfänger',500,'','','','Trade Republic · Cash');
let b=makeTx('2026-12-01','Zinszahlung',5,'','','','Trade Republic · Cash');
let c=makeTx('2026-12-01','Dividende',20,'','','','Trade Republic · Cash');
let d=makeTx('2026-12-01','Wertpapierkauf',-40,'','','','Trade Republic · Cash');
let e=makeTx('2026-12-01','Wertpapierverkauf',100,'','','','Trade Republic · Cash');
st.tx=[a,b,c,d,e];`);
 assert.equal(run('total(st.tx,1)'),25);assert.equal(run('total(st.tx,-1)'),0);assert.equal(run('financeSummary(st.tx).unknown'),1);
 assert.equal(run('financeSummary(st.tx).totals.sale'),100);
 run("financeSetKind(a,'dividend')");assert.equal(run('total(st.tx,1)'),525);assert.equal(run('a.manualCategory'),true);
 assert.match(run('financePage()'),/Verkaufserlöse \(kein Gewinn\)/);
});
test('credit card limits and depot balances are excluded from liquid cash balance',()=>{const run=setup();run(`
bank.status={accounts:[{id:'cash',bank:'Haspa',name:'Girokonto',currency:'EUR'},{id:'card',bank:'Hanseatic Bank',name:'GenialCard',currency:'EUR'},{id:'depot',bank:'Trade Republic',name:'Depot',currency:'EUR'},{id:'trade',bank:'Trade Republic',name:'Cash',currency:'EUR'}]};
bank.balances={cash:{status:'ok',amount:100,currency:'EUR'},card:{status:'ok',amount:3000,currency:'EUR'},depot:{status:'ok',amount:700,currency:'EUR'},trade:{status:'ok',amount:50,currency:'EUR'}};`);
 assert.equal(run('balanceSummary(bank.status.accounts,bank.balances).totals.EUR'),150);
});
test('explicit credit-card repayment with unique equal opposite booking is excluded, purchases are not',()=>{const run=setup();run(`
let a=makeTx('2026-12-01','Hanseatic Bank',-200,'Kreditkartenabrechnung','','','Haspa · Giro');a.accountId='a';
let b=makeTx('2026-12-02','Ausgleich',200,'Kreditkartenausgleich','','','Hanseatic Bank · GenialCard');b.accountId='b';
let c=makeTx('2026-12-03','Rewe',-50,'','','','Hanseatic Bank · GenialCard');c.accountId='b';
st.tx=[a,b,c];reconcileTransfers();`);assert.equal(run('a.category'),'Umbuchung');assert.equal(run('b.category'),'Umbuchung');assert.equal(run('total(st.tx,-1)'),50);
});
test('PDF rows are conservative and ambiguous matching never duplicates an account transaction',()=>{const run=setup();const rows=JSON.parse(run("JSON.stringify(financeStatementRows('01.12.2026 Dividende +12,34 EUR\\n02.12.2026 Wertpapierkauf -20,00 EUR\\n03.12.2026 Saldo 40,00 EUR\\n04.12.2026 Kauf 5,00 EUR 100,00 EUR','trade'))"));
 assert.deepEqual(rows.rows.map(x=>x.amount),[12.34,-20]);assert.equal(rows.skipped,2);
 run("let a=makeTx('2026-12-01','Unbekannt',12.34,'','','','Trade Republic · Cash');a.accountId='a';let b=makeTx('2026-12-01','Dividende',12.34,'','','','Trade Republic · Cash');st.tx=[a]");
 assert.equal(run("financeMatchPlan([b],st.tx,'a')[0].match.id===a.id"),true);assert.equal(run("financeMatchPlan([b,b],st.tx,'a')[0].match"),null);
 assert.equal(run("financeMatchPlan([b],st.tx,'b')[0].match"),null);
});
test('possible duplicate fallback imports are retained but excluded, until confirmed as distinct',()=>{const run=setup();run(`
let a=makeTx('2026-12-01','Unbekannt',12.34,'','','','Trade Republic · Cash');a.accountId='a';
let b=makeTx('2026-12-01','Dividende',12.34,'','','','Trade Republic · Belegimport');st.tx=[a,b];`);
 assert.equal(run('st.tx.length'),2);assert.equal(run('financeDuplicate(b)'),true);assert.equal(run('total(st.tx,1)'),0);
 run("st.records['finance:duplicate:'+b.id]={keep:true,updatedAt:1}");assert.equal(run('total(st.tx,1)'),12.34);
});
