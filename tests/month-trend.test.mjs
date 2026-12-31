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
 assert.equal(r.fixed,200);assert.equal(r.free,1100);assert.equal(r.remaining,22);assert.equal(r.pace,17.78);assert.equal(r.futureVariable,391.16);assert.equal(r.after,708.84);assert.equal(r.daily,50);assert.equal(r.state,'danger');assert.ok(r.gaps[0].start>r.end); // next-month gap, despite a positive current-month closing balance
 assert.equal(r.rows[0].name,'Versicherung');
 // Historical dashboard settings do not alter this forecast.
 run("st.range={from:'2026-10-01',to:'2026-10-31'};st.sourceFilter='other';st.period='10'");
 assert.deepEqual(result(run),r);
 run("st.tx.push(tr('2026-12-10','Versicherung',-200))");
 assert.equal(result(run).fixed,0);
});
test('shows a possible shortfall, does not extrapolate a single income, and excludes overdraft limits or depots',()=>{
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
 run("bank.status.accounts.pop();bank.balances.cash.amount=4000;bank.balances.cash={status:'rate_limited',lastGood:bank.balances.cash}");
 assert.equal(result(run).balance,4000);assert.equal(result(run).state,'unknown');assert.match(result(run).warnings.join(' '),/letzter bekannter Stand/);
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
 const run=setup();fixture(run);run("st.budget='1000';bank.balances.cash.amount=6000;for(const m of ['09','10','11','12'])st.tx.push(tr('2026-'+m+'-05','Gehalt',2000))");
 assert.equal(result(run).state,'warn');
 assert.match(run('dashboard()'),/Trendbarometer/);assert.match(run('dashboard()'),/Nach Fixkosten frei/);
 assert.doesNotMatch(run('dashboard()'),/data-dashboard-fold="monthTrend" open/);
 run("st.dashboardLayout=dashboardLayoutFromVisible(['income'])");
 assert.doesNotMatch(run('dashboard()'),/Trendbarometer/);
});

test('learns salary and Kindergeld from repeated monthly income, detects a temporary shortage despite positive month-end balance',()=>{
 const run=setup();fixture(run);run(`
 bank.balances.cash.amount=100;
 for(const m of ['09','10','11']){
  st.tx.push(tr('2026-'+m+'-28','Arbeitgeber Gehalt',2400));
  st.tx.push(tr('2026-'+m+'-18','Familienkasse Kindergeld',250));
 }
 `);
 const r=result(run);
 assert.equal(r.monthIncome,2650);
 assert.equal(r.after,2158.84);
 assert.equal(r.state,'danger');
 assert.equal(r.gaps[0].start,'2026-12-15');
 assert.equal(r.gaps[0].end,'2026-12-18');
 assert.ok(r.gaps[0].lowest<0);
 assert.equal(r.incoming.find(x=>x.name==='Kindergeld').date,'2026-12-18');
 assert.equal(r.incoming.find(x=>x.name==='Gehalt').date,'2026-12-28');
 assert.equal(r.horizon,'2027-01-31');
 assert.ok(r.outgoing.some(x=>x.name==='Miete'&&x.date==='2027-01-01'));
 assert.ok(r.incoming.some(x=>x.name==='Gehalt'&&x.date==='2027-01-28'));
 assert.equal(r.points.find(p=>p.date===r.end).closing,r.after);
 assert.ok(r.daily<18);
});

test('already received monthly payment is not credited again, while a later recurring payment can still be forecast',()=>{
 const run=setup();fixture(run);run(`
 for(const m of ['09','10','11','12'])st.tx.push(tr('2026-'+m+'-05','Arbeitgeber Gehalt',2400));
 for(const m of ['09','10','11'])st.tx.push(tr('2026-'+m+'-18','Kindergeld',250));
 `);
 const r=result(run);
 assert.equal(r.monthIncome,250);
 assert.ok(!r.incoming.some(x=>x.name==='Gehalt'&&x.date.startsWith('2026-12')));
 assert.ok(r.incoming.some(x=>x.name==='Gehalt'&&x.date==='2027-01-05'));
});

test('missed expected credits are not treated as actual cash; refunds, transfers and one-off credits are excluded',()=>{
 const run=setup();fixture(run);run(`
 for(const m of ['09','10','11']){
  st.tx.push(tr('2026-'+m+'-05','Arbeitgeber Gehalt',2400)); // missed December due date
  st.tx.push(tr('2026-'+m+'-18','Erstattung',1200));
  const own=tr('2026-'+m+'-20','Eigenübertrag',500);own.category='Umbuchung';st.tx.push(own);
  const external=tr('2026-'+m+'-20','Andere Einnahme',500);external.accountId='not-included';st.tx.push(external);
 }
 st.tx.push(tr('2026-11-25','Einmalige Einnahme',9999));
 `);
 const r=result(run);assert.equal(r.monthIncome,0);assert.equal(r.incoming.length,0);
 assert.match(r.warnings.join(' '),/Gehalt am .* nicht gebucht/);
});

test('last-business-day salary dates are learned, amount is conservatively estimated',()=>{
 const run=setup();fixture(run);run(`
 for(const [d,a] of [['2026-09-30',2400],['2026-10-30',2500],['2026-11-30',2600]])st.tx.push(tr(d,'Gehalt',a));
 `);
 const r=result(run);assert.equal(r.incoming[0].date,'2026-12-31');assert.equal(r.incoming[0].amount,2500);
 assert.equal(r.incoming[1].date,'2027-01-29');
});

test('a same-day debit before the expected income is a possible intraday shortfall',()=>{
 const run=setup();
 const d=JSON.parse(run(`JSON.stringify(trendLiquidityTimeline(100,'2026-12-10','2026-12-12',[{date:'2026-12-10',amount:150}],[{date:'2026-12-10',amount:250}],0,0,'2026-12-12'))`));
 assert.equal(d.lowest,-50);assert.equal(d.points[0].closing,200);assert.equal(d.gaps[0].start,'2026-12-10');assert.equal(d.gaps[0].end,'2026-12-10');assert.equal(d.daily,0);
});

test('at month end, the projection still covers the next salary cycle and predicts next-month shortfalls',()=>{
 const run=setup();fixture(run);run(`
 bank.balances.cash.amount=350;
 st.coverage=[{source:accountSource(acct),from:'2026-09-01',to:'2026-12-31'}];
 for(const m of ['09','10','11','12'])st.tx.push(tr('2026-'+m+'-18','Kindergeld',250));
 for(const m of ['09','10','11','12'])st.tx.push(tr('2026-'+m+'-28','Gehalt',2400));
 st.tx.push(tr('2026-12-20','Versicherung',-200));
 `);
 const r=result(run,'2026-12-31',Date.parse('2026-12-31T12:00:00Z'));
 assert.ok(r.after>0);assert.equal(r.horizon,'2027-01-31');
 assert.equal(r.gaps[0].start,'2027-01-01');assert.equal(r.state,'danger');
 assert.ok(r.incoming.some(x=>x.name==='Kindergeld'&&x.date==='2027-01-18'));
 assert.ok(r.incoming.some(x=>x.name==='Gehalt'&&x.date==='2027-01-28'));
});

test('without a reliable spending pace the fixed-payment timeline does not imply a complete forecast',()=>{
 const run=setup();fixture(run);run("st.coverage=[];bank.balances.cash.amount=100");
 const r=result(run);assert.equal(r.after,null);assert.equal(r.pace,null);assert.equal(r.points[0].variable,0);
 assert.ok(r.gaps.length);assert.equal(r.state,'danger');assert.match(r.warnings.join(' '),/Verbrauchsprognose fehlen/);
});
