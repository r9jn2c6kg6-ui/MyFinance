import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';
import {webcrypto} from 'node:crypto';
import {test} from 'node:test';
const stub={addEventListener(){},querySelector(){return stub},hidden:true};const cache=new Map();
const context=vm.createContext({document:stub,window:stub,location:{search:''},localStorage:{getItem:k=>cache.get(k),setItem:(k,v)=>cache.set(k,v)},crypto:webcrypto,TextEncoder,TextDecoder,Intl,URL,URLSearchParams,btoa,atob,setTimeout,clearTimeout,console});
vm.runInContext(readFileSync(new URL('../public/app.js',import.meta.url),'utf8').replace('void initializeApp(callbackResult);',''),context);
const run=s=>vm.runInContext(s,context);
test('relative deadline, manual date override, legacy dates and reminder threshold',()=>{
 let d=run(`contractDates({start:'2026-01-01',durationMonths:'12',noticeLength:'3',noticeUnit:'months',reminderDays:'30'})`);assert.equal(d.end,'2026-12-31');assert.equal(d.notice,'2026-09-30');assert.equal(d.estimated,true);assert.equal(d.reminder,30);
 d=run(`contractDates({start:'2026-01-01',durationMonths:'12',end:'2027-01-31',notice:'2026-12-31',noticeLength:'3',noticeUnit:'months'})`);assert.equal(d.end,'2027-01-31');assert.equal(d.notice,'2026-12-31');assert.equal(d.estimated,false);assert.equal(d.reminder,60);
 assert.equal(run(`contractDates({end:'2027-03-01',noticeLength:'2',noticeUnit:'weeks'}).notice`),'2027-02-15');assert.throws(()=>run(`contractTerms({end:'2027-01-01',notice:'2027-03-01'})`));
});
test('the dashboard retains deadlines for contracts outside the current month',()=>{
 run(`st.tx=[makeTx('2026-10-10','Testanbieter',-10,'','', '', 'Haspa')]; let testKey=baseGroupKey(st.tx[0]); st.records[testKey]={contract:'yes',end:'2027-02-28',notice:'2026-12-31',customerNumber:'C-123',contractNumber:'V-456'}; st.year='2026';st.period='12';`);
 assert.equal(run('groups().length'),0);assert.equal(run(`deadlineItems('2026-12-24').length`),1);assert.equal(run(`deadlineItems('2026-12-24')[0].urgent`),true);assert.match(run('deadlineCard()'),/Testanbieter/);assert.equal(run('getGroup(testKey).r.customerNumber'),'C-123');assert.doesNotMatch(run('dashboard()'),/Kündigungsfristen & Vertragsende/);assert.match(run('contractPage()'),/Kündigungsfristen & Vertragsende/);run(`st.dashboardLayout=dashboardLayoutFromVisible(DASHBOARD_IDS)`);assert.match(run('dashboard()'),/Kündigungsfristen & Vertragsende/);
 run(`st.records[testKey].ended=true`);assert.equal(run(`deadlineItems('2026-12-24').length`),0);run(`st.records[testKey].ended=false`);
});
test('vault encrypts URL, username and password and requires the separate passphrase',async()=>{
 const encrypted=await run(`sealLogin(testKey,{url:'https://example.com/login',username:'sample-user',password:'sample-password'},'separate strong test phrase')`);
 assert.doesNotMatch(JSON.stringify(encrypted),/sample-user|sample-password|example.com|separate strong/);context.cipher=encrypted;
 const result=await run(`openLogin(testKey,cipher,'separate strong test phrase')`);assert.equal(result.username,'sample-user');assert.equal(result.password,'sample-password');assert.equal(result.url,'https://example.com/login');await assert.rejects(run(`openLogin(testKey,cipher,'wrong passphrase')`));await assert.rejects(run(`openLogin('other-account',cipher,'separate strong test phrase')`));assert.throws(()=>run(`loginUrl('javascript:alert(1)')`));assert.throws(()=>run(`loginUrl('https://user:pass@example.com')`));
});
