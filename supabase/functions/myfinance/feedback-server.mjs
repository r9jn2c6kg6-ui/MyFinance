// Called only after the Edge entry point has verified the owner with AAL2.
import {seal,unseal} from './bank-server.mjs';
const uuid=/^[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$/i;
const out=(data,status=200)=>new Response(JSON.stringify(data),{status,headers:{'Content-Type':'application/json; charset=utf-8','Cache-Control':'private, no-store','X-Content-Type-Options':'nosniff'}});
const categories=['Fehler','Verbesserung','Frage','Sonstiges'];
export function validateFeedback(body){
 const id=typeof body?.id==='string'?body.id:'',title=typeof body?.title==='string'?body.title.trim():'',description=typeof body?.description==='string'?body.description.trim():'',page=typeof body?.page==='string'?body.page.slice(0,40):'',version=typeof body?.version==='string'?body.version.slice(0,40):'',screenshot=body?.screenshot||null;
 const category=body?.category===undefined?'Fehler':body.category;
 if(!categories.includes(category))throw Error('Bitte eine gültige Kategorie auswählen.');
 if(!uuid.test(id)||!title||title.length>160||!description||description.length>4000)throw Error('Bitte Betreff und Fehlerbeschreibung eingeben.');
 if(screenshot&&(typeof screenshot!=='string'||screenshot.length>1500000||!/^data:image\/jpeg;base64,\/9j\/[A-Za-z0-9+/=]+$/.test(screenshot)))throw Error('Screenshot ist zu groß oder hat ein ungültiges Bildformat.');
 return {id,title,description,page,version,screenshot,category};
}
export async function feedbackHandler(req,action,env,user,rpc){
 const url=new URL(req.url);
 const id=url.searchParams.get('id');
 const call=(op,id=null,meta=null,image=null)=>rpc('mf_feedback',{p_action:op,p_id:id,p_meta:meta,p_image:image});
 const unpack=async (row,includeImage=false)=>{
  const meta=await unseal(env,user,'feedback:'+row.id+':meta',row.sealed_meta);
  return {id:row.id,createdAt:row.created_at,resolved:!!row.resolved,hasImage:includeImage?!!row.sealed_image:!!row.has_image,...meta,category:categories.includes(meta.category)?meta.category:(categories.includes(meta.title)?meta.title:'Fehler'),...(includeImage&&row.sealed_image?{screenshot:await unseal(env,user,'feedback:'+row.id+':image',row.sealed_image)}:{})};
 };
 try{
  if(action==='feedback-create'&&req.method==='POST'){
   const raw=await req.text();if(raw.length>1550000)return out({error:'Screenshot ist zu groß.'},413);
   let v;try{v=validateFeedback(JSON.parse(raw))}catch(e){return out({error:e.message},400)}
   const {id,title,description,page,version,screenshot,category}=v;
   const meta=await seal(env,user,'feedback:'+id+':meta',{title,description,page,version,category});
   const image=screenshot?await seal(env,user,'feedback:'+id+':image',screenshot):null;
   const row=await call('create',id,meta,image);if(!row)return out({error:'Meldung konnte nicht gespeichert werden.'},500);
   return out({ok:true,id:row.id,createdAt:row.created_at});
  }
  if(action==='feedback-list'&&req.method==='GET'){
   const rows=await call('list');return out({reports:await Promise.all((rows||[]).map(row=>unpack(row)))});
  }
  if(action==='feedback-detail'&&req.method==='GET'){
   if(!uuid.test(id||''))return out({error:'Ungültige Meldungsnummer.'},400);
   const row=await call('detail',id);return row?out(await unpack(row,true)):out({error:'Meldung nicht gefunden.'},404);
  }
  if(action==='feedback-resolve'&&req.method==='POST'){
   const body=await req.json();if(!uuid.test(body?.id||''))return out({error:'Ungültige Meldungsnummer.'},400);
   const row=await call('resolve',body.id);return row?out({ok:true}):out({error:'Meldung nicht gefunden.'},404);
  }
  return out({error:'Unbekannte Aktion.'},404);
 }catch{return out({error:'Fehlerprotokoll gerade nicht erreichbar. Bitte erneut versuchen.'},503)}
}
