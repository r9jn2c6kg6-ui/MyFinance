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

export {categoryLearningKeys,categoryLearningIndex,categorySuggestion,refreshCategoryAssignments,mergeProtectedCategory};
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
   if(!t.ownTransfer){let matches=Object.entries(state.records||{}).filter(([,v])=>v.contract==='yes'&&!v.ended&&matchesRule(t,v.matchRule));if(matches.length===1){t.contractChoice='yes';t.contractGroup=matches[0][0];t.contractChangedAt=now;}}
   state.tx.push(t);added++;continue;
  }
  const fields=['date','name','amount','purpose','iban','bic','source','ownTransfer','ownParty','ownAccountId'];const different=fields.some(f=>previous[f]!==t[f]);
  if(different){changed++;for(const f of fields)previous[f]=t[f];if(!categoryProtected(previous)){if(previous.categoryOrigin!=='history'||t.ownTransfer){previous.category=t.category;previous.baseCategory=t.category;if(t.ownTransfer){delete previous.categoryOrigin;delete previous.categoryReason;delete previous.subcategory;}}if(t.ownTransfer){previous.category='Umbuchung';previous.autoTransfer=true;previous.transferReason='Eigene Gegenkonto-IBAN';}else if(previous.autoTransfer){delete previous.autoTransfer;delete previous.transferReason;delete previous.transferPartner;}}}
 }
 refreshCategoryAssignments(state);state.importName='Bankabruf & manuelle Importe';return {added,changed};
}
export function recordBackgroundCoverage(state,account,from,to,rows,partial){const dates=rows.map(t=>t.date).sort();if(partial){if(!dates.length)return;from=dates[0];to=dates.at(-1)}const source=accountSource(account),limited=!!dates.length&&(Date.parse(dates[0])-Date.parse(from))/864e5>45;state.coverage=(state.coverage||[]).filter(c=>!(c.source===source&&((c.from===from&&c.to===to&&!!c.partial===!!partial)||(!partial&&from<=c.from&&to>=c.to))));state.coverage.push({source,from,to,limited,partial:!!partial});}
export function newestAutoStatus(previous,next){return Number(previous?.updatedAt||0)>Number(next?.updatedAt||0)?previous:next||previous||null;}
