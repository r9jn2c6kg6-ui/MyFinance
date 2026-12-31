import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';
import {webcrypto} from 'node:crypto';
import {test} from 'node:test';
import {mergeDashboardPreference} from '../supabase/functions/myfinance/bank-server.mjs';
function setup(){
 const stub={addEventListener(){},querySelector(){return stub},hidden:true};const cache=new Map();
 const ctx=vm.createContext({document:stub,window:stub,location:{search:''},localStorage:{getItem:k=>cache.get(k),setItem:(k,v)=>cache.set(k,v)},crypto:webcrypto,TextEncoder,TextDecoder,Intl,URL,URLSearchParams,btoa,atob,setTimeout,clearTimeout,console});
 vm.runInContext(readFileSync(new URL('../public/app.js',import.meta.url),'utf8').replace('void initializeApp(callbackResult);',''),ctx);
 return s=>vm.runInContext(s,ctx);
}
test('all contract-related dashboard cards are hidden by default, not deleted',()=>{
 const run=setup();run(`st.tx=[makeTx('2026-10-10','Testanbieter',-10,'','', '', 'Haspa')]; let key=baseGroupKey(st.tx[0]); st.records[key]={contract:'yes',end:'2027-02-28',notice:'2026-12-31'};`);
 const html=run('dashboard()');
 assert.match(html,/Übersicht anpassen/);
 assert.doesNotMatch(html,/Geschätzte Vertragskosten|Kündigungsfristen & Vertragsende|Vertragskandidaten mit offenen Informationen/);
 assert.match(html,/Letzte Buchungen/);
 assert.match(run('contractPage()'),/Testanbieter/);
 assert.equal(run('st.tx.length'),1);assert.equal(run('Object.keys(st.records).length'),1);
 run('st.dashboardLayout=dashboardLayoutFromVisible(DASHBOARD_IDS)');
 assert.match(run('dashboard()'),/Geschätzte Vertragskosten/);
 assert.match(run('dashboard()'),/Kündigungsfristen & Vertragsende/);
 assert.match(run('dashboard()'),/Vertragskandidaten mit offenen Informationen/);
});
test('individual elements can be hidden or shown and empty dashboard retains editor',()=>{
 const run=setup();run(`st.dashboardLayout=dashboardLayoutFromVisible(['recent','expenses'])`);
 const html=run('dashboard()');
 assert.match(html,/Letzte Buchungen/);assert.match(html,/data-kind="out"/);assert.doesNotMatch(html,/Wofür gibst du Geld aus|Automatischer Bankabruf|Gezielte Auswertung|Geschätzte Vertragskosten/);
 run('st.dashboardLayout=dashboardLayoutFromVisible([])');
 assert.match(run('dashboard()'),/Deine Übersicht ist leer/);
 assert.match(run('dashboard()'),/Elemente auswählen/);
 run('st.dashboardLayout=dashboardLayoutFromVisible(DASHBOARD_IDS)');assert.doesNotMatch(run('dashboard()'),/Deine Übersicht ist leer/);
});
test('archive and local snapshots retain the latest preference even without any bookings',()=>{
 const run=setup();run(`st.dashboardLayout=dashboardLayoutFromVisible(['recent'],null,100);`);
 const snap=JSON.parse(run('captureSnapshot()'));assert.ok(snap.state.dashboardLayout.hidden.includes('income'));assert.ok(!snap.state.dashboardLayout.hidden.includes('recent'));
 assert.equal(snap.state.dashboardLayout.updatedAt,100);
 assert.equal(run(`mergeArchiveData(validateSnapshot(archiveSnapshot()),{...validateSnapshot(archiveSnapshot()),dashboardLayout:{hidden:[],updatedAt:99}}).dashboardLayout.updatedAt`),100);
 assert.equal(run(`mergeArchiveData(validateSnapshot(archiveSnapshot()),{...validateSnapshot(archiveSnapshot()),dashboardLayout:{hidden:[],updatedAt:101}}).dashboardLayout.updatedAt`),101);
});
test('backend preserves the latest setting against stale or legacy archive writers',()=>{
 const a={hidden:['deadlines','income'],updatedAt:100},b={hidden:[],updatedAt:101};
 assert.deepEqual(mergeDashboardPreference(a,undefined),{hidden:['income','deadlines'],updatedAt:100});
 assert.deepEqual(mergeDashboardPreference(b,a),b);
 assert.deepEqual(mergeDashboardPreference(a,b),b);
 assert.equal(mergeDashboardPreference(null,undefined),null);
 assert.deepEqual(mergeDashboardPreference(undefined,{hidden:['invalid','recent','recent'],updatedAt:99}),{hidden:['recent'],updatedAt:99});
});
test('version manifest matches app version and numeric ordering detects only newer releases',()=>{
 const run=setup(),manifest=JSON.parse(readFileSync(new URL('../public/version.json',import.meta.url),'utf8'));
 assert.equal(run('APP_VERSION'),manifest.version);
 const next=manifest.version.split('.').map(Number);next[next.length-1]++;
 assert.equal(run('isNewerVersion('+JSON.stringify(next.join('.'))+')'),true);
 assert.equal(run('isNewerVersion('+JSON.stringify(manifest.version)+')'),false);
 assert.equal(run("isNewerVersion('2026.12.23.99')"),false);
 assert.equal(run("isNewerVersion('2026.12.24.10','2026.12.24.9')"),true);
 assert.equal(run("isNewerVersion('not a version')"),false);
 run("availableRelease={version:'2026.12.24.9',summary:'Test'}");
 assert.match(run('releaseInfoHTML()'),/Neue Version 2026.12.24.9 verfügbar/);
 assert.match(run('releaseInfoHTML()'),/App aktualisieren/);
});

test('compact dashboard starts with all detail panels closed and keeps key amounts visible',()=>{
 const run=setup();run("st.tx=[makeTx('2026-12-29','Gehalt',2000,'','','','Haspa'),makeTx('2026-12-30','Testshop',-40,'','','','Haspa')];st.range={from:'2026-12-01',to:'2026-12-30'};st.dashboardLayout=dashboardLayoutFromVisible(DASHBOARD_IDS)");
 const html=run('dashboard()');assert.match(html,/dashboard-metric-strip/);assert.match(html,/Gesamtes verfügbares Guthaben/);assert.match(html,/data-dashboard-fold="filters"/);assert.match(html,/data-dashboard-fold="bankGroup"/);assert.match(html,/data-dashboard-fold="reportsGroup"/);assert.match(html,/data-dashboard-fold="contractsGroup"/);assert.match(html,/data-dashboard-fold="recent"/);
 assert.doesNotMatch(html,/<details[^>]*\sopen(?:[\s>])/);assert.match(html,/2\.000,00/);assert.match(html,/1\.960,00/);
});
test('opened details persist across rerenders while other sections remain collapsed',()=>{
 const run=setup();run("dashboardOpen.add('availableBalance');dashboardOpen.add('reportsGroup')");
 const html=run('dashboard()');assert.match(html,/data-dashboard-fold="availableBalance" open>/);assert.match(html,/data-dashboard-fold="reportsGroup" open>/);assert.doesNotMatch(html,/data-dashboard-fold="recent" open>/);assert.match(html,/data-dashboard-fold="filters">/);
});
