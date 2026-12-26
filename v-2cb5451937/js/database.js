// IndexedDB: abrir, ler e gravar neste aparelho
import {flushPlays} from './plays.js';
import {S, state} from './state.js';
import {msg} from './utils.js';

// geo: artista → [latitude, longitude, 2], ou '' se não foi encontrado (sem o 2, ou 0: busca antiga, é refeita)
export function openDB(){return new Promise(res=>{try{const r=indexedDB.open('diario-musical',1);
  r.onupgradeneeded=()=>r.result.createObjectStore('kv');r.onsuccess=()=>res(r.result);r.onerror=()=>res(null)}catch(e){res(null)}})}

// Erros de gravação, para o Diagnóstico
export const saveErrors=[];
export function saveFailed(where,e){
  const full=e?.name==='QuotaExceededError';saveErrors.push({em:Date.now(),t:`${where}: ${e?.name||'erro'} ${e?.message||''}`.trim().slice(0,160)});if(saveErrors.length>10)saveErrors.shift();
  try{localStorage.setItem('htcs-falhas',JSON.stringify(saveErrors))}catch(x){}
  console.error(where,e);msg(full?'Falta espaço neste aparelho para salvar o diário.':'Não consegui salvar neste aparelho. Feche e abra o app.');
}
// O Safari às vezes derruba a conexão com o banco (volta do segundo plano, pouca memória). Tenta com a atual e, se falhar, reabre e tenta de novo.
// conn: {get, open}; work(banco) devolve uma promessa. Falta de espaço não adianta repetir
const wait=ms=>new Promise(r=>setTimeout(r,ms));
export async function withDB(conn,work){
  let err;
  for(let i=0;i<4;i++){
    try{const d=i||!conn.get()?await conn.open():conn.get();if(!d)throw new Error('o banco não abriu');return await work(d)}
    catch(e){err=e;if(e?.name==='QuotaExceededError')break;await wait([0,150,600,0][i])}
  }
  throw err;
}
const KV={get:()=>state.db,open:async()=>{const o=state.db,d=await openDB();if(d){state.db=d;try{o?.close()}catch(e){}}return d}};
export const done=t=>new Promise((ok,no)=>{t.oncomplete=()=>ok();t.onerror=t.onabort=()=>no(t.error||new Error('gravação cancelada'))});
export const kvWrite=fn=>withDB(KV,async d=>{const t=d.transaction('kv','readwrite');fn(t.objectStore('kv'));await done(t)});

export const dbGet=k=>state.db?withDB(KV,d=>new Promise((ok,no)=>{const r=d.transaction('kv').objectStore('kv').get(k);r.onsuccess=()=>ok(r.result);r.onerror=()=>no(r.error)})):Promise.resolve();

// Grava neste aparelho. Os plays vão para o banco em blocos (plays.js); o resto, no 'kv'.
// marks: o que a sincronização sabe de cada store, gravado na mesma transação que o próprio store. Devolve true se gravou tudo
export async function saveLocal(...keys){return saveWith(keys,null)}
export async function saveWith(keys,marks){
  let ok=true;if(keys.includes('plays'))ok=await flushPlays();
  const l=keys.filter(k=>k!=='plays');
  if(!l.length&&!marks)return ok;
  if(!state.db||!ok)return false; // sem os plays gravados, a marca da nuvem não pode avançar
  try{await kvWrite(s=>{for(const k of l)s.put(S[k],k);if(marks)for(const k in marks)s.put(marks[k],k)});return true}
  catch(e){saveFailed('gravar '+(l.join(',')||'marcas'),e);return false}
}
