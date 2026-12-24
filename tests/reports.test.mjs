import {test} from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import {webcrypto} from 'node:crypto';
import {readFileSync} from 'node:fs';
import {normalizeReportLayout,newestReportLayout} from '../supabase/functions/myfinance/bank-server.mjs';
function setup(){const stub={addEventListener(){},querySelector(){return stub},hidden:true};const cache=new Map();const ctx=vm.createContext({document:stub,window:stub,location:{search:''},localStorage:{getItem:k=>cache.get(k),setItem:(k,v)=>cache.set(k,v)},crypto:webcrypto,TextEncoder,TextDecoder,Intl,URL,URLSearchParams,btoa,atob,setTimeout,clearTimeout,console});vm.runInContext(readFileSync(new URL('../public/app.js',import.meta.url),'utf8').replace('void initializeApp(callbackResult);',''),ctx);return s=>vm.runInContext(s,ctx)}
test('comparison respects selected account, time, classification, net refunds and excludes transfers',()=>{
 const run=setup();run(`st.range={from:'2026-10-01',to:'2026-12-24'};st.tx=[
 {...makeTx('2026-10-02','Gehalt',2000,'','','','Haspa'),category:'Einnahmen'},
 {...makeTx('2026-10-03','Miete',-700,'','','','Haspa'),category:'Wohnen & Miete',subcategory:'Miete'},
 {...makeTx('2026-10-04','Amazon',-100,'','','','Vivid'),category:'Shopping'},
 {...makeTx('2026-10-05','Amazon',25,'','','','Vivid'),category:'Shopping'},
 {...makeTx('2026-10-06','Vivid',-300,'','','','Haspa'),category:'Umbuchung'},
 {...makeTx('2026-10-06','Haspa',300,'','','','Vivid'),category:'Umbuchung'},
 {...makeTx('2026-11-02','Gehalt',2100,'','','','Haspa'),category:'Einnahmen'},
 {...makeTx('2026-09-01','Alt',-999,'','','','Haspa'),category:'Shopping'}
 ];st.coverage=[{source:'Haspa',from:'2026-10-01',to:'2026-11-30'},{source:'Vivid',from:'2026-10-01',to:'2026-10-31'}];`);
 const cells=JSON.parse(run("JSON.stringify(reportBuckets({...defaultReportView(),series:[defaultReportSeries('in'),defaultReportSeries('out'),defaultReportSeries('net')]}).map(r=>r.cells.map(c=>c.value)))"));
 assert.deepEqual(cells,[[2000,775,1225],[2100,0,2100],[null,null,null]]);
 const custom=JSON.parse(run(`JSON.stringify(reportBuckets({...defaultReportView(),group:'total',series:[{metric:'out',category:'Wohnen & Miete',sub:subKey('Wohnen & Miete','Miete'),source:'Haspa'},{metric:'out',category:'Shopping',sub:'all',source:'Vivid'}]}).map(r=>r.cells.map(c=>[c.value,c.rows.length])))`));
 assert.deepEqual(custom,[[[700,1],[75,2]]]);run("st.sourceFilter='Haspa'");assert.equal(run("reportBuckets({...defaultReportView(),group:'total',series:[{...defaultReportSeries(),source:'Vivid'}]})[0].cells[0].value"),null);
 assert.equal(run("st.tx.length"),8);assert.match(run("reportCard(defaultReportView())"),/report-drill/);
});
test('confirmed obligations, candidates, and excluded non-contracts use all history and correct shares',()=>{
 const run=setup();run(`st.tx=[...['09','10','11'].flatMap(m=>[
 {...makeTx('2026-'+m+'-05','Versicherung',-90,'Vertrag','','','Haspa'),category:'Versicherungen'},
 {...makeTx('2026-'+m+'-05','Joyn',-10,'Abo','','','Haspa'),category:'Streaming & Abos'},
 {...makeTx('2026-'+m+'-05','Friseur',-50,'','','','Haspa'),category:'Beauty & Pflege'}
 ])];let insurance=groups(true).find(g=>g.name==='Versicherung');st.records[insurance.key]={contract:'yes',paymentInterval:'Monatlich'};st.range={from:'2026-12-01',to:'2026-12-24'};`);
 const html=run('obligationOverview()');assert.match(html,/90,00/);assert.match(html,/10,00/);assert.match(html,/100,00/);assert.match(html,/90\s?%/);assert.doesNotMatch(html,/Friseur/);
 run(`let joyn=groups(true).find(g=>g.name==='Joyn');st.records[joyn.key]={contract:'no'};`);assert.equal(run('obligationGroups().length'),1);assert.equal(run('obligationGroups()[0].monthly'),90);
});
test('report preferences are bounded, versioned and restored by client and server',()=>{
 const run=setup();const saved={updatedAt:123,views:[{id:'one',title:'Kategorien',group:'category',type:'line',series:[{metric:'out',category:'Shopping',sub:'all',source:'all'}]}]};const normalized=normalizeReportLayout(saved);assert.equal(normalized.views[0].type,'bar');assert.deepEqual(newestReportLayout(saved,undefined),normalized);assert.deepEqual(newestReportLayout(saved,{views:[],updatedAt:124}),{views:[],updatedAt:124});
 run('st.reportLayout='+JSON.stringify(saved));assert.deepEqual(JSON.parse(run('captureSnapshot()')).state.reportLayout,normalized);
 assert.equal(run("mergeArchiveData(validateSnapshot(archiveSnapshot()),{...validateSnapshot(archiveSnapshot()),reportLayout:{views:[],updatedAt:124}}).reportLayout.views.length"),0);
 assert.match(run('dashboard()'),/Meine Auswertungen/);
});
