'use strict';
// Keep this identifier and public/version.json in sync for every production release.
const APP_VERSION='2026.12.31.3';
let availableRelease=null,releaseCheckRunning=false,releaseUpdating=false;
function versionParts(v){return typeof v==='string'&&/^\d{1,4}(?:\.\d{1,4}){2,3}$/.test(v)?v.split('.').map(Number):null}
function isNewerVersion(candidate,current=APP_VERSION){
 const a=versionParts(candidate),b=versionParts(current);if(!a||!b)return false;
 for(let i=0;i<Math.max(a.length,b.length);i++){const delta=(a[i]||0)-(b[i]||0);if(delta)return delta>0}return false;
}
function releaseInfoHTML(){
 if(availableRelease)return `<div class="release-available"><div><b>Neue Version ${esc(availableRelease.version)} verfügbar</b><div class="sub">${esc(availableRelease.summary||'Die neue Version kann jetzt geladen werden.')}</div></div>${btn(releaseUpdating?'Wird gespeichert…':'App aktualisieren','app-update','primary',releaseUpdating?'disabled':'','download')}</div>`;
 return `<div class="release-current"><span>Version ${APP_VERSION}</span><button class="release-check" type="button" data-action="app-check-update" ${releaseCheckRunning?'disabled':''}>${releaseCheckRunning?'Prüfe…':'Auf Updates prüfen'}</button></div>`;
}
function refreshReleaseUI(){const el=$('#releaseinfo');if(el)el.innerHTML=releaseInfoHTML()}
async function checkForUpdate(manual=false){
 if(releaseCheckRunning)return;releaseCheckRunning=true;if(manual)refreshReleaseUI();
 try{const res=await fetch('/version.json',{cache:'no-store',headers:{Accept:'application/json'}});if(!res.ok)throw Error('Release nicht erreichbar');const published=await res.json();if(!versionParts(published?.version))throw Error('Ungültige Versionsinformation');availableRelease=isNewerVersion(published.version)?{version:published.version,summary:typeof published.summary==='string'?published.summary.slice(0,200):''}:null;if(manual&&!availableRelease)toast('Du verwendest die aktuelle Version.');}
 catch{if(manual)toast('Versionsprüfung momentan nicht möglich. Bitte später erneut versuchen.')}
 finally{releaseCheckRunning=false;refreshReleaseUI()}
}
async function updateApplication(){
 if(releaseUpdating||!availableRelease)return;
 if(modalState||bank.running||cacheInfo.loading||archiveInfo.loading)return toast('Bitte schließe offene Eingaben ab und warte, bis der Abruf beendet ist.');
 if(!archiveInfo.ready&&!cacheInfo.ready)return toast('Archiv noch nicht verfügbar. Bitte später aktualisieren.');
 releaseUpdating=true;refreshReleaseUI();
 try{const saved=await saveLocalSnapshot();if(!saved||bank.running||modalState){toast('Bitte Daten zuerst sichern und offene Vorgänge beenden.');return}location.reload()}
 catch{toast('Aktualisierung nicht möglich. Deine aktuelle Version bleibt geöffnet.')}
 finally{releaseUpdating=false;refreshReleaseUI()}
}
const $=s=>document.querySelector(s), esc=(x='')=>String(x??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c])), eur=n=>new Intl.NumberFormat('de-DE',{style:'currency',currency:'EUR'}).format(Number(n)||0), num=n=>new Intl.NumberFormat('de-DE').format(n), datefmt=d=>d?new Date(d+'T12:00:00').toLocaleDateString('de-DE'):'Unbekannt', days=(a,b)=>(Date.parse(b)-Date.parse(a))/864e5, round=n=>Math.round(n*100)/100, clean=s=>String(s||'').trim(), normalize=s=>clean(s).toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/[^a-z0-9]/g,''), byDate=(a,b)=>a.date.localeCompare(b.date), median=a=>{let b=[...a].sort((a,b)=>a-b);return b.length?(b[(b.length-1)>>1]+b[b.length>>1])/2:0};
const paths={finance:'<path d="M3 20h18M5 15l4-4 4 3 6-8m-4 0h4v4"/>',home:'<rect x="3" y="3" width="7" height="7" rx="1"/><rect x="14" y="3" width="7" height="7" rx="1"/><rect x="3" y="14" width="7" height="7" rx="1"/><rect x="14" y="14" width="7" height="7" rx="1"/>',transactions:'<path d="M4 7h15m-4-4 4 4-4 4M20 17H5m4-4-4 4 4 4"/>',contracts:'<path d="M6 3h9l4 4v14H6zM15 3v5h4M9 12h7M9 16h7"/>',target:'<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="5"/><circle cx="12" cy="12" r="1"/>',settings:'<circle cx="12" cy="12" r="3"/><path d="m9 3-.8 2.4-2.5 1L3 6l-1 3 2 2v2l-2 2 1 3 2.7-.4 2.5 1L9 21h6l.8-2.4 2.5-1 2.7.4 1-3-2-2v-2l2-2-1-3-2.7.4-2.5-1L15 3z"/>',bank:'<path d="M3 9 12 3l9 6v2H3zM5 11v7m5-7v7m4-7v7m5-7v7M3 21h18"/>',up:'<path d="M7 17 17 7M7 7h10v10"/>',down:'<path d="M7 7 17 17M7 17h10V7"/>',wallet:'<rect x="3" y="5" width="18" height="15" rx="2"/><path d="M3 8h18m-6 4h6v5h-6z"/>',upload:'<path d="M12 16V4m-5 5 5-5 5 5M4 16v4h16v-4"/>',mail:'<rect x="3" y="5" width="18" height="14" rx="2"/><path d="m3 6 9 7 9-7"/>',shield:'<path d="m12 3 8 3v6c0 4-3 7-8 9-5-2-8-5-8-9V6zM9 12l2 2 4-4"/>',spark:'<path d="m12 3 2.5 6.5L21 12l-6.5 2.5L12 21l-2.5-6.5L3 12l6.5-2.5z"/>',close:'<path d="m6 6 12 12M18 6 6 18"/>',search:'<circle cx="10" cy="10" r="6"/><path d="m15 15 5 5"/>',check:'<path d="m5 12 4 4L19 6"/>',edit:'<path d="m4 20 4-1L20 7l-4-4L4 15zM13 6l4 4"/>',calendar:'<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M3 10h18M8 3v4m8-4v4"/>',download:'<path d="M12 4v12m-5-5 5 5 5-5M4 17v4h16v-4"/>',people:'<circle cx="12" cy="8" r="4"/><path d="M4 21v-2a7 7 0 0 1 7-7h2a7 7 0 0 1 7 7v2"/>'};
const icon=n=>`<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${paths[n]||paths.home}</svg>`;
const baseCategories=['Wohnen & Miete','Lebensmittel','Auto & Mobilität','Versicherungen','Energie & Nebenkosten','Internet & Mobilfunk','Streaming & Abos','Beauty & Pflege','Shopping','Freizeit & Gastronomie','Gesundheit','Finanzen & Gebühren','Sonstiges','Einnahmen','Umbuchung'];
const colors=['#087c72','#76b9a2','#7194bd','#e4b46c','#aab8cf','#bc92bd','#d58d87','#84c3d5','#aeb280','#d5a89e','#97a8a2','#c9a9cc','#b8c5c3'];
// Category rules distinguish processors and purchase types instead of grouping every payment by payee.
function paymentProcessor(name){
 const n=String(name||'').trim().toLowerCase();
 return [/\bpaypal\b/,/\bklarna\b/,/\bstripe\b/,/\bmollie\b/,/\badyen\b/,/\bsumup\b/,/\bsquare\b/].map((re,i)=>re.test(n)?['paypal','klarna','stripe','mollie','adyen','sumup','square'][i]:'').find(Boolean)||'';
}
function purposeMerchant(purpose){
 const p=String(purpose||'').toLowerCase();
 if(/\bapple\s+(?:store|hardware|iphone|macbook|ipad)\b/.test(p)&&!/apple\.com\/bill|itunes|app store/.test(p))return ['apple-retail','Shopping'];
 const list=[
 ['apple-digital',/\bapple\b|\bitunes\b|\bapp\s+store\b/,'Streaming & Abos'],
 ['netflix',/\bnetflix\b/,'Streaming & Abos'],['joyn',/\bjoyn\b/,'Streaming & Abos'],['spotify',/\bspotify\b/,'Streaming & Abos'],
 ['disney',/\bdisney\b/,'Streaming & Abos'],['dazn',/\bdazn\b/,'Streaming & Abos'],['prime-video',/\b(?:prime\s+video|amazon\s+prime|amzn\s+prime)\b/,'Streaming & Abos'],['youtube-premium',/\byoutube\s+premium\b/,'Streaming & Abos'],['openai',/\bopenai\b|\bchatgpt\b/,'Streaming & Abos'],
 ['amazon',/\bamazon\b/,'Shopping'],['zalando',/\bzalando\b/,'Shopping'],['ebay',/\bebay\b/,'Shopping'],['ikea',/\bikea\b/,'Shopping'],
 ['rewe',/\brewe\b/,'Lebensmittel'],['edeka',/\bedeka\b/,'Lebensmittel'],['aldi',/\baldi\b/,'Lebensmittel'],['lidl',/\blidl\b/,'Lebensmittel'],['rossmann',/\brossmann\b/,'Beauty & Pflege'],['douglas',/\bdouglas\b/,'Beauty & Pflege']
 ];
 const m=list.find(x=>x[1].test(p));return m?[m[0],m[2]]:null;
}
function purposeSignature(purpose){
 const s=String(purpose||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase()
 .replace(/\b(?:referenz|transaktions(?:nummer|code|\s*id)|transaction\s*id|belegnummer|bestellnummer|mandatsreferenz|end-to-end-id)\s*[:#-]?\s*[a-z\d][a-z\d._/-]{3,}/gi,' ')
 .replace(/\b(?:pp[. ]?\d+[. ]?pp|(?=[a-z\d]{9,}\b)(?=[a-z\d]*\d)[a-z\d]+)\b/g,' ')
 .replace(/\b\d+(?:[.,:/-]\d+)*\b/g,' ').replace(/[^a-z]+/g,' ').replace(/\s+/g,' ').trim();
 return s.length>=3&&s.length<=220&&!/^(paypal|klarna|stripe|zahlung|lastschrift|online|einkauf|payment|purchase|kartenzahlung|sepa lastschrift)$/.test(s)?s:'';
}
function categoryRuleKey(t){
 if(!t||!Number.isFinite(t.amount)||!t.amount||t.ownTransfer||t.category==='Umbuchung')return '';
 const processor=paymentProcessor(t.name),payee=processor||normalize(t.name),sig=purposeSignature(t.purpose),merchant=purposeMerchant(t.name+' '+t.purpose);
 if(!payee)return '';
 // A recognized processor merchant takes precedence over boilerplate purchase text.
 const scope=processor?(merchant?'merchant:'+merchant[0]:sig?'purpose:'+sig:''):(sig?'purpose:'+sig:'payee');
 if(!scope)return '';return JSON.stringify([t.amount>0?'in':'out',payee,scope]);
}
function normalizeCategoryRules(items,allowed){
 const rules=new Map();
 for(const r of Array.isArray(items)?items:[]){
  if(!r||typeof r.key!=='string'||r.key.length>500||typeof r.category!=='string'||!r.category||r.category.length>100||r.category==='Umbuchung'||(allowed&&!allowed.includes(r.category))||!Number.isSafeInteger(r.updatedAt)||r.updatedAt<0)continue;
  const item={key:r.key,category:r.category,subcategory:typeof r.subcategory==='string'?r.subcategory.slice(0,60):'',updatedAt:r.updatedAt};
  if(!rules.has(item.key)||rules.get(item.key).updatedAt<item.updatedAt)rules.set(item.key,item);
 }return [...rules.values()].sort((a,b)=>b.updatedAt-a.updatedAt).slice(0,500);
}
function mergeCategoryRules(oldRules,newRules,allowed){return normalizeCategoryRules([...(Array.isArray(oldRules)?oldRules:[]),...(Array.isArray(newRules)?newRules:[])],allowed)}
function applyCategoryRule(t,rules){
 if(t.manualCategory||t.ownTransfer||t.category==='Umbuchung')return false;
 const k=categoryRuleKey(t),r=k&&(rules instanceof Map?rules.get(k):Array.isArray(rules)&&rules.find(x=>x.key===k));
 if(!r)return false;t.category=r.category;t.subcategory=r.subcategory||'';t.manualCategory=true;t.categoryChangedAt=r.updatedAt;t.categoryRuleKey=k;t.categoryOrigin='rule';t.categoryReason='Gespeicherte persönliche Sammelregel';return true;
}
function categorize(name,purpose,amount){let t=(name+' '+purpose).toLowerCase();if(amount>0)return 'Einnahmen';const merchant=purposeMerchant(name+' '+purpose);if(merchant&&(paymentProcessor(name)||merchant[0]==='prime-video'||merchant[0]==='apple-digital'||merchant[0]==='apple-retail'))return merchant[1];let rules=[['Wohnen & Miete',/miete|vermieter|hausverwaltung|wohnungsbau|mietzahlung/],['Versicherungen',/versicherung|allianz|huk|axa |devk|vgh|verti|cosmosdirekt|ergo|r\+v/],['Energie & Nebenkosten',/strom|stadtwerk|e\.on|vattenfall|gasversorgung|wasserwerk|energie|abschlag.*gas/],['Internet & Mobilfunk',/telekom|vodafone|mobilfunk|internet|o2 |1&1|freenet|sim.de/],['Streaming & Abos',/joyn|netflix|spotify|disney|prime video|dazn|sky |apple\.com\/bill|youtube premium|abo.*stream|chatgpt|openai/],['Lebensmittel',/aldi|lidl|rewe|edeka|netto|penny|kaufland|supermarkt|lebensmittel|bäckerei|baeckerei/],['Beauty & Pflege',/rossmann|dm drogerie|douglas|parfüm|parfum|friseur|frisör|frisoer|barber|kosmetik|beauty/],['Auto & Mobilität',/tankstelle|aral|shell|jet |autohaus|kfz|parkhaus|fahrzeug|leasing|bahn|laden.*auto|enbw mobil/],['Gesundheit',/apothek|arzt|zahnarzt|physio|krankenkasse|gesundheit/],['Finanzen & Gebühren',/kreditrate|darlehen|kontoführung|kontofuehrung|gebühr|gebuehr|zins/],['Freizeit & Gastronomie',/restaurant|café|cafe|lieferando|kino|fitness|hotel|gasthaus|burger|bistro|mcdonald/],['Shopping',/amazon|zalando|ikea|ebay|otto|shop|paypal/]];return rules.find(r=>r[1].test(t))?.[0]||'Sonstiges'}
function reference(s){return clean(s).match(/(?:kundennummer|kunden[- ]?(?:nr\.?|nummer)|kdnr\.?|kd[- ]?nr\.?|customer[- ]?id|vertrags[- ]?(?:nr\.?|nummer)|policennummer|versicherungsschein(?:nummer)?|mandatsreferenz|mandat[- ]?ref|mref|kundenkonto)\s*[:=\/\-]?\s*([A-Z0-9][A-Z0-9.\/_-]{2,35})/i)?.[1]?.replace(/[.,]$/,'')||''};
function makeTx(date,name,amount,purpose='',iban='',bic='',source='') {return{id:crypto.randomUUID(),date,name:clean(name)||'Unbekannter Empfänger',amount:round(amount),purpose:clean(purpose),iban:clean(iban).replace(/\s/g,'').toUpperCase(),bic:clean(bic).toUpperCase(),category:categorize(name,purpose,amount),source:clean(source)}}

// Dashboard visibility is a presentation preference only; never filter transaction/contract data with it.
function normalizeReportLayout(value){
 const valid=value&&Array.isArray(value.views)&&Number.isSafeInteger(value.updatedAt)&&value.updatedAt>=0;
 if(!valid)return {views:[{id:'overview',title:'Einnahmen & Ausgaben',group:'month',type:'bar',series:[{metric:'in',category:'all',sub:'all',source:'all'},{metric:'out',category:'all',sub:'all',source:'all'}]}],updatedAt:0};
 const str=(v,max,fallback)=>typeof v==='string'&&v.trim()&&v.length<=max&&!/[\x00-\x1f\x7f]/.test(v)?v:fallback,seen=new Set(),views=[];
 for(const raw of value.views.slice(0,6)){if(!raw||typeof raw!=='object')continue;const id=str(raw.id,80,'');if(!id||seen.has(id))continue;const group=['month','category','subcategory','account','total'].includes(raw.group)?raw.group:'month';const type=raw.type==='table'?'table':raw.type==='line'&&group==='month'?'line':'bar';
 const series=(Array.isArray(raw.series)?raw.series:[]).slice(0,3).filter(s=>s&&['in','out','net'].includes(s.metric)).map(s=>({metric:s.metric,category:str(s.category,100,'all'),sub:str(s.sub,250,'all'),source:str(s.source,300,'all')}));
 if(!series.length)continue;seen.add(id);views.push({id,title:str(raw.title,80,'Meine Auswertung'),group,type,series})}
 return {views,updatedAt:value.updatedAt};
}
function newestReportLayout(a,b){const x=normalizeReportLayout(a),y=normalizeReportLayout(b);return y.updatedAt>x.updatedAt?y:x}

const dashboardGroups=[
 {title:'Finanzübersicht',items:[['availableBalance','Guthaben & Trendbarometer'],['income','Einnahmen'],['expenses','Ausgaben'],['surplus','Überschuss'],['reports','Diagramme & eigene Auswertungen'],['cashflow','Klassisch: Einnahmen & Ausgaben'],['categories','Klassisch: Ausgaben nach Kategorien'],['analysis','Gezielte Auswertung'],['recent','Letzte Buchungen']]},
 {title:'Verträge',items:[['obligations','Vertragsverpflichtungen (Diagramm)'],['contractCosts','Geschätzte Vertragskosten'],['deadlines','Kündigungsfristen & Vertragsende'],['contractOpen','Vertragskandidaten mit offenen Informationen']]},
 {title:'Konten & Daten',items:[['bankStatus','Kontostatus'],['dailySync','Automatischer Bankabruf'],['archive','Privates Umsatzarchiv'],['transfers','Eigenüberträge']]},
];
const DASHBOARD_IDS=dashboardGroups.flatMap(g=>g.items.map(([id])=>id));
const DASHBOARD_CONTRACT_IDS=dashboardGroups[1].items.map(([id])=>id);
const OLD_CHART_IDS=['cashflow','categories'];
// Open panels remain open through live account refreshes; a fresh visit starts compact.
const dashboardOpen=new Set();
function dashboardChevron(){return '<svg class="dashboard-chevron" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m6 9 6 6 6-6"/></svg>'}
function dashboardFold(id,title,meta,body,{warning=false,flat=false,nested=false}={}){
 return `<details class="card dashboard-fold ${nested?'dashboard-fold-nested':''}" data-dashboard-fold="${esc(id)}"${dashboardOpen.has(id)?' open':''}><summary><span class="dashboard-fold-title">${esc(title)}</span>${meta?`<span class="dashboard-fold-meta ${warning?'dashboard-warning':''}">${esc(meta)}</span>`:'<span></span>'}${dashboardChevron()}</summary><div class="dashboard-fold-body ${flat?'dashboard-fold-body-flat':''}">${body}</div></details>`;
}
function dashboardFoldList(items){return '<div class="dashboard-fold-list">'+items.join('')+'</div>'}
function dashboardMetric(label,value,cls,action,attrs=''){
 return `<button class="dashboard-metric" type="button" data-action="${action}" ${attrs}><span class="dashboard-metric-label">${esc(label)}</span><span class="dashboard-metric-value ${cls}">${esc(value)}</span><span class="dashboard-metric-link" aria-hidden="true">↗</span></button>`;
}
function dashboardCollapseControl(){return `<button type="button" class="linkbtn dashboard-collapse" id="dashboard-collapse-all" data-action="dashboard-collapse-all" ${dashboardOpen.size?'':'hidden'}>Alles einklappen</button>`}
document.addEventListener('toggle',event=>{
 const d=event.target;if(!d?.matches?.('details[data-dashboard-fold]')||!d.isConnected)return;
 if(d.open)dashboardOpen.add(d.dataset.dashboardFold);else dashboardOpen.delete(d.dataset.dashboardFold);
 if(d.dataset.dashboardFold==='reportsGroup'&&d.open){const node=$('#chart-explorer');if(node&&!node.dataset.ready)refreshExplorer();}
 const control=$('#dashboard-collapse-all');if(control)control.hidden=!dashboardOpen.size;
},true);
function collapseDashboard(){dashboardOpen.clear();document.querySelectorAll('details[data-dashboard-fold][open]').forEach(d=>d.open=false);const control=$('#dashboard-collapse-all');if(control)control.hidden=true;}
function normalizeDashboardLayout(value){
 if(!value||typeof value!=='object'||!Array.isArray(value.hidden))return {hidden:[...DASHBOARD_CONTRACT_IDS.filter(id=>id!=='obligations'),...OLD_CHART_IDS],updatedAt:0,layoutVersion:2};
 return {hidden:DASHBOARD_IDS.filter(id=>value.hidden.includes(id)||value.layoutVersion!==2&&OLD_CHART_IDS.includes(id)),updatedAt:Number.isSafeInteger(value.updatedAt)&&value.updatedAt>=0?value.updatedAt:0,layoutVersion:2};
}
function newestDashboardLayout(remote,local){
 const a=normalizeDashboardLayout(remote),b=normalizeDashboardLayout(local);return b.updatedAt>a.updatedAt?b:a;
}
function dashboardVisible(id,layout=st.dashboardLayout){return !normalizeDashboardLayout(layout).hidden.includes(id)}
function dashboardLayoutFromVisible(visible,previous=st.dashboardLayout,now=Date.now()){
 const hidden=DASHBOARD_IDS.filter(id=>!visible.includes(id)),old=normalizeDashboardLayout(previous);
 return {hidden,updatedAt:Math.max(now,old.updatedAt+1),layoutVersion:2};
}

let st={accountPolicies:{},tx:[],records:{},demo:false,year:'all',period:'all',page:'home',q:'',cat:'all',kind:'all',contractQ:'',contractStatus:'all',budget:'',person:'',mail:'device',importName:'Kein Import',txLimit:60,txSort:'date-desc',txAmountMin:'',txAmountMax:'',sourceFilter:'all',importSource:'Haspa',excludeTransfers:false,drillLabel:'',coverage:[],range:null,lastGoodRange:null,customCategories:[],subCategories:[],subFilter:'all',analysisSub:'all',analysisCategory:'all',analysisQuery:'',dashboardLayout:normalizeDashboardLayout(null),reportLayout:normalizeReportLayout(null),categoryRules:[]};
const NEW_CATEGORY='__new_category__';
const categoryName=value=>String(value??'').normalize('NFKC').trim().replace(/ +/g,' ');
const categoryKey=value=>categoryName(value).toLocaleLowerCase('de-DE');
function validCategoryName(value){let name=categoryName(value);return name.length>0&&name.length<=60&&!/[\p{Cc}\p{Cf}]/u.test(name)&&!['all',NEW_CATEGORY].includes(categoryKey(name))}
function normalizeCustomCategories(items){
 if(items==null)return [];
 if(!Array.isArray(items)||items.length>200)throw Error('Ungültige eigene Kategorien.');
 const seen=new Set(baseCategories.map(categoryKey)),out=[];
 for(const item of items){const name=categoryName(item?.name),kind=item?.kind,key=categoryKey(name);
  if(!validCategoryName(name)||!['in','out'].includes(kind)||seen.has(key))throw Error('Ungültige oder doppelte Kategorie.');
  seen.add(key);out.push({name,kind});
 }
 return out;
}
function allCategories(custom=st.customCategories){return [...baseCategories,...custom.map(c=>c.name)]}
function createCategory(value,kind){
 const name=categoryName(value);
 if(!validCategoryName(name))throw Error('Bitte einen Kategorienamen mit 1–60 Zeichen eingeben.');
 if(!['in','out'].includes(kind))throw Error('Bitte Einnahmen oder Ausgaben wählen.');
 if(allCategories().some(c=>categoryKey(c)===categoryKey(name)))throw Error('Diese Kategorie gibt es bereits. Bitte wähle sie aus.');
 if(st.customCategories.length>=200)throw Error('Maximal 200 eigene Kategorien möglich.');
 st.customCategories.push({name,kind});return name;
}
const defaultSubcategories=new Map([['Wohnen & Miete',['Miete','Versicherung','Nebenkosten','Instandhaltung']],['Auto & Mobilität',['Versicherung','Kraftstoff / Laden','Steuer','Wartung']],['Lebensmittel',['Supermarkt','Bäckerei']],['Beauty & Pflege',['Frisör','Kosmetik']],['Streaming & Abos',['Streaming','Software','Mitgliedschaft']],['Einnahmen',['Zinsen','Dividenden']],['Umbuchung',['Wertpapierkauf','Wertpapierverkauf','Ein- / Auszahlung','Kreditkartenausgleich','Ungeklärt']]]);
function normalizeSubcategories(items,tx=[],allowed=allCategories()){
 const map=new Map(),parents=new Map(allowed.map(c=>[categoryKey(c),c]));
 const add=(parent,name)=>{parent=parents.get(categoryKey(parent));name=categoryName(name);if(!parent||!validCategoryName(name))return;let k=JSON.stringify([parent,categoryKey(name)]);if(!map.has(k)&&map.size<1000)map.set(k,{parent,name})};
 for(let c of Array.isArray(items)?items:[])if(c)add(c.parent,c.name);
 for(let t of tx)if(t?.subcategory)add(t.category,t.subcategory);
 return [...map.values()];
}
function subcategoryNames(parent){let list=[...(defaultSubcategories.get(parent)||[]),...st.subCategories.filter(x=>x.parent===parent).map(x=>x.name)],seen=new Set();return list.filter(x=>{let k=categoryKey(x);if(seen.has(k))return false;seen.add(k);return true}).sort((a,b)=>a.localeCompare(b,'de'))}
function rememberSubcategory(parent,value){let name=categoryName(value);if(!name)return '';if(!validCategoryName(name))throw Error('Bitte eine gültige Unterkategorie mit höchstens 60 Zeichen eingeben.');let old=subcategoryNames(parent).find(c=>categoryKey(c)===categoryKey(name));if(old)return old;if(st.subCategories.length>=1000)throw Error('Maximal 1000 eigene Unterkategorien möglich.');st.subCategories.push({parent,name});return name}
function subKey(parent,sub=''){return JSON.stringify([parent,sub||''])}
function subFilterOptions(parent='all',selected='all'){
 const p=parent==='all'?allCategories():[parent];let options='<option value="all">Alle Unterkategorien</option>';
 for(const cat of p){const names=subcategoryNames(cat);if(!names.length&&!st.tx.some(t=>t.category===cat&&t.subcategory))continue;
 for(let name of [...names,'']){const k=subKey(cat,name);options+=`<option value="${esc(k)}" ${selected===k?'selected':''}>${esc((parent==='all'?cat+' / ':'')+(name||'Ohne Unterkategorie'))}</option>`}}
 return options;
}
function subFilterMatch(t,key){return key==='all'||!key||key===subKey(t.category,t.subcategory)}
function validSubFilter(key,parent='all'){if(!key||key==='all')return 'all';try{let [cat,sub]=JSON.parse(key);return allCategories().includes(cat)&&(parent==='all'||cat===parent)&&(!sub||subcategoryNames(cat).includes(sub))?key:'all'}catch{return 'all'}}
function subTotals(tx,category){const m=new Map();let rows=tx.filter(t=>isExpense(t)&&t.category===category);if(!rows.some(t=>t.subcategory))return [];for(let t of rows){let sub=t.subcategory||'';m.set(sub,(m.get(sub)||0)-Math.round(t.amount*100))}return [...m].map(([sub,v])=>[sub,v/100]).sort((a,b)=>b[1]-a[1])}
function baseGroupKey(t){let ref=reference(t.purpose);return normalize(t.name)+'|'+(ref?ref.toLowerCase():t.iban||'')}
function bookingGroupKey(t){return t.contractGroup|| (t.contractChoice==='no'?'ordinary:'+baseGroupKey(t):baseGroupKey(t))}
function bookingContractType(t){let r=st.records[bookingGroupKey(t)]||{};if(r.contract==='yes')return 'yes';if(r.contract==='no'||t.contractChoice==='no')return 'no';return t.contractChoice==='yes'?'yes':''}
function contractMatchRule(t){return {name:normalize(t.name),ref:reference(t.purpose).toLowerCase(),amount:Math.round(t.amount*100),accountId:t.accountId||'',source:txSource(t)}}
function matchesContractRule(t,rule){return !!rule&&isExpense(t)&&t.amount<0&&rule.name===normalize(t.name)&&(rule.accountId&&t.accountId?rule.accountId===t.accountId:rule.source===txSource(t))&&(rule.ref?reference(t.purpose).toLowerCase()===rule.ref:!reference(t.purpose)&&Math.round(t.amount*100)===rule.amount)}
function matchingContractBookings(t){let rule=contractMatchRule(t);return st.tx.filter(x=>x.id!==t.id&&matchesContractRule(x,rule))}
function rememberCategoryRule(t,category,subcategory){
 const source={...t,category:t.category==='Umbuchung'?category:t.category},key=categoryRuleKey(source);
 if(!key||category==='Umbuchung')return 0;
 const rule={key,category,subcategory:subcategory||'',updatedAt:Math.max(Date.now(),...st.categoryRules.map(r=>r.updatedAt+1))};
 st.categoryRules=mergeCategoryRules(st.categoryRules,[rule],allCategories());
 let count=0;for(const x of st.tx){if(x.id===t.id||categoryEligible(x)&&categoryRuleKey(x)===key){x.category=category;x.subcategory=subcategory||'';x.manualCategory=true;x.categoryChangedAt=rule.updatedAt;x.categoryRuleKey=key;x.categoryOrigin='rule';x.categoryReason='Gespeicherte persönliche Sammelregel';x.baseCategory=category;count++}}
 return count;
}
function categoryRuleHint(t){
 const key=categoryRuleKey(t),g=paymentProcessor(t.name),merchant=g&&purposeMerchant(t.purpose);if(!key)return g?'Für diesen Zahlungsdienst fehlt ein unterscheidbarer Verwendungszweck. Keine Sammelregel möglich.':'Für diese Buchung kann keine sichere Regel erstellt werden.';
 const matches=st.tx.filter(x=>categoryRuleKey(x)===key).length;
 return (g?(merchant?'Erkannter Händler / Zahlungstyp: '+merchant[0].replace(/-/g,' ')+'. ':'Gleicher bereinigter Verwendungszweck beim Zahlungsdienst. '):'Gleicher Empfänger, Verwendungszweck und Buchungsrichtung. ')+matches+' bisherige passende Buchung'+(matches===1?'':'en')+'.';
}
// Derive private matching evidence from the owner's previously assigned bookings.
// Never treat inferred assignments as independent training examples.
function categoryProtected(t){return !!(t.manualCategory||(!['history','standard'].includes(t.categoryOrigin)&&(t.categoryChangedAt>0||t.subcategory)))}
function categoryEligible(t){return !!(t&&Number.isFinite(t.amount)&&t.amount&&!t.ownTransfer&&!t.ownParty&&!t.autoTransfer&&t.category!=='Umbuchung')}
function categoryMarketplace(name){return /\b(?:amazon|amzn|ebay|temu|aliexpress)\b/i.test(String(name||'').replace(/[_-]/g,' '))}
function categoryGenericPurpose(sig){return !sig||/^(?:amazon|amzn)(?: mktp| marketplace| market| payments| eu| de| digital| order| bestellung| com| sepa| zahlung| kauf| luxembourg| sarl| eu s a r l| mktplace| mktplace pmts| pmts| debit| purchase)*(?: [a-z]{1,2})?$/.test(sig)||/^(?:(?:sepa |online |karten |paypal )?(?:lastschrift|zahlung|payment|einkauf|einzug|kauf|purchase|kartenzahlung)|(?:vielen dank|danke)(?: fur (?:ihren |deinen |den )?(?:einkauf|kauf|bestellung|zahlung))?|danke fur ihre bestellung|rechnung|rechnung nr|zahlung rechnung|gutschrift|erstattung|ruckerstattung|refund|uberweisung|amazon|amzn|ebay|temu|aliexpress)$/.test(sig)}
function categoryLearningKeys(t){
 if(!categoryEligible(t))return [];
 const p=paymentProcessor(t.name),payee=p||normalize(t.name),sg=purposeSignature(t.purpose),merchant=purposeMerchant((p?t.name+' ':'')+String(t.purpose||'')),market=categoryMarketplace(t.name)||(p&&merchant&&['amazon','ebay'].includes(merchant[0]));
 if(!payee||['unbekannterempfanger','unbekannt','zahlung','kartenzahlung'].includes(payee))return [];
 const direction=t.amount>0?'in':'out',ref=!p?reference(t.purpose).toLowerCase():'',stableRef=/\d/.test(ref)?ref:'';
 const result=[],add=(kind,value,min,reason)=>result.push({key:JSON.stringify([direction,payee,kind,value]),min,reason});
 // Stable customer/contract numbers distinguish different contracts with the same provider.
 if(stableRef&&!market){add('ref',stableRef,1,'Gleiche Kunden-/Vertragsreferenz');return result}
 // Typed merchant matches are intentionally scoped to the payment provider.
 // Amazon/AMZN Prime is a service, not a generic marketplace order.
 if(!p&&market&&purposeMerchant(t.name+' '+t.purpose)?.[0]==='prime-video')add('service','prime-video',1,'Gleicher Mitgliedschafts-/Abotyp');
 if(!categoryGenericPurpose(sg))add('purpose',sg,1,'Gleicher Empfänger und bereinigter Verwendungszweck');
 if(p&&merchant&&!market)add('merchant',merchant[0],1,'Gleicher Händler und Zahlungstyp');
 // Do not infer a merchant-wide rule for marketplaces/payment processors.
 if(!p&&!market){add('payee','',2,'Übereinstimmende frühere Zuordnungen dieses Empfängers')}
 return result;
}
const learningBaseCategories=['Wohnen & Miete','Lebensmittel','Auto & Mobilität','Versicherungen','Energie & Nebenkosten','Internet & Mobilfunk','Streaming & Abos','Beauty & Pflege','Shopping','Freizeit & Gastronomie','Gesundheit','Finanzen & Gebühren','Sonstiges','Einnahmen','Umbuchung'];
function categoryLearningIndex(state){
 const allowed=new Set([...learningBaseCategories,...(Array.isArray(state.customCategories)?state.customCategories.map(c=>c.name):[])]),index=new Map();
 for(const t of state.tx||[]){
  if(!categoryEligible(t)||!categoryProtected(t)||!allowed.has(t.category))continue;
  const label=JSON.stringify([t.category,t.subcategory||'']);
  for(const k of categoryLearningKeys(t)){
   let evidence=index.get(k.key);if(!evidence){evidence=new Map();index.set(k.key,evidence)}
   if(!evidence.has(label))evidence.set(label,new Set());
   // A previous bulk rule is a single decision, even if it updated many rows.
   evidence.get(label).add(t.categoryRuleKey?'rule:'+t.categoryRuleKey:t.id||JSON.stringify([t.date,t.name,t.purpose,t.amount]));
  }
 }
 return {index,allowed,rules:new Map(normalizeCategoryRules(state.categoryRules,[...allowed]).map(r=>[r.key,r]))};
}
function categorySuggestion(t,model){
 const explicit=model.rules.get(categoryRuleKey(t));
 if(explicit)return {category:explicit.category,subcategory:explicit.subcategory||'',origin:'rule',reason:'Gespeicherte persönliche Sammelregel',rule:explicit};
 let weak=false;
 for(const k of categoryLearningKeys(t)){
  const evidence=model.index.get(k.key);if(!evidence)continue;
  if(evidence.size>1)return {review:'Frühere Zuordnungen für diesen Zahlungstyp widersprechen sich.'};
  const [[label,ids]]=evidence.entries();if(ids.size<k.min){weak=true;continue}
  const [category,subcategory]=JSON.parse(label);
  if(model.allowed.has(category))return {category,subcategory,origin:'history',reason:k.reason};
 }
 if(weak)return {review:'Nur eine frühere Zuordnung ohne eindeutigen Verwendungszweck.'};
 const p=paymentProcessor(t.name);
 if(p&&!purposeMerchant(t.name+' '+t.purpose))return {review:'Zahlungsdienst: Händler oder Kauf nicht eindeutig erkennbar.'};
 if(categoryMarketplace(t.name)&&categoryGenericPurpose(purposeSignature(t.purpose))&&purposeMerchant(t.name+' '+t.purpose)?.[0]!=='prime-video')return {review:'Marktplatz: Kaufart aus dem Verwendungszweck nicht eindeutig erkennbar.'};
 return null;
}
function categoryRefund(t){return t.amount>0&&/\b(?:rückerstattung|rueckerstattung|erstattung|refund|retoure|rückgabe|rueckgabe)\b/i.test(t.purpose||'')}
function categoryStandard(t){
 const normal=categorize(t.name,t.purpose,t.amount);
 // Explicit refunds from a known merchant are expense reductions, not income.
 if(categoryRefund(t)&&(!paymentProcessor(t.name)||purposeMerchant(t.name+' '+t.purpose))){
  const out=categorize(t.name,t.purpose,-Math.abs(t.amount));
  if(out!=='Sonstiges'&&out!=='Einnahmen'&&out!=='Umbuchung')return out;
 }
 return normal;
}
function refreshCategoryAssignments(state){
 const model=categoryLearningIndex(state),stats={checked:0,changed:0,learned:0,manual:0,review:[]};
 for(const t of state.tx||[]){
  if(!categoryEligible(t))continue;stats.checked++;
  if(categoryProtected(t)){stats.manual++;continue}
  const before=JSON.stringify([t.category,t.subcategory||'']),proposal=categorySuggestion(t,model);
  if(proposal?.origin==='rule'){
   applyCategoryRule(t,model.rules);t.categoryOrigin='rule';t.categoryReason=proposal.reason;t.baseCategory=t.category;stats.manual++;
  }else if(proposal?.origin==='history'){
   t.category=proposal.category;t.subcategory=proposal.subcategory;t.baseCategory=t.category;t.categoryOrigin='history';t.categoryReason=proposal.reason;stats.learned++;
  }else if(proposal?.review){
   stats.review.push({id:t.id,reason:proposal.review});
   // Leave previous personal/inferred labels untouched while a conflict is being reviewed.
   if(t.categoryOrigin==='history')stats.learned++;
   else if(proposal.review.startsWith('Marktplatz:')&&categoryRefund(t)){const next=categoryStandard(t);if(next!=='Einnahmen'&&next!==t.category){t.category=next;t.baseCategory=next;t.categoryOrigin='standard';t.categoryReason='Erkennbare Rückerstattung eines Händlers';}}
  }else if(t.categoryOrigin==='history'){
   stats.learned++;stats.review.push({id:t.id,reason:'Frühere Lernbasis ist nicht mehr eindeutig; bitte bestehende Zuordnung prüfen.'});
  }else{
   const next=categoryStandard(t);
   if(next!==t.category){t.category=next;t.baseCategory=next;t.categoryOrigin='standard';t.categoryReason='Automatische Zuordnung anhand Empfänger und Verwendungszweck';}
   if(t.category==='Sonstiges')stats.review.push({id:t.id,reason:'Keine eindeutige Kategorie erkannt.'});
  }
  if(before!==JSON.stringify([t.category,t.subcategory||'']))stats.changed++;
 }
 return stats;
}
function mergeProtectedCategory(old,next){
 if(!old||!next||!categoryProtected(old))return next;
 if(categoryProtected(next)&&Number(next.categoryChangedAt||0)>=Number(old.categoryChangedAt||0))return next;
 // An older device or background task must not replace a confirmed correction.
 const merged={...next};
 for(const f of ['category','subcategory','manualCategory','categoryChangedAt','categoryRuleKey','categoryOrigin','categoryReason','baseCategory','transferReason','transferPartner','autoTransfer']){
  if(Object.hasOwn(old,f))merged[f]=old[f];else delete merged[f];
 }
 return merged;
}

let categoryAuditLast={checked:0,changed:0,learned:0,manual:0,review:[]};
function refreshAutomaticCategories(){categoryAuditLast=refreshCategoryAssignments(st);return categoryAuditLast;}
function applyKnownContractRule(t){if(t.contractChoice||!isExpense(t)||t.amount>=0)return;let matches=Object.entries(st.records).filter(([k,r])=>r.contract==='yes'&&!r.ended&&matchesContractRule(t,r.matchRule));if(matches.length===1){t.contractChoice='yes';t.contractGroup=matches[0][0];t.contractChangedAt=Date.now()}}
function dateValid(value){return !value||(/^\d{4}-\d{2}-\d{2}$/.test(value)&&Number.isFinite(Date.parse(value))&&new Date(value+'T00:00:00Z').toISOString().slice(0,10)===value)}
function addCalendarMonths(date,count){
 if(!date||!dateValid(date))return '';const d=new Date(date+'T00:00:00Z'),day=d.getUTCDate();d.setUTCDate(1);d.setUTCMonth(d.getUTCMonth()+count);const last=new Date(Date.UTC(d.getUTCFullYear(),d.getUTCMonth()+1,0)).getUTCDate();d.setUTCDate(Math.min(day,last));return d.toISOString().slice(0,10);
}
function addCalendarDays(date,count){const d=new Date(date+'T00:00:00Z');d.setUTCDate(d.getUTCDate()+count);return d.toISOString().slice(0,10)}
function contractDates(r){
 const n=Number(r.durationMonths),start=r.start||'',calculatedEnd=start&&dateValid(start)&&Number.isInteger(n)&&n>=1&&n<=600?addCalendarDays(addCalendarMonths(start,n),-1):'';
 const end=r.end&&dateValid(r.end)?r.end:calculatedEnd,noticeN=Number(r.noticeLength),unit=r.noticeUnit;
 let estimatedNotice='';if(end&&r.noticeLength!==''&&r.noticeLength!=null&&Number.isInteger(noticeN)&&noticeN>=0&&noticeN<=600){if(unit==='months')estimatedNotice=addCalendarMonths(end,-noticeN);if(unit==='weeks')estimatedNotice=addCalendarDays(end,-noticeN*7);if(unit==='days')estimatedNotice=addCalendarDays(end,-noticeN)}
 const notice=r.notice&&dateValid(r.notice)?r.notice:estimatedNotice,reminder=Number(r.reminderDays)||60;
 return {end,notice,estimated:!!((end&&!r.end)||(notice&&!r.notice)),reminder:Math.min(365,Math.max(1,reminder))};
}
function contractTerms(obj){
 let start=clean(obj.start),end=clean(obj.end),notice=clean(obj.notice),duration=clean(obj.durationMonths),importance=clean(obj.importance),paymentInterval=clean(obj.paymentInterval);
 if(![start,end,notice].every(dateValid)||start&&end&&end<start||notice&&end&&notice>end)throw Error('Bitte Vertragsbeginn, Vertragsende und Kündigungsfrist prüfen.');
 if(duration&&(!/^\d+$/.test(duration)||Number(duration)<1||Number(duration)>600))throw Error('Laufzeit bitte in ganzen Monaten (1–600) eintragen.');
 if(!['','Niedrig','Mittel','Hoch'].includes(importance)||!['','Monatlich','Vierteljährlich','Halbjährlich','Jährlich','Einmalig'].includes(paymentInterval))throw Error('Ungültige Vertragsangaben.');
 const noticeLength=clean(obj.noticeLength),noticeUnit=clean(obj.noticeUnit)||'months',reminderDays=clean(obj.reminderDays)||'60';
 if(noticeLength&&(!/^\d+$/.test(noticeLength)||Number(noticeLength)>600)||!['months','weeks','days'].includes(noticeUnit)||!/^\d+$/.test(reminderDays)||Number(reminderDays)<1||Number(reminderDays)>365)throw Error('Bitte Kündigungsfrist und Vorwarnzeit prüfen.');
 const terms={start,end,notice,durationMonths:duration,importance,paymentInterval,noticeLength,noticeUnit,reminderDays,confirmed:!!obj.confirmed&&!!end&&!!notice};const d=contractDates(terms);if(d.notice&&d.end&&d.notice>d.end)throw Error('Die Kündigungsfrist darf nicht nach dem Vertragsende liegen.');return terms;
}
function contractTermFields(r,withImportance=true){
 return `${withImportance?choose('Wichtigkeit','importance',[['','Automatisch'],['Niedrig','Niedrig · freiwillig'],['Mittel','Mittel · eher beibehalten'],['Hoch','Hoch · erforderlich']],r.importance||''):''}${choose('Zahlungsrhythmus','paymentInterval',[['','Automatisch / unklar'],['Monatlich','Monatlich'],['Vierteljährlich','Vierteljährlich'],['Halbjährlich','Halbjährlich'],['Jährlich','Jährlich'],['Einmalig','Einmalig']],r.paymentInterval||'')}${field('Vertragsbeginn','start',r.start||'','date')}${field('Laufzeit (Monate)','durationMonths',r.durationMonths||'','number','min="1" max="600" step="1" placeholder="z. B. 24"')}${field('Frühestes Vertragsende','end',r.end||'','date')}${field('Kündigung spätestens bis (festes Datum)','notice',r.notice||'','date')}${field('Kündigungsfrist (Anzahl)','noticeLength',r.noticeLength||'','number','min="0" max="600" step="1" placeholder="z. B. 3"')}${choose('Einheit der Kündigungsfrist','noticeUnit',[['months','Monate'],['weeks','Wochen'],['days','Tage']],r.noticeUnit||'months')}${field('Vorwarnung (Tage vorher)','reminderDays',r.reminderDays||'60','number','min="1" max="365" step="1" required')}<div class="span2 deadline-preview" aria-live="polite"></div><p class="notice span2">Bei Beginn + Laufzeit oder einer relativen Kündigungsfrist berechnet MyFinance einen voraussichtlichen Termin. Ein eingetragenes festes Datum hat Vorrang. Bitte anhand des Vertrags prüfen, insbesondere bei Verlängerungen.</p><label class="checkline span2"><input type="checkbox" name="confirmed" ${r.confirmed?'checked':''}>Vertragsende und Kündigungsfrist anhand der Unterlagen geprüft.</label>`;
}
function updateBookingContractEditor(form){const select=form.elements.contractChoice,box=form.querySelector('#bookingcontractfields');if(!select||!box)return;let category=form.elements.category.value,kind=category===NEW_CATEGORY?form.elements.categoryKind.value:isIncome({category})?'in':category==='Umbuchung'?'transfer':'out';select.disabled=kind!=='out';const show=!select.disabled&&select.value==='yes';box.hidden=!show;for(let e of box.querySelectorAll('input,select'))e.disabled=!show}
function updateSubcategoryEditor(form,reset=false){const list=form.querySelector('#subcategorychoices'),input=form.elements.subcategory;if(!list||!input)return;let parent=form.elements.category.value;if(reset)input.value='';list.innerHTML=(parent===NEW_CATEGORY?[]:subcategoryNames(parent)).map(x=>`<option value="${esc(x)}"></option>`).join('');updateBookingContractEditor(form)}
async function applyBookingContract(t,obj){
 let choice=obj.contractChoice||'',current=bookingContractType(t),base=baseGroupKey(t);
 if(!isExpense(t)){if(t.contractChoice||t.contractGroup){delete t.contractGroup;t.contractChoice='';t.contractChangedAt=Date.now()}return}
 if(!['','yes','no'].includes(choice))throw Error('Ungültige Vertragszuordnung.');
 if(choice==='yes'){
   const terms=contractTerms(obj),existing=st.records[base],auto=groups().find(g=>g.key===base&&g.recur&&g.r.contract!=='no');
   const key=current==='yes'?bookingGroupKey(t):existing?.contract==='yes'||auto?base:'manual:'+t.id;
   t.contractChoice='yes';t.contractGroup=key;t.contractChangedAt=Date.now();await rememberContract(key,'yes');st.records[key]={...st.records[key],...terms,customerNumber:clean(obj.customerNumber).slice(0,200),contractNumber:clean(obj.contractNumber).slice(0,200),contract:'yes',matchRule:obj.contractSame?contractMatchRule(t):null,updatedAt:Date.now()};
   if(obj.contractSame)for(let x of matchingContractBookings(t)){if(x.contractChoice==='no'||x.contractChoice==='yes'&&x.contractGroup&&x.contractGroup!==key)continue;x.contractChoice='yes';x.contractGroup=key;x.contractChangedAt=Date.now()}
 }else if(choice==='no'){const prior=t.contractGroup;t.contractChoice='no';delete t.contractGroup;t.contractChangedAt=Date.now();if(prior?.startsWith('manual:')&&!st.tx.some(x=>x.id!==t.id&&x.contractGroup===prior)){let rec=st.records[prior];if(rec)st.records[prior]={...rec,contract:'no',matchRule:null,updatedAt:Date.now()}}}
 else if(t.contractChoice||t.contractGroup){t.contractChoice='';delete t.contractGroup;t.contractChangedAt=Date.now()}
}

function customCategoryFields(prefix=''){
 return `<label class="field"><span>Name der Kategorie</span><input name="categoryName" ${prefix?'id="'+prefix+'name"':''} placeholder="z. B. Haustiere" maxlength="60" required autocomplete="off"></label><label class="field"><span>Art der Kategorie</span><select name="categoryKind"><option value="out">Ausgaben</option><option value="in">Einnahmen</option></select></label>`;
}
function updateCategoryEditor(form,focus=false){
 const select=form.elements.category,fields=form.querySelector('#customcategoryfields'),name=form.elements.categoryName,kind=form.elements.categoryKind;
 const creating=select.value===NEW_CATEGORY;fields.hidden=!creating;name.disabled=!creating;kind.disabled=!creating;
 if(creating&&focus)name.focus();updateSubcategoryEditor(form,focus);
}
let contractChoices=loadContractChoices(),decisionSalt=loadDecisionSalt();
function loadContractChoices(){try{let x=JSON.parse(localStorage.getItem('myfinance-contract-decisions-v1')||'{}');return x&&typeof x==='object'&&!Array.isArray(x)?x:{}}catch{return {}}}
function loadDecisionSalt(){try{let x=localStorage.getItem('myfinance-decisions-salt');if(!x){x=crypto.randomUUID();localStorage.setItem('myfinance-decisions-salt',x)}return x}catch{return 'session-only'}}
function decisionKey(key){let a=2166136261,b=5381;for(let c of decisionSalt+'|'+key){let n=c.charCodeAt(0);a=Math.imul(a^n,16777619)>>>0;b=Math.imul(b,33)^n;}return a.toString(16)+'-'+(b>>>0).toString(16)}
async function rememberContract(key,value){st.records[key]={...(st.records[key]||{}),contract:value,updatedAt:Date.now()};if(value==='yes'||value==='no')contractChoices[decisionKey(key)]=value;else delete contractChoices[decisionKey(key)];try{localStorage.setItem('myfinance-contract-decisions-v1',JSON.stringify(contractChoices))}catch{}}
let cacheInfo={loading:true,ready:false,saved:false,error:'',db:null},cacheQueue=Promise.resolve();
let modalState=null, toastTimer;const navs=[['home','Übersicht'],['transactions','Umsätze'],['contracts','Verträge'],['target','Sparplan'],['bank','Konten'],['finance','Kapital & Karten'],['settings','Einstellungen']];
const years=()=>[...new Set([...st.tx.filter(inRange).map(t=>t.date.slice(0,4)),...(st.range?monthSlices([st.range]).map(m=>m.key.slice(0,4)):[])])].sort().reverse();
function inRange(t,range=st.range){return !range||t.date>=range.from&&t.date<=range.to}
function selectedTx(month=false){return st.tx.filter(t=>inRange(t)&&(st.sourceFilter==='all'||!st.sourceFilter||txSource(t)===st.sourceFilter)&&(st.year==='all'||t.date.startsWith(st.year))&&(!month||st.period==='all'||t.date.slice(5,7)===st.period))}
const included=tx=>tx.filter(t=>t.category!=='Umbuchung'&&!financeNeutral(t));
const isIncome=t=>!financeNeutral(t)&&(['interest','dividend'].includes(financeType(t))||t.category==='Einnahmen'||st.customCategories.some(c=>c.name===t.category&&c.kind==='in')),isExpense=t=>t.category!=='Umbuchung'&&!financeNeutral(t)&&!isIncome(t);
const total=(tx,sign)=>tx.filter(sign>0?isIncome:isExpense).reduce((s,t)=>s+sign*Math.round(t.amount*100),0)/100;
const dateUTC=d=>new Date(d+'T00:00:00Z');
const isoUTC=d=>d.toISOString().slice(0,10);
const nextDay=d=>isoUTC(new Date(dateUTC(d).getTime()+86400000));
function accountSource(a){return a.bank+' · '+a.name+' '+a.mask}
function monthSlices(ranges,year='all',period='all'){
  const byMonth=new Map();
  for(let {from,to} of ranges){
    if(!/^\d{4}-\d{2}-\d{2}$/.test(from)||!/^\d{4}-\d{2}-\d{2}$/.test(to)||from>to)continue;
    let d=dateUTC(from),end=dateUTC(to);if(!Number.isFinite(+d)||!Number.isFinite(+end))continue;
    for(let n=0;d<=end&&n<36600;n++,d.setUTCDate(d.getUTCDate()+1)){
      const key=isoUTC(d).slice(0,7);
      if((year==='all'||key.slice(0,4)===year)&&(period==='all'||key.slice(5)===period)){
        if(!byMonth.has(key))byMonth.set(key,new Set());byMonth.get(key).add(d.getUTCDate());
      }
    }
  }
  return [...byMonth.entries()].sort((a,b)=>a[0].localeCompare(b[0])).map(([key,set])=>{
    let [y,m]=key.split('-').map(Number),daysInMonth=new Date(Date.UTC(y,m,0)).getUTCDate();
    return {key,days:set.size,fraction:set.size/daysInMonth,from:key+'-'+String(Math.min(...set)).padStart(2,'0'),to:key+'-'+String(Math.max(...set)).padStart(2,'0')};
  });
}
function coverageRanges(source=st.sourceFilter){
  const valid=(Array.isArray(st.coverage)?st.coverage:[]).filter(r=>source==='all'||r.source===source),r=[...valid],covered=new Set(valid.map(x=>x.source));
  const map=new Map();for(let t of st.tx){let n=txSource(t);if((source==='all'||source===n)&&!covered.has(n)){let x=map.get(n);if(!x)map.set(n,{source:n,from:t.date,to:t.date,observed:true});else{if(t.date<x.from)x.from=t.date;if(t.date>x.to)x.to=t.date;}}}
  return r.concat([...map.values()]);
}
function periodInfo(useMonth=true,source=st.sourceFilter){
  const ranges=coverageRanges(source),limit=st.range;
  const clipped=limit?ranges.map(r=>({...r,from:r.from>limit.from?r.from:limit.from,to:r.to<limit.to?r.to:limit.to})).filter(r=>r.from<=r.to):ranges;
  const period=useMonth?st.period:'all',slices=monthSlices(limit?[limit]:clipped,st.year,period);
  let months=slices.reduce((sum,m)=>sum+m.fraction,0);
  const actual=monthSlices(clipped,st.year,period),hasData=actual.length>0||st.tx.some(t=>inRange(t)&&(source==='all'||txSource(t)===source)&&(st.year==='all'||t.date.startsWith(st.year))&&(period==='all'||t.date.slice(5,7)===period));
  return {months:months>0?months:1,hasData,hasPeriod:slices.length>0,from:slices[0]?.from,to:slices.at(-1)?.to,slices,observed:!limit&&clipped.some(r=>r.observed),limited:clipped.some(r=>r.limited),partial:clipped.some(r=>r.partial),availableMonths:actual.reduce((n,m)=>n+m.fraction,0)};
}
function monthCount(tx){if(!tx.length)return 0;let dates=tx.map(t=>t.date).sort();return monthSlices([{from:dates[0],to:dates.at(-1)}]).reduce((s,m)=>s+m.fraction,0)}
const monthLabel=n=>new Intl.NumberFormat('de-DE',{maximumFractionDigits:2}).format(n);
function sourceCovers(source,slices){
  const intervals=(st.coverage||[]).filter(r=>r.source===source&&!r.partial);
    if(!slices.length)return false;
  // Compare exact requested dates, including disjoint periods, without inventing full coverage.
  return slices.every(m=>{
    const d=dateUTC(m.from),end=dateUTC(m.to);
    for(;d<=end;d.setUTCDate(d.getUTCDate()+1)){const day=isoUTC(d);if(!intervals.some(r=>r.from<=day&&r.to>=day))return false}
    return true;
  });
}
function missingBankCoverage(){
  if(!bank.status?.accounts)return 0;
  const active=includedBankAccounts(bank.status.accounts).filter(a=>!a.expired&&(st.sourceFilter==='all'||accountSource(a)===st.sourceFilter)),slices=periodInfo().slices;
  return active.filter(a=>!sourceCovers(accountSource(a),slices)).length;
}
function commonRange(){
 const range=st.range,active=includedBankAccounts(bank.status?.accounts).filter(a=>!a.expired);if(!range||!active.length)return null;
 const intervals=active.map(a=>(st.coverage||[]).filter(r=>r.source===accountSource(a)&&!r.partial&&!r.limited));
 const d=dateUTC(range.to),start=dateUTC(range.from);let from=null,to=null;
 for(;d>=start;d.setUTCDate(d.getUTCDate()-1)){let day=isoUTC(d),ok=intervals.every(rs=>rs.some(r=>r.from<=day&&r.to>=day));if(ok){to=to||day;from=day}else if(to)break}
 return from?{from,to}:null;
}
function periodNote(p){return p.hasPeriod?`<div class="calc-note"><b>Berechnungsbasis: ${monthLabel(p.months)} Monate</b><span>${datefmt(p.from)} – ${datefmt(p.to)} · Angefangene Monate anteilig; alle Summen und Durchschnittswerte beziehen sich auf diesen Zeitraum. Eigenüberträge sind ausgeschlossen. ${p.observed?'Zeitraum anhand vorhandener Buchungen geschätzt. ':''}${p.limited||p.partial?'Mindestens eine Datenquelle hat möglicherweise eine kürzere Historie. ':''}${!p.hasData?' <strong class="negative">Keine Daten für diesen Zeitraum verfügbar.</strong>':''}${missingBankCoverage()?' <strong class="negative">Vorläufig: '+missingBankCoverage()+' aktive Konto/Konten ohne vollständige Daten für diesen Zeitraum.</strong>':''}</span></div>`:''}
function recordCoverage(source,from,to,rows,partial=false){
  if(!Array.isArray(st.coverage))st.coverage=[];
  let dates=rows.map(t=>t.date).sort(),limited=!!dates.length&&days(from,dates[0])>45;
  st.coverage=st.coverage.filter(r=>!(r.source===source&&(r.from===from&&r.to===to||!partial&&from<=r.from&&to>=r.to)));
  st.coverage.push({source,from,to,limited,partial});
}

function groups(allHistory=false){let map=new Map();for(let t of (allHistory?st.tx:selectedTx(true)))if(isExpense(t)&&t.amount!==0){let key=bookingGroupKey(t);if(!map.has(key))map.set(key,[]);map.get(key).push(t)}return [...map.entries()].map(([key,tx])=>{tx.sort(byDate);let charges=tx.filter(t=>t.amount<0),basis=charges.length?charges:tx,last=basis.at(-1),first=basis[0], months=new Set(basis.map(t=>t.date.slice(0,7))).size, gaps=charges.slice(1).map((t,i)=>days(charges[i].date,t.date)),gap=median(gaps), vals=charges.map(t=>Math.abs(t.amount)),mid=median(vals),stable=vals.filter(v=>Math.abs(v-mid)<=Math.max(1,mid*.12)).length/vals.length, cat=last.category, variable=st.customCategories.some(c=>c.name===cat)||['Lebensmittel','Beauty & Pflege','Shopping','Freizeit & Gastronomie','Gesundheit','Sonstiges','Auto & Mobilität'].includes(cat), cadence=gap>=25&&gap<=36?'Monatlich':gap>=80&&gap<=100?'Vierteljährlich':gap>=165&&gap<=200?'Halbjährlich':gap>=340&&gap<=390?'Jährlich':'Unklar', contractSignal=/(vertrag|abonnement|mitgliedsbeitrag|mitgliedschaft|abo\b|leasingrate|kreditrate|police|tarif|grundgebühr|grundgebuehr)/i.test(tx.map(t=>t.name+' '+t.purpose).join(' ')),dailySpend=/friseur|frisör|frisoer|barber|haarschnitt|supermarkt|edeka|rewe|lidl|aldi|rossmann|tankstelle|aral|restaurant|amazon|parkhaus|bäckerei|baeckerei/i.test(last.name),recur=charges.length>=3&&months>=3&&cadence!=='Unklar'&&stable>=.67&&!dailySpend&&(!variable||contractSignal);let r=st.records[key]||{};if(key.startsWith('ordinary:')&&r.contract===undefined)r={...r,contract:'no'};if(key.startsWith('manual:')&&r.contract===undefined)r={...r,contract:'yes'};let preferred=contractChoices[decisionKey(key)];if(preferred!==undefined&&r.contract===undefined)r={...r,contract:preferred};cadence=r.paymentInterval||cadence;let monthly=Math.max(0,round(cadence==='Einmalig'?0:cadence==='Monatlich'?mid:cadence==='Vierteljährlich'?mid/3:cadence==='Halbjährlich'?mid/6:cadence==='Jährlich'?mid/12:total(tx,-1)/(allHistory?Math.max(1,monthCount(tx)):periodInfo().months)));let importance=r.importance||(['Wohnen & Miete','Versicherungen','Energie & Nebenkosten','Finanzen & Gebühren','Gesundheit'].includes(cat)?'Hoch':['Streaming & Abos','Freizeit & Gastronomie','Beauty & Pflege','Shopping'].includes(cat)?'Niedrig':'Mittel');let email=tx.map(t=>t.purpose.match(/[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/i)?.[0]).find(Boolean)||'';let ref=tx.map(t=>reference(t.purpose)).filter(Boolean).at(-1)||'';return{key,tx,name:last.name,cat,first,last,months,monthly,observedMonthly:total(tx,-1)/(allHistory?Math.max(1,monthCount(tx)):periodInfo().months),observedTotal:total(tx,-1),cadence,stable,recur,importance,r,ref,email,iban:last.iban,bic:last.bic}}).sort((a,b)=>b.monthly-a.monthly)}
function contracts(){return groups().filter(g=>(g.recur||g.r.contract==='yes')&&g.r.contract!=='no')}
function missing(g){return !g.r.end||!g.r.notice||!g.r.email||!g.r.verified||!(g.r.number||g.r.customerNumber||g.r.contractNumber)}
const status=g=>g.r.ended?'Beendet':g.r.checked?'Angefragt':!missing(g)?'Daten vollständig':'Daten offen';
function btn(label,action,type='',extra='',ico=''){return `<button type="button" class="btn ${type}" data-action="${action}" ${extra}>${ico?icon(ico):''}${esc(label)}</button>`}
const keyAttr=g=>`data-key="${esc(g.key)}"`;
function navHTML(mobile=false){return navs.map(([id,label])=>`<button data-action="nav" data-page="${id}" class="${st.page===id?'active':''}">${icon(id)}<span>${label}</span>${!mobile&&id==='contracts'?`<span class="nav-count">${contracts().filter(g=>missing(g)&&!g.r.ended).length}</span>`:''}</button>`).join('')}
let feedbackDraft=null;
const feedbackFlagIcon='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 21V4m0 1c5-4 9 4 14 0v11c-5 4-9-4-14 0"/></svg>';
const feedbackCategories=['Fehler','Verbesserung','Frage','Sonstiges'];
function feedbackFlag(){return '<button type="button" class="feedback-flag" data-action="feedback-open" data-html2canvas-ignore aria-label="Rückmeldung geben" title="Rückmeldung geben">'+feedbackFlagIcon+'</button>'}
function feedbackDialog(){
 const draft=feedbackDraft={id:crypto.randomUUID(),page:navs.find(n=>n[0]===st.page)?.[1]||'Übersicht',screenshot:null,attachmentRevision:0};
 // Start the local viewport capture before the feedback dialog is displayed.
 const capture=Promise.race([captureFeedbackViewport(),new Promise((_,reject)=>setTimeout(()=>reject(Error('Screenshot-Zeitlimit')),10000))]);
 showModal('Rückmeldung',`<form id="feedbackform" class="feedback-form"><label class="field"><span>Kategorie</span><select name="category" required>${feedbackCategories.map(c=>`<option value="${c}">${c}</option>`).join('')}</select></label><label class="field"><span>Deine Rückmeldung</span><textarea name="description" rows="4" maxlength="4000" required placeholder="Was soll verbessert werden oder was funktioniert nicht?"></textarea></label><div class="feedback-attachment"><b>Screenshot</b><div id="feedbackattachmentstatus" class="sub" role="status">Screenshot wird automatisch erstellt …</div><img id="feedbackpreview" class="feedback-preview" alt="Vorschau des Screenshots" hidden><div class="row"><label class="btn small soft feedback-file-label" for="feedbackfile">Anderes Bild auswählen</label><input id="feedbackfile" type="file" accept="image/png,image/jpeg,image/webp,image/heic,image/heif" hidden>${btn('Entfernen','feedback-remove','small','id="feedbackremove"')}</div><p class="sub">Bitte prüfe die Aufnahme vor dem Senden. Sie wird nur beim Absenden zusammen mit der Meldung verschlüsselt gespeichert.</p></div><div class="feedback-context"><span>${esc(draft.page)}</span><span>Version ${APP_VERSION}</span></div><div class="row"><button id="feedbacksend" type="submit" class="btn primary" disabled>Meldung absenden</button>${btn('Abbrechen','close')}</div></form>`);
 draft.capturePromise=capture.then(image=>{if(feedbackDraft===draft&&draft.attachmentRevision===0)setFeedbackScreenshot(image)}).catch(()=>{if(feedbackDraft===draft&&draft.attachmentRevision===0){setFeedbackScreenshot(null);feedbackAttachmentStatus('Automatische Aufnahme nicht verfügbar. Du kannst ein Bild auswählen.')}}).finally(()=>{if(feedbackDraft===draft&&$('#feedbacksend')&&!draft.submitting)$('#feedbacksend').disabled=false});
}
async function captureFeedbackViewport(){
 if(typeof globalThis.html2canvas!=='function')throw Error('Screenshot-Funktion nicht verfügbar');
 const width=window.innerWidth,height=window.innerHeight,x=window.scrollX,y=window.scrollY;
 const canvas=await globalThis.html2canvas(document.body,{x,y,width,height,windowWidth:width,windowHeight:height,scrollX:x,scrollY:y,scale:Math.min(globalThis.devicePixelRatio||1,2),backgroundColor:'#f4f7f6',useCORS:false,allowTaint:false,logging:false,imageTimeout:3000,onclone:doc=>{
  doc.querySelectorAll('#modal,#toast,.feedback-flag').forEach(el=>{el.style.display='none'});
  doc.querySelectorAll('input[type="password"],#revealed-password').forEach(el=>{el.value='••••••••';el.type='password'});
 }});
 return compressFeedbackImage(canvas,canvas.width,canvas.height);
}
function feedbackAttachmentStatus(text){const el=$('#feedbackattachmentstatus');if(el)el.textContent=text}
function setFeedbackScreenshot(image){
 if(!feedbackDraft||!$('#feedbackform'))return;
 feedbackDraft.screenshot=image;const preview=$('#feedbackpreview'),remove=$('#feedbackremove');
 if(image){preview.src=image;preview.hidden=false;remove.hidden=false;feedbackAttachmentStatus('Screenshot bereit · bitte vor dem Absenden prüfen.')}
 else{preview.removeAttribute('src');preview.hidden=true;remove.hidden=true;feedbackAttachmentStatus('Kein Screenshot ausgewählt.');}
}
function compressFeedbackImage(drawable,width,height){
 if(!width||!height)throw Error('Das Bild konnte nicht gelesen werden.');
 const scale=Math.min(1,1800/Math.max(width,height)),canvas=document.createElement('canvas');
 canvas.width=Math.max(1,Math.round(width*scale));canvas.height=Math.max(1,Math.round(height*scale));const ctx=canvas.getContext('2d');if(!ctx)throw Error('Bildverarbeitung nicht verfügbar.');ctx.fillStyle='#fff';ctx.fillRect(0,0,canvas.width,canvas.height);ctx.drawImage(drawable,0,0,canvas.width,canvas.height);
 for(const quality of [.86,.72,.56,.4]){const data=canvas.toDataURL('image/jpeg',quality);if(data.length<=1450000&&data.startsWith('data:image/jpeg;base64,'))return data}
 throw Error('Screenshot ist zu groß. Bitte Bildausschnitt verkleinern.');
}
async function loadFeedbackScreenshot(file){
 if(!file||!feedbackDraft)return;const draft=feedbackDraft;
 if(file.size>20*1024*1024)return feedbackAttachmentStatus('Bild ist zu groß (maximal 20 MB).');
 if(!/^image\/(png|jpeg|webp|heic|heif)$/i.test(file.type||'')&&!/\.(png|jpe?g|webp|heic|heif)$/i.test(file.name||''))return feedbackAttachmentStatus('Bitte eine Bilddatei auswählen.');
 const revision=++draft.attachmentRevision;feedbackAttachmentStatus('Screenshot wird vorbereitet…');const url=URL.createObjectURL(file);
 try{const img=new Image();img.src=url;await img.decode();const image=compressFeedbackImage(img,img.naturalWidth,img.naturalHeight);if(feedbackDraft===draft&&draft.attachmentRevision===revision)setFeedbackScreenshot(image)}
 catch{if(feedbackDraft===draft&&draft.attachmentRevision===revision)feedbackAttachmentStatus('Bild konnte nicht geöffnet werden. Bitte PNG oder JPEG auswählen.')}
 finally{URL.revokeObjectURL(url)}
}
async function submitFeedback(form,obj){
 if(!feedbackDraft||!feedbackCategories.includes(obj.category)||!clean(obj.description))return;
 const draft=feedbackDraft,b=$('#feedbacksend');draft.submitting=true;b.disabled=true;b.textContent='Meldung wird gesichert…';
 try{await draft.capturePromise;if(feedbackDraft!==draft)return;const description=String(obj.description).trim();const title=description.replace(/\s+/g,' ').slice(0,120);const result=await bankApi('feedback-create',{id:draft.id,category:obj.category,title,description,page:draft.page,version:APP_VERSION,screenshot:draft.screenshot});
  if(!result.ok)throw Error('Meldung konnte nicht gespeichert werden.');if(feedbackDraft===draft){feedbackDraft=null;closeModal();toast('Rückmeldung erfolgreich gespeichert.');}
 }catch(e){if(feedbackDraft===draft){draft.submitting=false;b.disabled=false;b.textContent='Meldung absenden';toast(e.message||'Rückmeldung konnte nicht gesendet werden.');}}
}
async function feedbackList(){
 feedbackDraft=null;showModal('Meine Fehlermeldungen','<div class="empty">Fehlerprotokoll wird geladen…</div>');
 try{const result=await bankApi('feedback-list');if(modalState?.title!=='Meine Fehlermeldungen')return;const reports=result.reports||[];
 showModal('Meine Fehlermeldungen',`<p class="notice">Deine privaten Meldungen mit Bereich, Version und optionalem Screenshot. ${reports.length?reports.length+' Meldung(en)':''}</p>${reports.length?reports.map(r=>`<div class="feedback-report-row"><div><span class="pill neutral">${esc(r.category||'Fehler')}</span><div><b>${esc(r.title)}</b></div><div class="sub">${esc(new Date(r.createdAt).toLocaleString('de-DE'))} · ${esc(r.page)} · ${r.hasImage?'Mit Screenshot':'Ohne Screenshot'}</div><span class="pill ${r.resolved?'good':'warn'}">${r.resolved?'Erledigt':'Offen'}</span></div>${btn('Ansehen','feedback-detail','small',`data-report="${esc(r.id)}"`)}</div>`).join(''):'<div class="empty">Noch keine Fehlermeldungen vorhanden.</div>'}<div class="row">${btn('Neue Meldung','feedback-open','primary')}</div>`)}
 catch(e){if(modalState?.title==='Meine Fehlermeldungen')showModal('Meine Fehlermeldungen',`<p class="notice">${esc(e.message)}</p>`,btn('Erneut versuchen','feedback-list','soft'))}
}
async function feedbackDetail(id){
 showModal('Fehlermeldung','<div class="empty">Meldung wird geladen…</div>');
 try{const r=await bankApi('feedback-detail?id='+encodeURIComponent(id));if(modalState?.title!=='Fehlermeldung')return;
 showModal('Fehlermeldung',`<span class="pill neutral">${esc(r.category||'Fehler')}</span><h3>${esc(r.title)}</h3><div class="sub">${esc(new Date(r.createdAt).toLocaleString('de-DE'))} · ${esc(r.page)} · Version ${esc(r.version)}</div><p class="feedback-description">${esc(r.description)}</p>${typeof r.screenshot==='string'&&r.screenshot.startsWith('data:image/jpeg;base64,')?`<img class="feedback-preview" src="${esc(r.screenshot)}" alt="Gespeicherter Screenshot">`:''}<div class="sub">Meldungsnummer: ${esc(r.id)}</div>`,btn('Zurück','feedback-list')+(r.resolved?'':btn('Als erledigt markieren','feedback-resolve','soft',`data-report="${esc(r.id)}"`)))}
 catch(e){if(modalState?.title==='Fehlermeldung')showModal('Fehlermeldung',`<p class="notice">${esc(e.message)}</p>`,btn('Zurück','feedback-list'))}
}

function render(){let title=navs.find(n=>n[0]===st.page)?.[1]||'Übersicht';$('#app').innerHTML=`<div class="shell"><aside class="sidebar"><div class="brand"><div class="brand-symbol">${icon('wallet')}</div><div><strong>MyFinance</strong><small class="brand-byline">by estorm Digital Solutions</small></div></div><div class="nav-label">Mein Finanzbereich</div><nav class="nav">${navHTML()}</nav><div class="sidefoot"><div class="row">${icon('shield')} Private Finanzübersicht</div>Buchungen und Bankfreigaben werden im privaten Konto serverseitig verschlüsselt gespeichert. Eine lokale Kopie dient als Zusatzsicherung.</div></aside><main class="main ${st.page==='home'?'main-dashboard':''}"><div class="topbar"><div class="crumb">MyFinance / <b>${title}</b></div><div class="mobile-title"><div class="brand-symbol">${icon('wallet')}</div><div class="brand-wordmark"><strong>MyFinance</strong><small class="brand-byline">by estorm Digital Solutions</small></div></div><div class="top-actions"><span class="mode"><i class="dot"></i>${bank.running?'Abruf läuft…':st.tx.length?(st.tx.some(t=>t.accountId)?'Bank & Import':'Lokaler Import'):'Keine Umsätze'}</span>${btn(bank.running?'Aktualisiere…':'Umsätze aktualisieren','globalrefresh','primary',bank.running||cacheInfo.loading||archiveInfo.loading?'disabled':'','download')}${btn('Importieren','import','','','upload')}<button class="btn" data-action="logout">Abmelden</button></div></div><div id="releaseinfo" class="release-info" aria-live="polite">${releaseInfoHTML()}</div>${!['settings','home'].includes(st.page)?rangeControl():''}${({home:dashboard,transactions:transactions,contracts:contractPage,target:budgetPage,bank:bankPage,finance:financePage,settings:settingsPage}[st.page]||dashboard)()}</main></div><nav class="mobile-nav">${navHTML(true)}</nav>${feedbackFlag()}`}
function heading(title,sub,extra=''){return `<div class="heading"><div><h1>${title}</h1><p>${sub}</p></div>${extra}</div>`}
function yearSelect(){return `<select class="select" id="year" aria-label="Auswertungsjahr">${years().map(y=>`<option value="${y}" ${st.year===y?'selected':''}>${y}</option>`).join('')}<option value="all" ${st.year==='all'?'selected':''}>Alle Jahre</option></select>`}
function monthSelect(){return `<select class="select" id="period" aria-label="Monat"><option value="all">Gesamter Zeitraum</option>${Array.from({length:12},(_,i)=>{let v=String(i+1).padStart(2,'0');return `<option value="${v}" ${st.period===v?'selected':''}>${new Date(2026,i,1).toLocaleDateString('de-DE',{month:'long'})}</option>`}).join('')}</select>`}
function kpi(label,value,sub,ico,cls='',action='',attrs=''){let tag=action?'button':'div';return `<${tag} class="card kpi ${action?'kpi-link':''}" ${action?`type="button" data-action="${action}" ${attrs}`:''}><div class="kpi-label">${label}<div class="kpi-icon ${cls}">${icon(ico)}</div></div><div><div class="amount ${cls==='red'?'negative':''}">${value}</div><div class="sub">${sub}${action?' <span class="detail-arrow" aria-hidden="true">↗</span>':''}</div></div></${tag}>`}
function catTotals(tx){let m=new Map();tx.filter(isExpense).forEach(t=>m.set(t.category,(m.get(t.category)||0)-Math.round(t.amount*100)));return [...m].map(([c,v])=>[c,v/100]).sort((a,b)=>b[1]-a[1])}
function chart(tx){
 if(!periodInfo().hasData)return '<div class="empty">Noch keine Daten für diesen Zeitraum.</div>';
 let keys=[...new Set([...periodInfo().slices.map(s=>s.key),...tx.map(t=>t.date.slice(0,7))])].sort();
 if(!keys.length)return '<div class="empty">Keine Monatsdaten vorhanden.</div>';
 let vals=keys.map(k=>[total(tx.filter(t=>t.date.startsWith(k)),1),total(tx.filter(t=>t.date.startsWith(k)),-1)]);
 let max=Math.max(100,Math.ceil(Math.max(0,...vals.flat())/100)*100),min=Math.min(0,Math.floor(Math.min(0,...vals.flat())/100)*100),y=v=>30+(max-v)/(max-min)*155,width=Math.max(600,keys.length*57+60),x=54,base=y(0),gap=(width-x-12)/keys.length,bw=Math.min(20,(gap-6)/2);
 let html=`<svg viewBox="0 0 ${width} 235" style="min-width:${Math.min(width,1000)}px" role="img" aria-label="Chronologische Einnahmen und Ausgaben pro Kalendermonat">`;
 for(let i=0;i<5;i++){let val=min+(max-min)*i/4,pos=y(val);html+=`<line x1="${x}" x2="${width-5}" y1="${pos}" y2="${pos}" stroke="#e6eceb"/><text x="${x-7}" y="${pos+4}" text-anchor="end">${Math.abs(val)>=1000?(val/1000).toLocaleString('de-DE',{maximumFractionDigits:1})+'k':Math.round(val)}€</text>`}
 html+=`<line x1="${x}" x2="${width-5}" y1="${base}" y2="${base}" stroke="#9caeaa"/>`;keys.forEach((key,i)=>{let bx=x+i*gap+3;for(let j=0;j<2;j++){let pos=y(vals[i][j]),h=Math.abs(base-pos);html+=`<rect role="button" tabindex="0" class="chart-click" data-action="drill" data-kind="${j?'out':'in'}" data-month="${key.slice(5)}" data-year="${key.slice(0,4)}" aria-label="${key}: ${j?'Ausgaben':'Einnahmen'} ${eur(vals[i][j])}" x="${bx+j*(bw+3)}" y="${Math.min(base,pos)}" width="${bw}" height="${h}" rx="3" fill="${j?'#aabbb8':'#0a8073'}"><title>${key}: ${j?'Ausgaben':'Einnahmen'} ${eur(vals[i][j])}</title></rect>`}html+=`<text x="${bx+bw+1}" y="204" text-anchor="middle">${new Date(key+'-15T12:00:00').toLocaleDateString('de-DE',{month:'short'})}</text><text x="${bx+bw+1}" y="221" text-anchor="middle">${key.slice(0,4)}</text>`});
 return html+'</svg>'
}
const reportMetrics=[['in','Einnahmen'],['out','Ausgaben netto'],['net','Überschuss']];
const reportGroups=[['month','Kalendermonate'],['category','Kategorien'],['subcategory','Unterkategorien'],['account','Konten'],['total','Gesamter Zeitraum']];
const reportTypes=[['bar','Balkendiagramm'],['line','Liniendiagramm (Monate)'],['table','Tabelle']];
const reportColors=['#087b6e','#51749d','#c07836'];
function defaultReportSeries(metric='out'){return {metric,category:'all',sub:'all',source:'all'}}
function defaultReportView(){return {id:'overview',title:'Einnahmen & Ausgaben',group:'month',type:'bar',series:[defaultReportSeries('in'),defaultReportSeries('out')]}}
function activeReports(){return normalizeReportLayout(st.reportLayout).views}
function reportSeriesName(s){const metric=reportMetrics.find(([id])=>id===s.metric)?.[1]||'Ausgaben netto';let sub='';try{if(s.sub!=='all')sub=JSON.parse(s.sub)[1]||'Ohne Unterkategorie'}catch{}return [metric,s.category!=='all'?s.category:'',sub,s.source!=='all'?s.source:''].filter(Boolean).join(' · ')}
function reportBuckets(v,tx=selectedTx(true),p=periodInfo()){
 const base=included(tx),slices=p.slices;
 const key=t=>v.group==='month'?t.date.slice(0,7):v.group==='category'?t.category:v.group==='subcategory'?subKey(t.category,t.subcategory):v.group==='account'?txSource(t):'total';
 const buckets=new Map();
 if(v.group==='month')for(const s of slices)buckets.set(s.key,[]);
 if(v.group==='total')buckets.set('total',[]);
 for(const t of base){const k=key(t);if(!buckets.has(k))buckets.set(k,[]);buckets.get(k).push(t)}
 function label(k){if(v.group==='month')return new Date(k+'-15T12:00:00Z').toLocaleDateString('de-DE',{month:'short',year:'numeric',timeZone:'UTC'});if(v.group==='subcategory'){const [c,s]=JSON.parse(k);return c+' / '+(s||'Ohne Unterkategorie')}return k==='total'?'Gesamter Zeitraum':k}
 function covered(s,k,rows){if(rows.length)return true;const source=s.source==='all'?(v.group==='account'?k:st.sourceFilter):s.source;if(st.sourceFilter!=='all'&&source!=='all'&&source!==st.sourceFilter)return false;const dates=v.group==='month'?slices.filter(x=>x.key===k):slices;if(dates.length)return coverageRanges(source).some(r=>dates.some(d=>r.from<=d.to&&r.to>=d.from));return false}
 let result=[...buckets].map(([k,rows])=>({key:k,label:label(k),cells:v.series.map(s=>{
   let scoped=rows.filter(t=>s.source==='all'||txSource(t)===s.source);
   if(v.group==='account'&&s.source!=='all'&&s.source!==k)return {value:null,rows:[]};
   let matched=scoped.filter(t=>(s.category==='all'||t.category===s.category)&&subFilterMatch(t,s.sub)&&(s.metric==='in'?isIncome(t):s.metric==='out'?isExpense(t):true));
   const known=covered(s,k,scoped)||((v.group==='category'||v.group==='subcategory')&&base.some(t=>s.source==='all'||txSource(t)===s.source));
   return {value:known?round(s.metric==='in'?total(matched,1):s.metric==='out'?total(matched,-1):total(matched,1)-total(matched,-1)):null,rows:matched};
 })}));
 if(v.group==='month')result.sort((a,b)=>a.key.localeCompare(b.key));else if(v.group==='category'||v.group==='subcategory')result.sort((a,b)=>Math.max(...b.cells.map(c=>Math.abs(c.value||0)))-Math.max(...a.cells.map(c=>Math.abs(c.value||0)))||a.label.localeCompare(b.label,'de'));else result.sort((a,b)=>a.label.localeCompare(b.label,'de'));
 return result;
}
function reportCellButton(v,row,j,c){return c.value===null?'<span class="sub">–</span>':`<button class="amount-link report-value" data-action="report-drill" data-report="${esc(v.id)}" data-bucket="${esc(row.key)}" data-series="${j}" aria-label="${esc(row.label+' · '+reportSeriesName(v.series[j])+' · '+eur(c.value))}">${eur(c.value)} ↗</button>`}
function reportTable(v,rows){return `<div class="table-wrap"><table class="report-table"><thead><tr><th>${esc(reportGroups.find(([id])=>id===v.group)[1])}</th>${v.series.map(s=>`<th class="money">${esc(reportSeriesName(s))}</th>`).join('')}</tr></thead><tbody>${rows.map(r=>`<tr><td>${esc(r.label)}</td>${r.cells.map((c,j)=>`<td class="money">${reportCellButton(v,r,j,c)}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`}
function reportBars(v,rows){
 const values=rows.flatMap(r=>r.cells.map(c=>c.value)).filter(Number.isFinite),min=Math.min(0,...values),max=Math.max(0,...values),scale=max-min||1,zero=100*(-min)/scale;
 return `<div class="report-bars">${rows.map(r=>`<div class="report-bar-group"><b>${esc(r.label)}</b>${r.cells.map((c,j)=>{const start=c.value===null?zero:Math.min(zero,100*(c.value-min)/scale),width=c.value===null?0:100*Math.abs(c.value)/scale;return `<div class="report-bar-row"><span class="report-series-marker" style="background:${reportColors[j]}"></span><div class="report-track" aria-hidden="true"><i style="left:${zero}%"></i><span style="left:${start}%;width:${width}%;background:${reportColors[j]}"></span></div>${reportCellButton(v,r,j,c)}</div>`}).join('')}</div>`).join('')}</div>`;
}
function reportLine(v,rows){
 const vals=rows.flatMap(r=>r.cells.map(c=>c.value)).filter(Number.isFinite),lo=Math.min(0,...vals),hi=Math.max(1,...vals),w=Math.max(560,rows.length*82+100),x=i=>60+i*(w-90)/Math.max(1,rows.length-1),y=n=>20+(hi-n)/(hi-lo)*156;
 let grid=Array.from({length:5},(_,i)=>{const n=lo+(hi-lo)*i/4;return `<line x1="60" x2="${w-15}" y1="${y(n)}" y2="${y(n)}" stroke="#dfe7e5"/><text x="54" y="${y(n)+4}" text-anchor="end">${Math.round(n).toLocaleString('de-DE')}€</text>`}).join('');
 return `<div class="chart report-line"><svg viewBox="0 0 ${w} 220" style="min-width:${w}px" role="img" aria-label="Monatsverlauf">${grid}${v.series.map((s,j)=>{let path='',move=true;for(let i=0;i<rows.length;i++){let n=rows[i].cells[j].value;if(n===null){move=true;continue}path+=(move?'M':'L')+x(i)+','+y(n)+' ';move=false}return `<path d="${path}" fill="none" stroke="${reportColors[j]}" stroke-width="2.5"/>${rows.map((r,i)=>r.cells[j].value===null?'':`<circle cx="${x(i)}" cy="${y(r.cells[j].value)}" r="5" fill="${reportColors[j]}"><title>${esc(r.label+' · '+reportSeriesName(s)+' '+eur(r.cells[j].value))}</title></circle>`).join('')}`}).join('')}${rows.map((r,i)=>`<text x="${x(i)}" y="205" text-anchor="middle">${esc(r.label)}</text>`).join('')}</svg></div>${reportTable(v,rows)}`;
}
function reportCard(v){
 const rows=reportBuckets(v),legend=v.series.map((s,i)=>`<span><i style="background:${reportColors[i]}"></i>${esc(reportSeriesName(s))}</span>`).join('');
 return `<section class="card report-card"><div class="card-header"><div><h2>${esc(v.title)}</h2><div class="sub">${esc(reportGroups.find(([id])=>id===v.group)[1])} · Summen im ausgewählten Zeitraum</div></div>${btn('Anpassen','report-edit','small soft',`data-report="${esc(v.id)}"`,'settings')}</div><div class="report-legend">${legend}</div>${rows.length?(v.type==='table'?reportTable(v,rows):v.type==='line'&&v.group==='month'?reportLine(v,rows):reportBars(v,rows)):'<div class="empty">Keine passenden Buchungen im Zeitraum.</div>'}<p class="sub report-note">Netto nach Erstattungen. Eigenüberträge ausgeschlossen. – bedeutet keine Datenbasis; bei lückenhaftem Bankabruf sind Summen vorläufig. Beträge öffnen die Buchungsdetails.</p></section>`;
}
function reportsPanel(){const views=activeReports();return `<div class="report-heading"><h2>Meine Auswertungen</h2>${btn('Auswertung hinzufügen','report-add','soft',views.length>=6||cacheInfo.loading||archiveInfo.loading?'disabled':'')}</div>${views.length?views.map(reportCard).join(''):'<section class="card empty">Füge eine eigene Auswertung hinzu.</section>'}`}
function reportOptions(items,val){return items.map(([k,label])=>`<option value="${esc(k)}" ${val===k?'selected':''}>${esc(label)}</option>`).join('')}
function reportSeriesFields(s,i){const names=[...new Set([...st.tx.map(txSource),...st.coverage.map(r=>r.source),s.source])].filter(x=>x&&x!=='all').sort();const cat=[...new Set([...allCategories().filter(c=>c!=='Umbuchung'),s.category])].filter(c=>c&&c!=='all');return `<fieldset class="report-series-fields"><legend>Position ${i+1}</legend><label class="field"><span>Kennzahl</span><select name="metric${i}">${reportOptions(i===0?reportMetrics:[['none','Nicht anzeigen'],...reportMetrics],s.metric)}</select></label><label class="field"><span>Kategorie</span><select name="category${i}" data-report-category="${i}">${reportOptions([['all','Alle Kategorien'],...cat.map(c=>[c,c])],s.category)}</select></label><label class="field"><span>Unterkategorie</span><select name="sub${i}">${subFilterOptions(s.category,s.sub)}</select></label><label class="field"><span>Konto</span><select name="source${i}">${reportOptions([['all','Alle gewählten Konten'],...names.map(n=>[n,n])],s.source)}</select></label></fieldset>`}
function reportEditDialog(id='',preset=''){if(cacheInfo.loading||archiveInfo.loading)return toast('Datenbestand wird noch geladen.');const existing=activeReports().find(v=>v.id===id);let view=existing||{...defaultReportView(),id:crypto.randomUUID()};
 if(preset==='categories')view={...view,title:'Ausgaben nach Kategorien',group:'category',type:'bar',series:[defaultReportSeries()]};
 if(preset==='accounts')view={...view,title:'Kontenvergleich',group:'account',type:'table',series:[defaultReportSeries('in'),defaultReportSeries('out'),defaultReportSeries('net')]};
 if(preset==='balance')view={...view,title:'Monatlicher Überschuss',group:'month',type:'line',series:[defaultReportSeries('net')]};
 if(preset==='cashflow')view={...view,...defaultReportView(),id:view.id};
 showModal(existing?'Auswertung anpassen':'Auswertung hinzufügen',`<form id="reportform" data-id="${esc(view.id)}" class="report-form"><div class="row report-presets">${[['cashflow','Einnahmen/Ausgaben'],['categories','Kategorien'],['accounts','Konten'],['balance','Überschuss']].map(([p,l])=>btn(l,'report-preset','small',`data-report="${esc(existing?.id||'')}" data-preset="${p}"`)).join('')}</div><label class="field"><span>Name der Auswertung</span><input name="title" value="${esc(view.title)}" maxlength="80" required></label><div class="form-grid"><label class="field"><span>Gegenüberstellen nach</span><select name="group">${reportOptions(reportGroups,view.group)}</select></label><label class="field"><span>Darstellung</span><select name="type">${reportOptions(reportTypes,view.type)}</select></label></div><p class="sub">Bis zu drei Kennzahlen mit eigenen Kategorien, Unterkategorien und Konten. Der globale Zeitraum und Kontofilter gelten weiterhin.</p>${Array.from({length:3},(_,i)=>reportSeriesFields(view.series[i]||{...defaultReportSeries(),metric:'none'},i)).join('')}<div class="row report-form-footer"><button type="submit" class="btn primary">Speichern</button>${btn('Abbrechen','close')}${existing?btn('Auswertung entfernen','report-remove','small',`data-report="${esc(existing.id)}"`):''}</div></form>`);
}
async function saveReports(views){st.reportLayout=normalizeReportLayout({views,updatedAt:Math.max(Date.now(),(st.reportLayout?.updatedAt||0)+1)});closeModal();render();const saved=await saveLocalSnapshot();toast(saved&&!archiveInfo.error?'Auswertungen gespeichert.':'Auswertung geändert. Speicherung bitte prüfen.')}
function reportDrill(id,key,j){const v=activeReports().find(x=>x.id===id);if(!v)return;const r=reportBuckets(v).find(x=>x.key===key),cell=r?.cells[j];if(!cell||cell.value===null)return;showModal(v.title+' · '+r.label,`<div class="analysis-results"><div><span class="sub">${esc(reportSeriesName(v.series[j]))}</span><b>${eur(cell.value)}</b></div><div><span class="sub">Buchungen</span><b>${num(cell.rows.length)}</b></div></div>${txTable([...cell.rows].sort((a,b)=>b.date.localeCompare(a.date)),true)}`)}
// The live diagram explorer uses the selected dashboard data without changing bookings or saved reports.
const explorerMetrics=[['out','Ausgaben netto'],['gross','Ausgaben ohne Erstattungen'],['in','Einnahmen'],['net','Überschuss'],['compare','Einnahmen & Ausgaben'],['count','Anzahl Buchungen']];
const explorerGroups=[['category','Kategorien'],['subcategory','Unterkategorien'],['day','Tage'],['week','Wochen'],['month','Monate'],['account','Konten'],['merchant','Empfänger / Absender']];
const explorerTypes=[['pie','Torte'],['donut','Ring'],['column','Säulen'],['bar','Balken'],['line','Linie'],['area','Fläche'],['table','Tabelle']];
let explorer={metric:'out',group:'category',type:'pie',category:'all',sub:'all',source:'all',month:'all',query:''};
const explorerTime=g=>['day','week','month'].includes(g);
const explorerSeries=m=>m==='compare'?['in','out']:[m];
const explorerLabel=m=>explorerMetrics.find(([id])=>id===m)?.[1]||m;
const explorerValue=(n,m)=>n===null?'–':m==='count'?num(n):eur(n);
const explorerPercent=n=>new Intl.NumberFormat('de-DE',{style:'percent',maximumFractionDigits:1}).format(n);
function explorerWeek(day){const d=dateUTC(day),n=(d.getUTCDay()+6)%7;d.setUTCDate(d.getUTCDate()-n);return isoUTC(d)}
function explorerMonthLabel(k){return new Date(k+'-15T12:00:00Z').toLocaleDateString('de-DE',{month:'long',year:'numeric',timeZone:'UTC'})}
function explorerMonthOptions(p=periodInfo()){return [...new Set(p.slices.map(s=>s.key))].sort().reverse().map(k=>[k,explorerMonthLabel(k)])}
function explorerSources(tx=selectedTx(true)){return [...new Set([...tx.map(txSource),...coverageRanges().map(r=>r.source)])].filter(s=>s&&(st.sourceFilter==='all'||s===st.sourceFilter)).sort((a,b)=>a.localeCompare(b,'de'))}
function explorerCategoryOptions(){return allCategories().filter(c=>c!=='Umbuchung').sort((a,b)=>a.localeCompare(b,'de')).map(c=>[c,c])}
function explorerSubOptions(category){const m=new Map();for(const t of st.tx){if(t.category==='Umbuchung'||category!=='all'&&t.category!==category)continue;const sub=t.subcategory||'',key=subKey(t.category,sub);m.set(key,category==='all'?t.category+' / '+(sub||'Ohne Unterkategorie'):sub||'Ohne Unterkategorie')}
 return [...m].sort((a,b)=>a[1].localeCompare(b[1],'de'));
}
function explorerConfig(c=explorer,p=periodInfo()){
 const pick=(items,v,fallback)=>items.some(([id])=>id===v)?v:fallback;
 const category=pick(explorerCategoryOptions(),c.category,'all');
 return {metric:pick(explorerMetrics,c.metric,'out'),group:pick(explorerGroups,c.group,'category'),type:pick(explorerTypes,c.type,'pie'),category,sub:pick(explorerSubOptions(category),c.sub,'all'),source:explorerSources().includes(c.source)?c.source:'all',month:pick(explorerMonthOptions(p),c.month,'all'),query:String(c.query||'').trim().slice(0,120)};
}
function explorerMatch(t,m){return m==='in'?isIncome(t):m==='out'?isExpense(t):m==='gross'?isExpense(t)&&t.amount<0:true}
function explorerAmount(rows,m){if(m==='count')return rows.length;return rows.reduce((sum,t)=>sum+Math.round(t.amount*100)*(m==='out'||m==='gross'?-1:1),0)/100}
function explorerData(config=explorer,p=periodInfo(),tx=selectedTx(true)){
 const c=explorerConfig(config,p),series=explorerSeries(c.metric),time=explorerTime(c.group),slices=p.slices.filter(s=>c.month==='all'||s.key===c.month),source=c.source==='all'?st.sourceFilter:c.source,coverage=coverageRanges(source),query=c.query.toLocaleLowerCase('de-DE');
 const within=t=>c.month==='all'||t.date.slice(0,7)===c.month;
 const scoped=included(tx).filter(t=>within(t)&&(c.source==='all'||txSource(t)===c.source));
 const matched=scoped.filter(t=>(c.category==='all'||t.category===c.category)&&subFilterMatch(t,c.sub)&&(!query||[t.name,t.purpose].some(x=>String(x||'').toLocaleLowerCase('de-DE').includes(query)))&&series.some(m=>explorerMatch(t,m)));
 const key=t=>c.group==='day'?t.date:c.group==='week'?explorerWeek(t.date):c.group==='month'?t.date.slice(0,7):c.group==='category'?t.category:c.group==='subcategory'?subKey(t.category,t.subcategory):c.group==='account'?txSource(t):clean(t.name)||'Unbekannt';
 const label=k=>c.group==='day'?datefmt(k):c.group==='week'?'Ab '+datefmt(k):c.group==='month'?explorerMonthLabel(k):c.group==='subcategory'?(()=>{const [parent,sub]=JSON.parse(k);return (c.category==='all'?parent+' / ':'')+(sub||'Ohne Unterkategorie')})():k;
 const buckets=new Map(),add=k=>{if(!buckets.has(k))buckets.set(k,{rows:[],known:false});return buckets.get(k)};
 const knownRange=(from,to)=>coverage.some(r=>r.from<=to&&r.to>=from);
 const hasBasis=scoped.length>0||slices.some(s=>knownRange(s.from,s.to));
 // Keep actual empty covered periods distinct from dates for which no bank data exists.
 if(time){for(const s of slices){if(c.group==='month'){const b=add(s.key);b.known||=knownRange(s.from,s.to);continue}for(let d=s.from;d<=s.to;d=nextDay(d)){const b=add(c.group==='week'?explorerWeek(d):d);b.known||=knownRange(d,d);if(buckets.size>400)return {config:c,series,rows:[],totals:[],count:matched.length,tooMany:true,hasBasis}}}}
 // Source coverage inferred from existing bookings still proves an observed transaction date.
 if(time)for(const t of scoped)add(key(t)).known=true;
 for(const t of matched){const b=add(key(t));b.rows.push(t);b.known=true}
 const rows=[...buckets].map(([key,b])=>({key,label:label(key),cells:series.map(m=>{const rows=b.rows.filter(t=>explorerMatch(t,m));return {rows,value:b.known?explorerAmount(rows,m):null}})}));
 if(time)rows.sort((a,b)=>a.key.localeCompare(b.key));else rows.sort((a,b)=>Math.max(...b.cells.map(x=>Math.abs(x.value||0)))-Math.max(...a.cells.map(x=>Math.abs(x.value||0)))||a.label.localeCompare(b.label,'de'));
 const totals=series.map(m=>hasBasis?explorerAmount(matched.filter(t=>explorerMatch(t,m)),m):null);
 return {config:c,series,rows,totals,count:matched.length,hasBasis,slices};
}
function explorerSelect(key,label,options,value){return `<label class="field explorer-field"><span>${esc(label)}</span><select id="explorer-${key}" data-explorer-field="${key}">${reportOptions(options,value)}</select></label>`}
function explorerPreset(preset){const c=explorerConfig();if(preset==='categories')explorer={...c,metric:'out',group:'category',type:'pie',category:'all',sub:'all'};else if(preset==='trend'){const months=explorerMonthOptions();const last=selectedTx(true).reduce((max,t)=>t.date.slice(0,7)>max?t.date.slice(0,7):max,'');explorer={...c,group:'day',type:'line',month:c.month!=='all'?c.month:months.some(([k])=>k===last)?last:months[0]?.[0]||'all'}}else if(preset==='subcategories')explorer={...c,group:'subcategory',type:'donut',sub:'all'};else explorer={metric:'out',group:'category',type:'pie',category:'all',sub:'all',source:'all',month:'all',query:''};refreshExplorer()}
function explorerPanel(){const p=periodInfo(),c=explorer=explorerConfig(explorer,p),sources=explorerSources();return `<div class="explorer"><div class="explorer-presets">${[['categories','Kategorien'],['trend','Monatsverlauf'],['subcategories','Unterkategorien']].map(([id,label])=>btn(label,'explorer-preset','small soft',`data-preset="${id}"`)).join('')}<button type="button" class="linkbtn explorer-reset" data-action="explorer-preset" data-preset="reset">Zurücksetzen</button></div><div class="explorer-fields">${explorerSelect('metric','Kennzahl',explorerMetrics,c.metric)}${explorerSelect('group','Auswerten nach',explorerGroups,c.group)}${explorerSelect('type','Diagrammtyp',explorerTypes,c.type)}${explorerSelect('month','Zeitraum',[['all','Zeitraum der Übersicht'],...explorerMonthOptions(p)],c.month)}${explorerSelect('category','Kategorie',[['all','Alle Kategorien'],...explorerCategoryOptions()],c.category)}${explorerSelect('sub','Unterkategorie',[['all','Alle Unterkategorien'],...explorerSubOptions(c.category)],c.sub)}${explorerSelect('source','Konto',[['all','Alle gewählten Konten'],...sources.map(s=>[s,s])],c.source)}<label class="field explorer-field"><span>Empfänger / Verwendungszweck</span><input id="explorer-query" data-explorer-field="query" type="search" maxlength="120" placeholder="z. B. Baumarkt" value="${esc(c.query)}"></label></div><div id="explorer-result" aria-live="polite">${explorerResult(explorerData(c,p))}</div></div>`}
function refreshExplorer(){const node=$('#chart-explorer');if(!node)return;const focused=document.activeElement?.id;node.innerHTML=explorerPanel();node.dataset.ready='true';if(focused?.startsWith('explorer-'))document.getElementById(focused)?.focus({preventScroll:true})}
function explorerChange(el){const key=el.dataset.explorerField;if(!Object.hasOwn(explorer,key))return;explorer={...explorer,[key]:el.value};if(key==='category')explorer.sub='all';if(key==='group'){if(explorerTime(explorer.group)&&['pie','donut'].includes(explorer.type))explorer.type='column';if(!explorerTime(explorer.group)&&['line','area'].includes(explorer.type))explorer.type='bar'}if(key==='metric'&&explorer.metric==='compare'&&['pie','donut'].includes(explorer.type))explorer.type='column';refreshExplorer()}
function explorerDrillAttrs(row,j){return `data-action="explorer-drill" data-bucket="${esc(row.key)}" data-series="${j}"`}
function explorerCell(d,row,j){const v=row.cells[j].value,m=d.series[j];return v===null?'<span class="sub">–</span>':`<button type="button" class="amount-link explorer-amount" ${explorerDrillAttrs(row,j)} title="Buchungen öffnen">${esc(explorerValue(v,m))} ↗</button>`}
function explorerTable(d,shares=false){const total=d.totals[0];return `<div class="table-wrap explorer-table"><table><thead><tr><th>${esc(explorerGroups.find(([id])=>id===d.config.group)[1])}</th>${d.series.map(m=>`<th class="money">${esc(explorerLabel(m))}</th>`).join('')}${shares?'<th class="money">Anteil</th>':''}</tr></thead><tbody>${d.rows.map(r=>`<tr><td>${esc(r.label)}</td>${r.cells.map((c,j)=>`<td class="money">${explorerCell(d,r,j)}</td>`).join('')}${shares?`<td class="money">${r.cells[0].value===null?'–':explorerPercent(r.cells[0].value/total)}</td>`:''}</tr>`).join('')}</tbody></table></div>`}
function explorerColor(i){return colors[i%colors.length]}
function explorerPie(d,ring){const total=d.totals[0],parts=d.rows.filter(r=>r.cells[0].value>0);let angle=-Math.PI/2;const radius=93,point=a=>[110+radius*Math.cos(a),110+radius*Math.sin(a)].map(x=>x.toFixed(5)).join(' ');const segments=parts.map((r,i)=>{const a=angle,b=angle+=2*Math.PI*r.cells[0].value/total,path=parts.length===1?'':`M 110 110 L ${point(a)} A ${radius} ${radius} 0 ${b-a>Math.PI?1:0} 1 ${point(b)} Z`,attrs=`class="chart-click" ${explorerDrillAttrs(r,0)} role="button" tabindex="0" aria-label="${esc(r.label+' · '+explorerValue(r.cells[0].value,d.series[0])+' · '+explorerPercent(r.cells[0].value/total))}" fill="${explorerColor(i)}"`;return parts.length===1?`<circle ${attrs} cx="110" cy="110" r="${radius}"><title>${esc(r.label)}</title></circle>`:`<path ${attrs} d="${path}"><title>${esc(r.label+' · '+explorerValue(r.cells[0].value,d.series[0]))}</title></path>`}).join('');return `<div class="explorer-pie-layout"><div class="explorer-pie"><svg viewBox="0 0 220 220" aria-label="${ring?'Ringdiagramm':'Tortendiagramm'}">${segments}${ring?'<circle cx="110" cy="110" r="54" fill="white" pointer-events="none"/>':''}</svg>${ring?`<div class="explorer-ring-total"><span>Gesamt</span><strong>${esc(explorerValue(total,d.series[0]))}</strong></div>`:''}</div><div class="explorer-pie-legend">${d.rows.map(r=>{let i=parts.indexOf(r),v=r.cells[0].value;return `<button type="button" class="explorer-pie-row" ${explorerDrillAttrs(r,0)}><span class="explorer-dot" style="background:${i<0?'#dce4e1':explorerColor(i)}"></span><span>${esc(r.label)}</span><b>${esc(explorerValue(v,d.series[0]))}</b><span class="explorer-share">${v===null?'–':explorerPercent(v/total)}</span></button>`}).join('')}</div></div>`}
function explorerBars(d){const vals=d.rows.flatMap(r=>r.cells.map(c=>c.value)).filter(Number.isFinite),min=Math.min(0,...vals),max=Math.max(0,...vals),scale=max-min||1,zero=100*(-min)/scale;return `<div class="explorer-bars">${d.rows.map(r=>`<div class="explorer-bar-group"><b>${esc(r.label)}</b>${r.cells.map((c,j)=>{const start=c.value===null?zero:Math.min(zero,100*(c.value-min)/scale),width=c.value===null?0:100*Math.abs(c.value)/scale;return `<div class="explorer-bar-row"><div class="report-track" aria-hidden="true"><i style="left:${zero}%"></i><span style="left:${start}%;width:${width}%;background:${reportColors[j]}"></span></div>${explorerCell(d,r,j)}</div>`}).join('')}</div>`).join('')}</div>`}
function explorerCartesian(d,type){const rows=d.rows,vals=rows.flatMap(r=>r.cells.map(c=>c.value)).filter(Number.isFinite),lo=Math.min(0,...vals),hi=Math.max(1,...vals),w=Math.max(420,rows.length*(type==='column'?Math.max(45,d.series.length*22):25)+75),h=228,left=66,right=14,top=16,bottom=178,gap=(w-left-right)/Math.max(1,rows.length),x=i=>left+gap*(i+.5),y=v=>top+(hi-v)/(hi-lo)*(bottom-top),zero=y(0),barWidth=Math.min(25,(gap-5)/d.series.length),fmt=v=>d.config.metric==='count'?num(Math.round(v)):new Intl.NumberFormat('de-DE',{notation:'compact',maximumFractionDigits:1}).format(v)+' €';
 const grid=Array.from({length:5},(_,i)=>{const n=lo+(hi-lo)*i/4,pos=y(n);return `<line x1="${left}" x2="${w-right}" y1="${pos}" y2="${pos}" stroke="#e1e9e6"/><text x="${left-7}" y="${pos+4}" text-anchor="end">${esc(fmt(n))}</text>`}).join('');
 let series=d.series.map((m,j)=>{const col=reportColors[j];if(type==='column')return rows.map((r,i)=>{const v=r.cells[j].value;if(v===null)return '';const pos=y(v),bx=x(i)+(j-(d.series.length-1)/2)*barWidth-barWidth/2;return `<rect class="chart-click" ${explorerDrillAttrs(r,j)} role="button" tabindex="0" x="${bx}" y="${Math.min(zero,pos)}" width="${barWidth-2}" height="${Math.max(2,Math.abs(zero-pos))}" rx="2" fill="${col}" aria-label="${esc(r.label+' · '+explorerLabel(m)+' '+explorerValue(v,m))}"><title>${esc(r.label+' · '+explorerValue(v,m))}</title></rect>`}).join('');let runs=[],run=[];rows.forEach((r,i)=>{const v=r.cells[j].value;if(v===null){if(run.length)runs.push(run);run=[]}else run.push([x(i),y(v)])});if(run.length)runs.push(run);const paths=runs.map(points=>{const line='M '+points.map(p=>p.join(' ')).join(' L ');return (type==='area'?`<path d="${line} L ${points.at(-1)[0]} ${zero} L ${points[0][0]} ${zero} Z" fill="${col}" opacity=".15"/>`:'')+`<path d="${line}" fill="none" stroke="${col}" stroke-width="2.5" stroke-linejoin="round"/>`}).join('');return paths+rows.map((r,i)=>{const v=r.cells[j].value;return v===null?'':`<circle class="chart-click" ${explorerDrillAttrs(r,j)} role="button" tabindex="0" cx="${x(i)}" cy="${y(v)}" r="4.5" fill="${col}" aria-label="${esc(r.label+' · '+explorerValue(v,m))}"><title>${esc(r.label+' · '+explorerValue(v,m))}</title></circle>`}).join('')}).join('');
 const step=Math.max(1,Math.ceil(82/gap)),labels=rows.map((r,i)=>{if(i%step!==0&&i!==rows.length-1)return '';let label=explorerTime(d.config.group)?d.config.group==='month'?r.key.slice(5)+'/'+r.key.slice(2,4):r.key.slice(8)+'.'+r.key.slice(5,7)+'.':r.label.length>12?r.label.slice(0,11)+'…':r.label;return `<text x="${x(i)}" y="200" text-anchor="middle">${esc(label)}</text>`}).join('');return `<div class="chart explorer-cartesian"><svg viewBox="0 0 ${w} ${h}" style="min-width:${w}px" aria-label="${esc(explorerTypes.find(([k])=>k===type)[1])}">${grid}<line x1="${left}" x2="${w-right}" y1="${zero}" y2="${zero}" stroke="#9caeaa"/>${series}${labels}</svg></div><details class="explorer-data-table"><summary>Alle Werte als Tabelle</summary>${explorerTable(d)}</details>`}
function explorerResult(d){if(d.tooMany)return '<p class="notice">Für diesen langen Zeitraum bitte einen Monat oder eine gröbere Gruppierung wählen.</p>';const c=d.config,series=d.series,rows=d.rows,canShare=series.length===1&&d.totals[0]>0&&rows.every(r=>r.cells[0].value===null||r.cells[0].value>=0),time=explorerTime(c.group);let type=c.type,note='';if(['pie','donut'].includes(type)&&(!canShare||time)){type='bar';note='Torte und Ring sind nur für eine nichtnegative Aufteilung geeignet. Deshalb werden die Werte als Balken dargestellt.'}if(['line','area'].includes(type)&&!time){type='column';note='Für einen Zeitverlauf bitte Tage, Wochen oder Monate wählen. Die Kategorien werden als Säulen dargestellt.'}if(rows.length>100&&!time&&!['table','bar'].includes(type)){type='table';note='Viele Gruppen: Alle Werte werden vollständig als Tabelle dargestellt.'}const summary=`<div class="explorer-total-row">${series.map((m,j)=>`<div><span>${esc(explorerLabel(m))} gesamt</span><strong>${esc(explorerValue(d.totals[j],m))}</strong></div>`).join('')}<div><span>Buchungen</span><strong>${num(d.count)}</strong></div></div>`;if(!d.hasBasis)return summary+'<div class="empty">Keine Datenbasis für diese Auswahl.</div>';if(!rows.length||!d.count&& !time)return summary+'<div class="empty">Keine passenden Buchungen für diese Auswahl.</div>';const legend=series.length>1?`<div class="report-legend">${series.map((m,j)=>`<span><i style="background:${reportColors[j]}"></i>${esc(explorerLabel(m))}</span>`).join('')}</div>`:'';const graph=type==='pie'||type==='donut'?explorerPie(d,type==='donut'):type==='table'?explorerTable(d,canShare&&!time):type==='bar'?explorerBars(d):explorerCartesian(d,type);return summary+(note?`<p class="explorer-note">${esc(note)}</p>`:'')+legend+graph+'<p class="explorer-note">Summen im gewählten Zeitraum · Eigenüberträge ausgeschlossen. Nettoausgaben berücksichtigen Erstattungen. „–“ = keine Datenbasis. Werte öffnen die Buchungen.</p>'}
function explorerDrill(key,j){const d=explorerData(),r=d.rows.find(r=>r.key===key),cell=r?.cells[j];if(!cell||cell.value===null)return;showModal(r.label+' · '+explorerLabel(d.series[j]),`<div class="analysis-results"><div><span class="sub">${esc(explorerLabel(d.series[j]))}</span><b>${esc(explorerValue(cell.value,d.series[j]))}</b></div><div><span class="sub">Buchungen</span><b>${num(cell.rows.length)}</b></div></div>${txTable([...cell.rows].sort((a,b)=>b.date.localeCompare(a.date)),true)}`)}

function obligationGroups(){return groups(true).filter(g=>!g.r.ended&&g.r.contract!=='no'&&(g.r.contract==='yes'||g.recur)&&g.monthly>0)}
function obligationOverview(){const gs=obligationGroups(),sum=round(gs.reduce((n,g)=>n+g.monthly,0)),confirmed=round(gs.filter(g=>g.r.contract==='yes').reduce((n,g)=>n+g.monthly,0)),pending=round(sum-confirmed);const m=new Map();for(const g of gs){let row=m.get(g.cat)||{confirmed:0,pending:0};row[g.r.contract==='yes'?'confirmed':'pending']+=g.monthly;m.set(g.cat,row)}const rows=[...m].sort((a,b)=>(b[1].confirmed+b[1].pending)-(a[1].confirmed+a[1].pending));const share=n=>sum?new Intl.NumberFormat('de-DE',{style:'percent',maximumFractionDigits:1}).format(n/sum):'–';let cum=0;const segments=rows.map(([cat,r],i)=>{let start=cum;cum+=100*(r.confirmed+r.pending)/sum;return `${colors[i%colors.length]} ${start}% ${cum}%`}).join(',');return `<section class="card obligation-card"><div class="card-header"><div><h2>Vertragsverpflichtungen</h2><div class="sub">Geschätzte laufende Monatsraten · gesamter gespeicherter Vertragsbestand</div></div>${btn('Verträge ansehen','contractfilter','small soft','data-filter="active"')}</div>${gs.length?`<div class="obligation-summary"><div class="obligation-donut" role="img" aria-label="Verteilung der Vertragskosten nach Kategorien" style="background:conic-gradient(${segments})"><div><b>${eur(sum)}</b><span>pro Monat</span></div></div><div class="obligation-counts"><div><span>Bestätigte Verträge</span><b>${eur(confirmed)}</b></div><div><span>Vermutete Verträge</span><b>${eur(pending)}</b></div><div><span>Geschätzt pro Jahr</span><b>${eur(sum*12)}</b></div></div></div><div class="report-legend"><span><i style="background:#087b6e"></i>Bestätigt</span><span><i style="background:#aabbb8"></i>Vermutet</span></div><div class="obligation-categories">${rows.map(([cat,r],i)=>`<button class="obligation-row" data-action="obligation-drill" data-category="${esc(cat)}"><span><i style="background:${colors[i%colors.length]}"></i>${esc(cat)}</span><b>${eur(r.confirmed+r.pending)} · ${share(r.confirmed+r.pending)} ↗</b><div class="obligation-track"><i style="width:${100*r.confirmed/sum}%"></i><i style="width:${100*r.pending/sum}%;background:#aabbb8"></i></div></button>`).join('')}</div><h3>Verteilung nach Wichtigkeit</h3><div class="obligation-importance">${['Hoch','Mittel','Niedrig'].map(importance=>{let n=gs.filter(g=>g.importance===importance).reduce((a,g)=>a+g.monthly,0);return `<button class="amount-link" data-action="obligation-drill" data-importance="${importance}"><span>${importance} · ${share(n)}</span><b>${eur(n)} ↗</b></button>`}).join('')}</div>`:'<div class="empty">Noch keine laufenden Vertragsraten erkannt oder bestätigt.</div>'}<p class="sub report-note">Konten- und zeitraumübergreifend, keine zusätzlichen Ausgaben. Schätzwerte aus Zahlungsrhythmus und vorhandenen Buchungen; Vertragslaufzeiten und vermutete Verträge bitte prüfen. Beendete und als „kein Vertrag“ markierte Zahlungen sind ausgeschlossen.</p></section>`}
function obligationDrill(cat,importance){const gs=obligationGroups().filter(g=>(!cat||g.cat===cat)&&(!importance||g.importance===importance));showModal('Verpflichtungen · '+(cat||importance||'Alle'),gs.length?gs.map(g=>`<div class="deadline-row"><div class="deadline-info"><b>${esc(g.name)}</b><span class="sub">${esc(g.cat)} · ${esc(g.importance)} · ${g.r.contract==='yes'?'Bestätigt':'Vermutet'}</span><b>${eur(g.monthly)} / Monat</b></div>${btn('Vertrag öffnen','contract','small',keyAttr(g))}</div>`).join(''):'<div class="empty">Keine passenden Verpflichtungen.</div>')}

function detailAnalysisRows(){
 const q=st.analysisQuery.trim().toLowerCase(),cat=st.analysisCategory;
 return included(selectedTx(true)).filter(t=>(cat==='all'||t.category===cat)&&subFilterMatch(t,st.analysisSub)&&(!q||(t.name+' '+t.purpose+' '+t.iban).toLowerCase().includes(q)));
}
function detailAnalysis(){
 const tx=detailAnalysisRows(),p=periodInfo(),i=total(tx,1),o=total(tx,-1),value=n=>p.hasData?eur(n):'–';
 return `<section class="card analysis-card"><div class="card-header"><div><h2>Gezielte Auswertung</h2><div class="sub">Für den oben gewählten Zeitraum und das gewählte Konto.</div></div></div><form id="analysisform" class="form-grid"><label class="field"><span>Kategorie</span><select name="analysisCategory" id="analysisCategory"><option value="all">Alle Kategorien</option>${allCategories().filter(c=>c!=='Umbuchung').map(c=>`<option value="${esc(c)}" ${st.analysisCategory===c?'selected':''}>${esc(c)}</option>`).join('')}</select></label><label class="field"><span>Unterkategorie</span><select name="analysisSub" id="analysisSub">${subFilterOptions(st.analysisCategory,st.analysisSub)}</select></label><label class="field"><span>Empfänger / Verwendungszweck</span><input name="analysisQuery" value="${esc(st.analysisQuery)}" placeholder="z. B. Amazon, Joyn oder Kundennummer" maxlength="160"></label><div class="span2 row"><button type="submit" class="btn primary">Auswerten</button><button type="button" class="btn" data-action="analysisreset">Zurücksetzen</button></div></form><div class="analysis-results"><div><span class="sub">Einnahmen</span><b>${value(i)}</b></div><div><span class="sub">Ausgaben netto</span><b>${value(o)}</b></div><div><span class="sub">Überschuss</span><b>${value(i-o)}</b></div><div><span class="sub">Buchungen</span><b>${num(tx.length)}</b></div></div><div class="row between"><span class="sub">Ø Ausgaben/Monat: ${value(o/p.months)} · Erstattungen abgezogen</span>${btn('Passende Buchungen ansehen','analysisdrill','small soft')}</div></section>`;
}
function deadlineItems(today=berlinToday()){
 return groups(true).filter(g=>!g.r.ended&&g.r.contract!=='no'&&(g.recur||g.r.contract==='yes')).map(g=>{const d=contractDates(g.r),noticeDays=d.notice?days(today,d.notice):null,endDays=d.end?days(today,d.end):null;let due=d.notice||d.end||'';let urgent=(noticeDays!==null&&noticeDays<=d.reminder)||(endDays!==null&&endDays<=d.reminder);return {g,...d,due,noticeDays,endDays,urgent}}).sort((a,b)=>Number(b.urgent)-Number(a.urgent)||(a.due||'9999').localeCompare(b.due||'9999')||a.g.name.localeCompare(b.g.name,'de'));
}
function remainingText(n){return n===0?'heute':n<0?`vor ${Math.abs(n)} Tagen`:`in ${n} Tagen`}
function deadlineRow(x){const {g,end,notice,estimated,noticeDays,endDays,urgent}=x;return `<div class="deadline-row"><div class="deadline-info"><b>${esc(g.name)}</b><span class="sub">${esc(g.cat)}${estimated?' · voraussichtlich, bitte prüfen':''}</span>${notice?`<span class="deadline-line ${noticeDays<=0?'negative':''}">Kündigung bis ${datefmt(notice)} · ${remainingText(noticeDays)}</span>`:'<span class="sub">Kündigungsfrist noch offen</span>'}${end?`<span class="deadline-line ${endDays<0?'negative':''}">Vertragsende ${datefmt(end)} · ${remainingText(endDays)}</span>`:'<span class="sub">Vertragsende noch offen</span>'}</div><div class="deadline-actions">${urgent?`<span class="pill warn">${noticeDays!==null&&noticeDays<0||endDays<0?'Termin prüfen':'Bald fällig'}</span>`:''}${btn('Bearbeiten','contract','small',keyAttr(g),'edit')}${notice||end?btn('Kalender','deadlinecalendar','small',keyAttr(g),'calendar'):''}</div></div>`}
function deadlineCard(){const items=deadlineItems(),alerts=items.filter(x=>x.urgent),top=items.filter(x=>x.due).slice(0,5),missingDates=items.filter(x=>!x.notice||!x.end).length;return `<section class="card deadline-card"><div class="card-header"><div><h2>Kündigungsfristen & Vertragsende</h2><div class="sub">Konten- und zeitraumübergreifend · ${alerts.length} Hinweis${alerts.length===1?'':'e'} · ${missingDates} mit fehlenden Terminen</div></div>${btn('Alle Fristen','deadlines','soft','','calendar')}</div>${top.length?top.map(deadlineRow).join(''):'<p class="notice">Noch keine Fristen hinterlegt. Ergänze Laufzeiten und Kündigungsfristen bei deinen Verträgen.</p>'}${missingDates?`<div class="row">${btn('Fehlende Fristen ergänzen','deadlines','small','data-missing="yes"')}</div>`:''}</section>`}
function deadlineDialog(onlyMissing=false){const items=deadlineItems().filter(x=>!onlyMissing||!x.notice||!x.end);showModal(onlyMissing?'Fehlende Vertragsfristen':'Alle Kündigungsfristen & Vertragsenden',`<p class="notice">Unabhängig vom ausgewählten Monat. Voraussichtliche Termine bitte mit den Vertragsunterlagen abgleichen.</p>${items.length?items.map(deadlineRow).join(''):'<div class="empty">Keine passenden Verträge vorhanden.</div>'}`)}
function updateDeadlinePreview(form){const preview=form.querySelector('.deadline-preview');if(!preview)return;const d=contractDates(Object.fromEntries(new FormData(form)));preview.textContent=d.end||d.notice?`Vorschau${d.estimated?' (voraussichtlich)':''}: Vertragsende ${datefmt(d.end)} · Kündigung spätestens ${datefmt(d.notice)}`:'Trage Beginn und Laufzeit oder ein festes Vertragsende ein.'}
function deadlineCalendar(g){if(!g)return;const d=contractDates(g.r),date=d.notice||d.end;if(!date)return toast('Bitte zuerst einen Termin hinterlegen.');const safeText=x=>String(x).replace(/\\/g,'\\\\').replace(/\r?\n/g,'\\n').replace(/,/g,'\\,').replace(/;/g,'\\;');const value=date.replace(/-/g,''),stamp=new Date().toISOString().replace(/[-:]|\.\d{3}/g,'');const summary=(d.notice?'Kündigungsfrist prüfen: ':'Vertragsende prüfen: ')+g.name;const lines=['BEGIN:VCALENDAR','VERSION:2.0','PRODID:-//MyFinance//Vertragsfristen//DE','CALSCALE:GREGORIAN','BEGIN:VEVENT','UID:'+crypto.randomUUID()+'@myfinance','DTSTAMP:'+stamp,'DTSTART;VALUE=DATE:'+value,'DTEND;VALUE=DATE:'+addCalendarDays(date,1).replace(/-/g,''),'SUMMARY:'+safeText(summary),'DESCRIPTION:'+safeText(d.estimated?'Voraussichtlicher Termin – Vertragsunterlagen prüfen.':'Vertragsunterlagen prüfen.'),'BEGIN:VALARM','TRIGGER:-P'+d.reminder+'D','ACTION:DISPLAY','DESCRIPTION:Vertrag prüfen','END:VALARM','END:VEVENT','END:VCALENDAR'];download('MyFinance-Vertragsfrist.ics',lines.join('\r\n')+'\r\n','text/calendar;charset=utf-8');toast('Kalenderdatei erstellt. Bitte im Kalender importieren und Erinnerung prüfen.');}
function dailySyncCard(){const a=bank.autoSync,when=a?.finishedAt||a?.startedAt,status=a?({ok:'Erfolgreich',partial:'Teilweise erfolgreich – Bankfreigaben prüfen',running:'Abruf gestartet – Abschluss noch nicht bestätigt',no_accounts:'Keine verbundenen Konten'}[a.status]||'Status prüfen'):'Noch kein automatischer Abruf protokolliert';return `<section class="card daily-sync-card"><div class="row between"><div><b>${icon('calendar')} Automatischer Bankabruf · 07:00 Uhr</b><div class="sub">${when?new Date(when).toLocaleString('de-DE',{timeZone:'Europe/Berlin'} )+' · ':''}${esc(status)}</div>${a?`<div class="sub">${num(a.added||0)} neu · ${num(a.changed||0)} aktualisiert · ${num(a.successful||0)} erfolgreich · ${num(a.failed||0)} mit Fehler · ${num(a.expired||0)} Freigaben abgelaufen</div>`:''}</div>${a?.details?.length?btn('Abrufdetails','daily-details','small'):''}</div></section>`}
function dailyDetails(){const a=bank.autoSync;showModal('Automatischer Bankabruf',`<p class="notice">Aus dem privaten Archiv. Der tägliche Abruf ergänzt vorhandene Umsätze und ändert den Auswertungszeitraum nicht.</p>${(a?.details||[]).map(d=>`<div class="deadline-row"><div class="deadline-info"><b>${esc(d.source)}</b><span class="sub">${datefmt(d.from)} – ${datefmt(d.to)} · ${num(d.added)} neu · ${num(d.checked)} gebucht geprüft${d.received!==undefined?' · '+num(d.received)+' von Bank erhalten':''}${d.skipped?' · '+num(d.skipped)+' nicht übernommen'+(skippedReasonText(d.skippedReasons)?' ('+skippedReasonText(d.skippedReasons)+')':''):''}</span><span class="${d.status==='ok'?'positive':'negative'}">${esc(d.status==='ok'?'Erfolgreich':d.status)}</span></div></div>`).join('')||'<p class="notice">Noch keine Abrufdetails.</p>'}`)}

// Rolling month-end liquidity forecast, independent of dashboard history filters.
// Reserve actual expected installments, not annualized monthly averages.
function trendContractSchedule(gs,today,end){
 const first=today.slice(0,7)+'-01',rows=[],contractKeys=new Set(),uncertain=[];
 const intervals={'Monatlich':1,'Vierteljährlich':3,'Halbjährlich':6,'Jährlich':12};
 for(const g of gs){
  if(g.r.contract==='no'||(!g.recur&&g.r.contract!=='yes'))continue;
  contractKeys.add(g.key);
  if(g.r.ended||g.cadence==='Einmalig')continue;
  const charges=g.tx.filter(t=>t.amount<0&&t.date<=today&&dateValid(t.date)).sort(byDate);
  if(!charges.length){uncertain.push(g.name);continue;}
  const last=charges.at(-1),step=intervals[g.cadence]||1,unknown=!intervals[g.cadence];
  if(unknown)uncertain.push(g.name);
  // Anchor the schedule to the last actual payment; never charge a booked
  // installment twice. Calendar month arithmetic also handles February.
  let due=addCalendarMonths(last.date,step),n=1;
  while(due<first&&n<600){due=addCalendarMonths(last.date,step*++n);}
  if(n>1&&!unknown)uncertain.push(g.name);
  const uncertainSchedule=unknown||n>1;
  for(;due>=first&&due<=end&&n<602;due=addCalendarMonths(last.date,step*++n)){
   rows.push({key:g.key,name:g.name,date:due,amount:Math.abs(last.amount),estimated:g.r.contract!=='yes'||uncertainSchedule,overdue:due<=today});
  }
 }
 return {rows:rows.sort((a,b)=>a.date.localeCompare(b.date)||a.name.localeCompare(b.name,'de')),contractKeys,uncertain};
}
function trendHasCoverage(accounts,from,to){
 if(!accounts.length||!from||!to||from>to)return false;
 return accounts.every(a=>{
  const ranges=(st.coverage||[]).filter(r=>r.source===accountSource(a)&&!r.partial&&!r.limited);
  for(let d=from;d<=to;d=nextDay(d))if(!ranges.some(r=>r.from<=d&&r.to>=d))return false;
  return true;
 });
}

// Learn monthly incoming cash flows only from recent, repeated booked credits.
// A single salary, bonus, refund, internal transfer, or investment receipt is
// not sufficient evidence for a future payment.
function trendIncomeKind(t){
 const text=(t.name+' '+t.purpose+' '+(t.subcategory||'')).toLowerCase();
 if(/erstattung|rückzahlung|rueckzahlung|rückerstattung|rueckerstattung|bonus\b|prämie|praemie|sonderzahlung|abfindung|weihnachtsgeld|urlaubsgeld|kaution|verkauf|auslagen|gewinn|dividend|zins|steuererstattung|gutschein/i.test(text))return null;
 if(/kindergeld|familienkasse/i.test(text))return 'Kindergeld';
 if(/gehalt|lohn|entgelt|bezüge|bezuege|salary|payroll/i.test(text))return 'Gehalt';
 if(/rente\b|pension\b/i.test(text))return 'Rente/Pension';
 if(/elterngeld/i.test(text))return 'Elterngeld';
 if(/unterhalt/i.test(text))return 'Unterhalt';
 return '';
}
function trendMonthDistance(a,b){const [ay,am]=a.split('-').map(Number),[by,bm]=b.split('-').map(Number);return (by-ay)*12+bm-am;}
function trendMonthEnd(key){const [y,m]=key.split('-').map(Number);return isoUTC(new Date(Date.UTC(y,m,0)));}
function trendLastWeekday(key){
 let d=trendMonthEnd(key);
 while([0,6].includes(dateUTC(d).getUTCDay()))d=addCalendarDays(d,-1);
 return d;
}
function trendLearnedIncomeDate(key,samples){
 const monthEnd=trendMonthEnd(key),maxDay=Number(monthEnd.slice(8));
 const observedDays=samples.map(t=>Number(t.date.slice(8)));
 const offsets=samples.map(t=>days(t.date,trendMonthEnd(t.date.slice(0,7))));
 // Recognize a last-weekday salary separately from a fixed calendar-day credit.
 if(samples.every(t=>t.date===trendLastWeekday(t.date.slice(0,7))))return trendLastWeekday(key);
 if(Math.max(...offsets)<=7&&Math.min(...offsets)<=2&&Math.max(...observedDays)-Math.min(...observedDays)>1)return addCalendarDays(monthEnd,-Math.min(...offsets));
 return key+'-'+String(Math.min(maxDay,Math.max(...observedDays))).padStart(2,'0');
}
function trendIncomeSchedule(tx,cash,today,horizon){
 const first=today.slice(0,7)+'-01',recent=addCalendarMonths(first,-6),byStream=new Map(),rows=[],streams=[],uncertain=[];
 const linked=new Map(cash.map(a=>[a.id,a])),sources=new Map();
 for(const a of cash){const source=accountSource(a);if(sources.has(source))sources.set(source,null);else sources.set(source,a);}
 for(const t of tx){
  if(t.date<recent||t.date>today||!dateValid(t.date)||!Number.isFinite(t.amount)||t.amount<=0||!isIncome(t)||t.ownTransfer||t.autoTransfer||financeType(t)&&financeType(t)!=='ordinary')continue;
  const a=t.accountId?linked.get(t.accountId):sources.get(txSource(t));
  if(!a)continue; // Do not forecast a credit to an account not in the cash total.
  const kind=trendIncomeKind(t);if(kind===null)continue;
  const payer=normalize(t.iban)||normalize(t.name);if(!payer)continue;
  const key=[a.id,payer,kind||'other'].join('|');
  if(!byStream.has(key))byStream.set(key,{kind,tx:[]});
  byStream.get(key).tx.push(t);
 }
 for(const [key,g] of byStream){
  const byMonth=new Map();
  for(const t of g.tx.sort(byDate)){const k=t.date.slice(0,7);if(!byMonth.has(k))byMonth.set(k,[]);byMonth.get(k).push(t);}
  const recentMonth=[...byMonth.keys()].sort().at(-1),sample=[];
  if(trendMonthDistance(recentMonth,first.slice(0,7))>1)continue;
  // Exactly one credit per month, at least three consecutive months. Multiple
  // same-payer credits in one month are ambiguous and cannot safely be added.
  for(let k=recentMonth;sample.length<6;k=addCalendarMonths(k+'-01',-1).slice(0,7)){
   const items=byMonth.get(k);if(items?.length!==1)break;
   sample.unshift(items[0]);
  }
  if(sample.length<3)continue;
  const dayNums=sample.map(t=>Number(t.date.slice(8))),offsets=sample.map(t=>days(t.date,trendMonthEnd(t.date.slice(0,7))));
  if(Math.max(...dayNums)-Math.min(...dayNums)>8&&!(Math.max(...offsets)<=7))continue;
  const latest=sample.at(-1),amounts=sample.map(t=>t.amount),mid=median(amounts);
  // Known salary/benefit labels may vary; unlabeled credits must be stable.
  const tolerance=g.kind ? .25 : .12;
  if(amounts.filter(a=>Math.abs(a-mid)<=Math.max(1,mid*tolerance)).length<Math.ceil(amounts.length*.67))continue;
  const amount=round(Math.min(latest.amount,mid)),name=g.kind||latest.name;
  if(amount<=0)continue;
  streams.push({key,name,payer:latest.name,amount,samples:sample.length,last:latest.date});
  let next=addCalendarMonths(recentMonth+'-01',1).slice(0,7);
  for(;next<=horizon.slice(0,7);next=addCalendarMonths(next+'-01',1).slice(0,7)){
   const due=trendLearnedIncomeDate(next,sample);
   if(due<today){uncertain.push({name,date:due});break;} // missed payment: no fictitious income
   if(due<=horizon)rows.push({key,name,payer:latest.name,date:due,amount,samples:sample.length});
  }
 }
 return {rows:rows.sort((a,b)=>a.date.localeCompare(b.date)||a.name.localeCompare(b.name,'de')),streams,uncertain};
}
function trendLiquidityTimeline(balance,today,horizon,outgoing,incoming,pace,todaySpent,end){
 if(balance===null)return {points:[],lowest:null,lowestDate:null,gaps:[],daily:null};
 const outs=new Map(),ins=new Map();
 for(const r of outgoing){const date=r.date<today?today:r.date;outs.set(date,round((outs.get(date)||0)+r.amount));}
 for(const r of incoming)ins.set(r.date,round((ins.get(r.date)||0)+r.amount));
 let available=balance,lowest=balance,lowestDate=today,fixedAvailable=balance,limit=Infinity,gap=null;
 const points=[],gaps=[];
 for(let date=today;date<=horizon;date=nextDay(date)){
  const fixed=outs.get(date)||0,credit=ins.get(date)||0,variable=pace===null?0:date===today?round(Math.max(0,pace-todaySpent)):pace;
  // Conservative same-date ordering: expenses may debit before income arrives.
  const opening=available,before=round(opening-fixed-variable),closing=round(before+credit),trough=Math.min(opening,before,closing);
  if(trough<lowest){lowest=trough;lowestDate=date;}
  if(trough<0){
   if(!gap){gap={start:date,end:null,lowest:trough,lowestDate:date};gaps.push(gap);}
   if(trough<gap.lowest){gap.lowest=trough;gap.lowestDate=date;}
  }
  if(gap&&closing>=0){gap.end=date;gap=null;}
  points.push({date,opening,fixed,credit,variable,before,closing,trough});
  available=closing;
  fixedAvailable=round(fixedAvailable-fixed);
  if(date<=end)limit=Math.min(limit,fixedAvailable/(days(today,date)+1));
  fixedAvailable=round(fixedAvailable+credit);
 }
 return {points,lowest,lowestDate,gaps,daily:Number.isFinite(limit)?Math.floor(Math.max(0,limit)*100+1e-8)/100:null};
}
function monthTrend(today=berlinToday(),now=Date.now()){
 const month=today.slice(0,7),first=month+'-01',[y,m]=month.split('-').map(Number),end=isoUTC(new Date(Date.UTC(y,m,0))),horizon=isoUTC(new Date(Date.UTC(y,m+1,0))),remaining=days(today,end)+1,elapsed=days(first,today)+1;
 const allAccounts=includedBankAccounts(bank.status?.accounts),cash=financeCashAccounts(allAccounts).filter(a=>a.currency==='EUR'),spendingAccounts=allAccounts.filter(a=>a.currency==='EUR'&&financeAccountType(a)!=='depot');
 const distinct=[...new Map(cash.map(a=>[a.id,a])).values()],summary=balanceSummary(distinct,bank.balances),missing=!summary.complete||!bank.status;
 const balance=missing?null:summary.totals.EUR??null;
 const stale=distinct.some(a=>{const r=bank.balances[a.id],v=balanceUsable(a,r);return !v||r?.status!=='ok'||!v.fetchedAt||now-v.fetchedAt>86400000||(v.referenceDate&&days(v.referenceDate,today)>1);});
 const schedule=trendContractSchedule(groups(true),today,horizon),monthRows=schedule.rows.filter(r=>r.date<=end),fixed=round(monthRows.reduce((sum,r)=>sum+r.amount,0));
 const incoming=trendIncomeSchedule(st.tx,distinct,today,horizon),monthIncome=round(incoming.rows.filter(r=>r.date<=end).reduce((sum,r)=>sum+r.amount,0));
 const variable=(from,to)=>round(Math.max(0,-st.tx.filter(t=>t.date>=from&&t.date<=to&&isExpense(t)&&!schedule.contractKeys.has(bookingGroupKey(t))).reduce((sum,t)=>sum+t.amount,0)));
 const spent=variable(first,today),booked=round(Math.max(0,total(st.tx.filter(t=>t.date>=first&&t.date<=today),-1)));
 const yesterday=addCalendarDays(today,-1),historyFrom=addCalendarDays(today,-30),currentCovered=elapsed>1&&trendHasCoverage(spendingAccounts,first,yesterday);
 let pace=null,basis='';
 // Current month after seven completed days; earlier in the month use a
 // fully covered trailing 30-day window to avoid a misleading first-day pace.
 if(elapsed>=8&&currentCovered){pace=round(variable(first,yesterday)/(elapsed-1));basis='bisheriger Monat (abgeschlossene Tage)';}
 else if(trendHasCoverage(spendingAccounts,historyFrom,yesterday)){pace=round(variable(historyFrom,yesterday)/30);basis='letzte 30 abgeschlossene Tage';}
 const todaySpent=variable(today,today);
 const futureVariable=pace===null?null:round(pace*Math.max(0,remaining-1)+Math.max(0,pace-todaySpent));
 const timeline=trendLiquidityTimeline(balance,today,horizon,schedule.rows,incoming.rows,pace,todaySpent,end),free=balance===null?null:round(balance+monthIncome-fixed),after=free===null||futureVariable===null?null:round(free-futureVariable);
 const daily=timeline.daily;
 const limit=st.budget!==''&&Number.isFinite(Number(st.budget))&&Number(st.budget)>=0?Number(st.budget):null,projectedExpenses=futureVariable===null?null:round(booked+fixed+futureVariable);
 const budgetOver=limit!==null&&projectedExpenses!==null&&projectedExpenses>limit;
 const warnings=[];
 if(missing)warnings.push(cash.length?'Nicht alle EUR-Geldkonten haben einen verfügbaren Kontostand.':'Keine EUR-Geldkonten mit verfügbarem Guthaben verbunden.');
 else if(stale)warnings.push('Kontostand nicht aktuell: letzter bekannter Stand, bitte aktualisieren.');
 if(allAccounts.some(a=>financeAccountType(a)==='cash'&&a.currency!=='EUR'))warnings.push('Fremdwährungskonten sind in dieser EUR-Prognose nicht enthalten.');
 if(pace===null)warnings.push('Für die Verbrauchsprognose fehlen ausreichend vollständige Umsatzdaten.');
 if(elapsed>1&&!currentCovered)warnings.push('Umsätze des laufenden Monats sind möglicherweise unvollständig.');
 if(schedule.uncertain.length)warnings.push(schedule.uncertain.length+' Vertrag/Verträge mit unklarem oder überfälligem Zahlungsrhythmus.');
 if(schedule.rows.some(r=>r.estimated))warnings.push('Enthält geschätzte Vertragsraten und Termine.');
 if(!schedule.contractKeys.size)warnings.push('Keine Vertragsbuchungen erkannt; weitere Fixkosten können fehlen.');
 if(!incoming.streams.length)warnings.push('Keine ausreichend regelmäßig gebuchten Einnahmen erkannt. Die Vorschau rechnet ohne weitere Einnahmen.');
 if(incoming.uncertain.length)warnings.push(incoming.uncertain.map(r=>r.name+' am '+datefmt(r.date)+' nicht gebucht – nicht als verfügbar eingeplant.').join(' '));
 const incomplete=missing||stale||allAccounts.some(a=>financeAccountType(a)==='cash'&&a.currency!=='EUR')||pace===null||elapsed>1&&!currentCovered||schedule.uncertain.length>0||schedule.rows.some(r=>r.estimated)||!schedule.contractKeys.size||!incoming.streams.length||incoming.uncertain.length>0;
 let state='unknown',status='Daten prüfen';
 if(balance!==null){
  if(timeline.gaps.length){state='danger';status=incomplete?'Engpass möglich':'Liquiditätslücke erwartet';}
  else if(incomplete){state='unknown';status='Vorläufig';}
  else if(budgetOver||timeline.lowest<=Math.max(25,pace*2)){state='warn';status=budgetOver?'Ausgabenlimit gefährdet':'Wird knapp';}
  else{state='good';status='Voraussichtlich ausreichend';}
 }
 return {month,first,end,horizon,today,remaining,balance,fixed,free,pace,basis,spent,booked,futureVariable,after,daily,rows:monthRows,outgoing:schedule.rows,incoming:incoming.rows,monthIncome,incomeStreams:incoming.streams,points:timeline.points,lowest:timeline.lowest,lowestDate:timeline.lowestDate,gaps:timeline.gaps,warnings,state,status,limit,projectedExpenses};
}

function trendTimelineChart(d){
 if(!d.points.length)return '<p class="notice">Für die Liquiditätskurve wird ein vollständiger Kontostand benötigt.</p>';
 const p=d.points,w=600,h=172,pad=14,plotTop=10,plotBottom=130,x=i=>pad+(w-2*pad)*(i/Math.max(1,p.length-1));
 const vals=p.flatMap(r=>[r.opening,r.before,r.closing]),min=Math.min(0,...vals),max=Math.max(0,...vals),span=Math.max(1,max-min),y=v=>plotBottom-(v-min)/span*(plotBottom-plotTop);
 const path=p.map((r,i)=>`${i?'L':'M'}${x(i)},${y(r.opening)} L${x(i)},${y(r.before)} L${x(i)},${y(r.closing)}`).join(' ');
 const low=p.findIndex(r=>r.date===d.lowestDate),zero=y(0),monthX=p.findIndex(r=>r.date===d.end),events=p.map((r,i)=>r.credit>0?`<circle cx="${x(i)}" cy="${y(r.closing)}" r="3.5" fill="#087b6e" stroke="white" stroke-width="1"/>`:'').join('');
 const ticks=[0,Math.round((p.length-1)/2),p.length-1].filter((i,n,a)=>a.indexOf(i)===n);
 return `<div class="trend-chart"><div class="trend-chart-legend"><span><i></i> Geschätzter Kontostand</span><span class="trend-chart-credit"><i></i> Erwarteter Eingang</span><span class="trend-chart-negative"><i></i> Unter 0 €</span></div><svg viewBox="0 0 ${w} ${h}" role="img" aria-label="Liquiditätsverlauf vom ${datefmt(d.today)} bis ${datefmt(d.horizon)}${d.lowest!==null?', niedrigster Stand '+eur(d.lowest):''}"><rect x="${pad}" y="${zero}" width="${w-2*pad}" height="${Math.max(0,plotBottom-zero)}" fill="#fce7eb" opacity=".8"/><line x1="${pad}" x2="${w-pad}" y1="${zero}" y2="${zero}" stroke="#b42336" stroke-dasharray="4 4"/>${monthX>0&&monthX<p.length-1?`<line x1="${x(monthX)}" x2="${x(monthX)}" y1="${plotTop}" y2="${plotBottom}" stroke="#9eaaa9" stroke-dasharray="3 4"/>`:''}<path d="${path}" fill="none" stroke="#286b77" stroke-width="2.5" stroke-linejoin="round" stroke-linecap="round"/>${events}${d.lowest<0&&low>=0?`<circle cx="${x(low)}" cy="${y(d.lowest)}" r="5" fill="#b42336" stroke="white" stroke-width="1.5"/>`:''}<text x="${pad+3}" y="${Math.max(12,zero-5)}" fill="#9b3545" font-size="12">0 €</text>${ticks.map((i,n)=>`<text x="${x(i)}" y="156" text-anchor="${n===0?'start':n===ticks.length-1?'end':'middle'}" fill="currentColor" font-size="16">${datefmt(p[i].date)}</text>`).join('')}</svg></div>`;
}
function trendbarometerCard(){
 const d=monthTrend(),money=n=>n===null?'–':eur(n),negative=n=>n!==null&&n<0?'negative':'',monthLabel=new Date(d.first+'T12:00:00Z').toLocaleDateString('de-DE',{month:'long',year:'numeric',timeZone:'UTC'}),gap=d.gaps[0];
 const metrics=[['Noch offene Fixkosten',d.fixed],['Erwartete Einnahmen',d.monthIncome],['Prognose am Monatsende',d.after],[d.pace===null?'Niedrigster Stand (ohne Alltag)':'Niedrigster Stand bis '+datefmt(d.horizon),d.lowest]];
 const recovery=gap?.end?d.incoming.filter(r=>r.date===gap.end):[];
 const gapText=gap?`Ab ${datefmt(gap.start)} voraussichtlich ${eur(Math.abs(gap.lowest))} Unterdeckung${gap.lowestDate!==gap.start?' (Tiefpunkt '+datefmt(gap.lowestDate)+')':''}. ${gap.end?gap.end===gap.start?'Erwarteter Ausgleich am selben Tag.':'Voraussichtlich wieder gedeckt ab '+datefmt(gap.end)+'.':'Bis '+datefmt(d.horizon)+' kein Ausgleich erwartet.'}${recovery.length?' Erwartet: '+recovery.map(r=>r.name+' '+eur(r.amount)).join(', ')+'.':''}`:'';
 const events=[...d.outgoing.map(r=>({...r,kind:'out'})),...d.incoming.map(r=>({...r,kind:'in'}))].sort((a,b)=>a.date.localeCompare(b.date)||(a.kind===b.kind?0:a.kind==='out'?-1:1));
 return `<details class="card dashboard-fold trend-card" data-dashboard-fold="monthTrend"${dashboardOpen.has('monthTrend')?' open':''}><summary><div class="trend-summary"><div class="trend-title"><span><strong>Trendbarometer</strong><small>${esc(monthLabel)} · Vorschau bis ${datefmt(d.horizon)}</small></span><span class="trend-status trend-${d.state}"><i></i>${esc(d.status)}</span></div><div class="trend-quick">${metrics.map(([label,value])=>`<div><span>${esc(label)}</span><b class="${negative(value)}">${esc(money(value))}</b></div>`).join('')}</div>${gap?`<p class="trend-gap">!${' '}${esc(gapText)}${d.pace===null?' Ohne noch nicht geschätzte Alltagsausgaben.':''}</p>`:`<div class="trend-next">${d.incoming[0]?'Nächster erwarteter Eingang: '+esc(d.incoming[0].name)+' · '+datefmt(d.incoming[0].date)+' · '+eur(d.incoming[0].amount):'Keine weiteren regelmäßigen Eingänge erkannt'}${d.daily!==null?' · Tagesmaximum diesen Monat '+eur(d.daily):''}</div>`}</div>${dashboardChevron()}</summary><div class="dashboard-fold-body"><h3>Liquiditätsverlauf bis ${datefmt(d.horizon)}</h3>${trendTimelineChart(d)}${d.gaps.length>1?`<div class="stat-list trend-gaps">${d.gaps.slice(1).map(g=>`<div><span>Weitere Lücke ab ${datefmt(g.start)}<small class="sub">${g.end?'Ausgleich ab '+datefmt(g.end):'Kein Ausgleich im Vorschauzeitraum'}</small></span><b class="negative">−${eur(Math.abs(g.lowest))}</b></div>`).join('')}</div>`:''}<div class="stat-list trend-details"><div><span>Verfügbares EUR-Guthaben</span><b>${esc(money(d.balance))}</b></div><div><span>Erwartete regelmäßige Einnahmen bis Monatsende</span><b class="positive">+${eur(d.monthIncome)}</b></div><div><span>Noch erwartete Vertragsraten bis Monatsende</span><b>${eur(d.fixed)}</b></div><div><span>Nach Fixkosten frei (inkl. erwarteter Einnahmen)</span><b class="${negative(d.free)}">${esc(money(d.free))}</b></div><div><span>Variable Ausgaben bisher (netto)</span><b>${eur(d.spent)}</b></div><div><span>Ø variable Ausgaben pro Tag</span><b>${esc(money(d.pace))}</b></div><div><span>Weitere variable Ausgaben bis Monatsende</span><b>${esc(money(d.futureVariable))}</b></div><div><span>Max. gleichmäßige Ausgaben pro Tag bis Monatsende¹</span><b>${esc(money(d.daily))}</b></div><div><span>Voraussichtlicher Monatsendstand</span><b class="${negative(d.after)}">${esc(money(d.after))}</b></div>${d.limit!==null?`<div><span>Ausgabenprognose / gesetztes Monatslimit</span><b class="${d.projectedExpenses!==null&&d.projectedExpenses>d.limit?'negative':''}">${esc(money(d.projectedExpenses))} / ${eur(d.limit)}</b></div>`:''}</div><h3>Erwartete Ein- und Auszahlungen bis ${datefmt(d.horizon)}</h3>${events.length?`<div class="stat-list trend-due">${events.map(r=>`<div><span><b>${esc(r.name)}</b><small class="sub">${datefmt(r.date)} · ${r.kind==='in'?'erwarteter Eingang · '+r.samples+' historische Monate':r.overdue?'noch nicht gebucht / fällig':r.estimated?'geschätzt':'voraussichtlich'}</small></span><b class="${r.kind==='in'?'positive':''}">${r.kind==='in'?'+':'−'}${eur(r.amount)}</b></div>`).join('')}</div>`:'<p class="notice">Keine weitere regelmäßige Zahlung aus dem Verlauf erkannt.</p>'}${d.warnings.length?`<p class="notice trend-notice">${d.warnings.map(esc).join(' · ')}</p>`:''}<p class="sub">Prognose auf Basis gebuchter Umsätze und verfügbarer EUR-Geldkonten, unabhängig vom ausgewählten Auswertungszeitraum. Monatlich wiederkehrende Eingänge werden aus mindestens drei aufeinanderfolgenden Monaten geschätzt; Zahlungstermine und Beträge können abweichen. Bereits gebuchte Raten und Eingänge werden nicht erneut eingeplant. Ausgaben am gleichen Tag werden vorsichtshalber vor Einnahmen gerechnet. ${d.basis?'Verbrauchsbasis: '+esc(d.basis)+'. ':''}Nicht erkannte Zahlungen, ungebuchte Kartenabrechnungen und sonstige Vormerkungen können fehlen. ¹ Rechnerische Obergrenze ohne zusätzliche Rücklage, abhängig vom rechtzeitigen Eintreffen erwarteter Einnahmen.</p></div></details>`;
}

function dashboard(){let tx=selectedTx(true),all=tx,inc=total(tx,1),out=total(tx,-1),p=periodInfo(),months=p.months, con=contracts().filter(g=>!g.r.ended),open=con.filter(missing),data=catTotals(tx),positiveTotal=data.reduce((sum,c)=>sum+Math.max(0,c[1]),0),cum=0,stops=data.map((c,i)=>{if(c[1]<=0)return '';let prev=cum;cum+=c[1]/positiveTotal*100;return `${colors[i%colors.length]} ${prev}% ${cum}%`}).filter(Boolean).join(','), recent=[...tx].sort((a,b)=>b.date.localeCompare(a.date)).slice(0,5);let val=v=>p.hasData?eur(v):'–',single=p.slices.length===1,displayMonths=single?1:months,label=single?'':' / Monat';const on=id=>dashboardVisible(id),cards=[];
 const tile=(id,label,value,cls,action,attrs)=>{if(on(id))cards.push(dashboardMetric(label,value,cls,action,attrs))};
 tile('income',(single?'Einnahmen':'Ø Einnahmen')+label,val(inc/displayMonths),'positive','drill','data-kind="in"');
 tile('expenses',(single?'Ausgaben netto':'Ø Ausgaben netto')+label,val(out/displayMonths),'negative','drill','data-kind="out"');
 tile('surplus',(single?'Überschuss':'Ø Überschuss')+label,val((inc-out)/displayMonths),(inc-out)<0?'negative':'positive','drill','data-kind="all"');
 tile('contractCosts','Geschätzte Vertragskosten / Monat',p.hasData?eur(con.reduce((s,g)=>s+g.monthly,0)):'–','','contractfilter','data-filter="active"');
 const reportFolds=[],contractFolds=[],bankFolds=[];
 if(on('reports')){const views=activeReports();reportFolds.push(dashboardFold('reports','Meine Auswertungen',views.length+' Ansicht'+(views.length===1?'':'en'),`<div class="dashboard-report-actions">${btn('Auswertung hinzufügen','report-add','small soft',views.length>=6||cacheInfo.loading||archiveInfo.loading?'disabled':'')}</div>`+(views.length?dashboardFoldList(views.map(v=>dashboardFold('report:'+v.id,v.title,reportGroups.find(([id])=>id===v.group)?.[1]||'',reportCard(v),{flat:true,nested:true}))):'<p class="notice">Noch keine eigenen Auswertungen.</p>'),{nested:true}));}
 if(on('cashflow'))reportFolds.push(dashboardFold('cashflow','Einnahmen & Ausgaben','',`<section class="card"><div class="card-header"><div><h2>Einnahmen & Ausgaben</h2><div class="sub">Kalendermonate · netto nach Erstattungen</div></div><div class="legend"><span><i></i>Einnahmen</span><span><i class="out"></i>Ausgaben netto</span></div></div><div class="chart">${chart(all)}</div></section>`,{flat:true,nested:true}));
 if(on('categories'))reportFolds.push(dashboardFold('categories','Wofür gibst du Geld aus?','',`<section class="card"><div class="card-header"><div><h2>Wofür gibst du Geld aus?</h2><div class="sub">Nach Kategorien · netto nach Erstattungen</div></div></div><div class="cat-layout"><div class="donut" style="background:${positiveTotal?'conic-gradient('+stops+')':'#e5edeb'}"><div class="donut-center"><button class="amount-link" data-action="drill" data-kind="out"><b>${val(out/displayMonths)}</b><span>${single?'Im Zeitraum':'Ø pro Monat'}</span></button></div></div><div class="cat-list">${data.map(([c,v],i)=>`<div class="category-family"><button class="cat-item category-link" data-action="category" data-category="${esc(c)}"><span><i style="background:${colors[i%colors.length]}"></i>${esc(c)}</span><b>${eur(v/displayMonths)} ↗</b></button>${subTotals(tx,c).map(([sub,sum])=>`<button class="subcat-item" data-action="category" data-category="${esc(c)}" data-subcategory="${esc(subKey(c,sub))}"><span>${esc(sub||'Ohne Unterkategorie')}</span><b>${eur(sum/displayMonths)} ↗</b></button>`).join('')}</div>`).join('')||'<span class="sub">Keine Ausgaben</span>'}</div></div></section>`,{flat:true,nested:true}));
 if(on('analysis'))reportFolds.push(dashboardFold('analysis','Gezielte Auswertung',st.analysisCategory==='all'?'':st.analysisCategory,detailAnalysis(),{flat:true,nested:true}));
 const gs=on('obligations')?obligationGroups():[],alerts=on('deadlines')?deadlineItems().filter(x=>x.urgent).length:0,contractSum=gs.reduce((n,g)=>n+g.monthly,0);
 if(on('obligations'))contractFolds.push(dashboardFold('obligations','Vertragsverpflichtungen',gs.length?eur(contractSum)+' / Monat':'Keine erkannt',obligationOverview(),{flat:true,nested:true}));
 if(on('deadlines'))contractFolds.push(dashboardFold('deadlines','Kündigungsfristen & Vertragsende',alerts?alerts+' Hinweis'+(alerts===1?'':'e'):'Keine dringenden Fristen',deadlineCard(),{flat:true,nested:true,warning:alerts>0}));
 if(on('contractOpen'))contractFolds.push(dashboardFold('contractOpen','Vertragskandidaten mit offenen Informationen',open.length+' offen',`<div class="row between"><p class="notice">Ergänze Laufzeiten und Kundendaten.</p>${btn('Verträge prüfen','contractfilter','soft','data-filter="open"')}</div>`,{nested:true}));
 const active=includedBankAccounts(bank.status?.accounts).filter(a=>!a.expired).length,missingCount=missingBankCoverage(),sync=bank.autoSync,archiveProblem=!!archiveInfo.error,bankProblem=!!bank.error,dailyProblem=sync?.status==='partial',archiveLabel=archiveProblem?'Prüfen':archiveInfo.saved?'Gesichert':archiveInfo.loading?'Lädt…':'Bereit';
 if(on('bankStatus'))bankFolds.push(dashboardFold('bankStatus','Kontostatus',bankProblem?'Abruf prüfen':bank.status?active+' aktiv':'Wird geprüft',bankBanner(),{flat:true,nested:true,warning:bankProblem||missingCount>0}));
 if(on('dailySync'))bankFolds.push(dashboardFold('dailySync','Automatischer Bankabruf',sync?.status==='ok'?'07:00 · Erfolgreich':dailyProblem?'07:00 · Teilweise':sync?.status==='running'?'Läuft':'07:00 Uhr',dailySyncCard(),{flat:true,nested:true,warning:dailyProblem}));
 if(on('archive'))bankFolds.push(dashboardFold('archive','Privates Umsatzarchiv',archiveLabel,archiveBanner(),{flat:true,nested:true,warning:archiveProblem}));
 if(on('transfers'))bankFolds.push(dashboardFold('transfers','Eigenüberträge',num(tx.filter(t=>t.category==='Umbuchung'&&!['buy','sale','unknown'].includes(financeType(t))).length)+' Buchungen',transferSummary(tx),{flat:true,nested:true}));
 const source=st.sourceFilter==='all'||!st.sourceFilter?'Alle Konten':st.sourceFilter,dateRange=p.hasPeriod?datefmt(p.from)+' – '+datefmt(p.to):'Zeitraum auswählen';
 const range=dashboardFold('filters','Zeitraum & Konten',dateRange+(source==='Alle Konten'?'':' · '+source),`<div class="dashboard-source"><label for="sourceFilter">Konto</label>${sourceSelect()}</div>${rangeControl()}${periodNote(p)}`);
 const caution=[financeRows('trade',tx).some(t=>financeType(t)==='unknown')?'Trade Republic: ungeklärte Buchungen sind nicht in Einnahmen/Ausgaben enthalten':'',missingCount?'Vorläufig: '+missingCount+' Konto/Konten ohne vollständige Daten':p.hasPeriod&&(p.limited||p.partial)?'Vorläufig: Historie teilweise unvollständig':'',p.hasPeriod&&!p.hasData?'Keine gespeicherten Daten im Zeitraum':'',archiveProblem?'Archiv prüfen':'',bankProblem?'Bankabruf prüfen':''].filter(Boolean).join(' · ');
 const sections=[],count=DASHBOARD_IDS.filter(on).length;
 if(reportFolds.length)sections.push(dashboardFold('reportsGroup','Diagramme & Auswertungen',on('reports')?'Kategorien · Verläufe':'', (on('reports')?`<div id="chart-explorer" ${dashboardOpen.has('reportsGroup')?'data-ready="true"':''}>${dashboardOpen.has('reportsGroup')?explorerPanel():''}</div>`:'')+dashboardFoldList(reportFolds)));
 if(contractFolds.length)sections.push(dashboardFold('contractsGroup','Verträge',alerts?alerts+' Frist-Hinweis'+(alerts===1?'':'e'):gs.length?eur(contractSum)+' / Monat (geschätzt)':on('contractOpen')?open.length+' offen':'',dashboardFoldList(contractFolds),{warning:alerts>0}));
 if(on('recent'))sections.push(dashboardFold('recent','Letzte Buchungen',num(tx.length)+' im Zeitraum',`<section class="card table-card"><div class="card-header"><div><h2>Letzte Buchungen</h2><div class="sub">Die fünf neuesten Buchungen im Zeitraum</div></div><button class="linkbtn" data-action="drill" data-kind="all" data-include="yes">Alle Umsätze</button></div>${txTable(recent,false)}</section>`,{flat:true}));
 if(bankFolds.length)sections.push(dashboardFold('bankGroup','Konten & Daten',archiveProblem||bankProblem||dailyProblem||missingCount?'Status prüfen':on('bankStatus')&&bank.status?active+' aktive Konten':on('archive')?archiveLabel:'',dashboardFoldList(bankFolds),{warning:archiveProblem||bankProblem||dailyProblem||missingCount>0}));
 return `<section class="dashboard-compact"><div class="heading dashboard-heading"><h1>Übersicht</h1><div class="row dashboard-actions">${dashboardCollapseControl()}${btn('Übersicht anpassen','dashboard-layout','small soft',cacheInfo.loading||archiveInfo.loading?'disabled':'','settings')}</div></div>${on('availableBalance')?availableBalanceCard()+trendbarometerCard():''}${range}${cards.length?`<div class="card dashboard-metric-strip" style="--dashboard-metric-columns:${cards.length}">${cards.join('')}</div>`:''}${caution?`<div class="dashboard-caution" role="status">${esc(caution)}</div>`:''}${sections.length?dashboardFoldList(sections):''}${!count?`<section class="card dashboard-empty"><h2>Deine Übersicht ist leer</h2><p>Wähle die Karten, die du hier anzeigen möchtest. Deine Daten bleiben erhalten.</p>${btn('Elemente auswählen','dashboard-layout','primary','','settings')}</section>`:''}</section>`;
}
function dashboardLayoutDialog(){
 const visible=id=>dashboardVisible(id);
 showModal('Übersicht anpassen',`<p class="notice">Wähle, welche Bereiche in deiner Übersicht angezeigt werden. Die sichtbaren Bereiche bleiben kompakt und lassen sich einzeln aufklappen. Ausblenden verändert keine Daten.</p><form id="dashboardlayoutform" class="dashboard-layout-form"><div class="row dashboard-presets">${btn('Alle einblenden','dashboard-show-all','small')}${btn('Alle ausblenden','dashboard-hide-all','small')}${btn('Verträge ausblenden','dashboard-hide-contracts','small')}</div>${dashboardGroups.map(group=>`<fieldset class="dashboard-layout-group"><legend>${esc(group.title)}</legend>${group.items.map(([id,label])=>`<label class="dashboard-choice"><input type="checkbox" name="dashboardSection" value="${id}" ${visible(id)?'checked':''}><span>${esc(label)}</span></label>`).join('')}</fieldset>`).join('')}<div class="row dashboard-layout-footer"><button type="submit" class="btn primary">Übernehmen</button>${btn('Abbrechen','close')}</div><p class="sub">Die Berechnungsbasis bleibt sichtbar. Ausgeblendete Vertragsfristen findest du weiterhin unter „Verträge“.</p></form>`);
}
function dashboardPreset(action){
 const f=$('#dashboardlayoutform');if(!f)return;
 for(const input of f.querySelectorAll('input[name="dashboardSection"]')){
  if(action==='dashboard-show-all')input.checked=true;
  else if(action==='dashboard-hide-all'||action==='dashboard-hide-contracts'&&DASHBOARD_CONTRACT_IDS.includes(input.value))input.checked=false;
 }
}

function avatar(name){return `<span class="avatar">${esc(name.split(/\s+/).slice(0,2).map(w=>w[0]).join('').toUpperCase().slice(0,2)||'?')}</span>`}
function txTable(tx,edit=true){return tx.length?`<div class="table-wrap"><table><thead><tr><th>Empfänger / Absender</th><th>Datum</th><th>Konto</th><th>Kategorie</th><th class="money">Betrag</th>${edit?'<th></th>':''}</tr></thead><tbody>${tx.map(t=>`<tr><td><div class="merchant">${avatar(t.name)}<div><b>${esc(t.name)}</b><small title="${esc(t.purpose)}">${esc(t.purpose||'Kein Verwendungszweck')}</small></div></div></td><td>${datefmt(t.date)}</td><td><span class="small-text">${esc(txSource(t))}</span></td><td><span class="pill">${esc(financeLabel(t))}</span>${t.subcategory?'<div class="small-text subcategory-text">'+esc(t.subcategory)+'</div>':''}${!t.manualCategory&&t.categoryOrigin==='history'&&t.category!=='Umbuchung'?'<div class="small-text category-learned">Persönlich gelernt</div>':''}${isExpense(t)&&bookingContractType(t)==='yes'?'<div class="small-text contract-tag">Vertrag'+(st.records[bookingGroupKey(t)]?.importance?' · '+esc(st.records[bookingGroupKey(t)].importance):'')+'</div>':''}${isExpense(t)&&t.amount>0?'<div class="small-text">Erstattung · mindert Ausgaben</div>':''}${t.transferReason?`<div class="small-text">${esc(t.transferReason)}</div>`:''}</td><td class="money ${t.amount>0?'positive':''}"><button class="amount-link" data-action="txedit" data-id="${esc(t.id)}">${t.amount>0?'+':''}${eur(t.amount)} ↗</button></td>${edit?`<td>${btn('Bearbeiten','txedit','small',`data-id="${esc(t.id)}"`,'edit')}</td>`:''}</tr>`).join('')}</tbody></table></div>`:`<div class="empty">${icon('transactions')}<div>Keine passenden Umsätze vorhanden.</div></div>`}
const txSortOptions=[['date-desc','Datum · Neueste zuerst'],['date-asc','Datum · Älteste zuerst'],['amount-desc','Betrag · Größte zuerst'],['amount-asc','Betrag · Kleinste zuerst'],['name-asc','Empfänger / Absender · A–Z'],['name-desc','Empfänger / Absender · Z–A'],['category-asc','Kategorie · A–Z'],['category-desc','Kategorie · Z–A']];
function sortTransactions(rows,order='date-desc'){
 const date=(a,b)=>String(b.date||'').localeCompare(String(a.date||''));
 const cmp=(a,b)=>{
  switch(order){
   case'date-asc':return -date(a,b);
   case'amount-asc':return Math.abs(a.amount)-Math.abs(b.amount);
   case'amount-desc':return Math.abs(b.amount)-Math.abs(a.amount);
   case'name-asc':return String(a.name||'').localeCompare(String(b.name||''),'de-DE');
   case'name-desc':return String(b.name||'').localeCompare(String(a.name||''),'de-DE');
   case'category-asc':return String(a.category||'').localeCompare(String(b.category||''),'de-DE');
   case'category-desc':return String(b.category||'').localeCompare(String(a.category||''),'de-DE');
   default:return date(a,b);
  }
 };
 return [...rows].sort((a,b)=>cmp(a,b)||date(a,b));
}
function amountFilterMatch(t,min='',max=''){
 const value=Math.abs(Number(t.amount));
 return (min===''||value>=Number(min))&&(max===''||value<=Number(max));
}
function filteredTx(){return sortTransactions(selectedTx(true).filter(t=>(st.cat==='all'||t.category===st.cat)&&subFilterMatch(t,st.subFilter)&&(st.kind==='all'||(st.kind==='in'?isIncome(t):isExpense(t)))&&(!st.q||(t.name+' '+t.purpose+' '+t.iban).toLowerCase().includes(st.q.toLowerCase()))&&amountFilterMatch(t,st.txAmountMin,st.txAmountMax)).filter(t=>!st.excludeTransfers||t.category!=='Umbuchung'&&!financeNeutral(t)),st.txSort)}
function transactionSortFilters(){return `<div class="tx-sort-filters"><label class="field"><span>Sortieren nach</span><select id="txSort" class="select">${txSortOptions.map(([value,label])=>`<option value="${value}" ${st.txSort===value?'selected':''}>${esc(label)}</option>`).join('')}</select></label><label class="field"><span>Betrag ab (€)</span><input id="txAmountMin" type="number" min="0" step="0.01" value="${esc(st.txAmountMin)}" placeholder="0,00"></label><label class="field"><span>Betrag bis (€)</span><input id="txAmountMax" type="number" min="0" step="0.01" value="${esc(st.txAmountMax)}" placeholder="Unbegrenzt"></label></div><div class="sub tx-amount-hint">${st.txAmountMin!==''&&st.txAmountMax!==''&&Number(st.txAmountMin)>Number(st.txAmountMax)?'Der Mindestbetrag darf nicht höher als der Höchstbetrag sein.':'Betragsfilter und Betragssortierung beziehen sich auf die Höhe der Buchung, ohne Vorzeichen.'}</div>`}
let categoryAuditLimit=60;
function categoryAuditDialog(stats=categoryAuditLast){
 const byId=new Map(st.tx.map(t=>[t.id,t])),pending=stats.review.map(x=>({t:byId.get(x.id),reason:x.reason})).filter(x=>x.t).sort((a,b)=>b.t.date.localeCompare(a.t.date));
 const learned=st.tx.filter(t=>categoryEligible(t)&&t.categoryOrigin==='history').sort((a,b)=>b.date.localeCompare(a.date));
 const row=(t,reason)=>`<div class="category-audit-row"><div><b>${esc(t.name)}</b><span class="sub">${datefmt(t.date)} · ${eur(t.amount)} · ${esc(txSource(t))}</span><span class="category-audit-purpose">${esc(t.purpose||'Kein Verwendungszweck')}</span><span class="sub">${esc(reason)}</span></div><div class="category-audit-result"><span class="pill">${esc(t.category)}${t.subcategory?' / '+esc(t.subcategory):''}</span>${btn('Bearbeiten','txedit','small',`data-id="${esc(t.id)}"`)}</div></div>`;
 showModal('Kategorien prüfen',`<div class="analysis-results"><div><span class="sub">Geprüft</span><b>${num(stats.checked)}</b></div><div><span class="sub">Persönlich gelernt</span><b>${num(stats.learned)}</b></div><div><span class="sub">Manuell / Sammelregeln</span><b>${num(stats.manual)}</b></div><div><span class="sub">Zu prüfen</span><b>${num(pending.length)}</b></div></div><p class="notice">Alle gespeicherten Umsätze werden kontenübergreifend geprüft, auch außerhalb des gewählten Monats. Eindeutige Übereinstimmungen werden automatisch übernommen. Manuelle Zuordnungen und Umbuchungen bleiben erhalten. Bei widersprüchlichen Beispielen oder unklaren Zahlungsdiensten erfolgt keine persönliche Sammelzuordnung.</p><div class="row between"><b>${num(stats.changed)} Kategorie-/Unterkategorieänderungen bei der letzten Prüfung</b>${btn('Erneut prüfen','category-audit','small soft')}</div><h3 class="section-title">Noch zu prüfen (${num(pending.length)})</h3>${pending.length?pending.slice(0,categoryAuditLimit).map(x=>row(x.t,x.reason)).join(''):'<div class="empty">Keine unklaren Zuordnungen erkannt.</div>'}${pending.length>categoryAuditLimit?btn('Weitere anzeigen','category-audit-more','small'):''}<h3 class="section-title">Aus deinen Zuordnungen gelernt (${num(learned.length)})</h3>${learned.length?learned.slice(0,categoryAuditLimit).map(t=>row(t,t.categoryReason||'Persönliche Zuordnung gelernt')).join(''):'<p class="notice">Noch keine eindeutigen persönlichen Übereinstimmungen vorhanden. Korrigiere eine Buchung, damit passende Zahlungen erkannt werden.</p>'}${learned.length>categoryAuditLimit?btn('Weitere anzeigen','category-audit-more','small'):''}`);
}
async function runCategoryAudit(){
 if(cacheInfo.loading||archiveInfo.loading||bank.running)return toast('Bitte warten, bis der Datenbestand fertig geladen ist.');
 reconcileTransfers();const stats=refreshAutomaticCategories();categoryAuditLimit=60;render();categoryAuditDialog(stats);
 const saved=await saveLocalSnapshot();toast(saved&&!archiveInfo.error?num(stats.changed)+' Zuordnungen aktualisiert.': 'Zuordnungen geprüft. Speicherung bitte prüfen.');
}

function transactions(){let tx=filteredTx(),p=periodInfo(),months=p.months;return heading('Umsätze',esc(st.drillLabel||'Suche, prüfe und korrigiere automatisch zugeordnete Buchungen.'),`<div class="row">${sourceSelect()}${btn('Kategorien prüfen','category-audit','soft',cacheInfo.loading||archiveInfo.loading||bank.running?'disabled':'','search')}</div>`)+periodNote(p)+`<section class="card table-card"><div class="drill-summary"><div><span class="sub">Buchungen</span><b>${num(tx.length)}</b></div><div><span class="sub">Einnahmen</span><b class="positive">${p.hasData?eur(total(tx,1)):'–'}</b></div><div><span class="sub">Ausgaben netto</span><b>${p.hasData?eur(total(tx,-1)):'–'}</b></div><div><span class="sub">Ø ${st.kind==='in'?'Einnahmen':st.kind==='out'?'Ausgaben':'Überschuss'} / Monat (${monthLabel(months)} M.)</span><b>${eur((st.kind==='in'?total(tx,1):st.kind==='out'?total(tx,-1):total(tx,1)-total(tx,-1))/months)}</b></div></div><div class="filters">${st.excludeTransfers?'<span class="pill">Ohne Eigenüberträge</span>':''}${btn('Filter zurücksetzen','drillreset','small')}<input class="search" id="q" placeholder="Empfänger oder Verwendungszweck suchen" value="${esc(st.q)}" aria-label="Umsätze suchen"><select class="select" id="category"><option value="all">Alle Kategorien</option>${allCategories().map(c=>`<option value="${esc(c)}" ${st.cat===c?'selected':''}>${esc(c)}</option>`).join('')}</select><select id="subcategoryFilter" class="select" aria-label="Unterkategorie filtern">${subFilterOptions(st.cat,st.subFilter)}</select><select id="kind" class="select"><option value="all">Alle Buchungen</option><option value="in" ${st.kind==='in'?'selected':''}>Einnahmen</option><option value="out" ${st.kind==='out'?'selected':''}>Ausgaben</option></select></div>${transactionSortFilters()}<div class="card-header"><div class="sub">${num(tx.length)} Buchungen gefunden · Bewegungssaldo ${eur(tx.reduce((s,t)=>s+t.amount,0))}</div>${btn('CSV exportieren','exportcsv','small','','download')}</div>${txTable(tx.slice(0,st.txLimit))}${tx.length>st.txLimit?`<div class="row" style="justify-content:center;margin-top:12px">${btn('Weitere Buchungen','more')}</div>`:''}</section>`}
function contractPage(){let all=groups(),c=all.filter(g=>(g.recur||g.r.contract==='yes')&&g.r.contract!=='no'), visible=(['allpayees','noncontracts'].includes(st.contractStatus)?all:c).filter(g=>(!st.contractQ||(g.name+' '+g.cat+' '+g.ref+' '+(g.r.customerNumber||'')+' '+(g.r.contractNumber||'')).toLowerCase().includes(st.contractQ.toLowerCase()))&&(st.contractStatus!=='open'||(!g.r.ended&&missing(g)))&&(st.contractStatus!=='active'||!g.r.ended)&&(st.contractStatus!=='ended'||g.r.ended)&&(st.contractStatus!=='noncontracts'||!c.some(x=>x.key===g.key)));let known=c.filter(g=>!g.r.ended);return heading('Verträge & Empfänger','Wiederkehrende Zahlungen erkennen, Vertragsdaten ergänzen und Anbieter kontaktieren.',`<div class="row">${sourceSelect()}</div>`)+periodNote(periodInfo())+obligationOverview()+deadlineCard()+`<div class="kpis">${kpi('Vertragskandidaten',num(c.length),'Aus Buchungsmustern ermittelt','contracts','','contractfilter','data-filter="all"')}${kpi('Ø laufende Zahlungen',eur(known.reduce((s,g)=>s+g.monthly,0)),'Geschätzte monatliche Kosten','wallet','','contractfilter','data-filter="active"')}${kpi('Offene Vertragsdaten',num(known.filter(missing).length),'Laufzeit, Frist oder Kontakt fehlt','search','blue','contractfilter','data-filter="open"')}${kpi('Empfänger',num(all.length),'Aus Ausgaben gruppiert','people','','contractfilter','data-filter="allpayees"')}</div><section class="card table-card"><div class="filters"><input class="search" id="contractQ" value="${esc(st.contractQ)}" placeholder="Anbieter oder Kundennummer suchen" aria-label="Anbieter suchen"><select class="select" id="contractStatus"><option value="all">Vertragskandidaten</option><option value="active" ${st.contractStatus==='active'?'selected':''}>Laufende Verträge</option><option value="open" ${st.contractStatus==='open'?'selected':''}>Offene Daten</option><option value="ended" ${st.contractStatus==='ended'?'selected':''}>Beendet</option><option value="allpayees" ${st.contractStatus==='allpayees'?'selected':''}>Alle Empfänger</option><option value="noncontracts" ${st.contractStatus==='noncontracts'?'selected':''}>Ausgaben ohne Vertrag</option></select></div><div class="callout info">Wiederkehrende Einkäufe und Dienstleistungen (etwa Frisörbesuche) bleiben normale Ausgaben. Mit „Kein Vertrag“ oder „Als Vertrag“ korrigierst du die Erkennung. Die tatsächlichen Monatsausgaben bleiben unverändert.</div>${visible.length?`<div class="table-wrap"><table><thead><tr><th>Anbieter</th><th>Ø tatsächlich / Monat</th><th>Vertragsrate geschätzt</th><th>Wichtigkeit</th><th>Vertragsdaten</th><th>Aktion</th></tr></thead><tbody>${visible.map(g=>`<tr><td><div class="merchant">${avatar(g.name)}<div><b>${esc(g.name)}</b><small>${esc(g.cat)}${g.last.subcategory?' / '+esc(g.last.subcategory):''} · ${g.tx.length} Buchungen</small></div></div></td><td class="money" style="text-align:left"><button class="amount-link" data-action="contract" ${keyAttr(g)}> ${eur(g.observedMonthly)} ↗</button></td><td>${c.some(x=>x.key===g.key)?eur(g.monthly):'–'}</td><td><span class="pill ${g.importance==='Hoch'?'warn':g.importance==='Niedrig'?'good':'neutral'}">${esc(g.importance)}${g.r.importance?'':' · geschätzt'}</span></td><td><span class="pill ${!missing(g)?'good':'warn'}">${g.r.contract==='no'?'Kein Vertrag':!c.some(x=>x.key===g.key)?'Normale Ausgabe':status(g)}</span><div class="small-text" style="margin-top:5px">${contractDates(g.r).end?'Ende: '+datefmt(contractDates(g.r).end):g.r.durationMonths?'Laufzeit: '+esc(g.r.durationMonths)+' Monate':g.ref?'Nr. erkannt: '+esc(g.ref):'Keine Laufzeit bekannt'}</div>${contractDates(g.r).notice?`<div class="small-text">Kündigen bis: ${datefmt(contractDates(g.r).notice)}${contractDates(g.r).estimated?' (vorauss.)':''}</div>`:''}</td><td><div class="actions">${btn('Details','contract','small',keyAttr(g))}${c.some(x=>x.key===g.key)?btn('Kein Vertrag','notcontract','small',keyAttr(g)):btn('Als Vertrag','yescontract','small soft',keyAttr(g))}${c.some(x=>x.key===g.key)?btn('Anfrage','email','small soft',keyAttr(g),'mail'):''}</div></td></tr>`).join('')}</tbody></table></div>`:'<div class="empty">Keine passenden Empfänger.</div>'}</section>`}
function savingsPlan(){let tx=selectedTx(true),base=total(tx,-1)/periodInfo().months,target=Math.max(0,Number(st.budget)||0),gap=st.budget===''?0:Math.max(0,base-target),needed=gap,items=[];let list=contracts().filter(g=>!g.r.ended).map(g=>{let today=new Date().toISOString().slice(0,10),dated=!!g.r.end&&!!g.r.notice&&g.r.confirmed&&g.r.end>=today&&g.r.notice>=today,offer=Number(g.r.offerPrice),validOffer=!!g.r.offerPrice&&Number.isFinite(offer)&&offer>=0&&offer<g.monthly&&g.r.offerVerified&&!!g.r.offerUrl;let eligibleCancel=g.importance==='Niedrig',saving=eligibleCancel?g.monthly:validOffer?g.monthly-offer:0;return {g,dated,validOffer,saving,eligibleCancel}}).filter(x=>x.saving>0).sort((a,b)=>({Niedrig:0,Mittel:1,Hoch:2}[a.g.importance]-({Niedrig:0,Mittel:1,Hoch:2}[b.g.importance]))||Number(b.dated)-Number(a.dated)||(a.dated&&b.dated?a.g.r.end.localeCompare(b.g.r.end):0)||b.saving-a.saving);for(let x of list)if(needed>.005){items.push(x);needed=Math.max(0,needed-x.saving)}return{base,target,gap,items,needed,possible:items.reduce((a,x)=>a+x.saving,0),confirmed:items.filter(x=>x.eligibleCancel&&x.dated).reduce((a,x)=>a+x.saving,0)}}
function budgetPage(){let p=savingsPlan(),protectedCount=contracts().filter(g=>g.importance==='Hoch'&&!g.r.ended).length;return heading('Dein Sparplan','Lege ein monatliches Ausgabenlimit fest und prüfe mögliche Einsparungen.', `<div class="row">${sourceSelect()}</div>`)+periodNote(periodInfo())+`<section class="card" style="margin-bottom:17px"><div class="row between"><div><h2>Monatliche Ausgabenobergrenze</h2><div class="sub">Basis: durchschnittliche Ausgaben im ausgewählten Datenzeitraum · ${monthLabel(periodInfo().months)} Monate${bank.failed?' · vorläufig (Abrufe fehlen)':''}</div></div><form id="budgetform" class="row"><label class="field"><span class="small-text">Maximal pro Monat (€)</span><input id="budget" type="number" min="0" step="0.01" required value="${esc(st.budget)}" style="width:160px"></label><button class="btn primary" type="submit" style="align-self:end">Sparplan berechnen</button></form></div><div class="progress" style="margin-top:18px"><div style="width:${p.base>0?Math.min(100,p.target/p.base*100):100}%"></div></div><div class="recap"><div><div class="sub">Aktuelles Ø</div><div class="highlight">${periodInfo().hasData?eur(p.base):'–'}</div></div><div><div class="sub">Dein Limit</div><div class="highlight">${st.budget===''?'Nicht festgelegt':eur(p.target)}</div></div></div></section><div class="kpis">${kpi('Einsparbedarf / Monat',(st.budget===''||!periodInfo().hasData?'–':eur(p.gap)),st.budget===''?'Noch kein Limit festgelegt':!periodInfo().hasData?'Keine Daten für diesen Zeitraum':p.gap?'Bis zur Obergrenze':'Limit bereits erreicht','target','red','drill','data-kind="out" data-month="all"')}${kpi('Potenzial im Plan',(st.budget===''||!periodInfo().hasData?'–':eur(p.possible)),'Unverbindliche Schätzung','spark','','planrows')}${kpi('Mit bestätigter Laufzeit',(st.budget===''||!periodInfo().hasData?'–':eur(p.confirmed)),'Nicht sofort wirksam','calendar','','planrows')}${kpi('Noch offene Differenz',(st.budget===''||!periodInfo().hasData?'–':eur(p.needed)),'Nach möglicher Umsetzung','wallet','blue','planrows')}</div><section class="card table-card" style="margin-bottom:17px"><div class="card-header"><div><h2 id="planrows">Vorgeschlagene Schritte</h2><div class="sub">Niedrige Wichtigkeit zuerst · bekannte Fristen werden berücksichtigt</div></div></div>${p.items.length?`<div class="table-wrap"><table><thead><tr><th>Vertrag</th><th>Empfehlung</th><th>Potenzial / Monat</th><th>Frist / Status</th><th></th></tr></thead><tbody>${p.items.map(x=>`<tr><td><div class="merchant">${avatar(x.g.name)}<div><b>${esc(x.g.name)}</b><small>${x.g.importance} · ${x.g.r.importance?'festgelegt':'geschätzt'}</small></div></div></td><td>${x.eligibleCancel?'Kündigung prüfen':'Günstigeren Tarif prüfen'}</td><td class="money positive" style="text-align:left">${eur(x.saving)}</td><td>${x.dated?`<span class="pill good">Ab ${datefmt(x.g.r.end)}</span><div class="small-text">Kündigen bis ${datefmt(x.g.r.notice)}</div>`:'<span class="pill warn">Laufzeit / Frist klären</span>'}</td><td><div class="actions">${btn('Vertrag prüfen','contract','small',keyAttr(x.g))}${btn('Preise vergleichen','offer','small soft',keyAttr(x.g))}</div></td></tr>`).join('')}</tbody></table></div>`:`<div class="empty">${icon('target')}<div>${st.budget===''?'Lege zuerst dein monatliches Limit fest.':!periodInfo().hasData?'Rufe zuerst Umsätze für diesen Zeitraum ab.':p.gap?'Keine geeigneten Vertragsmaßnahmen gefunden. Prüfe variable Ausgaben und alternative Tarife.':'Deine durchschnittlichen Ausgaben liegen im vorgegebenen Limit.'}</div></div>`}<div class="callout info">${protectedCount} hoch priorisierte Verträge (z. B. Miete, Versicherungen) bleiben von Kündigungsvorschlägen ausgeschlossen; bei vergleichbaren, bestätigten Angeboten kann ein Tarifwechsel geprüft werden. Einsparungen werden erst nach einem tatsächlichen Vertragsende oder Tarifwechsel wirksam. Geprüfte Alternativen für wichtige Verträge kannst du unten erfassen.</div>${p.needed>0?`<div class="callout">Auch nach den vorgeschlagenen Maßnahmen fehlen ${eur(p.needed)} pro Monat. Nutze die Kategorienübersicht, um variable Ausgaben gezielt zu prüfen.</div>`:''}</section><section class="card table-card"><div class="card-header"><div><h2>Günstigere Alternativen finden</h2><div class="sub">Suche aktuelle Angebote, prüfe Leistungsumfang, Laufzeit und Wechselkosten.</div></div></div>${contracts().filter(g=>!g.r.ended).length?`<div class="table-wrap"><table><thead><tr><th>Vertrag</th><th>Aktuell / Monat</th><th>Erfasstes Angebot</th><th>Mögliche Ersparnis</th><th></th></tr></thead><tbody>${contracts().filter(g=>!g.r.ended).map(g=>{let offer=Number(g.r.offerPrice),ok=g.r.offerPrice!==undefined&&g.r.offerPrice!==''&&Number.isFinite(offer)&&offer>=0;return `<tr><td><div class="merchant">${avatar(g.name)}<div><b>${esc(g.name)}</b><small>${esc(g.cat)}</small></div></div></td><td>${eur(g.monthly)}</td><td>${ok?eur(offer)+' / Monat':'Nicht geprüft'}</td><td class="positive">${ok?eur(Math.max(0,g.monthly-offer)):'–'}</td><td>${btn('Angebotssuche','offer','small',keyAttr(g),'search')}</td></tr>`}).join('')}</tbody></table></div>`:'<div class="empty">Verträge erscheinen nach dem Umsatzimport.</div>'}</section>`}
function settingsPage(){return heading('Einstellungen','Datenquellen, E-Mail und sichere Datensicherung verwalten.')+archiveBanner()+`<section class="card feedback-settings"><div><h2>Fehlerprotokoll</h2><p class="sub">Gespeicherte Meldungen und Screenshots einsehen oder neue Meldung absenden.</p></div><div class="row">${btn('Meine Meldungen','feedback-list','soft')}${btn('Rückmeldung geben','feedback-open')}</div></section>`+`<div class="settings-grid"><section class="card settings-card"><h2>${icon('edit')} Eigene Kategorien</h2><p>Erstelle zusätzliche Kategorien für Einnahmen oder Ausgaben. Sie stehen danach bei jeder Buchung zur Verfügung.</p><form id="categoryform" class="form-grid">${customCategoryFields()}<div class="span2"><button type="submit" class="btn primary">Kategorie erstellen</button></div></form>${st.customCategories.length?`<div class="stat-list custom-categories-list">${st.customCategories.map(c=>`<div><span>${esc(c.name)}</span><b>${c.kind==='in'?'Einnahmen':'Ausgaben'}</b></div>`).join('')}</div>`:''}</section><section class="card settings-card"><h2>${icon('bank')} Bankverbindung</h2><p>Verbinde Haspa, Vivid, PayPal oder weitere verfügbare Banken über Enable Banking. Alternativ importiere einen Umsatzexport.</p><div class="stat-list"><div><span>Quelle</span><b>${esc(st.importName)}</b></div><div><span>Umsätze</span><b>${num(st.tx.length)}</b></div></div>${btn('CSV importieren','import','primary','','upload')} ${btn('Bankkonten verwalten','bank')}</section><section class="card settings-card"><h2>${icon('mail')} E-Mail-Versand</h2><p>Entwürfe können in dein Standard-Mailprogramm (z. B. Apple Mail mit iCloud) oder in Gmail geöffnet werden. Prüfe den Empfänger und versende dort selbst.</p><form id="profileform" class="form-grid"><label class="field span2"><span>Dein Name für die Anfrage</span><input name="person" value="${esc(st.person)}" placeholder="Vor- und Nachname"></label><label class="field span2"><span>E-Mail-Programm</span><select name="mail"><option value="device" ${st.mail==='device'?'selected':''}>Standard-Mailprogramm / Apple Mail</option><option value="gmail" ${st.mail==='gmail'?'selected':''}>Gmail im Browser</option></select></label><div class="span2"><button class="btn primary" type="submit">Speichern</button></div></form></section><section class="card settings-card"><h2>${icon('shield')} Verschlüsselte Sicherung</h2><p>Deine geladenen Buchungen und Änderungen bleiben im verschlüsselten privaten MyFinance-Archiv erhalten. Eine zusätzliche Browserkopie wird gespeichert, soweit verfügbar. Speichere eine passwortgeschützte Sicherung, um Buchungen, Kategorien, Kontakte, Verträge und Sparziel später wiederherzustellen. Ohne Passwort ist die Sicherung nicht wiederherstellbar.</p>${btn('Sicherung erstellen','backupsave','primary','','download')} ${btn('Sicherung öffnen','backupopen','','','upload')}</section><section class="card settings-card"><h2>${icon('spark')} Daten verwalten</h2><p>Entferne alle Buchungen, eigenen Kategorien und Vertragsdaten aus dem privaten Archiv und aus diesem Browser.</p>${btn('Daten entfernen','clear','danger')}</section></div>`}
function showModal(title,body,foot=''){lockVault();modalState={title};$('#modal').hidden=false;$('#modal').innerHTML=`<section class="dialog" role="dialog" aria-modal="true" aria-label="${esc(title)}"><div class="dialog-head"><h2>${esc(title)}</h2><button class="close" data-action="close" aria-label="Schließen">${icon('close')}</button></div><div class="dialog-body">${body}</div>${foot?`<div class="dialog-foot">${foot}</div>`:''}</section>`;$('#modal').querySelector('.close').focus()}
function closeModal(){lockVault();if(modalState?.title==='Rückmeldung')feedbackDraft=null;modalState=null;$('#modal').hidden=true;$('#modal').innerHTML=''}
function toast(s){let el=$('#toast');el.textContent=s;el.style.display='block';clearTimeout(toastTimer);toastTimer=setTimeout(()=>el.style.display='none',4500)}
function field(label,name,value='',type='text',extra=''){return `<label class="field ${type==='textarea'?'span2':''}"><span>${esc(label)}</span>${type==='textarea'?`<textarea name="${name}" ${extra}>${esc(value)}</textarea>`:`<input name="${name}" type="${type}" value="${esc(value)}" ${extra}>`}</label>`}
function choose(label,name,options,value){return `<label class="field"><span>${esc(label)}</span><select name="${name}">${options.map(([v,l])=>`<option value="${esc(v)}" ${value===v?'selected':''}>${esc(l)}</option>`).join('')}</select></label>`}
function getGroup(key){return groups().find(g=>g.key===key)||groups(true).find(g=>g.key===key)}
function contractDialog(g){if(!g)return;let r=g.r, blz=/^DE\d{20}$/.test(g.iban)?g.iban.slice(4,12):'', mask=g.iban?g.iban.slice(0,4)+' •••• '+g.iban.slice(-4):'Nicht vorhanden';showModal(g.name,`<div class="row between"><span class="pill ${missing(g)?'warn':'good'}">${r.contract==='no'?'Kein Vertrag':status(g)}</span><span class="sub">${esc(g.cat)} · ${g.tx.length} Buchungen</span></div><div class="stat-list"><div><span>Ø tatsächliche Ausgaben / Monat</span><b>${eur(g.observedMonthly)}</b></div><div><span>Summe der Buchungen</span><b>${eur(g.observedTotal)}</b></div><div><span>Geschätzte Vertragsrate / Monat</span><b>${(g.recur||r.contract==='yes')&&r.contract!=='no'?eur(g.monthly):'Kein Vertrag'}</b></div><div><span>Zahlungsmuster</span><b>${esc(g.cadence)} · ${g.r.contract==='yes'?'bestätigt':'Hinweis'}</b></div><div><span>Letzte Buchung</span><b>${datefmt(g.last.date)} · ${eur(g.last.amount)}</b></div><div><span>Empfänger-IBAN / BIC</span><b>${esc(mask)}${g.bic?' / '+esc(g.bic):''}</b></div>${blz?`<div><span>Deutsche Bankleitzahl</span><b>${esc(blz)}</b></div>`:''}</div><div class="callout info">Aus IBAN/BIC lässt sich das Bankinstitut ermitteln, aber nicht verlässlich der Vertragsinhaber oder Kundenservice. Kontakte bitte über eine offizielle Anbieterwebsite verifizieren.</div><div class="row">${btn('Anbieter-Kontakt suchen','contactsearch','small',keyAttr(g),'search')}${blz?btn('Bankleitzahl prüfen','blz','small',keyAttr(g),'bank'):''}</div><div class="row">${btn('Kein Vertrag – als normale Ausgabe behalten','notcontract','small',keyAttr(g))}${btn('Als Vertrag bestätigen','yescontract','small soft',keyAttr(g))}</div><form id="contractform" data-key="${esc(g.key)}"><h3 class="section-title">Vertrags- und Kontaktdaten</h3><div class="form-grid">${choose('Vertrag bestätigt?','contract',[['','Unklar'],['yes','Ja'],['no','Nein, kein Vertrag']],r.contract||'')}${choose('Wichtigkeit','importance',[['','Automatisch: '+g.importance],['Niedrig','Niedrig · freiwillig'],['Mittel','Mittel · eher beibehalten'],['Hoch','Hoch · erforderlich']],r.importance||'')}${field('Kundennummer','customerNumber',r.customerNumber||'','text','maxlength="200"')}${field('Vertragsnummer','contractNumber',r.contractNumber||'','text','maxlength="200"')}${field('Erkannte/sonstige Referenz','number',r.number||g.ref,'text','placeholder="Keine Nummer erkannt"')}${field('Tarif / Produkt','product',r.product||'','text','placeholder="z. B. Premium-Abo"')}${field('Offizielle E-Mail-Adresse','email',r.email||g.email,'email','placeholder="service@anbieter.de"')}${field('Telefon','phone',r.phone||'','tel')}${field('Anbieter-Anschrift','address',r.address||'')}${field('Website / Kontaktquelle','website',r.website||'','url','placeholder="https://..."')}<div class="span2 row">${btn(r.loginVault?'Geschützte Zugangsdaten öffnen':'Anbieterseite & Zugangsdaten hinterlegen','vault','soft',keyAttr(g),'shield')}</div><label class="checkline span2"><input type="checkbox" name="verified" ${r.verified?'checked':''}>Ich habe die Kontaktadresse anhand einer offiziellen Quelle geprüft.</label>${contractTermFields(r,false)}<label class="checkline span2"><input type="checkbox" name="ended" ${r.ended?'checked':''}>Vertrag ist bereits beendet.</label>${field('Notizen','notes',r.notes||'','textarea')}<div class="span2"><button class="btn primary" type="submit">Daten speichern</button></div></div></form><h3 class="section-title">Letzte Zahlungen</h3>${txTable(g.tx.slice(-3).reverse(),false)}`,r.contract==='no'?'':btn('Anfrage verfassen','email','soft',keyAttr(g),'mail')+btn('Angebotssuche','offer','',keyAttr(g),'search'));updateDeadlinePreview($('#contractform'))}
function emailDialog(g){if(!g)return;let r=g.r,to=r.email||g.email||'',number=r.number||g.ref,reftext=[r.customerNumber?'Kundennummer: '+r.customerNumber:'',r.contractNumber?'Vertragsnummer: '+r.contractNumber:'',number?'Weitere Referenz: '+number:''].filter(Boolean).join('\n')+((r.customerNumber||r.contractNumber||number)?'\n':''),prod=r.product?`Es geht um den Tarif ${r.product}.\n`:'';let subj=`Bitte um Auskunft zu meinem bestehenden Vertrag – ${g.name}`,body=`Sehr geehrte Damen und Herren,\n\nauf meinen Kontoauszügen habe ich regelmäßige Zahlungen an Ihr Unternehmen festgestellt. Ich möchte meine bestehenden Verträge überprüfen und bitte um Auskunft.\n\n${reftext}${prod}Die letzte mir vorliegende Abbuchung erfolgte am ${datefmt(g.last.date)} in Höhe von ${eur(Math.abs(g.last.amount))}.\n\nBitte teilen Sie mir Folgendes mit:\n• Welcher Vertrag bzw. Tarif besteht und welche Leistungen sind enthalten?\n• Seit wann besteht der Vertrag und was kostet er?\n• Wie lautet die aktuelle Mindestlaufzeit und Kündigungsfrist?\n• Zu welchem frühestmöglichen Termin kann ich kündigen?\n• Gibt es einen günstigeren, vergleichbaren Tarif?\n\nBitte senden Sie mir auch eine Kopie der maßgeblichen Vertragsunterlagen, sofern möglich.\n\nVielen Dank und freundliche Grüße\n${st.person||'[Dein Name]'}`;showModal('Vertragsauskunft anfragen',`<div class="callout ${r.verified?'info':''}">${r.verified?'Empfänger laut deiner Prüfung hinterlegt. Bitte kontrolliere die Nachricht vor dem Versand.':'Die Empfängeradresse ist noch nicht bestätigt. Nutze ausschließlich die offizielle Kontaktadresse des Anbieters.'}</div><form id="emailform" data-key="${esc(g.key)}"><div class="form-grid"><div class="span2">${field('Empfänger','to',to,'email','required placeholder="Offizielle E-Mail-Adresse"')}</div><div class="span2">${field('Betreff','subject',subj,'text','required')}</div>${field('Nachricht','body',body,'textarea','required style="min-height:320px"')}<label class="checkline span2"><input type="checkbox" name="safe" required>Ich habe den Empfänger und alle Angaben geprüft und möchte den Entwurf in meinem E-Mail-Programm öffnen.</label><div class="span2 row"><button class="btn primary" type="submit" ${st.demo?'disabled':''}>${icon('mail')} In ${st.mail==='gmail'?'Gmail':'Mail-App'} öffnen</button>${btn('Text kopieren','copyemail','small')}${btn('Kontakt suchen','contactsearch','small',keyAttr(g),'search')}</div></div></form><p class="notice">Es wird nicht automatisch gesendet. Vollständige IBAN und Kontonummer werden nicht in die Nachricht übernommen. Markiere eine versendete Anfrage manuell.</p>`,btn(g.r.checked?'Anfragestatus zurücksetzen':'Als angefragt markieren','markasked','',keyAttr(g)))}
function offerDialog(g){if(!g)return;let r=g.r;showModal('Günstigeres Angebot prüfen',`<div class="row between"><div><b>${esc(g.name)}</b><div class="sub">Aktuell ${eur(g.monthly)} / Monat · geschätzt</div></div><span class="pill">${esc(g.cat)}</span></div><div class="callout info">Öffne eine öffentliche Angebotssuche. Prüfe den tatsächlichen Gesamtpreis nach Aktionsende, Mindestlaufzeit, Gebühren, Leistungsumfang und mögliche Wechselkosten. Es werden nur Anbietername und Tarif als Suchbegriff verwendet.</div>${btn('Aktuelle Preise im Web suchen','offersearch','primary',keyAttr(g),'search')}<form id="offerform" data-key="${esc(g.key)}"><h3 class="section-title">Geprüftes Angebot dokumentieren</h3><div class="form-grid">${field('Anbieter / Tarif','offerName',r.offerName||'')}${field('Vergleichbarer Monatspreis (€)','offerPrice',r.offerPrice??'','number','min="0" step="0.01" placeholder="0,00"')}${field('Link zum Angebot','offerUrl',r.offerUrl||'','url','placeholder="https://..."')}${field('Prüfdatum','offerDate',r.offerDate||new Date().toISOString().slice(0,10),'date')}${field('Laufzeit, Gebühren, Leistungen','offerNotes',r.offerNotes||'','textarea')}<label class="checkline span2"><input type="checkbox" name="offerVerified" ${r.offerVerified?'checked':''}>Ich habe geprüft, dass die Leistung vergleichbar und der gewählte Preis repräsentativ ist.</label><div class="span2"><button class="btn primary" type="submit">Angebot speichern</button></div></div></form><p class="notice">Die Live-Preissuche ist aktuell ein externer Suchschritt. Die App berechnet die Ersparnis aus deinem eingegebenen Vergleichspreis; sie ruft keine aktuellen Tarife automatisch ab.</p>`)}
function txDialog(t){const cr=st.records[bookingGroupKey(t)]||{},ct=bookingContractType(t);showModal('Buchungsdetails',`<div class="stat-list"><div><span>Empfänger / Absender</span><b>${esc(t.name)}</b></div><div><span>Buchung</span><b>${datefmt(t.date)} · ${eur(t.amount)}</b></div><div><span>Konto</span><b>${esc(txSource(t))}</b></div><div><span>IBAN</span><b>${esc(t.iban?t.iban.slice(0,4)+' •••• '+t.iban.slice(-4):'Nicht vorhanden')}</b></div><div><span>BIC</span><b>${esc(t.bic||'Nicht vorhanden')}</b></div><div><span>Erkannte Referenz</span><b>${esc(reference(t.purpose)||'Keine erkannt')}</b></div></div>${t.category==='Umbuchung'?'<div class="callout info">Eigenübertrag – diese Buchung zählt nicht als Einnahme oder Ausgabe. Wenn falsch erkannt, ändere die Kategorie unten. Eine zugeordnete Gegenbuchung wird dabei ebenfalls korrigiert.</div>':''}<h3 class="section-title">Verwendungszweck</h3><p class="notice" style="overflow-wrap:anywhere">${esc(t.purpose||'Kein Verwendungszweck')}</p><div class="callout info">${t.amount>0?'Eine positive Buchung in einer Ausgabenkategorie (z. B. Shopping) zählt als Erstattung und reduziert die Ausgaben. Einnahmen und eigene Einnahmen-Kategorien zählen als Einkommen.':'Die Kategorie bestimmt die Auswertung; der gebuchte Betrag bleibt gleich.'}</div><form id="txform" data-id="${esc(t.id)}"><div class="form-grid"><label class="field"><span>Kategorie</span><select name="category" id="txcategory">${allCategories().map(c=>`<option value="${esc(c)}" ${t.category===c?'selected':''}>${esc(c)}</option>`).join('')}<option value="${NEW_CATEGORY}">+ Neue Kategorie erstellen</option></select></label><div class="field category-add-action"><span>Keine passende Kategorie?</span><button type="button" class="btn soft" data-action="newcategory">+ Eigene Kategorie erstellen</button></div><div class="span2 form-grid" id="customcategoryfields" hidden>${customCategoryFields('txcustom')}</div><label class="field span2"><span>Unterkategorie (optional)</span><input name="subcategory" list="subcategorychoices" maxlength="60" value="${esc(t.subcategory||'')}" placeholder="Auswählen oder eigene Unterkategorie eingeben" autocomplete="off"><datalist id="subcategorychoices"></datalist></label><label class="checkline span2"><input name="same" type="checkbox" ${categoryRuleKey(t)?'':'disabled'}>Auf passende bisherige und zukünftige Buchungen anwenden.</label><p class="notice span2">${esc(categoryRuleHint(t))} Unterschiedliche Zahlungszwecke bleiben getrennt. Auch ohne Sammelregel dient eine manuelle Zuordnung als Lernbeispiel für eindeutig passende Buchungen.</p><div class="span2 booking-contract-box"><h3 class="section-title">Vertrag & Wichtigkeit</h3><div class="form-grid">${choose('Handelt es sich um einen Vertrag?','contractChoice',[['','Automatisch / unklar'],['yes','Ja, Vertrag'],['no','Nein, normale Ausgabe']],ct)}<div class="span2 form-grid" id="bookingcontractfields" hidden>${contractTermFields(cr)}${field('Kundennummer','customerNumber',cr.customerNumber||'','text','maxlength="200"')}${field('Vertragsnummer','contractNumber',cr.contractNumber||'','text','maxlength="200"')}<label class="checkline span2"><input name="contractSame" type="checkbox" ${cr.matchRule?'checked':''}>Weitere bisherige und neue passende Zahlungen (gleicher Empfänger, Referenz oder Betrag am selben Konto) diesem Vertrag zuordnen.</label><p class="notice span2">Das Vertragsende und die Kündigungsfrist bitte separat eintragen; eine Laufzeit allein bestätigt noch kein kündbares Datum.</p></div></div></div><div class="span2"><button class="btn primary" type="submit">Buchung speichern</button></div></div></form>`);updateCategoryEditor($('#txform'));updateDeadlinePreview($('#txform'))}
function oldBankDialog(){showModal('Bankkonto verbinden',`<div class="callout info">Für einen echten, lesenden Bankabruf ist eine freigeschaltete Open-Banking-Schnittstelle erforderlich. Die App fordert keine Onlinebanking-PIN oder TAN an.</div><p class="notice">Geplant: Bank auswählen, Anmeldung und Freigabe über Bank bzw. regulierten Anbieter, Umsatzhistorie abrufen und synchronisieren. Die verfügbare Historie hängt vom Anbieter und deiner Bank ab.</p><p>Bis die Anbindung eingerichtet ist, kannst du deine Umsätze als CSV aus dem Onlinebanking exportieren und hier lokal importieren.</p>`,btn('CSV importieren','import','primary','','upload'))}
function importDialog(){showModal('Bankumsätze importieren',`<label class="field"><span>Kontobezeichnung für diesen Import</span><input id="importSource" value="${esc(st.importSource||'Haspa')}" placeholder="z. B. Haspa, Vivid, PayPal"></label><p>Exportiere im Onlinebanking die Umsätze der letzten zwölf Monate als CSV-Datei. Unterstützt werden typische deutsche CSV-Exporte mit Datum, Empfänger, Betrag und Verwendungszweck; IBAN und BIC sind optional.</p><div class="callout info">Die CSV wird zunächst im Browser geprüft. Bestätigte Buchungen werden dem privaten Archiv hinzugefügt.</div><div class="row">${btn('CSV-Datei auswählen','choosecsv','primary','','upload')}${btn('Leere CSV-Vorlage herunterladen','sample','','','download')}</div><p class="notice">Derzeit werden nur EUR-Buchungen unterstützt. Bei PayPal können Brutto-/Netto- und Status-Spalten erkannt werden. Bitte Vorzeichen und Auszahlungen prüfen. PDFs, CAMT und MT940 sind noch nicht angebunden.</p>`)}
function splitCSV(text,sep){let rows=[],row=[],field='',q=false;for(let i=0;i<text.length;i++){let c=text[i];if(c==='"'){if(q&&text[i+1]==='"'){field+='"';i++}else q=!q}else if(!q&&c===sep){row.push(field);field=''}else if(!q&&(c==='\n'||c==='\r')){if(c==='\r'&&text[i+1]==='\n')i++;row.push(field);if(row.some(s=>s.trim()))rows.push(row);row=[];field=''}else field+=c}row.push(field);if(row.some(s=>s.trim()))rows.push(row);return rows}
const aliases={date:['buchungstag','buchungsdatum','buchung','datum','date','bookingdate','wertstellung','valutadatum','valuta'],name:['begunstigterzahlungspflichtiger','begunstigter','zahlungspflichtiger','empfanger','empfangername','auftraggeber','auftraggeberbegunstigter','name','zahlungsempfanger','auftragsgeber','payee','merchant','payor','partner','nameempfanger','empfangerauftraggeber','buchungstext'],amount:['betrag','umsatz','betrag eur','betraginderkonto','betragkontowahrung','amount','betraginkontowahrung','umsatzbetrag','buchungsbetrag','betrag in eur','netto','net','net amount','nettobetrag','brutto','gross'],purpose:['verwendungszweck','buchungstext','beschreibung','purpose','reference','memo','zahlungsreferenz','verwendungszweck1','transaktionstext','buchungsdetails','text','artikelbezeichnung','item title','transaktionstyp','typ'],iban:['kontonummeriban','iban','empfangeriban','ibanauftraggeberbegunstigter','kontonummer','auftragskonto','partneriban','begunstigteriban'],bic:['bic','swift','bicempfanger','bicauftraggeberbegunstigter'],currency:['wahrung','waehrung','currency','wahrungscode','waehrungscode'],debit:['soll','debit','sollbetrag','ausgaben','belastung'],credit:['haben','credit','habenbetrag','einnahmen','gutschrift'],status:['status','transaktionsstatus'],type:['typ','type','transaktionstyp'],reference:['transaktionscode','transaktionsid','transaction id','transactionid']};
function matchHeader(s,key){let n=normalize(s);return aliases[key].some(a=>normalize(a)===n)|| (key==='name'&&/begunstigter.*zahlungspflichtiger|auftraggeber.*empfanger|empfanger.*auftraggeber|payee.*payer/.test(n))||(key==='amount'&&/^(betrag|umsatz).*eur$/.test(n))||(key==='iban'&&/iban.*(begunstigter|zahlungspflichtiger|empfanger)/.test(n))}
function parseDate(s){let d=clean(s);let m=d.match(/^(\d{1,2})[.\/-](\d{1,2})[.\/-](\d{2}|\d{4})$/),iso;if(m)iso=`${m[3].length===2?'20'+m[3]:m[3]}-${m[2].padStart(2,'0')}-${m[1].padStart(2,'0')}`;else if(/^\d{4}-\d{2}-\d{2}/.test(d))iso=d.slice(0,10);else return '';try{return new Date(iso+'T00:00:00Z').toISOString().slice(0,10)===iso?iso:''}catch{return ''}}
function parseAmount(s){s=clean(s).replace(/[ €\u00a0\u202f]/g,'').replace(/EUR/gi,'').replace(/−/g,'-');if(/^\(.*\)$/.test(s))s='-'+s.slice(1,-1);if(s.endsWith('-'))s='-'+s.slice(0,-1);if(s.includes(',')){s=s.replace(/\./g,'').replace(',','.')}if(!/^[+-]?\d+(?:\.\d+)?$/.test(s))return NaN;return Number(s)}
function parseCSV(text){text=text.replace(/^\uFEFF/,'');let candidates=[';',',','\t'].map(sep=>({sep,rows:splitCSV(text,sep)}));let best=null;for(let {sep,rows} of candidates){for(let i=0;i<Math.min(rows.length,35);i++){let h=rows[i],ind={};for(let k of Object.keys(aliases))ind[k]=h.findIndex(x=>matchHeader(x,k));let net=h.findIndex(x=>['netto','net','netamount','nettobetrag'].includes(normalize(x)));if(net>=0)ind.amount=net;let score=Object.values(ind).filter(v=>v>=0).length;if(ind.date>=0&&ind.name>=0&&(ind.amount>=0||ind.debit>=0||ind.credit>=0)&&(!best||score>best.score))best={sep,rows,h,ind,i,score}}}if(!best)throw new Error('Spalten nicht erkannt. Benötigt werden Datum, Empfänger und Betrag (oder Soll/Haben). Verwende die Beispiel-CSV als Vorlage.');let {rows,ind,i,h}=best,tx=[],skipped=0;for(let r of rows.slice(i+1)){let v=k=>ind[k]>=0?clean(r[ind[k]]):'',d=parseDate(v('date')),name=v('name'),currency=v('currency').toUpperCase(),amount=ind.amount>=0?parseAmount(v('amount')):((parseAmount(v('credit'))||0)-Math.abs(parseAmount(v('debit'))||0));if(!d||(!name&&!v('type'))||!Number.isFinite(amount)||(currency&&currency!=='EUR'&&currency!=='€')||(/paypal/i.test(st.importSource||'')&&/ausstehend|pending|abgelehnt|denied|storniert|cancelled|authori[sz]|autorisier/i.test(v('status')+' '+v('type')))){skipped++;continue}let t=makeTx(d,name||v('type'),amount,[v('purpose'),v('type')].filter(Boolean).join(' · '),v('iban'),v('bic'),st.importSource||'CSV');if(v('reference'))t.externalRef=v('reference');tx.push(t)}if(!tx.length)throw new Error('Keine gültigen EUR-Buchungen gefunden.');return{tx,skipped,headers:h,ind}}
let pendingImport=null, pendingBackup=null;
async function loadCSV(file){try{if(file.size>20*1024*1024)throw new Error('CSV-Datei zu groß (maximal 20 MB).');let buffer=await file.arrayBuffer(),text=new TextDecoder('utf-8').decode(buffer);if(text.includes('\uFFFD'))text=new TextDecoder('windows-1252').decode(buffer);let p=parseCSV(text);pendingImport={...p,name:file.name};showModal('Import überprüfen',`<div class="stat-list"><div><span>Datei</span><b>${esc(file.name)}</b></div><div><span>Gültige Umsätze</span><b>${num(p.tx.length)}</b></div><div><span>Übersprungene Zeilen</span><b>${num(p.skipped)}</b></div><div><span>Einnahmen</span><b>${eur(total(p.tx,1))}</b></div><div><span>Ausgaben</span><b>${eur(total(p.tx,-1))}</b></div></div><h3 class="section-title">Erkannte Spalten</h3><div class="sub">${Object.entries(p.ind).filter(([k,v])=>v>=0).map(([k,v])=>`${esc(({date:'Datum',name:'Empfänger',amount:'Betrag',purpose:'Verwendungszweck',iban:'IBAN',bic:'BIC',currency:'Währung',debit:'Soll',credit:'Haben'})[k])}: ${esc(p.headers[v])}`).join(' · ')}</div><h3 class="section-title">Vorschau</h3>${txTable(p.tx.slice(0,4),false)}<div class="callout">Kontrolliere insbesondere die Vorzeichen der Beträge und die Empfänger-Spalte. Vorhandene Buchungen bleiben erhalten.</div><div class="row">${btn('Umsätze ergänzen','acceptimport','primary','data-mode="merge"')}</div>`)}catch(e){toast(e.message)}}
const txKey=t=>[t.accountId||txSource(t),t.externalRef||'',t.date,normalize(t.name),t.amount,clean(t.purpose),t.iban,t.bic].join('|');
function acceptImport(mode){if(!pendingImport)return;let p=pendingImport;let existing=new Map();st.tx.forEach(t=>existing.set(txKey(t),(existing.get(txKey(t))||0)+1));let seen=new Map(),added=0;for(let t of p.tx){let k=txKey(t),n=(seen.get(k)||0)+1;seen.set(k,n);if(n>(existing.get(k)||0)){st.tx.push(t);added++}}reconcileTransfers();refreshAutomaticCategories();for(const t of st.tx)applyKnownContractRule(t);st.importName=p.name;st.sourceFilter='all';st.year='all';st.period='all';if(!st.range){let ds=st.tx.map(t=>t.date).sort();if(ds.length&&validateRange(ds[0],ds.at(-1))){st.range={from:ds[0],to:ds.at(-1)};st.lastGoodRange={...st.range}}}st.page='home';pendingImport=null;closeModal();render();void saveLocalSnapshot();toast(added+' neue Umsätze ergänzt. Vorhandener Bestand bleibt erhalten.')}
function download(name,data,type){let url=URL.createObjectURL(new Blob([data],{type})),a=document.createElement('a');a.href=url;a.download=name;document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),2000)}
const csvcell=x=>'"'+String(x??'').replace(/^[=+@\-](?!\d)/,"'$&").replace(/"/g,'""')+'"';
function csvFor(tx){return '\uFEFF'+[['Buchungsdatum','Empfänger','Betrag EUR','Verwendungszweck','IBAN','BIC','Kategorie','Unterkategorie'],...tx.map(t=>[t.date,t.name,t.amount.toFixed(2).replace('.',','),t.purpose,t.iban,t.bic,t.category,t.subcategory||''])].map(r=>r.map(csvcell).join(';')).join('\r\n')}
const b64=a=>btoa(String.fromCharCode(...new Uint8Array(a))), unb64=s=>Uint8Array.from(atob(s),x=>x.charCodeAt(0)), encode=new TextEncoder();
function b64large(a){let arr=new Uint8Array(a),s='';for(let i=0;i<arr.length;i+=16000)s+=String.fromCharCode(...arr.subarray(i,i+16000));return btoa(s)}
async function keyFor(pass,salt){let base=await crypto.subtle.importKey('raw',encode.encode(pass),'PBKDF2',false,['deriveKey']);return crypto.subtle.deriveKey({name:'PBKDF2',salt,iterations:310000,hash:'SHA-256'},base,{name:'AES-GCM',length:256},false,['encrypt','decrypt'])}
let vaultUnlocked=null,vaultLockTimer;
function lockVault(){clearTimeout(vaultLockTimer);vaultUnlocked=null;}
function armVaultLock(key){lockVault();vaultUnlocked=key;vaultLockTimer=setTimeout(()=>{if(vaultUnlocked===key){closeModal();toast('Zugangsdaten aus Sicherheitsgründen wieder gesperrt.')}},120000)}
function loginUrl(value){let u;try{u=new URL(value)}catch{throw Error('Bitte eine gültige HTTPS-Adresse eingeben.')}if(u.protocol!=='https:'||u.username||u.password)throw Error('Bitte nur HTTPS-Adressen ohne eingebettete Zugangsdaten verwenden.');return u.href;}
async function vaultKey(pass,salt){const base=await crypto.subtle.importKey('raw',encode.encode(pass),'PBKDF2',false,['deriveKey']);return crypto.subtle.deriveKey({name:'PBKDF2',salt,iterations:600000,hash:'SHA-256'},base,{name:'AES-GCM',length:256},false,['encrypt','decrypt'])}
function vaultAAD(key){return encode.encode('MyFinance Anbieter-Tresor v1|'+key)}
async function sealLogin(key,data,pass){const salt=crypto.getRandomValues(new Uint8Array(16)),iv=crypto.getRandomValues(new Uint8Array(12)),k=await vaultKey(pass,salt),cipher=await crypto.subtle.encrypt({name:'AES-GCM',iv,additionalData:vaultAAD(key)},k,encode.encode(JSON.stringify(data)));return {version:1,salt:b64(salt),iv:b64(iv),data:b64large(cipher)}}
async function openLogin(key,vault,pass){if(vault?.version!==1||typeof vault.data!=='string')throw Error('Ungültiger Tresor.');const k=await vaultKey(pass,unb64(vault.salt)),bytes=await crypto.subtle.decrypt({name:'AES-GCM',iv:unb64(vault.iv),additionalData:vaultAAD(key)},k,unb64(vault.data));const v=JSON.parse(new TextDecoder().decode(bytes));return {url:loginUrl(v.url),username:String(v.username||''),password:String(v.password||'')}}
function vaultDialog(g){if(!g)return;lockVault();if(!g.r.loginVault)return vaultEditDialog(g,false);showModal('Zugangsdaten entsperren',`<div class="callout info">${esc(g.name)} · Die Anmeldedaten sind zusätzlich verschlüsselt. Gib das für diesen Anbieter gewählte Tresor-Passwort ein.</div><form id="vaultunlock" data-key="${esc(g.key)}" class="form-grid"><label class="field span2"><span>Tresor-Passwort</span><input name="pass" type="password" autocomplete="off" required maxlength="512"></label><div class="span2"><button class="btn primary" type="submit">Entsperren</button></div></form>`)}
function vaultEditDialog(g,replaceExisting=false){if(!g)return;if(g.r.loginVault&&vaultUnlocked!==g.key)return vaultDialog(g);showModal(replaceExisting?'Zugangsdaten ersetzen':'Anbieterseite & Zugangsdaten hinterlegen',`<p class="notice">${esc(g.name)} · Nur normale Anbieter- und Händlerzugänge. Keine Bank-PIN, TAN, Wiederherstellungscodes oder Bank-Zugangsdaten speichern.</p><form id="vaultsave" data-key="${esc(g.key)}" class="form-grid"><label class="field span2"><span>Offizielle Loginseite (HTTPS)</span><input name="url" type="url" required maxlength="2048" placeholder="https://…" value="${esc(/^https:\/\//.test(g.r.website||'')?g.r.website:'')}"></label><label class="field span2"><span>Benutzername / Anmelde-E-Mail</span><input name="username" autocomplete="off" maxlength="500"></label><label class="field span2"><span>Anbieter-Passwort (optional)</span><input name="password" type="password" autocomplete="off" maxlength="1000"></label><div class="callout info span2">Wähle ein separates, starkes Tresor-Passwort (mindestens 12 Zeichen). Ohne dieses kann MyFinance die Zugangsdaten nicht wiederherstellen. Verwende nicht das Anbieter-Passwort.</div><label class="field span2"><span>Tresor-Passwort</span><input name="pass" type="password" required minlength="12" maxlength="512" autocomplete="new-password"></label><label class="field span2"><span>Tresor-Passwort wiederholen</span><input name="confirm" type="password" required minlength="12" maxlength="512" autocomplete="new-password"></label><div class="span2"><button type="submit" class="btn primary">Verschlüsselt speichern</button></div></form>`);if(replaceExisting)armVaultLock(g.key)}
function vaultReveal(g,v){showModal('Entsperrte Zugangsdaten',`<p class="notice">${esc(g.name)} · Wird nach zwei Minuten oder beim Verlassen der Seite wieder gesperrt.</p><div class="form-grid"><label class="field span2"><span>Anbieterseite</span><input readonly value="${esc(v.url)}"></label><label class="field span2"><span>Benutzername</span><input readonly value="${esc(v.username)}"></label><label class="field span2"><span>Anbieter-Passwort</span><input id="revealed-password" type="password" readonly value="${esc(v.password)}" autocomplete="off"></label><div class="span2 row">${btn('Passwort anzeigen/verbergen','vaulttoggle','small')}${btn('Zugangsdaten ersetzen','vaultedit','small',keyAttr(g))}${btn('Tresor löschen','vaultdeleteprompt','small danger',keyAttr(g))}</div><div class="span2"><a class="btn primary" href="${esc(v.url)}" target="_blank" rel="noopener noreferrer" referrerpolicy="no-referrer">Offizielle Anbieterseite öffnen</a></div></div>`,btn('Sperren','close','soft'));armVaultLock(g.key)}
async function vaultSubmit(f,obj){const g=getGroup(f.dataset.key);if(!g)return;const button=f.querySelector('button[type=submit]');button.disabled=true;try{if(f.id==='vaultunlock'){const v=await openLogin(g.key,g.r.loginVault,obj.pass);if(!f.isConnected)return;vaultReveal(g,v);return}if(g.r.loginVault&&vaultUnlocked!==g.key)throw Error('Bitte zuerst entsperren.');if(obj.pass.length<12||obj.pass!==obj.confirm||obj.password&&obj.pass===obj.password)throw Error('Bitte ein ausreichend starkes, separates Tresor-Passwort wählen und bestätigen.');const vault=await sealLogin(g.key,{url:loginUrl(obj.url),username:obj.username,password:obj.password},obj.pass);if(!f.isConnected)return;st.records[g.key]={...st.records[g.key],loginVault:vault,updatedAt:Date.now()};closeModal();render();const saved=await saveLocalSnapshot();toast(saved&&!archiveInfo.error?'Zugangsdaten verschlüsselt gespeichert.':'Archivspeicherung bitte prüfen.')}catch(err){if(f.isConnected)toast(f.id==='vaultunlock'?'Entsperren fehlgeschlagen. Prüfe dein Tresor-Passwort.':err.message||'Speichern fehlgeschlagen.')}finally{if(f.isConnected)button.disabled=false}}
function backupDialog(open=false){showModal(open?'Sicherung wiederherstellen':'Sicherung verschlüsseln',`<p class="notice">${open?'Gib das Passwort deiner MyFinance-Sicherung ein. Die gesicherten Buchungen werden ergänzt; vorhandene Buchungen bleiben erhalten.':'Wähle ein starkes Passwort (mindestens 12 Zeichen). Die Datei wird mit AES-GCM verschlüsselt. Bewahre das Passwort getrennt auf.'}</p><form id="backupform" data-open="${open?'yes':'no'}"><div class="form-grid"><label class="field span2"><span>Passwort</span><input type="password" name="pass" ${open?'':'minlength="12"'} required autocomplete="${open?'current-password':'new-password'}"></label>${open?'':'<label class="field span2"><span>Passwort wiederholen</span><input type="password" name="confirm" minlength="12" required autocomplete="new-password"></label>'}<div class="span2"><button class="btn primary" type="submit">${open?'Sicherung öffnen':'Verschlüsselt herunterladen'}</button></div></div></form>`)}
async function backupSubmit(form){let f=new FormData(form),pass=f.get('pass'),open=form.dataset.open==='yes';if(!open&&pass!==f.get('confirm'))return toast('Passwörter stimmen nicht überein.');try{if(open){let p=pendingBackup;if(!p||p.version!==1||typeof p.data!=='string')throw new Error('Ungültiges Sicherungsformat');let key=await keyFor(pass,unb64(p.salt)),bytes=await crypto.subtle.decrypt({name:'AES-GCM',iv:unb64(p.iv)},key,unb64(p.data)),d=JSON.parse(new TextDecoder().decode(bytes)),custom=normalizeCustomCategories(d.customCategories);if(!Array.isArray(d.tx)||d.tx.length>100000||d.tx.some(t=>!t||!parseDate(t.date)||typeof t.name!=='string'||!Number.isFinite(t.amount)||typeof t.id!=='string'||typeof t.purpose!=='string'||!allCategories(custom).includes(t.category))||!d.records||typeof d.records!=='object')throw new Error('Unvollständige Sicherung');if(d.demo===true){closeModal();return toast('Diese Sicherung enthält nur Beispieldaten und wird nicht übernommen.')}st={...st,...mergeArchiveData(validateSnapshot(archiveSnapshot()),{...d,customCategories:custom,coverage:Array.isArray(d.coverage)?d.coverage:[]}),analysisCategory:'all',analysisQuery:'',demo:false,excludeTransfers:false,drillLabel:'',page:'home',q:'',cat:'all',kind:'all',contractQ:'',contractStatus:'all',txLimit:60};st.year=st.year==='all'||years().includes(st.year)?st.year:years()[0]||'all';if(!Array.isArray(st.coverage))st.coverage=[];reconcileTransfers();if(st.range&&!validateRange(st.range.from,st.range.to))st.range=null;pendingBackup=null;await saveLocalSnapshot();render();toast('Sicherung erfolgreich geöffnet.')}else{let salt=crypto.getRandomValues(new Uint8Array(16)),iv=crypto.getRandomValues(new Uint8Array(12)),key=await keyFor(pass,salt),data=await crypto.subtle.encrypt({name:'AES-GCM',iv},key,encode.encode(JSON.stringify(st)));download('MyFinance-Sicherung.myfinance',JSON.stringify({version:1,salt:b64(salt),iv:b64(iv),data:b64large(data)}),'application/json');toast('Verschlüsselte Sicherung erstellt.')}closeModal()}catch(e){toast('Sicherung konnte nicht verarbeitet werden. Prüfe Passwort und Dateiformat.')}}
function publicSearch(query){window.open('https://www.google.com/search?q='+encodeURIComponent(query),'_blank','noopener,noreferrer')}
function navigate(page){st.page=page;st.txLimit=60;closeModal();render();window.scrollTo({top:0,behavior:'instant'});if(page==='bank'||page==='finance')refreshBankStatus()}
function reset(){st.categoryRules=[];st.dashboardLayout=normalizeDashboardLayout(null);st.reportLayout=normalizeReportLayout(null);st.tx=[];st.records={};st.customCategories=[];st.subCategories=[];st.analysisSub='all';st.analysisCategory='all';st.analysisQuery='';st.coverage=[];st.range=null;st.lastGoodRange=null;bank.syncLog=[];bank.failed=0;bank.failedIds=[];bank.lastSync='';bank.lastSyncAt=0;bank.lastRange=null;void clearLocalSnapshot().then(()=>render());contractChoices={};try{localStorage.removeItem('myfinance-contract-decisions-v1')}catch{};st.demo=false;st.year='all';st.period='all';st.importName='Kein Import';st.q='';st.contractQ='';st.cat='all';st.subFilter='all';st.kind='all';st.contractStatus='all';st.sourceFilter='all';st.budget='';st.person='';st.mail='device';st.excludeTransfers=false;st.drillLabel='';navigate('home')}
$('#csv').addEventListener('change',e=>{let f=e.target.files[0];if(f)loadCSV(f);e.target.value=''});$('#backup').addEventListener('change',async e=>{try{let f=e.target.files[0];if(!f)return;if(f.size>100*1024*1024)throw Error();pendingBackup=JSON.parse(await f.text());backupDialog(true)}catch{toast('Keine gültige Sicherungsdatei.')}finally{e.target.value=''}});
document.addEventListener('click',async e=>{let t=e.target.closest('[data-action]');if(!t)return;let a=t.dataset.action,g=t.dataset.key?getGroup(t.dataset.key):null;switch(a){case'feedback-open':feedbackDialog();break;case'feedback-list':await feedbackList();break;case'feedback-detail':await feedbackDetail(t.dataset.report);break;case'feedback-remove':if(feedbackDraft)feedbackDraft.attachmentRevision++;setFeedbackScreenshot(null);if($('#feedbackfile'))$('#feedbackfile').value='';break;case'feedback-resolve':try{await bankApi('feedback-resolve',{id:t.dataset.report});await feedbackDetail(t.dataset.report);toast('Als erledigt markiert.')}catch(err){toast(err.message)}break;case'app-check-update':await checkForUpdate(true);break;case'app-update':await updateApplication();break;case'category-audit':await runCategoryAudit();break;case'category-audit-more':categoryAuditLimit+=60;categoryAuditDialog();break;case'dashboard-collapse-all':collapseDashboard();break;case'dashboard-layout':dashboardLayoutDialog();break;case'report-add':if(activeReports().length<6)reportEditDialog();break;case'report-edit':reportEditDialog(t.dataset.report);break;case'report-preset':reportEditDialog(t.dataset.report,t.dataset.preset);break;case'report-remove':await saveReports(activeReports().filter(v=>v.id!==t.dataset.report));break;case'report-drill':reportDrill(t.dataset.report,t.dataset.bucket,Number(t.dataset.series));break;case'explorer-preset':explorerPreset(t.dataset.preset);break;case'explorer-drill':explorerDrill(t.dataset.bucket,Number(t.dataset.series));break;case'obligation-drill':obligationDrill(t.dataset.category,t.dataset.importance);break;case'dashboard-show-all':case'dashboard-hide-all':case'dashboard-hide-contracts':dashboardPreset(a);break;case'daily-details':dailyDetails();break;case'deadlines':deadlineDialog(t.dataset.missing==='yes');break;case'deadlinecalendar':deadlineCalendar(g);break;case'vault':vaultDialog(g);break;case'vaulttoggle':{if(vaultUnlocked){const input=$('#revealed-password');if(input)input.type=input.type==='password'?'text':'password'}break}case'vaultedit':if(g&&vaultUnlocked===g.key)vaultEditDialog(g,true);break;case'vaultdeleteprompt':if(g&&vaultUnlocked===g.key){showModal('Zugangsdaten löschen?',`<p>Die gespeicherten Zugangsdaten für ${esc(g.name)} werden entfernt. Vertragsdaten bleiben erhalten.</p>`,btn('Abbrechen','close')+btn('Tresor löschen','vaultdelete','danger',keyAttr(g)));armVaultLock(g.key)}break;case'vaultdelete':if(g&&vaultUnlocked===g.key){st.records[g.key]={...st.records[g.key],loginVault:null,updatedAt:Date.now()};closeModal();render();await saveLocalSnapshot();toast(archiveInfo.error?'Archiv bitte prüfen.':'Zugangsdaten gelöscht.')}break;case'rangechoose':await globalRefresh(true,true);break;case'localrange':localRangeDialog();break;case'monthprev':case'monthnext':selectCalendarMonth(moveMonth(monthAnchor(),a==='monthprev'?-1:1));break;case'analysisreset':st.analysisCategory='all';st.analysisSub='all';st.analysisQuery='';render();break;case'analysisdrill':st.txAmountMin='';st.txAmountMax='';st.q=st.analysisQuery;st.cat=st.analysisCategory;st.subFilter=st.analysisSub;st.kind='all';st.excludeTransfers=true;st.drillLabel='Gezielte Auswertung – passende Buchungen';navigate('transactions');break;case'rangepreset':{let f=$('#banksyncform'),r=defaultRange(Number(t.dataset.days));if(f){f.elements.from.value=r.from;f.elements.to.value=r.to}break}case'rangeview':{e.preventDefault();let f=$('#banksyncform');if(!f)break;try{setRange(f.elements.from.value,f.elements.to.value);closeModal();render();await saveLocalSnapshot();toast('Auswertungszeitraum gesetzt. Keine Bankanfrage gesendet.')}catch(err){toast(err.message)}break}case'commonrange':{let r=commonRange();if(r){setRange(r.from,r.to);render();await saveLocalSnapshot();toast('Gemeinsamer Zeitraum angezeigt. Keine Buchungen gelöscht.')}break;}case'lastgood':if(st.lastGoodRange){setRange(st.lastGoodRange.from,st.lastGoodRange.to);render();await saveLocalSnapshot()}break;case'nav':if(t.dataset.page==='transactions'){st.excludeTransfers=false;st.drillLabel='';st.kind='all';st.cat='all';st.subFilter='all';st.q=''}navigate(t.dataset.page);break;case'drill':case'category':st.txAmountMin='';st.txAmountMax='';st.q='';st.cat=t.dataset.category||'all';st.subFilter=validSubFilter(t.dataset.subcategory,st.cat);st.kind=a==='category'?'out':t.dataset.kind||'all';st.excludeTransfers=t.dataset.include!=='yes';if(t.dataset.year)st.year=t.dataset.year;if(t.dataset.month)st.period=t.dataset.month;if(t.dataset.source){st.sourceFilter=t.dataset.source}st.drillLabel=a==='category'?'Ausgaben · '+st.cat+(st.subFilter!=='all'?' / '+(JSON.parse(st.subFilter)[1]||'Ohne Unterkategorie'):''):st.kind==='in'?'Aufschlüsselung der Einnahmen':st.kind==='out'?'Aufschlüsselung der Ausgaben':'Aufschlüsselung der Kontobewegungen';navigate('transactions');break;case'planrows':$('#planrows')?.scrollIntoView({behavior:'smooth',block:'start'});break;case'drillreset':st.txSort='date-desc';st.txAmountMin='';st.txAmountMax='';st.excludeTransfers=false;st.drillLabel='';st.q='';st.cat='all';st.subFilter='all';st.kind='all';st.sourceFilter='all';st.period='all';st.txLimit=60;render();break;case'contractfilter':st.contractStatus=t.dataset.filter;st.contractQ='';navigate('contracts');break;case'import':importDialog();break;case'choosecsv':st.importSource=clean($('#importSource')?.value)||'CSV';$('#csv').click();break;case'acceptimport':acceptImport(t.dataset.mode);break;case'sample':download('MyFinance-CSV-Vorlage.csv',csvFor([]),'text/csv;charset=utf-8');break;case'exportcsv':download('MyFinance-Umsaetze.csv',csvFor(filteredTx()),'text/csv;charset=utf-8');break;case'bank':navigate('bank');break;case'close':closeModal();break;case'more':st.txLimit+=60;render();break;case'newcategory':{let f=$('#txform');if(f){f.elements.category.value=NEW_CATEGORY;updateCategoryEditor(f,true)}break;}case'txedit':{let tx=st.tx.find(x=>x.id===t.dataset.id);if(tx)txDialog(tx);break}case'notcontract':case'yescontract':if(g){await rememberContract(g.key,a==='notcontract'?'no':'yes');closeModal();render();void saveLocalSnapshot();toast(a==='notcontract'?'Kein Vertrag. Ausgaben bleiben in allen Berechnungen.':'Als Vertrag bestätigt.')}break;case'contract':contractDialog(g);break;case'email':emailDialog(g);break;case'offer':offerDialog(g);break;case'contactsearch':if(g)publicSearch(g.name+' Kundenservice Kontakt offizielle Website');break;case'offersearch':if(g)publicSearch(g.name+' '+(g.r.product||g.cat)+' Tarif günstiger Angebot Preis Vergleich');break;case'blz':window.open('https://www.bundesbank.de/de/startseite/suche/bankleitzahlen-suche','_blank','noopener,noreferrer');break;case'markasked':if(g){st.records[g.key]={...g.r,checked:!g.r.checked};closeModal();render();void saveLocalSnapshot();toast('Anfragestatus gespeichert.')}break;case'copyemail':{let f=$('#emailform');try{await navigator.clipboard.writeText(f.elements.subject.value+'\n\n'+f.elements.body.value);toast('Entwurf kopiert.')}catch{toast('Kopieren nicht verfügbar. Markiere den Entwurf manuell.')}break}case'backupsave':backupDialog();break;case'backupopen':$('#backup').click();break;case'archivesave':{if(archiveInfo.loading||bank.running)break;await saveArchiveSnapshot();render();toast(archiveInfo.error||archiveStatusText());break}case'clear':showModal('Alle Daten dauerhaft entfernen?',`<p>Alle Buchungen, Vertragsdaten, Kontakte und Einstellungen werden aus deinem privaten Archiv und diesem Browser entfernt. Gespeicherte Sicherungsdateien bleiben erhalten. Dies ist nicht rückgängig zu machen.</p>`,btn('Abbrechen','close')+btn('Daten entfernen','confirmclear','danger'));break;case'confirmclear':try{t.disabled=true;await clearArchive()}catch(err){t.disabled=false;toast(err.message)}break;}});
document.addEventListener('submit',async e=>{let f=e.target;e.preventDefault();let fd=new FormData(f),obj=Object.fromEntries(fd.entries());if(f.id==='feedbackform'){await submitFeedback(f,obj);return}if(f.id==='reportform'){const views=activeReports(),id=f.dataset.id,series=Array.from({length:3},(_,i)=>({metric:obj['metric'+i],category:obj['category'+i],sub:validSubFilter(obj['sub'+i],obj['category'+i]),source:obj['source'+i]})).filter(s=>s.metric!=='none');const view={id,title:clean(obj.title),group:obj.group,type:obj.type,series};if(!view.title||!series.length)return toast('Bitte Name und Kennzahl auswählen.');if(!views.some(v=>v.id===id)&&views.length>=6)return toast('Maximal sechs Auswertungen.');await saveReports(views.some(v=>v.id===id)?views.map(v=>v.id===id?view:v):[...views,view]);return}if(f.id==='dashboardlayoutform'){st.dashboardLayout=dashboardLayoutFromVisible(fd.getAll('dashboardSection'));closeModal();render();const saved=await saveLocalSnapshot();toast(saved&&!archiveInfo.error?'Übersicht gespeichert.':saved?'Übersicht lokal gespeichert. Archiv bitte prüfen.':'Übersicht geändert. Speicherung nicht bestätigt.');return}if(f.id==='vaultsave'||f.id==='vaultunlock'){await vaultSubmit(f,obj);return}if(f.id==='localrangeform'){if(!validateRange(obj.from,obj.to))return toast('Bitte einen gültigen Zeitraum bis heute wählen (max. 12 Monate).');closeModal();applyLocalRange(obj.from,obj.to);return}if(f.id==='analysisform'){st.analysisCategory=allCategories().includes(obj.analysisCategory)&&obj.analysisCategory!=='Umbuchung'?obj.analysisCategory:'all';st.analysisSub=validSubFilter(obj.analysisSub,st.analysisCategory);st.analysisQuery=clean(obj.analysisQuery).slice(0,160);render();return}if(f.id==='budgetform'){st.budget=$('#budget').value;void saveLocalSnapshot();render();return}if(f.id==='profileform'){st.person=clean(obj.person);st.mail=obj.mail;void saveLocalSnapshot();toast('Einstellungen gespeichert.');return}if(f.id==='categoryform'){try{createCategory(obj.categoryName,obj.categoryKind);await saveLocalSnapshot();render();toast('Eigene Kategorie erstellt.')}catch(err){toast(err.message)}return}if(f.id==='txform'){let t=st.tx.find(x=>x.id===f.dataset.id);if(!t)return;try{if(obj.subcategory&&!validCategoryName(obj.subcategory))throw Error('Bitte eine gültige Unterkategorie eingeben.');if(obj.contractChoice==='yes')contractTerms(obj);if(obj.category===NEW_CATEGORY)obj.category=createCategory(obj.categoryName,obj.categoryKind);else if(!allCategories().includes(obj.category))throw Error('Bitte eine gültige Kategorie wählen.');obj.subcategory=rememberSubcategory(obj.category,obj.subcategory)}catch(err){toast(err.message);return}let originalRuleKey=categoryRuleKey(t);let partner=st.tx.find(x=>x.id===t.transferPartner);if(t.category==='Umbuchung'&&obj.category!=='Umbuchung'&&partner){partner.category=partner.baseCategory||categorize(partner.name,partner.purpose,partner.amount);partner.subcategory='';partner.manualCategory=true;partner.categoryChangedAt=Date.now();delete partner.transferPartner;delete partner.transferReason;}t.category=obj.category;t.subcategory=obj.subcategory;t.manualCategory=true;t.categoryChangedAt=Date.now();t.categoryOrigin='manual';delete t.categoryReason;t.baseCategory=obj.category;delete t.transferPartner;delete t.transferReason;delete t.categoryRuleKey;if(obj.same&&originalRuleKey&&obj.category!=='Umbuchung')rememberCategoryRule(t,obj.category,obj.subcategory);try{await applyBookingContract(t,obj)}catch(err){toast(err.message);return}reconcileTransfers();refreshAutomaticCategories();closeModal();render();await saveLocalSnapshot();toast(archiveInfo.error?'Buchung geändert · Archiv bitte prüfen.':'Buchung und Vertragszuordnung gespeichert.');return}if(f.id==='contractform'){let g=getGroup(f.dataset.key);if(!g)return;let terms;try{terms=contractTerms(obj)}catch(err){return toast(err.message)}await rememberContract(g.key,obj.contract);st.records[g.key]={...g.r,...obj,...terms,verified:!!obj.verified,ended:!!obj.ended,updatedAt:Date.now()};closeModal();render();void saveLocalSnapshot();toast('Vertragsdaten gespeichert.');return}if(f.id==='offerform'){let g=getGroup(f.dataset.key);if(!g)return;if(obj.offerVerified&&(!obj.offerUrl||obj.offerPrice===''))return toast('Bitte Preis und Angebotsquelle hinterlegen.');st.records[g.key]={...g.r,...obj,offerVerified:!!obj.offerVerified};closeModal();render();void saveLocalSnapshot();toast('Angebot und möglicher Preisvorteil gespeichert.');return}if(f.id==='emailform'){if(!f.checkValidity())return;let to=clean(obj.to),subject=clean(obj.subject),body=obj.body;if(!/^[^\s@,;]+@[^\s@,;]+\.[^\s@,;]+$/.test(to))return toast('Bitte genau eine gültige Empfängeradresse eingeben.');if(st.mail==='gmail')window.open('https://mail.google.com/mail/?view=cm&fs=1&to='+encodeURIComponent(to)+'&su='+encodeURIComponent(subject)+'&body='+encodeURIComponent(body),'_blank','noopener,noreferrer');else window.location.href='mailto:'+encodeURIComponent(to)+'?subject='+encodeURIComponent(subject)+'&body='+encodeURIComponent(body);toast('Entwurf an das ausgewählte E-Mail-Programm übergeben. Versand dort bestätigen.');return}if(f.id==='backupform')await backupSubmit(f)});
document.addEventListener('paste',e=>{if(!$('#feedbackform'))return;const image=[...(e.clipboardData?.items||[])].find(x=>x.kind==='file'&&x.type.startsWith('image/'));if(image){e.preventDefault();void loadFeedbackScreenshot(image.getAsFile())}});
document.addEventListener('visibilitychange',()=>{if(document.hidden&&(vaultUnlocked||$('#vaultunlock')||$('#vaultsave')))closeModal()});window.addEventListener('pagehide',()=>{if(vaultUnlocked||$('#vaultunlock')||$('#vaultsave'))closeModal()});document.addEventListener('change',e=>{let id=e.target.id;if(e.target.matches?.('[data-explorer-field]')){explorerChange(e.target);return}if(e.target.matches?.('[data-report-category]')){const i=e.target.dataset.reportCategory;e.target.form.elements['sub'+i].innerHTML=subFilterOptions(e.target.value,'all');return}if(id==='feedbackfile'){void loadFeedbackScreenshot(e.target.files?.[0]);return}if(id==='txSort'){st.txSort=txSortOptions.some(([v])=>v===e.target.value)?e.target.value:'date-desc';st.txLimit=60;render();return}if(id==='txAmountMin'||id==='txAmountMax'){if(!e.target.validity.valid)return;st[id]=e.target.value;st.txLimit=60;render();return}if(['contractform','txform'].includes(e.target.form?.id))updateDeadlinePreview(e.target.form);if(e.target.form?.id==='txform'&&e.target.name==='contractChoice'){updateBookingContractEditor(e.target.form);updateDeadlinePreview(e.target.form);return}if(e.target.form?.id==='txform'&&e.target.name==='categoryKind'){updateBookingContractEditor(e.target.form);return}if(id==='analysisCategory'){let target=e.target.form.elements.analysisSub;target.innerHTML=subFilterOptions(e.target.value,'all');return}if(id==='subcategoryFilter'){st.subFilter=e.target.value;st.txLimit=60;render();return}if(id==='calendarmonth'){if(e.target.value==='custom')localRangeDialog();else selectCalendarMonth(e.target.value)}else if(id==='txcategory'){updateCategoryEditor(e.target.form,e.target.value===NEW_CATEGORY);updateSubcategoryEditor(e.target.form,true)}else if(id==='sourceFilter'){st.sourceFilter=e.target.value;st.txLimit=60;render()}else if(['year','period'].includes(id)){st[id]=e.target.value;if(id==='year')st.period='all';render()}else if(['category','kind','contractStatus'].includes(id)){st[id==='category'?'cat':id]=e.target.value;if(id==='category')st.subFilter='all';st.txLimit=60;render()}});document.addEventListener('input',e=>{if(['q','contractQ'].includes(e.target.id)){let id=e.target.id,pos=e.target.selectionStart;st[id]=e.target.value;st.txLimit=60;render();let el=$('#'+id);el.focus();el.setSelectionRange(pos,pos)}});document.addEventListener('keydown',e=>{if(e.key==='Escape'&&modalState)closeModal()});$('#modal').addEventListener('click',e=>{if(e.target===$('#modal'))closeModal()});
// Bank account management. API credentials are uploaded directly over same-origin HTTPS;
// only the server stores encrypted credentials and consent sessions.
let bank={balances:{},balanceBusy:false,balanceGeneration:0,balancesFetchedAt:0,shortened:0,status:null,error:'',busy:false,banks:[],country:'DE',psuType:'personal',query:'',notice:'',syncLog:[],running:false,lastSync:'',lastSyncAt:0,failed:0,failedIds:[],syncMessage:'',cooldowns:{},lastRange:null};
function normalizeAccountPolicies(value){
 const result={};for(const [id,p] of Object.entries(value||{})){if(!/^[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$/i.test(id)||!p||!['excluded','purged'].includes(p.mode))continue;result[id]={mode:p.mode,stable:typeof p.stable==='string'?p.stable:'',sources:(Array.isArray(p.sources)?p.sources:[]).filter(s=>typeof s==='string')};}return result;
}
function isAccountIncluded(a){return !!a&&(!a.mode||a.mode==='active')&&!st.accountPolicies?.[a.id]}
function includedBankAccounts(accounts){return (accounts||[]).filter(isAccountIncluded)}
function applyLocalAccountPolicies(state,policy=state.accountPolicies){
 const accountPolicies=normalizeAccountPolicies(policy),tx=state.tx.filter(t=>!accountPolicies[t.accountId]),activeSources=new Set(tx.map(t=>t.source)),hiddenSources=new Set(Object.values(accountPolicies).flatMap(p=>p.sources));
 return {...state,accountPolicies,tx,coverage:(state.coverage||[]).filter(c=>!hiddenSources.has(c.source)||activeSources.has(c.source))};
}
function txSource(t){return clean(t.source)||'CSV-Import'}
function sourceSelect(){let names=[...new Set([...st.tx.map(txSource),...(st.coverage||[]).map(r=>r.source)])].sort();return `<select class="select" id="sourceFilter" aria-label="Konto filtern"><option value="all">Alle Konten</option>${names.map(n=>`<option value="${esc(n)}" ${st.sourceFilter===n?'selected':''}>${esc(n)}</option>`).join('')}</select>`}
const bankHome='https://enablebanking.com/sign-in/';
const redirectUrl=location.origin+'/api/bank/callback';
async function bankApi(path,data,signal){let r=await fetch('/api/bank/'+path,{signal,method:data===undefined?'GET':'POST',credentials:'same-origin',cache:'no-store',...(data===undefined?{}:{headers:{'Content-Type':'application/json'},body:JSON.stringify(data)})});let b;try{b=await r.json()}catch{throw Error('Bankdienst ist noch nicht erreichbar oder deine Anmeldung ist abgelaufen.')}if(!r.ok||b.error){let e=Error(b.error||'Bankdienst meldet einen Fehler.');e.status=r.status;e.code=b.code||'';e.retryAfter=Number(b.retryAfter)||0;throw e;}return b}
function balanceMoney(amount,currency){try{return new Intl.NumberFormat('de-DE',{style:'currency',currency}).format(amount)}catch{return '–'}}
function balanceLastGood(a,r){const v=r?.status==='ok'?r:r?.lastGood;return v&&v.currency===a.currency&&Number.isFinite(v.amount)?v:null}
function balanceUsable(a,r){return !a.expired&&!['excluded','expired','consent_required'].includes(r?.status)&&balanceLastGood(a,r)}
function mergeBalanceRecord(a,prior,next){if(!next)return prior||{};if(next.status==='ok'&&balanceLastGood(a,next))return next;const old=balanceLastGood(a,prior),fresh=balanceLastGood(a,next),lastGood=old&&(!fresh||(old.fetchedAt||0)>(fresh.fetchedAt||0))?old:fresh;return {...next,lastGood};}
function balanceSummary(accounts,records){
 const totals={};let count=0,stale=0;const seen=new Set();
 for(const a of financeCashAccounts(includedBankAccounts(accounts))){if(seen.has(a.id))continue;seen.add(a.id);const r=records[a.id],v=balanceUsable(a,r);if(!v)continue;totals[v.currency]=round((totals[v.currency]||0)+v.amount);count++;if(r.status!=='ok')stale++}
 return {totals,count,stale,total:seen.size,complete:seen.size>0&&count===seen.size};
}
function balanceTime(at){return at?new Date(at).toLocaleString('de-DE',{timeZone:'Europe/Berlin'}):'unbekannt'}
function availableBalanceCard(){
 const accounts=financeCashAccounts(includedBankAccounts(bank.status?.accounts)),records=bank.balances,sum=balanceSummary(accounts,records),values=Object.entries(sum.totals).sort(([a],[b])=>a==='EUR'?-1:b==='EUR'?1:a.localeCompare(b)),amount=values.length?values.map(([c,v])=>balanceMoney(v,c)).join(' · '):'–';
 const rateLimited=accounts.filter(a=>records[a.id]?.status==='rate_limited'),retryAt=Math.min(...rateLimited.map(a=>records[a.id]?.retryAt).filter(t=>t>Date.now())),needsConsent=accounts.some(a=>a.expired||(!a.balanceAccess&&records[a.id]?.status!=='ok')||records[a.id]?.status==='consent_required');
 const title=sum.stale?(sum.complete?'Zuletzt verfügbares Guthaben':'Zuletzt verfügbares Guthaben (Teilsumme)'):sum.count&&!sum.complete?'Verfügbares Guthaben (Teilsumme)':'Gesamtes verfügbares Guthaben';
 const brief=!bank.status?(bank.error?'Kontostatus nicht verfügbar':'Kontostände werden geladen…'):!accounts.length?'Keine einbezogenen Konten':bank.balanceBusy?'Kontostände werden aktualisiert…':sum.stale?`${sum.count} von ${sum.total} Konten · ${sum.stale} letzter bekannter Stand`:sum.complete?sum.total+' Konten erfasst':`${sum.count} von ${sum.total} Konten · ${rateLimited.length?'Bank-Abruflimit erreicht':'unvollständig'}`;
 const reasons={expired:'Freigabe abgelaufen',consent_required:'Kontostand erneut freigeben',unavailable:'Kein verfügbarer Kontostand gemeldet',error:'Abruf fehlgeschlagen',connection_error:'Bankverbindung prüfen',headers_required:'Bank benötigt weitere Abrufinformationen',rate_limited:'Bank-Abruflimit erreicht',cached:'Letzter Bankstand'};
 return `<details class="card dashboard-fold dashboard-balance" data-dashboard-fold="availableBalance"${dashboardOpen.has('availableBalance')?' open':''}><summary><span class="dashboard-balance-main"><span class="dashboard-balance-label">${esc(title)}</span><strong class="balance-total ${values.length===1&&values[0][1]<0?'negative':''}">${esc(amount)}</strong><span class="dashboard-balance-status ${bank.status&&accounts.length&&(!sum.complete||sum.stale)?'dashboard-warning':''}">${esc(brief)}</span></span>${dashboardChevron()}</summary><div class="dashboard-fold-body"><div class="dashboard-balance-tools"><span class="sub">Einbezogene Geldkonten ohne Kreditrahmen und Depot · unabhängig vom Auswertungszeitraum</span>${btn(bank.balanceBusy?'Wird geladen…':'Guthaben aktualisieren','balance-refresh','small soft',bank.balanceBusy?'disabled':'','refresh')}</div>${rateLimited.length?`<p class="notice">Die Bank begrenzt weitere Abrufe. Letzter bestätigter Stand bleibt erhalten.${Number.isFinite(retryAt)?' Frühester erneuter Abruf: '+esc(balanceTime(retryAt))+'.':''}</p>`:''}${accounts.length?`<div class="stat-list balance-accounts">${accounts.map(a=>{const r=records[a.id],v=balanceLastGood(a,r),current=!a.expired&&r?.status==='ok'&&v;let info=current?(v.referenceDate?'Stand laut Bank: '+datefmt(v.referenceDate):'Verfügbar')+' · '+balanceTime(v.fetchedAt):v?'Letzter Stand: '+balanceTime(v.fetchedAt)+(r?.status&&r.status!=='cached'?' · '+(reasons[r.status]||'Nicht aktuell'):''):reasons[r?.status]||(!a.balanceAccess?'Kontostand erneut freigeben':'Noch nicht abgerufen');return `<div><span>${esc(a.bank)} · ${esc(a.name)} ${esc(a.mask||'')}<small class="sub">${esc(info)}</small></span><b class="${v&&!current?'balance-stale':''}">${v?esc(balanceMoney(v.amount,v.currency)):'–'}</b></div>`}).join('')}</div>`:''}${sum.stale?'<p class="sub">Ältere Bankstände sind gekennzeichnet und können vom aktuellen Guthaben abweichen. Die Summe kann Werte von unterschiedlichen Zeitpunkten enthalten.</p>':''}${needsConsent?`<p class="notice">Bestehende Bankfreigaben ohne Kontostand: Konto erneut verbinden und den Zugriff auf Kontostände bestätigen. Die bisherigen Umsätze bleiben erhalten.</p>${btn('Bankfreigaben ergänzen','bankpick','small soft')}`:''}</div></details>`;
}
function mergeRemoteBalances(){const accounts=includedBankAccounts(bank.status?.accounts),records={};for(const a of accounts){const next=bank.status?.balances?.[a.id],prior=bank.balances[a.id];records[a.id]=next&&prior?.status==='ok'&&balanceLastGood(a,prior)?.fetchedAt>=(next.lastGood?.fetchedAt||0)&&next.status==='cached'?prior:mergeBalanceRecord(a,prior,next)}bank.balances=records;}
async function refreshBalances(force=false){
 if(!bank.status||document.hidden)return;const accounts=includedBankAccounts(bank.status.accounts),signature=accounts.map(a=>[a.id,a.connectionId,a.expired,a.balanceAccess].join(':')).sort().join('|');
 if(bank.balanceBusy&&signature===bank.balanceSignature)return;if(!force&&signature===bank.balanceSignature&&Date.now()-bank.balancesFetchedAt<5*60000)return;
 const generation=++bank.balanceGeneration;bank.balanceSignature=signature;bank.balanceBusy=true;const records={};for(const a of accounts)records[a.id]=bank.balances[a.id]||{};bank.balances=records;render();
 const groups=new Map();for(const a of accounts){const k=a.bank||a.connectionId;if(!groups.has(k))groups.set(k,[]);groups.get(k).push(a)}let pos=0;const queues=[...groups.values()];
 const work=async()=>{while(pos<queues.length){const group=queues[pos++];let cooldown=Math.max(0,...group.map(a=>records[a.id]?.retryAt||0));for(const a of group){if(generation!==bank.balanceGeneration)return;let r=records[a.id];if(a.expired){records[a.id]=mergeBalanceRecord(a,r,{status:'expired'});continue}if(!a.balanceAccess){records[a.id]=mergeBalanceRecord(a,r,{status:'consent_required'});continue}if(cooldown>Date.now()){records[a.id]=mergeBalanceRecord(a,r,{status:'rate_limited',retryAt:cooldown});continue}if(!force&&Date.now()-(balanceLastGood(a,r)?.fetchedAt||0)<60000)continue;try{const next=await bankApi('balance',{accountId:a.id,interactive:!document.hidden});records[a.id]=mergeBalanceRecord(a,r,next);if(next.status==='rate_limited')cooldown=next.retryAt||Date.now()+15*60000;}catch(e){const status=e.status===429?'rate_limited':e.status===403?'consent_required':'error';if(status==='rate_limited')cooldown=Date.now()+Math.max(Number(e.retryAfter)||0,900)*1000;records[a.id]=mergeBalanceRecord(a,r,{status,retryAt:status==='rate_limited'?cooldown:0});}}}};
 await Promise.all(Array.from({length:Math.min(2,queues.length)},work));if(generation!==bank.balanceGeneration)return;bank.balances=records;bank.balanceBusy=false;bank.balancesFetchedAt=Date.now();render();
}

async function refreshBankStatus(){if(bank.busy)return bank.status;bank.busy=true;bank.error='';try{bank.status=await bankApi('status');mergeRemoteBalances();if(bank.status.accounts?.some(a=>(a.mode||'active')!==(st.accountPolicies?.[a.id]?.mode||'active'))&&!archiveInfo.loading)await loadArchive();void refreshBalances();return bank.status}catch(e){bank.error=e.message;return null}finally{bank.busy=false;render()}}
function accountManageDialog(id){
 const acc=bank.status?.accounts?.find(a=>a.id===id);if(!acc)return;
 const info=esc(acc.bank+' · '+acc.name+' '+acc.mask),mode=st.accountPolicies?.[id]?.mode||acc.mode||'active',attrs=`data-id="${esc(id)}"`;
 if(mode==='purged')return showModal('Unterkonto entfernt',`<p><b>${info}</b></p><p class="notice">Die Umsätze dieses Unterkontos wurden aus MyFinance entfernt. Es wird nicht mehr abgerufen oder ausgewertet. Deine Bankfreigabe für die übrigen Konten bleibt bestehen.</p>`,btn('Schließen','close'));
 showModal('Unterkonto verwalten',`<p><b>${info}</b></p><p>Entscheide nur für dieses Unterkonto. Die anderen Konten derselben Bank bleiben unverändert.</p><div class="stat-list"><div><span><b>${mode==='excluded'?'Wieder einbeziehen':'Konto ausschließen'}</b><small class="sub">${mode==='excluded'?'Gesicherte Umsätze wieder anzeigen und Konto künftig abrufen.':'Keine Umsätze oder Guthaben mehr abrufen oder auswerten. Gespeicherte Umsätze bleiben ausgeblendet und können wieder aktiviert werden.'}</small></span>${btn(mode==='excluded'?'Einbeziehen':'Ausschließen',mode==='excluded'?'account-restore':'account-exclude','small primary',attrs)}</div><div><span><b>Umsätze löschen & Konto ausschließen</b><small class="sub">Bereits gespeicherte Bankumsätze dieses Kontos endgültig aus dem MyFinance-Archiv entfernen. Keine weiteren Abrufe.</small></span>${btn('Löschen','account-purge-confirm','small danger',attrs)}</div></div>`,btn('Abbrechen','close'));
}
function accountPurgeDialog(id){
 const acc=bank.status?.accounts?.find(a=>a.id===id);if(!acc)return;
 showModal('Umsätze endgültig löschen?',`<p><b>${esc(acc.bank+' · '+acc.name+' '+acc.mask)}</b></p><div class="callout">Nur die über diese Kontoverbindung importierten Umsätze werden aus dem MyFinance-Archiv entfernt. Das Konto bleibt ausgeschlossen und wird nicht automatisch neu geladen. Diese Aktion ist nicht rückgängig zu machen. Frühere separat exportierte Sicherungsdateien werden nicht geändert.</div><p>Das Bankkonto selbst, die übrigen Konten und deren Umsätze bleiben bestehen.</p>`,btn('Abbrechen','close')+btn('Umsätze endgültig löschen','account-purge','danger',`data-id="${esc(id)}"`));
}
async function updateAccountPolicy(id,mode,button){
 if(bank.running||bank.balanceBusy||cacheInfo.loading||archiveInfo.loading)throw Error('Bitte warte, bis der laufende Abruf beendet ist.');
 button.disabled=true;await archiveQueue;
 const saved=await saveArchiveSnapshot();if(!saved)throw Error('Archiv nicht verfügbar. Es wurde nichts geändert.');
 await bankApi('account-policy',{accountId:id,mode,...(mode==='purged'?{confirm:true}:{})});
 if(!await loadArchive())throw Error('Einstellung wurde gespeichert. Bitte lade MyFinance neu, um sie anzuzeigen.');
 delete bank.balances[id];bank.balanceGeneration++;bank.balanceBusy=false;bank.balanceSignature='';bank.failedIds=(bank.failedIds||[]).filter(x=>x!==id);bank.lastGoodRange=null;st.sourceFilter='all';st.lastGoodRange=null;
 await saveLocalSnapshot();closeModal();await refreshBankStatus();render();toast(mode==='active'?'Unterkonto wieder einbezogen.':mode==='purged'?'Umsätze entfernt und Unterkonto ausgeschlossen.':'Unterkonto ausgeschlossen. Umsätze sind gesichert.');
}
function bankPage(){let status=bank.status,acc=status?.accounts||[],connections=status?.connections||[],sourceNames=[...new Set(st.tx.map(txSource))];let totals=sourceNames.map(name=>{let ts=st.tx.filter(t=>txSource(t)===name&&inRange(t)&&(st.year==='all'||t.date.startsWith(st.year))&&(st.period==='all'||t.date.slice(5,7)===st.period)),periods=Math.max(monthCount(ts),1);return {name,ts,i:total(ts,1),o:total(ts,-1),periods}});let matches=transferCandidates().filter(([a,b])=>inRange(a)||inRange(b));return heading('Meine Konten','Ein gemeinsamer Überblick über Haspa, Vivid, PayPal und weitere Konten im ausgewählten Zeitraum. Kreditkarten und Kapitalanlagen findest du unter Kapital & Karten.',`<div class="row">${btn('CSV importieren','import','','','upload')}${btn('Status aktualisieren','bankrefresh','','','check')}</div>`)+archiveBanner()+`<div class="banner"><div class="row"><div class="banner-icon">${icon('shield')}</div><div><b>Nur lesender Kontozugriff über Enable Banking</b><p>Du autorisierst jedes Konto separat. PIN und TAN werden ausschließlich im vorgesehenen Bankprozess eingegeben. Die verknüpften Konten werden verschlüsselt gespeichert; abgerufene Umsätze bleiben im verschlüsselten privaten Archiv erhalten.</p></div></div></div>${bank.error?`<div class="callout">${esc(bank.error)}</div>`:''}${bank.notice?`<div class="callout info">${esc(bank.notice)}</div>`:''}<section class="card" style="margin-bottom:17px"><div class="card-header"><div><h2>Bankanbindung</h2><div class="sub">${bank.busy?'Verbindungsstatus wird geladen…':status?.configured?'API-Anwendung eingerichtet':'Einrichtung für den privaten Kontozugriff'}</div></div>${status?.configured?'<span class="pill good">API eingerichtet</span>':'<span class="pill warn">Noch nicht eingerichtet</span>'}</div>${!status?.configured?`<p class="notice">Registriere einmalig die Anwendung „MyFinance“ im Enable-Banking-Control-Panel, aktiviere sie für deine eigenen Konten und lade die zugehörige PEM-Datei direkt hier hoch.</p>${btn('Enable Banking einrichten','banksetup','primary','','bank')}`:`<div class="row">${btn(acc.length?'Weiteres Konto verbinden':'Erstes Konto jetzt verbinden','bankpick','primary','','bank')}${acc.length?btn(bank.running?'Abruf läuft…':'Alle Konten aktualisieren','globalrefresh','soft',bank.running||cacheInfo.loading||archiveInfo.loading?'disabled':'','download'):''}${acc.length?btn('Historie abrufen','banksyncall','small'):''}${!connections.length?btn('API-Einrichtung ändern','banksetup','','','edit'):''}</div>${!acc.length?'<div class="callout info" style="margin-top:12px">Die API ist eingerichtet. Eine Bankfreigabe in MyFinance fehlt noch. Klicke auf „Erstes Konto jetzt verbinden“ und bestätige den Zugriff bei deiner Bank. Die Freischaltung im Enable-Banking-Control-Panel allein reicht nicht.</div>':''}`}</section><section class="card table-card" style="margin-bottom:17px"><div class="card-header"><div><h2>Verbundene Konten</h2><div class="sub">Freigaben und einzelne Unterkonten verwalten</div></div></div>${acc.length?`<div class="table-wrap"><table><thead><tr><th>Institut / Konto</th><th>Freigabe</th><th>Umsätze im Zeitraum</th><th></th></tr></thead><tbody>${acc.map(a=>`<tr><td><div class="merchant">${avatar(a.bank)}<div><b>${esc(a.bank)}</b><small>${esc(a.name)} · ${esc(a.mask)} · ${esc(a.currency)}</small><small>${isAccountIncluded(a)?esc(archivedAccountSpan(a)):'Nicht in Auswertungen enthalten'}</small></div></div></td><td><span class="pill ${!isAccountIncluded(a)||a.expired?'warn':'good'}">${!isAccountIncluded(a)?((st.accountPolicies?.[a.id]?.mode||a.mode)==='purged'?'Dauerhaft entfernt':'Ausgeschlossen'):a.expired?'Abgelaufen':'Freigabe vorhanden'}</span><div class="small-text">Bis ${esc(a.validUntil?.slice(0,10)||'unbekannt')}</div></td><td>${isAccountIncluded(a)?`<button class="amount-link" data-action="drill" data-include="yes" data-source="${esc(a.bank+' · '+a.name+' '+a.mask)}">${num(st.tx.filter(t=>t.accountId===a.id&&inRange(t)&&(st.year==='all'||t.date.startsWith(st.year))&&(st.period==='all'||t.date.slice(5,7)===st.period)).length)} ↗</button>`:'–'}</td><td><div class="row account-actions">${isAccountIncluded(a)?(a.expired?btn('Erneut verbinden','bankpick','small soft'):btn('Aktualisieren','bankupdate','small primary',`data-id="${esc(a.id)}"`,'download')+btn('Historie','banksync','small',`data-id="${esc(a.id)}"`)):''}${btn('Verwalten','account-manage','small soft',`data-id="${esc(a.id)}" ${bank.running?'disabled':''}`)}</div></td></tr>`).join('')}</tbody></table></div>`:`<div class="empty">${icon('bank')}<div>Verbinde dein erstes Konto, um die Umsätze abzurufen.</div></div>`}${connections.length?`<h3 class="section-title">Freigaben verwalten</h3>${connections.map(c=>`<div class="row between" style="padding:8px 0;border-top:1px solid var(--line)"><span>${esc(c.bank)} · ${c.accountCount} Konten · ${c.expired?'abgelaufen':'Freigabe vorhanden'}</span>${btn('Verbindung trennen','bankdisconnect','small danger',`data-id="${esc(c.id)}"`)}</div>`).join('')}`:''}</section>${bank.syncLog.length?`<section class="card" style="margin-bottom:17px"><h2>Letzter manueller Abruf</h2><p class="sub">${esc(bank.lastSync)} · ${esc(bank.syncMessage)}</p><p class="notice">MyFinance fragt die Bank bis zum heutigen Datum ab, übernimmt aber nur endgültig gebuchte Umsätze in EUR. Wann deine Bank neue Buchungen bereitstellt, bestimmt die Bank. Vormerkungen sind noch keine endgültigen Ausgaben.</p>${bank.syncLog.map(l=>`<p class="notice">${esc(l)}</p>`).join('')}</section>`:''}<section class="card table-card" style="margin-bottom:17px"><div class="card-header"><div><h2>Kontobewegungen im Vergleich</h2><div class="sub">Buchungen im gewählten Zeitraum – interne Umbuchungen werden nicht als Konsum gezählt.</div></div></div>${totals.length?`<div class="table-wrap"><table><thead><tr><th>Konto</th><th>Buchungen</th><th>Einnahmen</th><th>Ausgaben</th><th>Saldo Bewegungen</th></tr></thead><tbody>${totals.map(t=>`<tr><td><b>${esc(t.name)}</b></td><td><button class="amount-link" data-action="drill" data-include="yes" data-source="${esc(t.name)}">${num(t.ts.length)} ↗</button></td><td class="positive"><button class="amount-link" data-action="drill" data-kind="in" data-source="${esc(t.name)}">${eur(t.i)} ↗</button></td><td><button class="amount-link" data-action="drill" data-kind="out" data-source="${esc(t.name)}">${eur(t.o)} ↗</button></td><td class="money"><button class="amount-link" data-action="drill" data-source="${esc(t.name)}">${eur(t.i-t.o)} ↗</button></td></tr>`).join('')}</tbody></table></div>`:'<div class="empty">Keine Buchungen vorhanden.</div>'}</section><section class="card table-card"><div class="card-header"><div><h2>Umbuchungen prüfen</h2><div class="sub">Gleiche gegenläufige Beträge auf unterschiedlichen Konten sind mögliche Eigenüberträge.</div></div></div>${matches.length?`<div class="callout">Bitte bestätige nur echte Überträge zwischen eigenen Konten. Bei PayPal-Direktzahlungen oder gleich hohen unabhängigen Käufen ist eine manuelle Prüfung erforderlich.</div><div class="table-wrap"><table><thead><tr><th>Abgang</th><th>Zugang</th><th>Betrag</th><th></th></tr></thead><tbody>${matches.slice(0,30).map(([a,b])=>`<tr><td><b>${esc(txSource(a))}</b><div class="small-text">${datefmt(a.date)} · ${esc(a.name)}</div></td><td><b>${esc(txSource(b))}</b><div class="small-text">${datefmt(b.date)} · ${esc(b.name)}</div></td><td class="money">${eur(b.amount)}</td><td>${btn('Als Umbuchung markieren','transferconfirm','small soft',`data-first="${esc(a.id)}" data-second="${esc(b.id)}"`)}</td></tr>`).join('')}</tbody></table></div>`:'<div class="empty">Keine eindeutigen Vorschläge für gegenläufige Buchungen.</div>'}<p class="notice">Überträge werden über bekannte eigene Gegenkonten oder eindeutige gegenläufige Buchungen mit belastbaren Merkmalen erkannt. Nur gleicher Betrag und ähnliches Datum reicht nicht aus. Prüfe Zweifelsfälle manuell. Umbuchungen werden bei Einnahmen, Ausgaben, Kategorien und Sparplan ausgeschlossen.</p></section>`}
function bankSetupDialog(){showModal('Enable Banking einrichten',`<div class="callout info">Für die private Eigennutzung brauchst du eine Production-Anwendung im eingeschränkten Modus. Bitte keine Bank-PIN oder TAN und keinen API-Key in den Chat eingeben.</div><ol style="line-height:1.75;padding-left:22px"><li>Öffne das <a href="${bankHome}" target="_blank" rel="noopener noreferrer">Enable-Banking-Control-Panel</a>.</li><li>Unter „API applications“ → „Add a new application“ wähle <b>Production</b>.</li><li>Name: <b>MyFinance</b> · Private-Key-Option: <b>Generate in the browser and export private key</b>.</li><li>Trage folgende Redirect-URL exakt ein:</li></ol><div class="row"><input class="search" readonly id="redirecturl" value="${redirectUrl}" aria-label="Redirect-URL">${btn('Kopieren','bankcopy','small')}</div><ol start="5" style="line-height:1.75;padding-left:22px"><li>Registriere die App und speichere die heruntergeladene <b>.pem-Datei</b> sicher.</li><li>Wähle „Activate by linking accounts“ und verknüpfe zunächst deine eigenen Haspa-, Vivid- oder PayPal-Konten, sofern sie dort angeboten werden.</li><li>Trage hier die Application-ID ein und wähle die PEM-Datei. Der Schlüssel wird serverseitig verschlüsselt gespeichert und nicht wieder angezeigt.</li></ol><form id="banksetupform"><div class="form-grid"><label class="field span2"><span>Application-ID</span><input name="appId" id="bankappid" placeholder="xxxxxxxx-xxxx-xxxx-xxxx-xxxxxxxxxxxx" value="${esc(bank.status?.appId||'')}" required pattern="[0-9a-fA-F-]{36}"></label><label class="field span2"><span>PEM-Datei aus Enable Banking</span><input id="bankpem" type="file" name="pemfile" accept=".pem,.key,application/x-pem-file,application/octet-stream" required></label><div class="span2"><button class="btn primary" type="submit">API-Zugang prüfen und speichern</button></div></div></form><p class="notice">Sende die PEM-Datei nicht per E-Mail oder Chat. Die App überträgt sie ausschließlich an den privaten MyFinance-Server. Du kannst die Bankfreigaben später trennen.</p>`)}
function showRedirectCheck(el){
 if(!el)return;
 el.hidden=false;el.className='callout bank-start-status';
 el.innerHTML=`<b>Neue Redirect-URL fehlt bei Enable Banking.</b><p>Ergänze die folgende Adresse bei der bestehenden MyFinance-Anwendung unter „Allowed redirect URLs“. Die bisher verbundenen Konten und der API-Schlüssel bleiben erhalten.</p><div class="row"><input class="search" readonly id="redirecturl" value="${esc(redirectUrl)}" aria-label="Neue Redirect-URL">${btn('Kopieren','bankcopy','small')}</div><div class="row" style="margin-top:8px"><a class="btn small soft" href="${bankHome}" target="_blank" rel="noopener noreferrer">Enable Banking öffnen</a>${btn('Erneut prüfen','bankcheckredirect','small primary')}</div>`;
}
async function checkBankRedirect(){
 const picker=modalState,el=$('#bankstartstatus');if(!el||picker?.title!=='Konto verbinden')return;
 try{const r=await bankApi('connection-check');if(modalState!==picker||bank.starting)return;
 if(r.redirectRegistered===false)showRedirectCheck(el);
 else if(r.active===false||r.production===false||r.ais===false){el.hidden=false;el.className='callout';el.textContent='Aktiviere die Production-Anwendung für Kontoinformationen bei Enable Banking.'}
 else {el.hidden=false;el.className='callout info bank-start-status';el.textContent='Redirect-URL registriert. Du kannst jetzt dein Konto verbinden.'}
 }catch(e){if(modalState===picker&&!bank.starting){el.hidden=false;el.className='callout bank-start-status';el.textContent=e.message;}}
}
function bankPicker(query=''){bank.query=query;showModal('Konto verbinden',`<p class="notice">Wähle das Land des Kontos und den Kontotyp. Es werden ausschließlich Banken angezeigt, die Enable Banking für deine Anwendung zurückliefert.</p><div class="form-grid"><label class="field"><span>Land</span><select id="bankcountry"><option value="DE" ${bank.country==='DE'?'selected':''}>Deutschland</option><option value="LU" ${bank.country==='LU'?'selected':''}>Luxemburg</option><option value="LT" ${bank.country==='LT'?'selected':''}>Litauen</option><option value="NL" ${bank.country==='NL'?'selected':''}>Niederlande</option></select></label><label class="field"><span>Kontotyp</span><select id="bankpsu"><option value="personal" ${bank.psuType==='personal'?'selected':''}>Privatkonto</option><option value="business" ${bank.psuType==='business'?'selected':''}>Geschäftskonto</option></select></label><div class="span2">${btn('Banken laden','banklist','primary','','search')}</div></div><div class="row" style="margin-top:15px"><input class="search" id="bankquery" value="${esc(bank.query)}" placeholder="Haspa, Vivid, Hanseatic, Trade Republic …" aria-label="Bank suchen"></div><div id="bankstartstatus" class="bank-start-status" role="status" aria-live="polite" hidden></div><div id="bankresults">${bankResults()}</div><p class="notice">Jedes Konto braucht eine eigene gültige Freigabe. Falls ein Konto nicht angeboten wird, nutze unter Kapital & Karten den PDF-/CSV-Import (Hanseatic und Trade Republic). Ein Privatkonto kann für einige Anbieter nur in einem bestimmten Land erscheinen.</p>`);loadBanks();void checkBankRedirect()}
function bankResults(){let q=bank.query.toLowerCase(),a=bank.banks.filter(x=>!q||x.name.toLowerCase().includes(q)||(q==='haspa'&&x.name.toLowerCase().includes('hamburger sparkasse')));return a.length?`<div style="max-height:300px;overflow:auto;margin-top:8px">${a.slice(0,100).map(b=>`<div class="row between" style="padding:10px 0;border-bottom:1px solid var(--line)"><span><b>${esc(b.name)}</b>${b.beta?' <span class="pill warn">Beta</span>':''}</span>${btn('Verbinden','bankstart','small soft',`data-name="${esc(b.name)}" data-country="${esc(b.country)}"`)}</div>`).join('')}</div>`:'<div class="empty">'+(bank.banks.length?'Keine passende Bank in der Liste.':'Lade zunächst die Bankliste.')+'</div>'}
async function loadBanks(){let c=$('#bankcountry'),p=$('#bankpsu');if(c)bank.country=c.value;if(p)bank.psuType=p.value;bank.banks=[];let el=$('#bankresults');if(!el)return;let request=bank.listRequest=(bank.listRequest||0)+1;el.textContent='Banken werden geladen…';try{let r=await bankApi('banks?country='+encodeURIComponent(bank.country)+'&psuType='+encodeURIComponent(bank.psuType));if(request!==bank.listRequest)return;bank.banks=r.banks||[];if($('#bankresults'))$('#bankresults').innerHTML=bankResults();}catch(e){if(request===bank.listRequest&&$('#bankresults'))$('#bankresults').textContent=e.message;}}
function berlinToday(){return new Intl.DateTimeFormat('sv-SE',{timeZone:'Europe/Berlin',year:'numeric',month:'2-digit',day:'2-digit'}).format(new Date())}
function defaultRange(daysBack=30){let to=berlinToday(),from=dateUTC(to);from.setUTCDate(from.getUTCDate()-daysBack+1);return{from:isoUTC(from),to}}
function validateRange(from,to){return /^\d{4}-\d{2}-\d{2}$/.test(from||'')&&/^\d{4}-\d{2}-\d{2}$/.test(to||'')&&Number.isFinite(+dateUTC(from))&&Number.isFinite(+dateUTC(to))&&isoUTC(dateUTC(from))===from&&isoUTC(dateUTC(to))===to&&from<=to&&to<=berlinToday()&&days(from,to)<=366}
function setRange(from,to){if(!validateRange(from,to))throw Error('Bitte gültigen Zeitraum bis heute wählen (maximal zwölf Monate).');st.range={from,to};st.year='all';st.period='all';st.txLimit=60;st.txAmountMin='';st.txAmountMax='';st.q='';st.cat='all';st.subFilter='all';st.kind='all';st.excludeTransfers=false;st.drillLabel='';st.sourceFilter='all';}
function monthRange(key){
 if(!/^\d{4}-(0[1-9]|1[0-2])$/.test(key)||key>berlinToday().slice(0,7))return null;
 let [y,m]=key.split('-').map(Number),end=isoUTC(new Date(Date.UTC(y,m,0))),today=berlinToday();
 return {from:key+'-01',to:end>today?today:end};
}
function moveMonth(key,step){let [y,m]=key.split('-').map(Number);return isoUTC(new Date(Date.UTC(y,m-1+step,1))).slice(0,7)}
function monthAnchor(){let p=periodInfo();return p.to?.slice(0,7)||st.range?.to.slice(0,7)||berlinToday().slice(0,7)}
function monthOptions(anchor){
 const current=berlinToday().slice(0,7),dates=[...st.tx.map(t=>t.date),...(st.coverage||[]).map(r=>r.from),st.range?.from].filter(Boolean).map(d=>d.slice(0,7));
 const earliest=dates.reduce((min,k)=>k<min?k:min,moveMonth(current,-23));
 let keys=[];for(let key=current,i=0;key>=earliest&&i<120;i++,key=moveMonth(key,-1))keys.push(key);
 if(anchor&&!keys.includes(anchor)&&anchor<=current)keys.push(anchor);return keys;
}
function applyLocalRange(from,to){
 const filters={sourceFilter:st.sourceFilter,cat:st.cat,subFilter:st.subFilter,kind:st.kind,q:st.q,excludeTransfers:st.excludeTransfers,drillLabel:st.drillLabel};
 setRange(from,to);Object.assign(st,filters);st.txLimit=60;render();void saveLocalSnapshot();
}
function selectCalendarMonth(key){let range=monthRange(key);if(!range)return;applyLocalRange(range.from,range.to)}
function localRangeDialog(){
 const range=st.range||defaultRange(30),today=berlinToday();
 showModal('Zeitraum frei wählen',`<p class="notice">Werte bereits gespeicherte Umsätze zwischen zwei Daten aus. Es wird keine neue Bankanfrage gestartet.</p><form id="localrangeform" class="form-grid">${field('Von','from',range.from,'date',`required max="${today}"`)}${field('Bis','to',range.to,'date',`required max="${today}"`)}<div class="span2"><button type="submit" class="btn primary">Zeitraum anzeigen</button></div></form>`);
}
function rangeControl(){
 let r=st.range,p=periodInfo(),saved=cacheInfo.saved,common=commonRange(),anchor=monthAnchor(),month=monthRange(anchor),isMonth=p.slices.length===1&&month&&p.from===month.from&&p.to===month.to;
 const disabled=bank.running||cacheInfo.loading||archiveInfo.loading?'disabled':'';
 const monthLabelFor=key=>new Intl.DateTimeFormat('de-DE',{month:'long',year:'numeric',timeZone:'UTC'}).format(dateUTC(key+'-01'));
 return `<section class="range-control month-range-control"><div class="month-nav"><div><div class="range-label">Auswertungszeitraum</div><div class="month-picker"><button class="btn small" data-action="monthprev" ${disabled} aria-label="Vorheriger Monat">Vorheriger</button><select class="select" id="calendarmonth" aria-label="Kalendermonat auswählen" ${disabled}><option value="custom" ${!isMonth?'selected':''}>Individueller Zeitraum</option>${monthOptions(anchor).map(key=>`<option value="${key}" ${isMonth&&key===anchor?'selected':''}>${esc(monthLabelFor(key))}</option>`).join('')}</select><button class="btn small" data-action="monthnext" ${disabled||anchor===berlinToday().slice(0,7)?'disabled':''} aria-label="Nächster Monat">Nächster</button></div></div><div class="range-actions">${btn('Zeitraum frei wählen','localrange','small',disabled,'calendar')}${btn('Historie abrufen','rangechoose','primary small',disabled,'download')}</div></div><div class="range-meta"><div><b>${p.hasPeriod?datefmt(p.from)+' – '+datefmt(p.to):'Zeitraum auswählen'}</b><div class="sub">${p.hasPeriod?monthLabel(p.months)+' Monate · '+num(selectedTx(true).length)+' gespeicherte Buchungen im Zeitraum':'Kein automatischer Bankabruf.'}${archiveInfo.error?' · Archiv prüfen':archiveInfo.saved?' · Archiv gesichert':cacheInfo.loading||archiveInfo.loading?' · Daten werden geladen':saved?' · lokale Kopie gesichert':''}</div></div><div class="row">${common&&r&&(common.from!==r.from||common.to!==r.to)?btn('Gemeinsam verfügbaren Zeitraum anzeigen','commonrange','small soft'):''}${st.lastGoodRange&&(!r||st.lastGoodRange.from!==r.from||st.lastGoodRange.to!==r.to)&&(!common||common.from!==st.lastGoodRange.from||common.to!==st.lastGoodRange.to)?btn('Letzten verfügbaren Zeitraum anzeigen','lastgood','small'):''}</div></div></section>`
}
function bankSyncDialog(ids){ids=ids.filter(id=>isAccountIncluded(bank.status?.accounts?.find(a=>a.id===id)));let r=st.range||defaultRange(30),today=berlinToday();showModal('Auswertungszeitraum wählen',`<div class="callout info">Wähle genau den Zeitraum für alle Berechnungen. Bei Vivid oder anderen Bankfehlern zunächst mit 7 oder 30 Tagen beginnen; ältere Umsätze hängen von der Bankfreigabe ab. Vorhandene Buchungen bleiben gespeichert.</div><div class="range-presets">${[7,30,90,365].map(n=>btn('Letzte '+n+' Tage','rangepreset','small',`data-days="${n}"`)).join('')}</div><form id="banksyncform" data-ids="${esc(ids.join(','))}"><div class="form-grid">${field('Zeitraum von','from',r.from,'date',`required max="${today}"`)}${field('Zeitraum bis','to',r.to,'date',`required max="${today}"`)}<div class="span2 row"><button type="submit" class="btn primary" ${!ids.length?'disabled':''}>Bankumsätze abrufen (${ids.length})</button>${btn('Nur gespeicherte Daten anzeigen','rangeview','soft','type="button"')}</div></div></form><p class="notice">Der ausgewählte Zeitraum gilt für die Übersicht, Umsätze, Verträge und den Sparplan. Ein fehlgeschlagener Abruf löscht keinen Datenbestand. Ein Bankabruflimit lässt sich nicht durch häufiges Wiederholen beheben.</p><div id="banksyncprogress" role="status" aria-live="polite"></div>`)}

function bankFingerprint(t){return [t.accountId,t.externalRef||'',t.date,normalize(t.name),t.amount,clean(t.purpose),t.iban].join('|')}
function mergeBank(rows){
 if(st.demo){st.tx=[];st.records={};st.demo=false}
 const existing=new Map(),counts=new Map();let added=0;
 const key=t=>t.externalRef?t.accountId+'|ref|'+t.externalRef:bankFingerprint(t);
 for(let t of st.tx)if(t.accountId){let k=key(t);if(!existing.has(k))existing.set(k,[]);existing.get(k).push(t)}
 for(let r of rows){
  let t=makeTx(r.date,r.name,r.amount,r.purpose,r.iban,r.bic,r.source);t.accountId=r.accountId;t.externalRef=r.reference||'';t.ownTransfer=!!r.ownTransfer;t.ownParty=!!r.ownParty;t.ownAccountId=r.ownAccountId||'';
  let k=key(t),n=(counts.get(k)||0)+1;counts.set(k,n);if(t.externalRef&&n>1)continue;
  let previous=(existing.get(k)||[])[n-1];
  if(!previous){if(!st.accountPolicies?.[t.accountId]){st.tx.push(t);added++;}continue}
  let changed=['date','name','amount','purpose','iban','bic','source'].some(f=>previous[f]!==t[f]);
  for(let f of ['date','name','amount','purpose','iban','bic','source','ownTransfer','ownParty','ownAccountId'])previous[f]=t[f];
  if(changed){bank.changedRows=(bank.changedRows||0)+1;if(!categoryProtected(previous)&&previous.categoryOrigin!=='history'){previous.category=t.category;previous.baseCategory=t.category;}}
 }
 reconcileTransfers();refreshAutomaticCategories();for(const t of st.tx)applyKnownContractRule(t);st.importName='Bankabruf & manuelle Importe';return added
}
function skippedReasonText(reasons={}){
 return [['pending','vorgemerkt / noch nicht gebucht'],['otherStatus','abweichender Buchungsstatus'],['currency','andere Währung'],['invalid','unvollständige Buchungsdaten'],['outside','außerhalb des angefragten Zeitraums']].filter(([key])=>Number(reasons[key])>0).map(([key,label])=>num(reasons[key])+' '+label).join(', ');
}
function syncResultText({added,changed,received,checked,skipped,successful,total,shortened}){
 return `${num(added)} neu${changed?' · '+num(changed)+' aktualisiert':''} · ${num(received)} von Bank erhalten · ${num(checked)} gebuchte Umsätze geprüft${skipped?' · '+num(skipped)+' nicht übernommen':''} · ${successful}/${total} Konten erfolgreich${shortened?' · '+shortened+' Konto/Konten nur kürzer abrufbar':''}${successful===0?' · Kein vollständiger erfolgreicher Abruf':!received?' · Bank lieferte keine Zeilen':!added&&!changed?' · Keine neuen gebuchten Umsätze':''}`;
}
async function syncBanks(ids,from,to,incremental=false){
 if(bank.running)return;ids=ids.filter(id=>isAccountIncluded(bank.status?.accounts?.find(a=>a.id===id)));
 if(!validateRange(from,to))throw Error('Bitte einen gültigen Zeitraum bis heute wählen (max. 12 Monate).');
 if(!ids.length)throw Error('Kein gültiges Konto ausgewählt.');
 if(cacheInfo.loading||archiveInfo.loading)return toast('Datenbestand wird noch geladen.');
 // Read the persistent archive first so the update starts at the last known successful retrieval.
 if(!await saveArchiveSnapshot()&&!cacheInfo.ready)return toast('Archiv und lokaler Speicher nicht verfügbar. Kein Abruf gestartet, um Datenverlust zu vermeiden.');
 if(!incremental)setRange(from,to);else if(!st.range){let r=defaultRange(30);setRange(r.from,r.to);}
 bank.lastMode=incremental?'incremental':'history';bank.changedRows=0;
 bank.running=true;bank.syncLog=[];bank.failed=0;bank.shortened=0;bank.failedIds=[];bank.syncMessage='Umsätze werden geladen…';let syncModal=modalState?.title==='Auswertungszeitraum wählen';render();let added=0,allRows=0,allReceived=0,allSkipped=0,successful=0;
 try{
  for(let id of ids){
   let ac=bank.status?.accounts?.find(a=>a.id===id);if(!isAccountIncluded(ac))continue;
   let request=incremental?incrementalRange(ac,to):{from,to},rows=[],skipped=0,received=0,receivedAt=null,skippedReasons={},cursor=null,pages=0,actualFrom=request.from,actualTo=request.to,shortened=false,accountAdded=0;
   try{
    if((bank.cooldowns[id]||0)>Date.now()){let e=Error('Abruflimit noch aktiv. Erneut abrufbar frühestens '+new Date(bank.cooldowns[id]).toLocaleString('de-DE',{timeZone:'Europe/Berlin'}));e.status=429;e.cooldown=true;throw e}
    // Only retry a rejected FIRST page. Never widen the requested interval.
    // The provider may limit maximum history or interval length.
    while(true){
     try{
      do{
        if($('#banksyncprogress'))$('#banksyncprogress').textContent=`${ac.bank} · ${ac.name}: ${datefmt(actualFrom)} – ${datefmt(actualTo)}, Seite ${pages+1}…`;
        let r=await bankApi('transactions',{accountId:id,from:actualFrom,to:actualTo,...(cursor?{cursor}:{})});
        if(!Array.isArray(r.tx))throw Error('Bankdienst hat keine gültige Umsatzliste geliefert.');rows.push(...r.tx.filter(t=>t.date>=actualFrom&&t.date<=actualTo));const pageSkipped=(Number(r.skipped)||0);skipped+=pageSkipped;received+=Number.isFinite(r.received)?r.received:r.tx.length+pageSkipped;receivedAt=Number(r.receivedAt)||Date.now();for(const [k,n] of Object.entries(r.skippedReasons||{}))skippedReasons[k]=(skippedReasons[k]||0)+(Number(n)||0);cursor=r.cursor;pages++;
        if(cursor&&rows.length){let n=mergeBank(rows);accountAdded+=n;added+=n;let ds=rows.map(t=>t.date).sort();recordCoverage(accountSource(ac),ds[0],ds.at(-1),rows,true);await saveLocalSnapshot();}
        if(pages>=50&&cursor)throw Error('Seitenlimit erreicht. Bitte kürzeren Zeitraum auswählen.');
      }while(cursor);
      break;
     }catch(e){
      if(e.code!=='WRONG_TRANSACTIONS_PERIOD'||pages||rows.length)throw e;
      const len=days(actualFrom,actualTo)+1,next=len>30?30:len>7?7:0;
      if(!next)throw e;
      const start=dateUTC(actualTo);start.setUTCDate(start.getUTCDate()-next+1);
      const candidate=isoUTC(start);if(candidate<=actualFrom)throw e;
      actualFrom=candidate;shortened=true;
     }
    }
    let n=mergeBank(rows);recordCoverage(accountSource(ac),actualFrom,actualTo,rows);added+=n;n+=accountAdded;allRows+=rows.length;allReceived+=received;allSkipped+=skipped;successful++;if(shortened)bank.shortened++;delete bank.cooldowns[id];
    let ds=rows.map(t=>t.date).sort();bank.syncLog.push(`${ac.bank} · ${ac.name} ${ac.mask||''}: Erfolgreich um ${receivedAt?new Date(receivedAt).toLocaleTimeString('de-DE',{timeZone:'Europe/Berlin'}):'unbekannte Zeit'} · Angefragt vom ${datefmt(actualFrom)} bis ${datefmt(actualTo)} · ${received} von Bank erhalten, ${rows.length} gebucht geprüft, ${n} neu${shortened?' · Bank akzeptiert nur diesen kürzeren Zeitraum':''}${ds.length?' · Buchungen vom '+datefmt(ds[0])+' bis '+datefmt(ds.at(-1)):''}${skipped?' · '+skipped+' nicht übernommen'+(skippedReasonText(skippedReasons)?' ('+skippedReasonText(skippedReasons)+')':' (Grund nicht übermittelt)'):''}.`);
    if(!incremental&&(rows.length||!st.lastGoodRange))st.lastGoodRange={from:actualFrom,to:actualTo};
   }catch(e){
    bank.failed++;bank.failedIds.push(id);allReceived+=received;allSkipped+=skipped;
    if(e.status===429&&!e.cooldown)bank.cooldowns[id]=Date.now()+Math.max(300,e.retryAfter||0)*1000;
    if(rows.length){added+=mergeBank(rows);allRows+=rows.length;let ds=rows.map(t=>t.date).sort();recordCoverage(accountSource(ac),ds[0],ds.at(-1),rows,true);if(!incremental)st.lastGoodRange={from,to}}
    let msg=e.status===429&&!e.cooldown?'Bank-Abruflimit erreicht (429). Warte mindestens bis '+new Date(bank.cooldowns[id]).toLocaleString('de-DE',{timeZone:'Europe/Berlin'})+'.':e.message;
    bank.syncLog.push(`${ac.bank} · ${ac.name} ${ac.mask||''}: Angefragt vom ${datefmt(actualFrom)} bis ${datefmt(actualTo)} · ${msg}${e.code?' ('+e.code+')':''}${rows.length?' · '+rows.length+' bereits gelieferte Buchungen übernommen':''}`);
   }
   bank.lastRange={from,to};await saveLocalSnapshot();
  }
 }finally{
  reconcileTransfers();bank.running=false;bank.lastRange={from,to};bank.lastSyncAt=Date.now();bank.lastSync=new Date(bank.lastSyncAt).toLocaleString('de-DE',{timeZone:'Europe/Berlin'});
  bank.syncMessage=syncResultText({added,changed:bank.changedRows,received:allReceived,checked:allRows,skipped:allSkipped,successful,total:ids.length,shortened:bank.shortened});
  if(!incremental){let common=commonRange();if(common)st.lastGoodRange=common;else if(!bank.shortened&&!bank.failed&&successful===ids.length)st.lastGoodRange={from,to};}
  if(!successful&&!allRows)bank.syncMessage+=' · vorhandene Daten bleiben erhalten';
  if(syncModal&&modalState?.title==='Auswertungszeitraum wählen')closeModal();
  await saveLocalSnapshot();render();void refreshBalances();toast(bank.syncMessage+(archiveInfo.error?' · Archiv noch nicht gesichert! Bitte Archiv prüfen.':' · Archiv gesichert.')+' Details im Kontenbereich.');
 }
}
function sameAccount(a,b){return a.accountId&&b.accountId?a.accountId===b.accountId:txSource(a)===txSource(b)}
function pairEvidence(a,b){
  const cardCredit=financeProvider(b.source)==='hanseatic'&&financeProvider(a.source)!=='hanseatic';
  const settlement=/kreditkarten(?:abrechnung|ausgleich|rückzahlung|rueckzahlung)|kartenabrechnung|saldoausgleich|saldorückzahlung|saldorueckzahlung/i;
  if(cardCredit&&/hanseatic/i.test(a.name+' '+a.purpose)&&settlement.test(a.purpose+' '+b.purpose+' '+a.name+' '+b.name))return 'Kreditkartenabrechnung mit eindeutiger Gegenbuchung';

  if(a.ownAccountId&&a.ownAccountId===b.accountId||b.ownAccountId&&b.ownAccountId===a.accountId)return 'Eigene Gegenkonto-IBAN';
  if(a.ownAccountId&&a.ownAccountId!==b.accountId||b.ownAccountId&&b.ownAccountId!==a.accountId)return '';
  let an=normalize(a.name),bn=normalize(b.name),ap=normalize(a.purpose),bp=normalize(b.purpose);
  let nameMatch=an.length>=6&&an===bn&&!/unbekannt|gutschrift|lastschrift|zahlung|uberweisung|transfer/.test(an);
  let purposeMatch=ap.length>=10&&ap===bp&&!/^(uberweisung|echtzeituberweisung|gutschrift|banktransfer|umbuchung)$/.test(ap);
  let words=/umbuch|eigen[esr]*.?konto|eigenübertrag|eigenuebertrag|kontoübertrag|kontouebertrag|top.?up|sepa transfer|intern(?:al|e)/i.test(a.purpose+' '+b.purpose);
  if(a.accountId&&b.accountId&&nameMatch&&(words||(a.ownParty&&b.ownParty)||(normalize(st.person).length>=6&&an===normalize(st.person))))return 'Übereinstimmender Name und Übertrag';
  if(a.accountId&&b.accountId&&words&&purposeMatch)return 'Übereinstimmender Eigenübertrag-Verwendungszweck';
  return '';
}
function pairMatches(tx){
  let plus=new Map(),edges=new Map();
  for(let b of tx)if(b.amount>0){let cents=Math.round(b.amount*100);if(!plus.has(cents))plus.set(cents,[]);plus.get(cents).push(b)}
  for(let a of tx)if(a.amount<0){
    let candidates=(plus.get(Math.round(-a.amount*100))||[]).filter(b=>!sameAccount(a,b)&&Math.abs(days(a.date,b.date))<=5&&(!a.ownAccountId||!b.accountId||a.ownAccountId===b.accountId)&&(!b.ownAccountId||!a.accountId||b.ownAccountId===a.accountId));
    for(let b of candidates){let evidence=pairEvidence(a,b),edge={a,b,evidence};for(let id of [a.id,b.id]){if(!edges.has(id))edges.set(id,[]);edges.get(id).push(edge)}}
  }
  let unique=[];for(let list of edges.values())for(let e of list){if(e.a.id===e.b.id||unique.includes(e))continue;let a=edges.get(e.a.id),b=edges.get(e.b.id);let ea=a.filter(x=>x.evidence),eb=b.filter(x=>x.evidence);if(e.evidence?ea.length===1&&eb.length===1:a.length===1&&b.length===1)unique.push(e);}
  return unique;
}
function setTransfer(t,reason,partner){if(t.manualCategory&&t.category!=='Umbuchung')return;t.baseCategory=t.baseCategory||categorize(t.name,t.purpose,t.amount);t.category='Umbuchung';t.transferReason=reason;t.transferPartner=partner?.id||'';if(!t.manualCategory)t.autoTransfer=true}
function reconcileTransfers(){
  for(let t of st.tx){if(t.autoTransfer&&!t.manualCategory){t.category=t.baseCategory||categorize(t.name,t.purpose,t.amount);delete t.transferReason;delete t.transferPartner;delete t.autoTransfer;}if(!t.manualCategory&&t.category==='Umbuchung'&&!t.ownTransfer){t.category=categorize(t.name,t.purpose,t.amount)}if(t.ownTransfer&&!t.manualCategory)setTransfer(t,'Eigene Gegenkonto-IBAN');}
  const eligible=st.tx.filter(t=>!financeDuplicate(t)&&(!t.manualCategory||t.category==='Umbuchung'));
  for(let {a,b,evidence} of pairMatches(eligible))if(evidence){setTransfer(a,evidence,b);setTransfer(b,evidence,a)}
}
function transferCandidates(){return pairMatches(st.tx.filter(t=>!t.manualCategory&&t.category!=='Umbuchung'||(!t.manualCategory&&t.ownTransfer&&!t.transferPartner))).filter(e=>!e.evidence&&!(e.a.category==='Umbuchung'&&e.b.category==='Umbuchung')).map(e=>[e.a,e.b])}
function transferSummary(tx){let rows=tx.filter(t=>t.category==='Umbuchung'&&!['buy','sale','unknown'].includes(financeType(t))),out=rows.reduce((s,t)=>s+(t.amount<0?-t.amount:0),0),inc=rows.reduce((s,t)=>s+(t.amount>0?t.amount:0),0);let suspects=transferCandidates().filter(([a,b])=>inRange(a)||inRange(b)).length;return `<div class="calc-note transfer-note"><div><b>Eigenüberträge ausgeklammert: ${rows.length} Buchungen</b><span>Abgänge ${eur(out)} · Zugänge ${eur(inc)}. ${rows.filter(t=>!t.transferPartner&&t.ownTransfer).length?' Mindestens eine Gegenbuchung fehlt im aktuellen Datenbestand oder Zeitraum.':''} ${suspects?suspects+' weitere mögliche Eigenüberträge zur Prüfung.':''}</span></div>${btn('Umbuchungen ansehen','drill','small','data-kind="all" data-include="yes" data-category="Umbuchung"')}${suspects?btn('Prüfen','bank','small soft'):''}</div>`}

const bankActions=new Set(['account-manage','account-exclude','account-restore','account-purge-confirm','account-purge','balance-refresh','retryfailed','globalrefresh','bankrefresh','banksetup','bankcopy','bankcheckredirect','bankpick','banklist','bankstart','bankauthcopy','bankauthcheck','banksync','banksyncall','bankupdate','bankdisconnect','bankdisconnectyes','transferconfirm']);
document.addEventListener('click',async e=>{let t=e.target.closest('[data-action]');if(!t||!bankActions.has(t.dataset.action))return;let a=t.dataset.action;try{switch(a){case'account-manage':accountManageDialog(t.dataset.id);break;case'account-exclude':await updateAccountPolicy(t.dataset.id,'excluded',t);break;case'account-restore':await updateAccountPolicy(t.dataset.id,'active',t);break;case'account-purge-confirm':accountPurgeDialog(t.dataset.id);break;case'account-purge':await updateAccountPolicy(t.dataset.id,'purged',t);break;case'balance-refresh':if(!bank.status)await refreshBankStatus();else await refreshBalances(true);break;case'retryfailed':await retryFailed();break;case'globalrefresh':await globalRefresh();break;case'bankrefresh':await refreshBankStatus();break;case'banksetup':bankSetupDialog();break;case'bankcopy':try{await navigator.clipboard.writeText(redirectUrl);toast('Redirect-URL kopiert.')}catch{let input=$('#redirecturl');input?.focus();input?.select();toast('Bitte markierte Adresse kopieren.')}break;case'bankcheckredirect':await checkBankRedirect();break;case'bankpick':bankPicker();break;case'banklist':await loadBanks();break;case'bankstart':await prepareBankLogin(t);break;case'bankauthcopy':await copyBankLogin();break;case'bankauthcheck':await checkBankLogin(t);break;case'bankupdate':await updateBanks([t.dataset.id]);break;case'banksync':bankSyncDialog([t.dataset.id]);break;case'banksyncall':bankSyncDialog(includedBankAccounts(bank.status?.accounts).filter(a=>!a.expired).map(a=>a.id));break;case'bankdisconnect':showModal('Bankverbindung trennen?',`<p>MyFinance fordert bei Enable Banking die Beendigung der Sitzung an. Prüfe bei Bedarf auch die Freigabe in deiner Bank. Bereits importierte Umsätze bleiben im privaten Archiv gespeichert.</p>`,btn('Abbrechen','close')+btn('Verbindung trennen','bankdisconnectyes','danger',`data-id="${esc(t.dataset.id)}"`));break;case'bankdisconnectyes':await bankApi('disconnect',{id:t.dataset.id});closeModal();await refreshBankStatus();toast('Bankverbindung bei Enable Banking getrennt.');break;case'transferconfirm':{let a=st.tx.find(x=>x.id===t.dataset.first),b=st.tx.find(x=>x.id===t.dataset.second);if(a&&b){setTransfer(a,'Manuell bestätigt',b);setTransfer(b,'Manuell bestätigt',a);a.manualCategory=true;b.manualCategory=true;a.categoryChangedAt=b.categoryChangedAt=Date.now();render();void saveLocalSnapshot();toast('Beide Buchungen als interner Übertrag gekennzeichnet.')}break}}}catch(e){t.disabled=false;toast(e.message)}});
document.addEventListener('input',e=>{if(e.target.id==='bankquery'){bank.query=e.target.value;let el=$('#bankresults');if(el)el.innerHTML=bankResults()}});
document.addEventListener('change',e=>{if(e.target.id==='bankpem'){let f=e.target.files[0];if(f&&/^[0-9a-f-]{36}\.pem$/i.test(f.name))$('#bankappid').value=f.name.slice(0,-4)}if(e.target.id==='bankcountry'||e.target.id==='bankpsu')loadBanks()});
document.addEventListener('submit',async e=>{let f=e.target;if(!['banksetupform','banksyncform'].includes(f.id))return;e.preventDefault();let fd=new FormData(f),submit=f.querySelector('button[type="submit"]');if(submit.disabled)return;submit.disabled=true;try{if(f.id==='banksetupform'){let file=fd.get('pemfile');if(!file||file.size<100||file.size>20000)throw Error('Bitte die originale PEM-Datei von Enable Banking auswählen.');let pem=await file.text();await bankApi('setup',{appId:clean(fd.get('appId')),pem});closeModal();await refreshBankStatus();toast('Enable Banking erfolgreich eingerichtet.');}else{let ids=f.dataset.ids.split(',').filter(Boolean);if(!ids.length)throw Error('Kein gültiges Konto ausgewählt.');await syncBanks(ids,fd.get('from'),fd.get('to'));}}catch(e){toast(e.message);submit.disabled=false;}});
const callbackResult=new URLSearchParams(location.search).get('bank');


function bankBanner(){let s=bank.status,valid=includedBankAccounts(s?.accounts).filter(a=>!a.expired);if(bank.running)return '<div class="sync-banner"><span class="sync-spinner" aria-hidden="true"></span><div><b>Aktualisierung läuft</b><div class="sub">Die freigegebenen Konten werden bis heute angefragt. Nur endgültig gebuchte Umsätze werden gespeichert.</div></div></div>';if(bank.error)return `<div class="callout">${esc(bank.error)} ${btn('Erneut prüfen','bankrefresh','small')}</div>`;if(!s)return '<div class="sync-banner"><div class="sub">Kontostatus wird geprüft…</div></div>';if(!valid.length)return `<div class="sync-banner"><div><b>${s.configured?'API eingerichtet – keine aktive Bankfreigabe':'Noch kein Bankkonto verbunden'}</b><div class="sub">${s.configured?'Verbinde deine Konten direkt in MyFinance, um echte Umsätze abzurufen.':'Verbinde ein Konto oder importiere einen Umsatzexport.'}</div></div>${btn('Konten verwalten','bank','primary','','bank')}</div>`;return `<div class="sync-banner"><div><b>${valid.length} aktive Konto/Konten</b><div class="sub">${bank.lastSync?'Letzter manueller Abruf: '+esc(bank.lastSync)+' · '+esc(bank.syncMessage):'Noch keine Bankumsätze abgerufen. Wähle einen Zeitraum.'}${missingBankCoverage()?'<br><b class="negative">Vorläufig: '+missingBankCoverage()+' Konto/Konten ohne vollständigen Abruf. Wähle bei 422 einen kürzeren Zeitraum. Bei 429 warte auf das Abruflimit.</b>':''}</div></div>${btn(bank.failed||bank.shortened?'Abrufdetails':'Konten ansehen','bank','small')}${bank.failedIds?.length?btn('Fehlende Konten erneut abrufen','retryfailed','small soft'):''}${btn('Nur neue Umsätze aktualisieren','globalrefresh','primary',bank.running?'disabled':'')}</div>`}
async function globalRefresh(check=true,history=false){if(bank.running)return;if(cacheInfo.loading||archiveInfo.loading)return toast('Datenbestand wird noch geladen.');let s=check?await refreshBankStatus():bank.status;if(!s)toast(bank.error||'Kontostatus nicht verfügbar.');let ids=includedBankAccounts(s?.accounts).filter(a=>!a.expired).map(a=>a.id);if(history||!ids.length)bankSyncDialog(ids);else await updateBanks(ids)}
async function updateBanks(ids){if(bank.running||cacheInfo.loading||archiveInfo.loading)return toast('Datenbestand wird noch geladen.');let range=defaultRange(90);await syncBanks(ids,range.from,range.to,true)}
function archivedAccountSpan(ac){let dates=st.tx.filter(t=>t.accountId===ac.id).map(t=>t.date).sort();return dates.length?'Archiv: '+datefmt(dates[0])+' – '+datefmt(dates.at(-1)):'Noch keine gespeicherten Umsätze'}
function incrementalRange(ac,to=berlinToday()){
 let intervals=(st.coverage||[]).filter(c=>c.source===accountSource(ac)&&!c.partial),latest=intervals.map(c=>c.to).sort().at(-1);
 if(!latest)latest=st.tx.filter(t=>t.accountId===ac.id).map(t=>t.date).sort().at(-1);
 if(!latest)return defaultRange(90);
 const d=dateUTC(latest>to?to:latest);d.setUTCDate(d.getUTCDate()-6);let from=isoUTC(d),floor=dateUTC(to);floor.setUTCDate(floor.getUTCDate()-365);
 return {from:from<isoUTC(floor)?isoUTC(floor):from,to};
}
document.addEventListener('keydown',e=>{if(e.key==='Enter'&&e.target.id==='explorer-query'){e.preventDefault();explorerChange(e.target);return}if(['Enter',' '].includes(e.key)&&e.target.matches?.('rect[data-action],circle[data-action],path[data-action]')){e.preventDefault();e.target.dispatchEvent(new MouseEvent('click',{bubbles:true}))}});

// The iOS in-app browser may ignore external navigation after an asynchronous
// request. Give the user a real link, activated by a fresh intentional tap.
let bankAuth=null;
function isTrustedBankAuthUrl(value){
 try{const u=new URL(value);return u.protocol==='https:'&&!u.username&&!u.password&&!u.port&&!u.hash&&(u.hostname==='auth.enablebanking.com'||(u.hostname==='tilisy.enablebanking.com'&&u.pathname==='/ais/start'))}catch{return false}
}
async function prepareBankLogin(button){
  if(bank.starting)return;
  bank.starting=true;
  const picker=modalState;
  const name=button.dataset.name,country=button.dataset.country;
  const oldText=button.textContent;
  const showError=message=>{let el=$('#bankstartstatus');if(el&&modalState===picker){el.hidden=false;el.className='callout bank-start-status';el.textContent=message;}else toast(message)};
  const controller=new AbortController();
  const timer=setTimeout(()=>controller.abort(),25000);
  try{
    button.disabled=true;button.textContent='Wird vorbereitet…';
    let el=$('#bankstartstatus');if(el){el.hidden=false;el.className='callout info bank-start-status';el.textContent='Bankanmeldung für '+name+' wird vorbereitet…'}
    const response=await bankApi('start',{name,country,psuType:bank.psuType},controller.signal);
    const url=new URL(response.url);
    if(!isTrustedBankAuthUrl(url.href))throw Error('Keine gültige Anmeldeseite erhalten. Bitte erneut versuchen.');
    if(modalState!==picker)return;
    const previousIds=(bank.status?.connections||[]).map(c=>c.id);
    bankAuth={url:url.href,name,previousIds};
    showModal('Bankanmeldung bereit',`<div class="auth-ready"><div class="auth-ready-icon">${icon('check')}</div><div><h3>${esc(name)}</h3><p>Die Verbindung zu Enable Banking ist vorbereitet. Öffne nun die sichere Bankanmeldung und bestätige den lesenden Zugriff auf deine Kontostände und Umsätze.</p></div></div><div class="auth-links"><a class="btn primary" href="${esc(url.href)}" target="_blank" rel="noopener noreferrer" referrerpolicy="no-referrer">${icon('bank')} Bankanmeldung öffnen</a><a class="btn" href="${esc(url.href)}" target="_self" rel="noreferrer" referrerpolicy="no-referrer">Im selben Fenster öffnen</a><button type="button" class="btn soft" data-action="bankauthcopy">Anmeldelink kopieren</button></div><div class="callout info"><b>Falls sich auf dem iPhone nichts öffnet:</b><p>Kopiere den Anmeldelink, öffne Safari und füge ihn dort in die Adresszeile ein. Alternativ öffne MyFinance direkt in Safari und starte die Bankverbindung dort neu. Teile den Anmeldelink nicht mit anderen.</p></div><div id="auth-copy-fallback" hidden><label class="field"><span>Link zum Kopieren (nur für deine Bankanmeldung)</span><input id="auth-link" readonly autocomplete="off" spellcheck="false" value="${esc(url.href)}"></label></div><div id="auth-status" class="bank-start-status" role="status" aria-live="polite"></div><p class="notice">PIN und TAN gibst du ausschließlich über den vorgesehenen Bankprozess ein. Nach der Freigabe wirst du zu MyFinance zurückgeleitet. Bereits gesicherte Daten bleiben im privaten Archiv erhalten. Der Link ist zeitlich begrenzt.</p>`,btn('Neue Anmeldung starten','bankpick')+btn('Freigabe prüfen','bankauthcheck','primary','','check'));
  }catch(e){if(e.code==='REDIRECT_NOT_REGISTERED'&&modalState===picker)showRedirectCheck($('#bankstartstatus'));else showError(e.name==='AbortError'?'Die Bank hat nicht rechtzeitig geantwortet. Bitte erneut auf Verbinden tippen.':e.message||'Bankanmeldung konnte nicht vorbereitet werden.')}
  finally{clearTimeout(timer);bank.starting=false;button.disabled=false;button.textContent=oldText}
}
async function copyBankLogin(){
  if(!bankAuth)return;
  try{await navigator.clipboard.writeText(bankAuth.url);toast('Anmeldelink kopiert. Öffne Safari und füge ihn in die Adresszeile ein.');let el=$('#auth-status');if(el)el.textContent='Anmeldelink kopiert. Du kannst ihn jetzt in Safari öffnen.';}
  catch{let el=$('#auth-copy-fallback');if(el)el.hidden=false;let inp=$('#auth-link');if(inp){inp.focus();inp.select();try{inp.setSelectionRange(0,inp.value.length)}catch{}}let st=$('#auth-status');if(st)st.textContent='Markiere und kopiere den Link manuell.';}
}
async function checkBankLogin(button){
  if(!bankAuth)return;
  const request=bankAuth;button.disabled=true;
  let el=$('#auth-status');if(el)el.textContent='Freigabe wird geprüft…';
  try{
    const status=await refreshBankStatus();
    if(bankAuth!==request||modalState?.title!=='Bankanmeldung bereit')return;
    if(!status){if(el)el.textContent=bank.error||'Bankstatus konnte nicht geprüft werden.';return}
    const connected=(status.connections||[]).find(c=>c.bank===request.name&&!c.expired&&!request.previousIds.includes(c.id));
    if(connected){bankAuth=null;closeModal();bank.notice='Bankfreigabe gespeichert. Wähle den gewünschten Zeitraum für den Abruf.';st.page='bank';render();bankSyncDialog(includedBankAccounts(status.accounts).filter(a=>!a.expired).map(a=>a.id))}
    else if(el)el.textContent='Noch keine neue Freigabe eingegangen. Schließe zuerst die Bankanmeldung ab; danach kannst du hier erneut prüfen.';
  }finally{button.disabled=false}
}

async function retryFailed(){if(bank.running||!bank.failedIds?.length)return;const ids=[...bank.failedIds],r=bank.lastRange;if(bank.lastMode==='incremental')return updateBanks(ids);if(!r||st.range?.from!==r.from||st.range?.to!==r.to)return bankSyncDialog(ids);await syncBanks(ids,r.from,r.to)}

// The private Site archive is authoritative across devices and releases; local AES cache is a fallback.
let archiveInfo={loading:true,ready:false,saved:false,error:'',revision:null,lastData:'',count:0,updatedAt:0,busy:false},archiveQueue=Promise.resolve(),localSnapshotTime=0;
function archiveSnapshot(){let v=JSON.parse(captureSnapshot());delete v.savedAt;return v;}
function validateSnapshot(v){let d=v?.state,custom=normalizeCustomCategories(d?.customCategories);if(v?.version!==1||!d||!Array.isArray(d.tx)||d.tx.length>100000||d.tx.some(t=>!t||typeof t.id!=='string'||typeof t.name!=='string'||typeof t.date!=='string'||!Number.isFinite(t.amount)||!allCategories(custom).includes(t.category))||!d.records||typeof d.records!=='object')throw Error('Ungültiger Datenbestand.');return {...d,accountPolicies:normalizeAccountPolicies(d.accountPolicies),dashboardLayout:normalizeDashboardLayout(d.dashboardLayout),reportLayout:normalizeReportLayout(d.reportLayout),categoryRules:normalizeCategoryRules(d.categoryRules,allCategories(custom)),customCategories:custom,subCategories:normalizeSubcategories(d.subCategories,d.tx,allCategories(custom)),coverage:Array.isArray(d.coverage)?d.coverage:[]}}
function archiveIdentity(t){return t.accountId?(t.externalRef?t.accountId+'|ref|'+t.externalRef:bankFingerprint(t)):'csv|'+txKey(t)}
function mergeArchiveData(remote,local){
 const categories=new Map(remote.customCategories.map(c=>[categoryKey(c.name),c]));for(let c of local.customCategories)if(!categories.has(categoryKey(c.name)))categories.set(categoryKey(c.name),c);
 let tx=remote.tx.map(t=>({...t})),byId=new Map(tx.map(t=>[t.id,t])),groups=new Map(),claimed=new Set(),aliases=new Map();
 for(let t of tx){let key=archiveIdentity(t);if(!groups.has(key))groups.set(key,[]);groups.get(key).push(t)}
 const canonicalName=t=>categories.get(categoryKey(t.category))?.name||t.category;
 for(let l of local.tx){
  let match=byId.get(l.id);
  if(!match){let list=groups.get(archiveIdentity(l))||[];match=list.find(t=>!claimed.has(t.id));}
  if(match){claimed.add(match.id);aliases.set(l.id,match.id);
   // Never replace a manually corrected category with an automatic classification.
   const localManual=categoryProtected(l)&&(!categoryProtected(match)||Number(l.categoryChangedAt||0)>Number(match.categoryChangedAt||0));
   if(localManual){const corrected=mergeProtectedCategory({...l,category:canonicalName(l)},match);for(const field of ['category','subcategory','manualCategory','categoryChangedAt','categoryRuleKey','categoryOrigin','categoryReason','baseCategory','transferReason','transferPartner','autoTransfer']){if(Object.hasOwn(corrected,field))match[field]=corrected[field];else delete match[field]}}if(Number(l.contractChangedAt||0)>Number(match.contractChangedAt||0)){match.contractChoice=l.contractChoice||'';match.contractGroup=l.contractGroup||'';match.contractChangedAt=l.contractChangedAt}
  }else{let t={...l,category:canonicalName(l)};tx.push(t);byId.set(t.id,t);claimed.add(t.id);}
 }
 for(let t of tx){if(aliases.has(t.transferPartner))t.transferPartner=aliases.get(t.transferPartner);t.category=canonicalName(t);}
 const mergedRecords={...remote.records};for(const [k,v] of Object.entries(local.records)){const old=mergedRecords[k];if(!old||Number(v.updatedAt||0)>=Number(old.updatedAt||0))mergedRecords[k]={...old,...v};}const coverage=new Map();for(let c of [...remote.coverage,...local.coverage])coverage.set(JSON.stringify([c.source,c.from,c.to,!!c.partial]),c);
 // Prefer the local evaluation range, but restore cloud settings if this is a fresh device.
 const hadLocal=local.tx.length||Object.keys(local.records).length||local.customCategories.length;
 return applyLocalAccountPolicies({...remote,...(hadLocal?local:{}),accountPolicies:normalizeAccountPolicies(remote.accountPolicies),dashboardLayout:newestDashboardLayout(remote.dashboardLayout,local.dashboardLayout),reportLayout:newestReportLayout(remote.reportLayout,local.reportLayout),categoryRules:mergeCategoryRules(remote.categoryRules,local.categoryRules,allCategories([...categories.values()])),tx,records:mergedRecords,customCategories:[...categories.values()],subCategories:normalizeSubcategories([...(remote.subCategories||[]),...(local.subCategories||[])],tx,allCategories([...categories.values()])),coverage:[...coverage.values()]},remote.accountPolicies);
}
function installArchive(v){
 const remote=validateSnapshot(v),local=validateSnapshot(archiveSnapshot()),merged=mergeArchiveData(remote,local),r=merged.range&&validateRange(merged.range.from,merged.range.to)?merged.range:null,good=merged.lastGoodRange&&validateRange(merged.lastGoodRange.from,merged.lastGoodRange.to)?merged.lastGoodRange:null;
 const oldPolicies=JSON.stringify(st.accountPolicies||{});st={...st,...merged,range:r,lastGoodRange:good};if(Object.values(st.accountPolicies||{}).some(p=>p.sources.includes(st.sourceFilter)))st.sourceFilter='all';
 if(oldPolicies!==JSON.stringify(st.accountPolicies)){bank.balanceGeneration++;bank.balanceBusy=false;bank.balanceSignature='';for(const id of Object.keys(st.accountPolicies))delete bank.balances[id];if(bank.status?.accounts)bank.status.accounts=bank.status.accounts.map(a=>({...a,mode:st.accountPolicies[a.id]?.mode||'active'}));}if(v.bank?.autoSync&&Number(v.bank.autoSync.updatedAt||0)>=Number(bank.autoSync?.updatedAt||0))bank.autoSync=v.bank.autoSync;
 if(!local.tx.length||Number(v.bank?.lastSyncAt||0)>Number(bank.lastSyncAt||0)){let b=v.bank||{};bank.lastSyncAt=Number(b.lastSyncAt)||0;bank.lastSync=clean(b.lastSync);bank.lastRange=b.lastRange||null;bank.lastMode=b.lastMode||'history';bank.syncMessage=clean(b.syncMessage);bank.syncLog=Array.isArray(b.syncLog)?b.syncLog:[];bank.failed=Number(b.failed)||0;bank.shortened=Number(b.shortened)||0;bank.failedIds=Array.isArray(b.failedIds)?b.failedIds:[];bank.cooldowns=b.cooldowns&&typeof b.cooldowns==='object'?b.cooldowns:{}}
 reconcileTransfers();refreshAutomaticCategories();
}
function archiveFingerprint(v){let {range,lastGoodRange,...d}=v.state;return JSON.stringify({state:d,bank:v.bank})}
async function loadArchive(){
 archiveInfo.loading=true;
 try{
  const result=await bankApi('archive');
  if(!result.revision)throw Error('Archiv nicht verfügbar.');
  if(result.snapshot){installArchive(result.snapshot);archiveInfo.lastData=archiveFingerprint(result.snapshot);archiveInfo.count=result.snapshot.state.tx.length;archiveInfo.saved=true;}else{if(result.updatedAt&&st.tx.length&&archiveInfo.revision!==result.revision)throw Error('Das Archiv wurde zuvor gelöscht. Bitte exportiere lokale Daten vor einer Wiederherstellung.');archiveInfo.lastData='';archiveInfo.count=0;archiveInfo.saved=false;}
  archiveInfo.revision=result.revision;archiveInfo.updatedAt=Number(result.updatedAt)||0;archiveInfo.error='';archiveInfo.ready=true;return true;
 }catch(e){archiveInfo.ready=false;archiveInfo.error='Privates Archiv nicht erreichbar. Vorhandene lokale Daten bleiben erhalten.';return false;}
 finally{archiveInfo.loading=false}
}
function saveArchiveSnapshot(){
 if(cacheInfo.loading||archiveInfo.loading)return Promise.resolve(false);
 archiveQueue=archiveQueue.catch(()=>{}).then(async()=>{
  if(!archiveInfo.ready&&!await loadArchive())return false;
  let v=archiveSnapshot(),signature=archiveFingerprint(v);
  if(signature===archiveInfo.lastData)return true;
  if(!v.state.tx.length&&!Object.keys(v.state.records).length&&!v.state.customCategories.length&&!v.state.coverage.length&&!archiveInfo.saved&&!v.state.dashboardLayout.updatedAt&&!v.state.reportLayout.updatedAt)return true;
  archiveInfo.busy=true;
  try{
   let result;
   try{result=await bankApi('archive-save',{revision:archiveInfo.revision,snapshot:v})}
   catch(e){if(e.status!==409)throw e;if(!await loadArchive())return false;v=archiveSnapshot();signature=archiveFingerprint(v);result=await bankApi('archive-save',{revision:archiveInfo.revision,snapshot:v})}
   archiveInfo.revision=result.revision;archiveInfo.count=result.count;archiveInfo.updatedAt=result.updatedAt;archiveInfo.lastData=signature;archiveInfo.saved=true;archiveInfo.error='';return true;
  }catch(e){archiveInfo.error='Archivspeicherung fehlgeschlagen: '+clean(e.message);archiveInfo.ready=false;return false}
  finally{archiveInfo.busy=false;refreshArchiveStatus()}
 });
 return archiveQueue;
}
function archiveStatusText(){
 if(archiveInfo.loading)return 'Privates Archiv wird geladen…';
 if(archiveInfo.error)return archiveInfo.error;
 if(archiveInfo.busy)return 'Privates Archiv wird gesichert…';
 if(archiveInfo.saved)return num(archiveInfo.count)+' Buchungen dauerhaft im verschlüsselten Archiv gespeichert';
 return 'Privates Archiv bereit · noch keine Buchungen gespeichert';
}
function refreshArchiveStatus(){let el=$('#archivestatus');if(el){el.textContent=archiveStatusText();el.classList.toggle('negative',!!archiveInfo.error)}}
function archiveBanner(){return `<div class="calc-note archive-note"><div><b>Privates Umsatzarchiv</b><div class="sub ${archiveInfo.error?'negative':''}" id="archivestatus">${esc(archiveStatusText())}</div></div>${btn('Archiv prüfen / sichern','archivesave','small',archiveInfo.loading||bank.running?'disabled':'','shield')}</div>`}
async function clearArchive(){
 await archiveQueue;if(!archiveInfo.ready&&!await loadArchive())throw Error('Archiv nicht erreichbar. Es wurden keine Daten entfernt.');
 let result=await bankApi('archive-clear',{revision:archiveInfo.revision});
 archiveInfo.revision=result.revision;archiveInfo.count=0;archiveInfo.saved=false;archiveInfo.lastData='';archiveInfo.error='';archiveInfo.updatedAt=result.updatedAt;
 reset();
}

// Device-local encrypted snapshot, also retained as an offline fallback.
// A non-exportable WebCrypto key and the encrypted snapshot live in this browser's IndexedDB.
function cacheOpen(){
 if(!globalThis.indexedDB||!crypto.subtle)return Promise.reject(Error('Browser-Speicher nicht verfügbar.'));
 return new Promise((resolve,reject)=>{
  const req=indexedDB.open('myfinance-private-local-v1',1);
  req.onupgradeneeded=()=>{if(!req.result.objectStoreNames.contains('private'))req.result.createObjectStore('private')};
  req.onsuccess=()=>resolve(req.result);req.onerror=()=>reject(req.error||Error('Lokaler Speicher konnte nicht geöffnet werden.'));req.onblocked=()=>reject(Error('Lokaler Speicher ist in einem anderen Fenster geöffnet.'));
 });
}
function cacheGet(key){
 return new Promise((resolve,reject)=>{let r=cacheInfo.db.transaction('private','readonly').objectStore('private').get(key);r.onsuccess=()=>resolve(r.result);r.onerror=()=>reject(r.error)});
}
function cacheWrite(entries,clear=false){
 return new Promise((resolve,reject)=>{let tr=cacheInfo.db.transaction('private','readwrite'),os=tr.objectStore('private');if(clear)os.clear();for(let [k,v] of entries)os.put(v,k);tr.oncomplete=()=>resolve();tr.onerror=()=>reject(tr.error||Error('Speichern fehlgeschlagen.'));tr.onabort=()=>reject(tr.error||Error('Speichern abgebrochen.'))});
}
function captureSnapshot(){
 let state={accountPolicies:normalizeAccountPolicies(st.accountPolicies),tx:st.tx,records:st.records,customCategories:st.customCategories,subCategories:st.subCategories,coverage:st.coverage,range:st.range,lastGoodRange:st.lastGoodRange,importName:st.importName,person:st.person,mail:st.mail,budget:st.budget,dashboardLayout:normalizeDashboardLayout(st.dashboardLayout),reportLayout:normalizeReportLayout(st.reportLayout),categoryRules:normalizeCategoryRules(st.categoryRules,allCategories())};
 return JSON.stringify({version:1,state,bank:{lastSync:bank.lastSync,lastSyncAt:bank.lastSyncAt||0,lastRange:bank.lastRange,lastMode:bank.lastMode||'history',syncMessage:bank.syncMessage,syncLog:bank.syncLog,failed:bank.failed,shortened:bank.shortened,failedIds:bank.failedIds,cooldowns:bank.cooldowns,autoSync:bank.autoSync||null},savedAt:Date.now()});
}
function saveLocalSnapshot(){
 const archived=saveArchiveSnapshot();
 if(!cacheInfo.ready)return archived;
 const payload=captureSnapshot();
 cacheQueue=cacheQueue.catch(()=>{}).then(async()=>{
  let key=await cacheGet('key');
  if(!key){key=await crypto.subtle.generateKey({name:'AES-GCM',length:256},false,['encrypt','decrypt']);await cacheWrite([['key',key]])}
  const iv=crypto.getRandomValues(new Uint8Array(12)),cipher=await crypto.subtle.encrypt({name:'AES-GCM',iv,additionalData:new TextEncoder().encode('MyFinance local snapshot v1')},key,new TextEncoder().encode(payload));
  await cacheWrite([['snapshot',{iv,cipher}]]);cacheInfo.saved=true;cacheInfo.error='';return true;
 }).catch(()=>{cacheInfo.error='Verschlüsselter lokaler Speicher nicht verfügbar.';return false});
 return Promise.all([cacheQueue,archived]).then(([local,server])=>local||server);
}
function clearLocalSnapshot(){
 cacheQueue=cacheQueue.catch(()=>{}).then(async()=>{if(cacheInfo.db)await cacheWrite([],true);cacheInfo.saved=false;cacheInfo.error='';cacheInfo.ready=!!cacheInfo.db;}).catch(()=>{cacheInfo.error='Lokaler Speicher konnte nicht gelöscht werden.';toast(cacheInfo.error);});return cacheQueue;
}
async function restoreLocalSnapshot(){
 try{
  cacheInfo.db=await cacheOpen();const snap=await cacheGet('snapshot');
  if(snap){
   const key=await cacheGet('key');if(!key)throw Error('Lokaler Schlüssel fehlt.');
   const bytes=await crypto.subtle.decrypt({name:'AES-GCM',iv:snap.iv,additionalData:new TextEncoder().encode('MyFinance local snapshot v1')},key,snap.cipher);
   const v=JSON.parse(new TextDecoder().decode(bytes)),d=v.state,custom=normalizeCustomCategories(d?.customCategories);
   if(v.version!==1||!d||!Array.isArray(d.tx)||d.tx.length>100000||d.tx.some(t=>!t||typeof t.id!=='string'||typeof t.name!=='string'||typeof t.date!=='string'||!Number.isFinite(t.amount)||!allCategories(custom).includes(t.category))||!d.records||typeof d.records!=='object')throw Error('Ungültiger lokaler Datenbestand.');
   const r=d.range&&validateRange(d.range.from,d.range.to)?d.range:null,good=d.lastGoodRange&&validateRange(d.lastGoodRange.from,d.lastGoodRange.to)?d.lastGoodRange:null;
   st={...st,...applyLocalAccountPolicies(d),dashboardLayout:normalizeDashboardLayout(d.dashboardLayout),reportLayout:normalizeReportLayout(d.reportLayout),categoryRules:normalizeCategoryRules(d.categoryRules,allCategories(custom)),customCategories:custom,subCategories:normalizeSubcategories(d.subCategories,d.tx,allCategories(custom)),range:r,lastGoodRange:good,coverage:applyLocalAccountPolicies(d).coverage,year:'all',period:'all',sourceFilter:'all',page:'home'};
   let b=v.bank||{};bank.autoSync=b.autoSync||bank.autoSync||null;bank.lastSyncAt=Number(b.lastSyncAt)||0;bank.lastSync=clean(b.lastSync);bank.lastRange=b.lastRange||null;bank.lastMode=b.lastMode||'history';bank.syncMessage=clean(b.syncMessage);bank.syncLog=Array.isArray(b.syncLog)?b.syncLog:[];bank.failed=Number(b.failed)||0;bank.shortened=Number(b.shortened)||0;bank.failedIds=Array.isArray(b.failedIds)?b.failedIds:[];bank.cooldowns=b.cooldowns&&typeof b.cooldowns==='object'?b.cooldowns:{};
   reconcileTransfers();refreshAutomaticCategories();cacheInfo.saved=true;
  }
  cacheInfo.ready=true;
 }catch(e){cacheInfo.error='Lokaler verschlüsselter Speicher nicht verfügbar. Das private Archiv wird separat geladen.'}
 finally{cacheInfo.loading=false}
}
async function initializeApp(result){
 render();await restoreLocalSnapshot();await loadArchive();await saveLocalSnapshot();
 if(result){
  history.replaceState(null,'',location.pathname);st.page='bank';
  bank.notice=({connected:'Bankfreigabe gespeichert. Wähle den gewünschten Zeitraum für den Abruf.',cancelled:'Die Bankfreigabe wurde abgebrochen oder nicht erteilt.',invalid:'Die Freigabe ist abgelaufen oder konnte nicht zugeordnet werden. Bitte starte erneut.',failed:'Die Bankfreigabe konnte nicht abgeschlossen werden. Bitte erneut versuchen.','not-authorized':'Keine Berechtigung. Verknüpfe dieses Konto zunächst im Enable-Banking-Control-Panel.'})[result]||'';
 }
 render();void checkForUpdate();setInterval(()=>{if(!document.hidden)void checkForUpdate()},120000);await refreshBankStatus();
}

document.addEventListener('visibilitychange',()=>{if(!document.hidden)void checkForUpdate();if(!document.hidden&&!modalState&&!bank.running&&!archiveInfo.loading&&!archiveInfo.busy&&cacheInfo.ready){void loadArchive().then(ok=>{if(ok){render();void saveLocalSnapshot();void refreshBankStatus()}})}});
// Special financial accounts remain part of the existing encrypted archive.
// Do not infer investment income from an unlabelled cash credit or gross sale proceeds.
const financeProviders={trade:'Trade Republic',hanseatic:'Hanseatic Bank'};
const financeLabels={interest:'Zinsen',dividend:'Dividenden',gain:'Realisierter Gewinn / Verlust',buy:'Wertpapierkauf',sale:'Wertpapierverkauf',transfer:'Ein- / Auszahlung',settlement:'Kreditkartenausgleich',unknown:'Ungeklärt',ordinary:'Sonstige Buchung'};
function financeProvider(value){const s=normalize(value);return s.startsWith('traderepublic')?'trade':s.startsWith('hanseatic')?'hanseatic':''}
function financeAccountType(a){
 const provider=financeProvider(a?.bank),name=normalize(a?.name);
 if(provider==='hanseatic'&&!/tagesgeld|spar|festgeld|giro/.test(name))return 'card';
 if(provider==='trade'&&/depot|wertpapier|securities/.test(name))return 'depot';
 return 'cash';
}
function financeDescription(t){return [t.name,t.purpose].filter(Boolean).join(' ')}
function financeType(t){
 const provider=financeProvider(t.source);if(!provider)return '';
 const sub=clean(t.subcategory),explicit=Object.keys(financeLabels).find(k=>financeLabels[k]===sub);
 if(t.manualCategory){
  if(explicit)return explicit;
  if(t.category==='Umbuchung')return 'transfer';
  return 'ordinary';
 }
 if(t.ownTransfer||t.autoTransfer||t.category==='Umbuchung')return 'transfer';
 const text=financeDescription(t);
 if(provider==='hanseatic')return /kreditkarten(?:abrechnung|ausgleich|rückzahlung|rueckzahlung)|kartenabrechnung|saldoausgleich|saldorückzahlung|saldorueckzahlung/i.test(text)?'settlement':'ordinary';
 if(/\b(?:dividenden?|ausschüttung|ausschuettung|dividend)\b/i.test(text)&&t.amount>0)return 'dividend';
 if(/\b(?:zinszahlung|zinsgutschrift|zinsen|interest)\b/i.test(text)&&t.amount>0)return 'interest';
 if(/\b(?:wertpapier|aktien|etf|sparplan)[ -]?(?:kauf|ausführung|ausfuehrung)|\b(?:buy|purchase|kauf)\b/i.test(text)&&t.amount<0)return 'buy';
 if(/\b(?:wertpapier|aktien|etf)[ -]?verkauf|\b(?:verkauf|sell|sale)\b/i.test(text)&&t.amount>0)return 'sale';
 if(/\b(?:einzahlung|auszahlung|umbuchung|deposit|withdrawal|top.?up)\b/i.test(text))return 'transfer';
 // Explicit card payments are ordinary consumption, not investments.
 if(/\b(?:kartenzahlung|card payment|karteneinkauf|cash withdrawal|bargeldabhebung)\b/i.test(text))return 'ordinary';
 return 'unknown';
}
function financeDuplicate(t){
 if(t.accountId||!financeProvider(t.source)||!normalize(t.source).endsWith('belegimport')||financeRecord('duplicate:'+t.id).keep===true)return false;
 return st.tx.some(b=>b.accountId&&financeProvider(b.source)===financeProvider(t.source)&&b.date===t.date&&Math.round(b.amount*100)===Math.round(t.amount*100));
}
function financeNeutral(t){return financeDuplicate(t)||['buy','sale','transfer','settlement','unknown'].includes(financeType(t))}

function financeCashAccounts(accounts){return (accounts||[]).filter(a=>financeAccountType(a)==='cash')}
function financeRows(provider,rows=selectedTx(true)){return rows.filter(t=>financeProvider(t.source)===provider)}
function financeSummary(rows){
 const totals={};let unknown=0;for(const t of rows){const type=financeType(t);if(!type||financeDuplicate(t))continue;if(type==='unknown')unknown++;totals[type]=(totals[type]||0)+Math.round(t.amount*100);}
 return {totals:Object.fromEntries(Object.entries(totals).map(([k,v])=>[k,v/100])),unknown};
}
function financeRecord(key){return st.records['finance:'+key]||{}}
function financeDocument(t){const r=financeRecord('document:'+t.id);return typeof r.description==='string'?r.description:''}
function financeLabel(t){if(financeDuplicate(t))return 'Mögliche Doppelbuchung';const kind=financeType(t);return kind&&kind!=='ordinary'?financeLabels[kind]:t.category}
function financeAccountRows(provider){const accounts=includedBankAccounts(bank.status?.accounts).filter(a=>financeProvider(a.bank)===provider);return accounts.length?'<div class="stat-list">'+accounts.map(a=>{const r=bank.balances[a.id],v=balanceLastGood(a,r),kind=financeAccountType(a);return '<div><span>'+esc(a.name+' '+(a.mask||''))+'<small class="sub">'+esc(kind==='card'?'Gemeldeter verfügbarer Kartenbetrag (kein Guthaben)':kind==='depot'?'Bankwert (nicht als Bargeld gerechnet)':'Verfügbares Guthaben')+(v?' · '+esc(balanceTime(v.fetchedAt)):'')+(r?.status!=='ok'?' · letzter / fehlender Stand':'')+'</small></span><b>'+(v?esc(balanceMoney(v.amount,v.currency)):'–')+'</b></div>'}).join('')+'</div>':'<p class="notice">Kein einbezogenes Konto verbunden.</p>'}
function financePage(){
 const tr=financeRows('trade'),hb=financeRows('hanseatic'),s=financeSummary(tr),portfolio=financeRecord('portfolio'),card=financeRecord('card'),money=(v)=>Number.isFinite(v)?eur(v):'–';
 const actions=(p)=>'<div class="row finance-actions">'+btn('Konto verbinden','finance-connect','primary','data-provider="'+p+'"','bank')+btn('PDF / CSV importieren','finance-import','soft','data-provider="'+p+'"','upload')+'</div>';
 const totals=(a)=>'<div class="stat-list">'+a.map(([name,value])=>'<div><span>'+esc(name)+'</span><b>'+esc(value)+'</b></div>').join('')+'</div>';
 const table=(rows)=>rows.length?'<div class="table-wrap"><table><thead><tr><th>Datum / Beschreibung</th><th>Art</th><th class="money">Betrag</th><th></th></tr></thead><tbody>'+[...rows].sort((a,b)=>b.date.localeCompare(a.date)).slice(0,100).map(t=>'<tr><td>'+datefmt(t.date)+'<div class="sub">'+esc(financeDocument(t)||financeDescription(t))+'</div></td><td>'+esc(financeLabel(t))+'</td><td class="money">'+eur(t.amount)+'</td><td>'+btn('Prüfen','finance-booking','small soft','data-id="'+esc(t.id)+'"')+'</td></tr>').join('')+'</tbody></table></div>'+(rows.length>100?'<p class="sub">100 neueste Buchungen. Alle Buchungen findest du unter Umsätze.</p>':''):'<p class="notice">Keine Buchungen im ausgewählten Zeitraum.</p>';
 const sums=s.totals,realized=tr.filter(t=>!financeDuplicate(t)&&financeType(t)==='sale'&&Number.isFinite(financeRecord('gain:'+t.id).value)),gains=realized.length?eur(realized.reduce((n,t)=>n+financeRecord('gain:'+t.id).value,0)):'–';
 const cash=balanceSummary(bank.status?.accounts||[],bank.balances),cashMoney=Object.entries(cash.totals).map(([c,v])=>balanceMoney(v,c)).join(' · ')||'–',duplicates=[...tr,...hb].filter(financeDuplicate).length;
 return heading('Kapital & Karten','Kreditkarten, Kapitalerträge und Depotwerte getrennt vom verfügbaren Guthaben.')+
 '<section class="card finance-panel"><h2>Vermögensübersicht</h2>'+totals([['Verfügbares Guthaben aller Geldkonten'+(!cash.complete?' (ggf. Teilsumme)':'')+(cash.stale?' · ältere Stände':''),cashMoney],['Depotwert ohne Cash · '+(portfolio.date?datefmt(portfolio.date):'nicht hinterlegt'),money(portfolio.value)],['Offene Kreditkartenverbindlichkeit · '+(card.date?datefmt(card.date):'nicht hinterlegt'),money(card.debt)]])+(duplicates?'<p class="notice">'+duplicates+' mögliche Doppelbuchungen zwischen Belegimport und Bankabruf sind vorläufig aus den Summen ausgeklammert. Bitte prüfe diese Buchungen.</p>':'')+'</section>'+
 '<div class="finance-sections"><section class="card finance-panel"><div class="card-header"><div><h2>Trade Republic</h2><p class="sub">Verrechnungskonto und Kapitalanlagen</p></div></div>'+actions('trade')+financeAccountRows('trade')+
 '<h3 class="section-title">Erträge im Zeitraum</h3>'+totals([['Zinsen',Object.hasOwn(sums,'interest')?eur(sums.interest):'–'],['Dividenden',Object.hasOwn(sums,'dividend')?eur(sums.dividend):'–'],['Bestätigte realisierte Gewinne / Verluste',gains],['Wertpapierkäufe (Kapitalanlage)',Object.hasOwn(sums,'buy')?eur(Math.abs(sums.buy)):'–'],['Verkaufserlöse (kein Gewinn)',Object.hasOwn(sums,'sale')?eur(sums.sale):'–']])+ 
 '<p class="notice">Bankdaten ohne Buchungstext bleiben ungeklärt und zählen bis zur Bestätigung weder als Einnahme noch als Ausgabe. Verkaufserlöse sind kein realisierter Gewinn.</p>'+
 (s.unknown?'<div class="callout">'+num(s.unknown)+' Buchungen müssen zugeordnet werden.</div>':'')+
 '<h3 class="section-title">Depotwert (manueller Stand)</h3>'+totals([['Depotwert',money(portfolio.value)],['Stand',portfolio.date?datefmt(portfolio.date):'Nicht hinterlegt']])+btn('Depotwert erfassen','finance-value','small soft','data-provider="trade"')+'<h3 class="section-title">Buchungen prüfen</h3>'+table(tr)+'</section>'+
 '<section class="card finance-panel"><div class="card-header"><div><h2>Hanseatic Bank</h2><p class="sub">Kreditkarte und Einkaufsumsätze</p></div></div>'+actions('hanseatic')+financeAccountRows('hanseatic')+
 '<h3 class="section-title">Kreditkartenübersicht</h3>'+totals([['Kartenausgaben netto',hb.some(isExpense)?eur(total(hb,-1)):'–'],['Offener Saldo (manuell)',money(card.debt)],['Kreditrahmen (manuell)',money(card.limit)],['Stand',card.date?datefmt(card.date):'Nicht hinterlegt']])+btn('Saldo & Kreditrahmen erfassen','finance-value','small soft','data-provider="hanseatic"')+
 '<p class="notice">Ein Kreditrahmen ist kein eigenes Guthaben. Prüfe Abrechnung und Gegenbuchung; eindeutige eigene Überträge werden ausgeschlossen.</p><h3 class="section-title">Buchungen prüfen</h3>'+table(hb)+'</section></div>';
}
function financeValueDialog(provider){
 const trade=provider==='trade',r=financeRecord(trade?'portfolio':'card');
 showModal(trade?'Depotwert erfassen':'Kreditkartensaldo erfassen','<form id="financevalueform" data-provider="'+provider+'"><div class="form-grid">'+(trade?field('Depotwert ohne Cash (€)','value',r.value??'','number','required min="0" step="0.01"'):field('Offener Saldo / Verbindlichkeit (€)','debt',r.debt??'','number','required min="0" step="0.01"')+field('Kreditrahmen (€)','limit',r.limit??'','number','required min="0" step="0.01"'))+field('Datum des Auszugs','date',r.date||berlinToday(),'date','required max="'+berlinToday()+'"')+'</div><p class="sub">Manuelle Werte bleiben mit Datum getrennt vom Bankkontostand gespeichert.</p><button class="btn primary" type="submit">Speichern</button></form>');
}
function financeBookingDialog(t){
 const provider=financeProvider(t.source),types=provider==='trade'?['unknown','interest','dividend','buy','sale','transfer','ordinary']:['ordinary','settlement','transfer'];
 const current=financeType(t),gain=financeRecord('gain:'+t.id);
 showModal('Buchung zuordnen','<p><b>'+esc(financeDocument(t)||financeDescription(t))+'</b><br>'+datefmt(t.date)+' · '+eur(t.amount)+'</p><form id="financebookingform" data-id="'+esc(t.id)+'"><label class="field"><span>Buchungsart</span><select name="kind">'+types.map(k=>'<option value="'+k+'" '+(current===k?'selected':'')+'>'+esc(financeLabels[k])+'</option>').join('')+'</select></label>'+(provider==='trade'?field('Realisierter Gewinn / Verlust laut Abrechnung (€; nur bei Verkauf)','gain',gain.value??'','number','step="0.01"'):'')+(financeDuplicate(t)?'<label class="field"><span><input type="checkbox" name="keep"> Eigenständige Buchung bestätigen (keine Doppelbuchung)</span></label>':'')+'<p class="sub">Ungeklärte Beträge, Ein-/Auszahlungen und Wertpapiergeschäfte zählen nicht zu den laufenden Einnahmen/Ausgaben. Ein Gewinn muss aus dem Abrechnungsbeleg stammen.</p><button class="btn primary" type="submit">Zuordnung speichern</button></form>',btn('Allgemeine Kategorie bearbeiten','txedit','soft','data-id="'+esc(t.id)+'"'));
}
function financeSetKind(t,kind,description=''){
 const previous=t.category,oldPartner=st.tx.find(x=>x.id===t.transferPartner);
 if(kind==='interest'||kind==='dividend'){if(t.amount<=0)throw Error('Zinsen oder Dividenden müssen eine positive Gutschrift sein.');t.category='Einnahmen'}
 else if(kind==='buy'||kind==='sale'||kind==='transfer'||kind==='settlement'||kind==='unknown'){if(kind==='buy'&&t.amount>=0||kind==='sale'&&t.amount<=0)throw Error('Das Vorzeichen passt nicht zur Buchungsart.');t.category='Umbuchung'}
 else t.category=categoryStandard({...t,name:description||t.name,purpose:description||t.purpose});
 if(oldPartner&&previous==='Umbuchung'&&t.category!=='Umbuchung'){oldPartner.category=oldPartner.baseCategory||categorize(oldPartner.name,oldPartner.purpose,oldPartner.amount);oldPartner.manualCategory=true;oldPartner.categoryChangedAt=Date.now();delete oldPartner.transferPartner;delete oldPartner.autoTransfer;}
 t.subcategory=kind==='ordinary'?'':financeLabels[kind];t.manualCategory=true;t.categoryChangedAt=Date.now();t.categoryOrigin='manual';t.baseCategory=t.category;delete t.autoTransfer;delete t.transferReason;delete t.transferPartner;delete t.categoryRuleKey;
}

// PDF data is extracted locally. The editable preview is mandatory and no PDF is uploaded.
// Conservative row parser: only labelled, date-leading movements with an unambiguous EUR amount.
// Rows not recognized remain in the extracted text for manual correction.
function financeStatementDate(value){
 const direct=parseDate(value);if(direct)return direct;
 const m=String(value).match(/^(\d{1,2})\.?\s+([A-Za-zÄÖÜäöü]+)\.?\s+(\d{4})$/);if(!m)return '';
 const months=[/^(jan)/i,/^(feb)/i,/^(m[aä]r|mar)/i,/^(apr)/i,/^(mai|may)/i,/^(jun)/i,/^(jul)/i,/^(aug)/i,/^(sep)/i,/^(okt|oct)/i,/^(nov)/i,/^(dez|dec)/i];
 const n=months.findIndex(r=>r.test(m[2]));return n<0?'':parseDate(m[3]+'-'+String(n+1).padStart(2,'0')+'-'+m[1].padStart(2,'0'));
}
function financeStatementRows(text,provider){
 const rows=[];let skipped=0,tableOrder='';
 for(const raw of String(text||'').split(/\r?\n/)){
  const line=raw.trim(),head=normalize(line),m=line.match(/^(\d{1,2}[.\/-]\d{1,2}[.\/-]\d{2,4}|\d{4}-\d{2}-\d{2}|\d{1,2}\.?\s+[A-Za-zÄÖÜäöü]+\.?\s+\d{4})\s+(.+)$/);
  if(!m){
   const incoming=head.search(/zahlungseingang|gutschrift|moneyin|credit/),outgoing=head.search(/zahlungsausgang|belastung|moneyout|debit/),balance=head.search(/saldo|balance/);
   if(incoming>=0&&outgoing>=0&&balance>Math.max(incoming,outgoing))tableOrder=incoming<outgoing?'in-out':'out-in';
   continue;
  }
  const date=financeStatementDate(m[1]),body=m[2];
  if(!date||/\b(?:saldo|balance|übertrag|uebertrag|kontostand|anfangsbestand|endbestand|kreditrahmen|vortrag)\b/i.test(body)){skipped++;continue}
  const amounts=[...body.matchAll(/(?:^|\s)([+\-−]?\s*(?:\d{1,3}(?:[. ]\d{3})+|\d+)[,.]\d{2}\s*(?:EUR|€)?\s*[-+]?)(?=\s|$)/gi)];
  if(!amounts.length||amounts.length>3||amounts.length>1&&!tableOrder){skipped++;continue}
  const a=amounts[0],description=(body.slice(0,a.index)+(amounts.length===1?body.slice(a.index+a[0].length):'')).trim();let value=parseAmount(a[1].trim());
  if(!description||!Number.isFinite(value)||/\b(?:USD|GBP|CHF|PLN)\b/i.test(body)){skipped++;continue}
  let explicit=/[+\-−]/.test(a[1]);
  if(amounts.length===3&&tableOrder){const second=parseAmount(amounts[1][1].trim());if(!Number.isFinite(second)||value<0||second<0||!!value===!!second){skipped++;continue}value=tableOrder==='in-out'?value-second:second-value;explicit=true;}
  if(!explicit){
   if(/dividende|zinsgutschrift|zinszahlung|gutschrift|erstattung|einzahlung|deposit|verkauf|sell|refund|kreditkartenausgleich/i.test(description))value=Math.abs(value);
   else if(/kauf|buy|zahlung|auszahlung|withdrawal|belastung|lastschrift|gebühr/i.test(description))value=-Math.abs(value);
   else{skipped++;continue}
  }
  if(!value){skipped++;continue}
  rows.push({date,description,amount:value});
 }
 return {rows,skipped};
}
function financeCsvRows(rows){return ['Buchungsdatum;Empfänger;Betrag EUR;Verwendungszweck',...rows.map(r=>[r.date,r.description,r.amount.toFixed(2).replace('.',','),r.description].map(csvcell).join(';'))].join('\n')}
let financeImportState=null;
function financeImportDialog(provider){
 if(!financeProviders[provider])return;
 if(!bank.status)return toast('Bitte warte auf den Kontostatus oder aktualisiere ihn unter Konten.');
 const accounts=(bank.status?.accounts||[]).filter(a=>financeProvider(a.bank)===provider),active=accounts.filter(isAccountIncluded);
 if(accounts.length&&!active.length)return toast('Dieses Konto ist ausgeschlossen. Bitte zuerst bewusst wieder einbeziehen.');
 financeImportState={provider,accounts:active.map(a=>a.id)};
 showModal(financeProviders[provider]+' · Belegimport','<p class="notice">'+(active.length?'Bei einer Bankverbindung werden nur eindeutig vorhandene Buchungen anhand Datum und Betrag ergänzt. Nicht zuordenbare Zeilen bleiben unverändert.':'Ohne Bankverbindung werden bestätigte Buchungen als eigener Belegimport ergänzt. Bei späterer Bankanbindung müssen mögliche Doppelbuchungen geprüft werden.')+'</p>'+
 (active.length?'<label class="field"><span>Verknüpftes Konto</span><select id="financeimportaccount">'+active.map(a=>'<option value="'+esc(a.id)+'">'+esc(accountSource(a))+'</option>').join('')+'</select></label>':'')+
 '<label class="field"><span>Kontoauszug (PDF) oder Umsatzdatei (CSV)</span><input id="financefile" type="file" accept=".pdf,.csv,.txt,application/pdf,text/csv,text/plain"></label><p class="sub" id="financefileinfo">Datei wird ausschließlich im Browser verarbeitet. Keine Übertragung des PDF-Dokuments.</p><form id="financepreviewform"><label class="field"><span>Erkannte Zeilen (CSV) – kontrollieren und bei Bedarf bearbeiten</span><textarea rows="7" name="csv" required placeholder="Buchungsdatum;Empfänger;Betrag EUR;Verwendungszweck"></textarea></label><details><summary>Extrahierter PDF-Text / manuelle Prüfung</summary><pre class="finance-extracted" id="financeextracted"></pre></details><div class="row"><button class="btn primary" type="submit">Vorschau prüfen</button>'+btn('CSV-Vorlage','sample','small')+'</div></form>');
}
async function financeReadFile(file){
 const state=financeImportState,form=$('#financepreviewform');if(!file||!state||!form)return;
 const info=$('#financefileinfo'),extracted=$('#financeextracted');info.textContent='Datei wird gelesen…';
 try{
  if(file.size>20*1024*1024)throw Error('Datei ist größer als 20 MB.');
  if(/\.pdf$/i.test(file.name)||file.type==='application/pdf'){
   const pdfjs=await import('/vendor/pdfjs/pdf.min.mjs');pdfjs.GlobalWorkerOptions.workerSrc='/vendor/pdfjs/pdf.worker.min.mjs';
   const task=pdfjs.getDocument({data:new Uint8Array(await file.arrayBuffer()),isEvalSupported:false,useSystemFonts:false,disableFontFace:true,useWorkerFetch:true,enableXfa:false,stopAtErrors:true,cMapUrl:'/vendor/pdfjs/cmaps/',cMapPacked:true,standardFontDataUrl:'/vendor/pdfjs/standard_fonts/',wasmUrl:'/vendor/pdfjs/wasm/'});const doc=await task.promise;
   const pages=[];
   try{if(doc.numPages>120)throw Error('Bitte maximal 120 PDF-Seiten pro Import auswählen.');
    for(let i=1;i<=doc.numPages;i++){const page=await doc.getPage(i),content=await page.getTextContent(),lines=[];
     for(const item of content.items){if(!item.str||!item.transform)continue;const y=item.transform[5],x=item.transform[4],line=lines.find(r=>Math.abs(r.y-y)<2);if(line)line.parts.push({x,s:item.str});else lines.push({y,parts:[{x,s:item.str}]})}
     pages.push(lines.sort((a,b)=>b.y-a.y).map(l=>l.parts.sort((a,b)=>a.x-b.x).map(p=>p.s).join(' ')).join('\n'));
    }
   }finally{await task.destroy()}
   if(financeImportState!==state||!form.isConnected)return;
   const text=pages.join('\n'),parsed=financeStatementRows(text,state.provider);
   extracted.textContent=text.slice(0,180000);
   form.elements.csv.value=financeCsvRows(parsed.rows);
   info.textContent=parsed.rows.length+' eindeutige Zeilen erkannt; '+parsed.skipped+' datierte Zeilen nicht automatisch übernommen. Bitte vollständig mit dem Original vergleichen. Mehrspaltige Beträge, Salden oder gescannte Dokumente ggf. manuell als CSV ergänzen. '+(!text.trim()?'Bild-PDF: bitte Zeilen manuell erfassen.':'');
  }else{const buffer=await file.arrayBuffer();let text=new TextDecoder('utf-8').decode(buffer);if(text.includes('\uFFFD'))text=new TextDecoder('windows-1252').decode(buffer);if(financeImportState!==state||!form.isConnected)return;form.elements.csv.value=text;info.textContent='CSV geladen. Bitte Vorzeichen und Inhalt prüfen.'}
  state.name=file.name;
 }catch(e){if(financeImportState===state&&form.isConnected)info.textContent='Datei konnte nicht vollständig gelesen werden: '+e.message+' Du kannst die Zeilen als CSV manuell eintragen.'}
}
function financeMatchPlan(rows,existing,accountId){
 const keys=t=>t.date+'|'+Math.round(t.amount*100),sourceRows=new Map(),targetRows=new Map();
 for(const t of rows){const k=keys(t);sourceRows.set(k,(sourceRows.get(k)||0)+1)}
 for(const t of existing.filter(x=>x.accountId===accountId)){const k=keys(t);if(!targetRows.has(k))targetRows.set(k,[]);targetRows.get(k).push(t)}
 return rows.map(t=>{const k=keys(t),matches=targetRows.get(k)||[];return {row:t,match:sourceRows.get(k)===1&&matches.length===1?matches[0]:null}})
}
function financePreview(form){
 if(bank.running||archiveInfo.loading||cacheInfo.loading)throw Error('Bitte warte bis der Abruf abgeschlossen ist.');
 const state=financeImportState,provider=state?.provider;if(!provider)throw Error('Bitte Belegimport erneut öffnen.');
 const linked=$('#financeimportaccount')?.value||'',account=linked?includedBankAccounts(bank.status?.accounts).find(a=>a.id===linked):null;
 if(linked&&!account)throw Error('Dieses Konto ist nicht verfügbar.');
 const old=st.importSource;let parsed;try{st.importSource=account?accountSource(account):financeProviders[provider]+' · Belegimport';parsed=parseCSV(form.elements.csv.value)}finally{st.importSource=old}
 if(parsed.tx.some(t=>t.date>berlinToday()))throw Error('Der Import enthält Buchungen mit Datum in der Zukunft.');
 const plan=linked?financeMatchPlan(parsed.tx,st.tx,linked):parsed.tx.map(row=>({row,match:null}));
 state.plan=plan;state.linked=linked;state.skipped=parsed.skipped;
 // Preview everything before applying. Rows with ambiguous matches are never written.
 showModal('Belegimport bestätigen','<p class="notice">'+num(plan.length)+' gültige Zeilen · '+num(parsed.skipped)+' übersprungen. '+(linked?num(plan.filter(p=>p.match).length)+' eindeutige Zuordnungen; übrige Zeilen werden nicht hinzugefügt.':'Vorhandene identische Belegzeilen werden nicht nochmals hinzugefügt.')+'</p><div class="table-wrap"><table><thead><tr><th>Datum / Beschreibung</th><th>Betrag</th><th>Erkannte Art</th><th>Status</th></tr></thead><tbody>'+plan.slice(0,300).map(p=>'<tr><td>'+datefmt(p.row.date)+'<div class="sub">'+esc(financeDescription(p.row))+'</div></td><td>'+eur(p.row.amount)+'</td><td>'+esc(financeLabel(p.row))+'</td><td>'+(!linked?'Belegimport':p.match?'Zuordnung möglich':'Keine eindeutige Zuordnung')+'</td></tr>').join('')+'</tbody></table></div>'+(plan.length>300?'<p class="notice">Bitte teile die Datei auf maximal 300 Buchungen auf, damit jede Zeile geprüft werden kann.</p>':''),btn('Import bestätigen','finance-accept','primary',plan.length>300||!plan.length?'disabled':'')+btn('Abbrechen','close'));
}
async function financeAccept(){
 const state=financeImportState;if(!state?.plan||state.plan.length>300||bank.running||archiveInfo.loading||cacheInfo.loading)return toast('Bitte warte, bis der Datenabruf beendet ist.');
 let added=0,matched=0,ignored=0;
 if(state.linked){
  if(!includedBankAccounts(bank.status?.accounts).some(a=>a.id===state.linked))return toast('Konto nicht verfügbar.');
  for(const p of financeMatchPlan(state.plan.map(p=>p.row),st.tx,state.linked)){
   if(!p.match){ignored++;continue}
   const t=p.match,description=financeDescription(p.row),kind=financeType(p.row);
   // Enrich only the user's display metadata; preserve the immutable bank fingerprint.
   st.records['finance:document:'+t.id]={description,updatedAt:Date.now()};
   if(!t.manualCategory&&kind!=='unknown')financeSetKind(t,kind||'ordinary',description);
   matched++;
  }
 }else{
  const existing=new Map(),seen=new Map();for(const t of st.tx)existing.set(txKey(t),(existing.get(txKey(t))||0)+1);
  // An import cannot silently bypass a connected or excluded account.
  if((bank.status?.accounts||[]).some(a=>financeProvider(a.bank)===state.provider))return toast('Konto erkannt. Bitte den Import mit dem verknüpften Konto erneut öffnen.');
  for(const {row:t} of state.plan){const k=txKey(t),n=(seen.get(k)||0)+1;seen.set(k,n);if(n<=(existing.get(k)||0)){ignored++;continue}st.tx.push(t);added++}
 }
 reconcileTransfers();refreshAutomaticCategories();financeImportState=null;closeModal();render();await saveLocalSnapshot();toast(added+' Buchungen ergänzt · '+matched+' zugeordnet · '+ignored+' unverändert.'+(archiveInfo.error?' Archiv bitte prüfen.':''));
}
document.addEventListener('change',e=>{if(e.target.id==='financefile')void financeReadFile(e.target.files?.[0])});
document.addEventListener('click',async e=>{const t=e.target.closest('[data-action]');if(!t)return;try{
 switch(t.dataset.action){
 case 'finance-connect':{const provider=t.dataset.provider;if(!financeProviders[provider])return;if(!bank.status?.configured)return bankSetupDialog();bank.country='DE';bank.psuType='personal';bankPicker(financeProviders[provider]);break}
 case 'finance-import':financeImportDialog(t.dataset.provider);break;
 case 'finance-value':financeValueDialog(t.dataset.provider);break;
 case 'finance-booking':{const row=st.tx.find(r=>r.id===t.dataset.id);if(row)financeBookingDialog(row);break}
 case 'finance-accept':t.disabled=true;await financeAccept();break;
 }
 }catch(err){t.disabled=false;toast(err.message)}});
document.addEventListener('submit',async e=>{
 const f=e.target;if(!['financevalueform','financebookingform','financepreviewform'].includes(f.id))return;e.preventDefault();
 try{
  if(f.id==='financepreviewform'){financePreview(f);return}
  if(bank.running||archiveInfo.loading||cacheInfo.loading)throw Error('Bitte warte, bis die Daten verfügbar sind.');
  const d=Object.fromEntries(new FormData(f));
  if(f.id==='financevalueform'){
   if(!parseDate(d.date)||d.date>berlinToday())throw Error('Bitte gültiges Datum eingeben.');
   const trade=f.dataset.provider==='trade',values=trade?{value:Number(d.value)}:{debt:Number(d.debt),limit:Number(d.limit)};
   if(Object.values(values).some(v=>!Number.isFinite(v)||v<0)||trade&&!d.value||!trade&&(!d.debt||!d.limit))throw Error('Bitte gültige Werte eingeben.');
   st.records['finance:'+(trade?'portfolio':'card')]={...values,date:d.date,updatedAt:Date.now()};
  }else{
   const t=st.tx.find(r=>r.id===f.dataset.id);if(!t||!financeProvider(t.source)||!Object.hasOwn(financeLabels,d.kind)||d.kind==='gain')throw Error('Buchung nicht verfügbar.');
   const gain=d.gain===''||d.gain===undefined?null:Number(d.gain);
   if(gain!==null&&(!Number.isFinite(gain)||d.kind!=='sale'))throw Error('Gewinn / Verlust nur bei einem Verkauf erfassen.');
   financeSetKind(t,d.kind,financeDocument(t));if(d.keep&&financeDuplicate(t))st.records['finance:duplicate:'+t.id]={keep:true,updatedAt:Date.now()};st.records['finance:gain:'+t.id]={value:gain,updatedAt:Date.now()};
   reconcileTransfers();refreshAutomaticCategories();
  }
  closeModal();render();await saveLocalSnapshot();toast(archiveInfo.error?'Gespeichert · Archiv bitte prüfen.':'Gespeichert.');
 }catch(err){toast(err.message)}
});

void initializeApp(callbackResult);
