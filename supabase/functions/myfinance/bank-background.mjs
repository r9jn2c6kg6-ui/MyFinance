// Server-side incremental import for the authenticated user's private archive.
const clean=s=>String(s||'').trim();
const normalize=s=>clean(s).toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/[^a-z0-9]/g,'');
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
 ['disney',/\bdisney\b/,'Streaming & Abos'],['dazn',/\bdazn\b/,'Streaming & Abos'],['prime-video',/\bprime\s+video\b/,'Streaming & Abos'],['youtube-premium',/\byoutube\s+premium\b/,'Streaming & Abos'],['openai',/\bopenai\b|\bchatgpt\b/,'Streaming & Abos'],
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
 const processor=paymentProcessor(t.name),payee=processor||normalize(t.name),sig=purposeSignature(t.purpose),merchant=purposeMerchant(t.purpose);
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
 const k=categoryRuleKey(t),r=k&&Array.isArray(rules)&&rules.find(x=>x.key===k);
 if(!r)return false;t.category=r.category;t.subcategory=r.subcategory||'';t.manualCategory=true;t.categoryChangedAt=r.updatedAt;t.categoryRuleKey=k;return true;
}
function categorize(name,purpose,amount){let t=(name+' '+purpose).toLowerCase();if(amount>0)return 'Einnahmen';const merchant=paymentProcessor(name)&&purposeMerchant(purpose);if(merchant)return merchant[1];let rules=[['Wohnen & Miete',/miete|vermieter|hausverwaltung|wohnungsbau|mietzahlung/],['Versicherungen',/versicherung|allianz|huk|axa |devk|vgh|verti|cosmosdirekt|ergo|r\+v/],['Energie & Nebenkosten',/strom|stadtwerk|e\.on|vattenfall|gasversorgung|wasserwerk|energie|abschlag.*gas/],['Internet & Mobilfunk',/telekom|vodafone|mobilfunk|internet|o2 |1&1|freenet|sim.de/],['Streaming & Abos',/joyn|netflix|spotify|disney|prime video|dazn|sky |apple\.com\/bill|youtube premium|abo.*stream|chatgpt|openai/],['Lebensmittel',/aldi|lidl|rewe|edeka|netto|penny|kaufland|supermarkt|lebensmittel|bäckerei|baeckerei/],['Beauty & Pflege',/rossmann|dm drogerie|douglas|parfüm|parfum|friseur|frisör|frisoer|barber|kosmetik|beauty/],['Auto & Mobilität',/tankstelle|aral|shell|jet |autohaus|kfz|parkhaus|fahrzeug|leasing|bahn|laden.*auto|enbw mobil/],['Gesundheit',/apothek|arzt|zahnarzt|physio|krankenkasse|gesundheit/],['Finanzen & Gebühren',/kreditrate|darlehen|kontoführung|kontofuehrung|gebühr|gebuehr|zins/],['Freizeit & Gastronomie',/restaurant|café|cafe|lieferando|kino|fitness|hotel|gasthaus|burger|bistro|mcdonald/],['Shopping',/amazon|zalando|ikea|ebay|otto|shop|paypal/]];return rules.find(r=>r[1].test(t))?.[0]||'Sonstiges'}
function reference(s){return clean(s).match(/(?:kundennummer|kunden[- ]?(?:nr\.?|nummer)|kdnr\.?|kd[- ]?nr\.?|customer[- ]?id|vertrags[- ]?(?:nr\.?|nummer)|policennummer|versicherungsschein(?:nummer)?|mandatsreferenz|mandat[- ]?ref|mref|kundenkonto)\s*[:=\/\-]?\s*([A-Z0-9][A-Z0-9.\/_-]{2,35})/i)?.[1]?.replace(/[.,]$/,'')||''};
export const accountSource=ac=>ac.bank+' · '+ac.name+' '+ac.mask;
export const berlinDay=(now=new Date())=>new Intl.DateTimeFormat('sv-SE',{timeZone:'Europe/Berlin',year:'numeric',month:'2-digit',day:'2-digit'}).format(now);
export function shiftDay(day,delta){let d=new Date(day+'T00:00:00Z');d.setUTCDate(d.getUTCDate()+delta);return d.toISOString().slice(0,10)}
export function dailyRange(state,account,today){let latest=(state.coverage||[]).filter(c=>c.source===accountSource(account)&&!c.partial).map(c=>c.to).filter(d=>/^\d{4}-\d{2}-\d{2}$/.test(d)&&Number.isFinite(Date.parse(d))).sort().at(-1);if(!latest)latest=state.tx.filter(t=>t.accountId===account.id).map(t=>t.date).sort().at(-1);return {from:latest? [shiftDay(latest>today?today:latest,-6),shiftDay(today,-365)].sort().at(-1):shiftDay(today,-29),to:today};}
const identity=t=>t.externalRef?t.accountId+'|ref|'+t.externalRef:[t.accountId,'',t.date,normalize(t.name),t.amount,clean(t.purpose),t.iban].join('|');
function matchesRule(t,rule){return !!rule&&t.amount<0&&rule.name===normalize(t.name)&&(rule.accountId&&t.accountId?rule.accountId===t.accountId:rule.source===t.source)&&(rule.ref?reference(t.purpose).toLowerCase()===rule.ref:!reference(t.purpose)&&Math.round(t.amount*100)===rule.amount)}
export {categoryRuleKey,normalizeCategoryRules,mergeCategoryRules,applyCategoryRule,categorize,paymentProcessor,purposeMerchant};
export function mergeBackgroundRows(state,rows,now=Date.now()){
 const existing=new Map(),seen=new Map();let added=0,changed=0;
 for(const t of state.tx)if(t.accountId){const k=identity(t);if(!existing.has(k))existing.set(k,[]);existing.get(k).push(t)}
 for(const r of rows){const t={id:crypto.randomUUID(),date:r.date,name:clean(r.name)||'Unbekannter Empfänger',amount:Math.round(r.amount*100)/100,purpose:clean(r.purpose),iban:clean(r.iban).replace(/\s/g,'').toUpperCase(),bic:clean(r.bic).toUpperCase(),category:categorize(r.name,r.purpose,r.amount),source:clean(r.source),accountId:r.accountId,externalRef:r.reference||'',ownTransfer:!!r.ownTransfer,ownParty:!!r.ownParty,ownAccountId:r.ownAccountId||''};
  const k=identity(t),n=(seen.get(k)||0)+1;seen.set(k,n);if(t.externalRef&&n>1)continue;
  const previous=(existing.get(k)||[])[n-1];if(!previous){
   if(t.ownTransfer){t.baseCategory=t.category;t.category='Umbuchung';t.transferReason='Eigene Gegenkonto-IBAN';t.autoTransfer=true;}
   if(!t.ownTransfer){applyCategoryRule(t,state.categoryRules);let matches=Object.entries(state.records||{}).filter(([,v])=>v.contract==='yes'&&!v.ended&&matchesRule(t,v.matchRule));if(matches.length===1){t.contractChoice='yes';t.contractGroup=matches[0][0];t.contractChangedAt=now;}}
   state.tx.push(t);added++;continue;
  }
  const fields=['date','name','amount','purpose','iban','bic','source','ownTransfer','ownAccountId'];const different=fields.some(f=>previous[f]!==t[f]);
  if(different){changed++;for(const f of fields)previous[f]=t[f];if(!previous.manualCategory){previous.category=t.category;previous.baseCategory=t.category;if(t.ownTransfer){previous.category='Umbuchung';previous.autoTransfer=true;previous.transferReason='Eigene Gegenkonto-IBAN';}else if(previous.autoTransfer){delete previous.autoTransfer;delete previous.transferReason;delete previous.transferPartner;}if(!t.ownTransfer)applyCategoryRule(previous,state.categoryRules);}}
 }
 state.importName='Bankabruf & manuelle Importe';return {added,changed};
}
export function recordBackgroundCoverage(state,account,from,to,rows,partial){const dates=rows.map(t=>t.date).sort();if(partial){if(!dates.length)return;from=dates[0];to=dates.at(-1)}const source=accountSource(account),limited=!!dates.length&&(Date.parse(dates[0])-Date.parse(from))/864e5>45;state.coverage=(state.coverage||[]).filter(c=>!(c.source===source&&((c.from===from&&c.to===to&&!!c.partial===!!partial)||(!partial&&from<=c.from&&to>=c.to))));state.coverage.push({source,from,to,limited,partial:!!partial});}
export function newestAutoStatus(previous,next){return Number(previous?.updatedAt||0)>Number(next?.updatedAt||0)?previous:next||previous||null;}
