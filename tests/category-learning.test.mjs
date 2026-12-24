import assert from 'node:assert/strict';
import {test} from 'node:test';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';
import {webcrypto} from 'node:crypto';
import {categorize,refreshCategoryAssignments,mergeBackgroundRows,mergeProtectedCategory} from '../supabase/functions/myfinance/bank-background.mjs';
let counter=0;
const tx=(name,purpose,amount=-20,extra={})=>({id:'id'+(++counter),date:'2026-12-01',name,purpose,amount,category:categorize(name,purpose,amount),...extra});
const manual=(name,purpose,category,subcategory='',amount=-20)=>tx(name,purpose,amount,{category,subcategory,manualCategory:true,categoryChangedAt:100});
const state=(...tx)=>({tx,records:{},categoryRules:[],customCategories:[{name:'Hausbedarf',kind:'out'}]});
test('learns single confirmed purpose and custom subcategory without requiring a collection rule',()=>{
 const a=manual('Händler XYZ','Monatsbeitrag Mitgliedschaft 1289','Hausbedarf','Verein');
 const b=tx('Händler XYZ','Monatsbeitrag Mitgliedschaft 9876'),c=tx('Händler XYZ','Andere Leistung');
 const model=state(a,b,c);const stats=refreshCategoryAssignments(model);
 assert.equal(b.category,'Hausbedarf');assert.equal(b.subcategory,'Verein');assert.equal(b.categoryOrigin,'history');assert.equal(b.manualCategory,undefined);
 assert.notEqual(c.category,'Hausbedarf');assert.ok(stats.review.some(r=>r.id===c.id));
 assert.equal(a.manualCategory,true);assert.equal(stats.learned,1);
 refreshCategoryAssignments(model);assert.notEqual(c.category,'Hausbedarf');
});
test('same provider with different purposes, contracts and payment directions stays distinct',()=>{
 const a=manual('Versicherungsanbieter','Kundennummer 12345 Dezember','Auto & Mobilität','Versicherung');
 const b=tx(a.name,'Kundennummer 12345 Januar'),c=tx(a.name,'Kundennummer 98765 Januar'),d=tx(a.name,'Kundennummer 12345 Erstattung',20);
 refreshCategoryAssignments(state(a,b,c,d));assert.equal(b.category,a.category);assert.equal(b.subcategory,a.subcategory);assert.notEqual(c.category,a.category);assert.notEqual(d.category,a.category);
});
test('consistent independent direct merchant confirmations can classify varying descriptions; conflicts are reviewed',()=>{
 const a=manual('Salon ABC','Haarschnitt','Beauty & Pflege','Frisör'),b=manual('Salon ABC','Waschen Föhnen','Beauty & Pflege','Frisör'),c=tx('Salon ABC','Styling');
 const s=state(a,b,c);refreshCategoryAssignments(s);assert.equal(c.subcategory,'Frisör');
 const d=manual(a.name,'Farbe','Shopping','Produkte'),e=tx(a.name,'Neue Leistung');
 s.tx.push(d,e);const stats=refreshCategoryAssignments(s);assert.ok(stats.review.some(x=>x.id===e.id));assert.equal(d.category,'Shopping');assert.equal(a.category,'Beauty & Pflege');assert.equal(c.category,'Beauty & Pflege');
});
test('PayPal and Amazon marketplace transactions learn only distinguishable types',()=>{
 const a=manual('PayPal','Apple.com/bill 1234','Streaming & Abos','Software'),b=tx('PayPal','Apple 5678'),c=tx('PayPal','Danke für Ihren Einkauf'),d=tx('PayPal','Netflix'),e=tx('PayPal','Apple Store');
 const f=manual('Amazon','Amazon Prime Beitrag','Streaming & Abos','Mitgliedschaft'),g=tx('Amazon','AMZN Prime 1234'),h=tx('Amazon','Amazon Mktp DE 1234');
 const stats=refreshCategoryAssignments(state(a,b,c,d,e,f,g,h));
 assert.equal(b.subcategory,'Software');assert.equal(c.category,'Shopping');assert.equal(d.subcategory,undefined);assert.equal(e.category,'Shopping');assert.equal(g.subcategory,'Mitgliedschaft');assert.equal(h.category,'Shopping');assert.ok(stats.review.some(x=>x.id===c.id));assert.ok(stats.review.some(x=>x.id===h.id));
});
test('internal transfers, manual corrections and separately categorized income/refunds are preserved',()=>{
 const a=manual('PayPal','Apple','Shopping','Erstattung',20),b=tx('PayPal','Apple.com/bill',20),c=tx('PayPal','Apple',-20),d=tx('PayPal','Apple',20,{ownTransfer:true,category:'Umbuchung'}),e=tx('PayPal','Apple',20,{ownParty:true}),f=tx('Amazon','Rückerstattung Bestellung',20);
 refreshCategoryAssignments(state(a,b,c,d,e,f));assert.equal(b.subcategory,'Erstattung');assert.equal(c.category,'Streaming & Abos');assert.equal(d.category,'Umbuchung');assert.equal(e.category,'Einnahmen');assert.equal(f.category,'Shopping');
 const stale={...a,category:'Einnahmen',manualCategory:false,categoryChangedAt:1,categoryOrigin:'standard'};assert.equal(mergeProtectedCategory(a,stale).category,'Shopping');
 const newer={...a,category:'Hausbedarf',categoryChangedAt:200};assert.equal(mergeProtectedCategory(a,newer).category,'Hausbedarf');
});
test('background bank imports learn personal categories and browser applies identical results',()=>{
 const a=manual('PayPal','Apple 1234','Streaming & Abos','Software');const s=state(a);
 const row={date:'2026-12-24',name:'PayPal',purpose:'Apple.com/bill 4567',amount:-20,source:'Haspa',accountId:'a',reference:'a'};
 mergeBackgroundRows(s,[row]);assert.equal(s.tx[1].subcategory,'Software');assert.equal(s.tx[1].categoryOrigin,'history');
 const stub={addEventListener(){},querySelector(){return stub},hidden:true},cache=new Map();
 const ctx=vm.createContext({document:stub,window:stub,location:{search:''},localStorage:{getItem:k=>cache.get(k),setItem:(k,v)=>cache.set(k,v)},crypto:webcrypto,TextEncoder,TextDecoder,Intl,URL,URLSearchParams,btoa,atob,setTimeout,clearTimeout,console});
 vm.runInContext(readFileSync(new URL('../public/app.js',import.meta.url),'utf8').replace('void initializeApp(callbackResult);',''),ctx);
 const source=state(a,tx('PayPal','Apple.com/bill 4567'),tx('PayPal','Danke für Ihren Einkauf'),manual('Händler','Abo Internet','Hausbedarf','Test'),tx('Händler','Abo Internet'));
 const client=JSON.parse(vm.runInContext('(()=>{const sample='+JSON.stringify(source)+';const stats=refreshCategoryAssignments(sample);return JSON.stringify({sample,stats})})()',ctx));
 const stats=refreshCategoryAssignments(source);assert.deepEqual(client.sample,source);assert.deepEqual(client.stats,stats);
});
