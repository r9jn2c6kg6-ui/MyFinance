import assert from 'node:assert/strict';
import {test} from 'node:test';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';
import {webcrypto} from 'node:crypto';
function setup(){
 const stub={addEventListener(){},querySelector(){return stub},hidden:true},cache=new Map();
 const ctx=vm.createContext({document:stub,window:stub,location:{search:''},localStorage:{getItem:k=>cache.get(k),setItem:(k,v)=>cache.set(k,v)},crypto:webcrypto,TextEncoder,TextDecoder,Intl,URL,URLSearchParams,btoa,atob,setTimeout,clearTimeout,console});
 vm.runInContext(readFileSync(new URL('../public/app.js',import.meta.url),'utf8').replace('void initializeApp(callbackResult);',''),ctx);
 return s=>vm.runInContext(s,ctx);
}
const now=Date.parse('2026-12-10T12:00:00Z');
function fixture(run){
 run(`
 const acct={id:'cash',bank:'Haspa',name:'Girokonto',mask:'123',currency:'EUR'};
 bank.status={accounts:[acct]};bank.balances={cash:{status:'ok',amount:1300,currency:'EUR',fetchedAt:${now}}};
 const tr=(d,n,a)=>{const t=makeTx(d,n,a,'','','',accountSource(acct));t.accountId='cash';return t};
 const rent=tr('2026-12-01','Miete',-700),insurance=tr('2026-11-20','Versicherung',-200),quarter=tr('2026-10-25','Quartalsabo',-150);
 st.tx=[rent,insurance,quarter,tr('2026-12-04','Supermarkt',-90),tr('2026-12-07','Tankstelle',-90),tr('2026-12-08','Erstattung',20)];
 st.tx.at(-1).category='Lebensmittel';
 for(const [t,paymentInterval] of [[rent,'Monatlich'],[insurance,'Monatlich'],[quarter,'Vierteljährlich']])st.records[bookingGroupKey(t)]={contract:'yes',paymentInterval};
 st.coverage=[{source:accountSource(acct),from:'2026-10-01',to:'2026-12-10'}];
 `);
}
const result=(run,date='2026-12-10',time=now)=>JSON.parse(run(`JSON.stringify(monthTrend('${date}',${time}))`));
test('reserves unpaid installments only, excludes already booked rent and future quarterly payment, projects variable costs',()=>{
 const run=setup();fixture(run);const r=result(run);
 assert.equal(r.fixed,200);assert.equal(r.free,1100);assert.equal(r.remaining,22);assert.equal(r.pace,17.78);assert.equal(r.futureVariable,391.16);assert.equal(r.after,708.84);assert.equal(r.daily,50);assert.equal(r.state,'good');
 assert.equal(r.rows[0].name,'Versicherung');
 // Historical dashboard settings do not alter this forecast.
 run("st.range={from:'2026-10-01',to:'2026-10-31'};st.sourceFilter='other';st.period='10'");
 assert.deepEqual(result(run),r);
 run("st.tx.push(tr('2026-12-10','Versicherung',-200))");
 assert.equal(result(run).fixed,0);
});
test('shows a possible shortfall, never adds future unbooked income, and does not include overdraft limits or depots',()=>{
 const run=setup();fixture(run);
 run(`bank.balances.cash.amount=350;
 bank.status.accounts.push({id:'c',bank:'Hanseatic Bank',name:'GenialCard',currency:'EUR'},{id:'d',bank:'Trade Republic',name:'Depot',currency:'EUR'});
 bank.balances.c={status:'ok',amount:5000,currency:'EUR',fetchedAt:${now}};bank.balances.d={status:'ok',amount:9000,currency:'EUR',fetchedAt:${now}};
 st.coverage.push({source:accountSource(bank.status.accounts[1]),from:'2026-10-01',to:'2026-12-10'});
 st.tx.push(tr('2026-11-30','Gehalt',4000));`);
 const r=result(run);assert.equal(r.balance,350);assert.equal(r.free,150);assert.equal(r.after,-241.16);assert.equal(r.state,'danger');
});
test('does not present a green or precise total if cash accounts are missing; cached stands are provisional',()=>{
 const run=setup();fixture(run);
 run("bank.status.accounts.push({id:'missing',bank:'Vivid',name:'Cash',currency:'EUR'})");
 const incomplete=result(run);assert.equal(incomplete.balance,null);assert.equal(incomplete.free,null);assert.equal(incomplete.after,null);assert.equal(incomplete.state,'unknown');
 run("bank.status.accounts.pop();bank.balances.cash={status:'rate_limited',lastGood:bank.balances.cash}");
 assert.equal(result(run).balance,1300);assert.equal(result(run).state,'unknown');assert.match(result(run).warnings.join(' '),/letzter bekannter Stand/);
});
test('missing history does not silently assume zero consumption; early month uses covered trailing history',()=>{
 const run=setup();fixture(run);
 run('st.coverage=[]');assert.equal(result(run).pace,null);assert.equal(result(run).after,null);assert.equal(result(run).state,'unknown');
 run("st.coverage=[{source:accountSource(acct),from:'2026-10-01',to:'2026-12-10'}]");
 const early=result(run,'2026-12-05');assert.equal(early.basis,'letzte 30 abgeschlossene Tage');assert.equal(early.remaining,27);
});
test('calendar-month due dates include overdue unpaid items and month-end; one-off and ended contracts are not reserved',()=>{
 const run=setup();
 const r=JSON.parse(run(`JSON.stringify(trendContractSchedule([
  {key:'a',name:'A',r:{contract:'yes'},cadence:'Monatlich',tx:[{date:'2026-01-31',amount:-100}]},
  {key:'b',name:'B',r:{contract:'yes'},cadence:'Monatlich',tx:[{date:'2026-01-05',amount:-10}]},
  {key:'c',name:'C',r:{contract:'yes',ended:true},cadence:'Monatlich',tx:[{date:'2026-01-06',amount:-10}]},
  {key:'d',name:'D',r:{contract:'yes'},cadence:'Einmalig',tx:[{date:'2026-01-07',amount:-10}]}
 ],'2026-02-10','2026-02-28').rows)`));
 assert.deepEqual(r.map(x=>[x.name,x.date,x.overdue]),[['B','2026-02-05',true],['A','2026-02-28',false]]);
});
test('configured monthly expense ceiling and dashboard visibility are respected',()=>{
 const run=setup();fixture(run);run("st.budget='1000'");
 assert.equal(result(run).state,'warn');
 assert.match(run('dashboard()'),/Trendbarometer/);assert.match(run('dashboard()'),/Nach Fixkosten frei/);
 assert.doesNotMatch(run('dashboard()'),/data-dashboard-fold="monthTrend" open/);
 run("st.dashboardLayout=dashboardLayoutFromVisible(['income'])");
 assert.doesNotMatch(run('dashboard()'),/Trendbarometer/);
});
