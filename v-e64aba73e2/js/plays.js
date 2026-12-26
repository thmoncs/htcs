// O histórico de reproduções no IndexedDB, em blocos mensais, e a mudança do formato antigo para este
import {dbGet, done, kvWrite, saveFailed, withDB} from './database.js';
import {F} from './library.js';
import {S, state} from './state.js';
import {msg} from './utils.js';

/* Banco 'htcs-plays' (separado do antigo 'diario-musical', que não é alterado):
   store 'b': número do mês → {d:{chave: play}, u:{chave: versão que está na nuvem, ou null}, n: quantos plays}
   store 'm': 'meta' → {b:{mês: n}, mig:{...relatório da mudança}}
   Por que blocos e não um registro por play: toda tela precisa dos totais do histórico inteiro. Medido com 500 mil plays no Chrome:
   abrir 0,7 s em blocos e 11,6 s em registros individuais; salvar um play 38 ms em blocos e 580 ms no objeto único de antes.
   d e u ficam no mesmo bloco, gravados na mesma transação: "o que tenho" e "o que a nuvem tem" nunca discordam depois de uma queda. */
let pdb=null,keysOf=new Map(),touched=new Set(),meta=null,flushing=Promise.resolve();
// pend: o que ainda não está igual na nuvem. chave → {s: texto que a nuvem tem (undefined = não tem), b: bloco}
export let pend=new Map();
export let legacy=false; // true = a mudança falhou; continua no formato antigo e tenta de novo na próxima abertura
export let lostBlocks=false; // faltava bloco no aparelho: a sincronização baixa tudo de novo

const blockOf=p=>Math.floor(p[0]/2629746000);
const req=r=>new Promise((ok,no)=>{r.onsuccess=()=>ok(r.result);r.onerror=()=>no(r.error)});
const breathe=()=>new Promise(r=>setTimeout(r,0));

/* ---------- mexer num play (é sempre por aqui, para saber o que gravar e o que enviar) ---------- */
const mark=(key,old,b)=>{if(!pend.has(key))pend.set(key,{s:old===undefined?undefined:JSON.stringify(old),b});touched.add(b)};
export function putPlay(key,p){
  const old=S.plays[key],b=blockOf(p);mark(key,old,b);
  if(old!==undefined){const b0=blockOf(old);if(b0!==b){touched.add(b0);index(key,b);pend.get(key).b=b}}else{index(key,b);pend.get(key).b=b}
  S.plays[key]=p;
}
// fn muda o play no lugar (menos a data)
export function editPlay(key,fn){const p=S.plays[key];if(!p)return;if(held&&!held.has(p))held.set(p,[...p]);mark(key,p,blockOf(p));p[F]=undefined;fn(p)}
export function delPlay(key){
  // fica em pend mesmo que nunca tenha subido: o envio pode estar no caminho, e aí o play voltaria da nuvem
  const p=S.plays[key];if(p===undefined)return;mark(key,p,blockOf(p));delete S.plays[key];
}
// Tudo ou nada: faz fn (que não pode esperar nada no meio) e, se ela falhar, os plays e o que falta enviar voltam a ser o que eram
let held=null; // play mudado no lugar → como ele era
export function allOrNothing(fn){
  const o={...S.plays},q=new Map([...pend].map(([k,x])=>[k,{...x}]));held=new Map();
  try{return fn()}
  catch(e){for(const [p,v] of held){p.splice(0,p.length,...v);p[F]=undefined}
    for(const l of [S.plays,o])for(const k in l)if(S.plays[k]!==o[k])touched.add(blockOf(l[k]));
    S.plays=o;pend=q;throw e}
  finally{held=null}
}
function index(key,b){let l=keysOf.get(b);if(!l)keysOf.set(b,l=[]);l.push(key)}
// troca o histórico inteiro. inCloud: já está igual na nuvem (veio de lá)
export function setPlays(o,inCloud){
  for(const b of keysOf.keys())touched.add(b);
  S.plays=o;keysOf=new Map();pend=new Map();
  for(const k in o){const b=blockOf(o[k]);index(k,b);if(!inCloud)pend.set(k,{s:undefined,b})}
  for(const b of keysOf.keys())touched.add(b);
}
// a conta mudou, ou não se sabe o que a nuvem tem: tudo volta a ser "ainda não enviado"
export function allPending(){for(const k in S.plays){const b=blockOf(S.plays[k]);pend.set(k,{s:undefined,b});touched.add(b)}}

/* ---------- conversa com a sincronização ---------- */
export function* unsent(){for(const [k,x] of pend){const p=S.plays[k];
  if(p===undefined)yield {k,del:true};else{const j=JSON.stringify(p);if(j!==x.s)yield {k,j,v:p}}}}
// a nuvem confirmou: j é o texto que subiu (undefined = exclusão)
export function confirmed(k,j){const x=pend.get(k);if(!x)return;const p=S.plays[k],now=p===undefined?undefined:JSON.stringify(p);
  if(now===j)pend.delete(k);else x.s=j;touched.add(x.b)}
// chegou da nuvem. Devolve true se mudou algo aqui
export function fromCloud(k,v,deleted){
  const p=S.plays[k],now=p===undefined?undefined:JSON.stringify(p),x=pend.get(k);
  if(x&&(now!==x.s||now===undefined&&!deleted))return false; // mudou aqui e ainda não subiu: vale a daqui
  const j=deleted?undefined:JSON.stringify(v);
  if(x){pend.delete(k);touched.add(x.b)}
  if(now===j)return false;
  if(p!==undefined)touched.add(blockOf(p));
  if(deleted)delete S.plays[k];else{const b=blockOf(v);if(p===undefined||blockOf(p)!==b)index(k,b);S.plays[k]=v;touched.add(b)}
  return true;
}
// o texto que a nuvem tem de cada play (para o retrato)
export const cloudText=k=>{const x=pend.get(k);return x?x.s:JSON.stringify(S.plays[k])};

/* ---------- gravar ---------- */
function block(b){const d={},u={},l=keysOf.get(b)||[];let n=0;
  const keep=[];for(const k of l){const p=S.plays[k];if(p===undefined||k in d||blockOf(p)!==b)continue;d[k]=p;n++;keep.push(k)}
  keysOf.set(b,keep);return {d,u,n}}
// devolve true se gravou. Só os blocos que mudaram
export function flushPlays(){return flushing=flushing.then(flush0,flush0)}
async function flush0(){
  if(!touched.size)return true;
  const bs=[...touched];touched.clear();
  try{
    if(legacy||!pdb){if(!state.db)return false;await kvWrite(s=>{s.put(S.plays,'plays');s.put([...pend],'pend')});return true}
    const B=new Map(bs.map(b=>[b,block(b)]));
    for(const [k,x] of pend){const o=B.get(x.b);if(o)o.u[k]=x.s===undefined?null:x.s}
    const m={...meta,b:{...meta.b}};for(const [b,o] of B)if(o.n||Object.keys(o.u).length)m.b[b]=o.n;else delete m.b[b];
    await withDB({get:()=>pdb,open:async()=>{const o=pdb,d=await openP();if(d){pdb=d;try{o.close()}catch(e){}}return d}},async d=>{
      const t=d.transaction(['b','m'],'readwrite'),s=t.objectStore('b');for(const [b,o] of B)b in m.b?s.put(o,b):s.delete(b);t.objectStore('m').put(m,'meta');await done(t)});
    meta=m;return true;
  }catch(e){bs.forEach(b=>touched.add(b));saveFailed('gravar plays',e);return false}
}

/* ---------- abrir ---------- */
const openP=()=>new Promise(res=>{try{const r=indexedDB.open('htcs-plays',1);
  r.onupgradeneeded=()=>{r.result.createObjectStore('b');r.result.createObjectStore('m')};r.onsuccess=()=>res(r.result);r.onerror=()=>res(null)}catch(e){res(null)}});
// um bloco por vez: ler todos de uma vez dobrava a memória na abertura, e o iPhone fecha o app que passa do limite
async function* readBlocks(){for(const k of await req(pdb.transaction('b').objectStore('b').getAllKeys()))yield [k,await req(pdb.transaction('b').objectStore('b').get(k))]}

export async function loadPlays(){
  pdb=await openP();
  if(!pdb){legacy=true;S.plays=await dbGet('plays')||{};return loadLegacyPend()}
  try{
    meta=await req(pdb.transaction('m').objectStore('m').get('meta'));
    if(!meta?.mig)return await migrate();
    const o={};keysOf=new Map();pend=new Map();let bad=0;const seen=new Set();
    for await(const [b,x] of readBlocks()){seen.add(String(b));const l=[];for(const k in x.d){o[k]=x.d[k];l.push(k)}keysOf.set(b,l);if(l.length!==x.n)bad++;
      for(const k in x.u)pend.set(k,{s:x.u[k]===null?undefined:x.u[k],b})}
    for(const b in meta.b)if(!seen.has(b))bad++;
    S.plays=o;
    if(bad){console.warn('blocos com problema:',bad);meta.lost=true;meta.b={};for(const b of keysOf.keys())touched.add(b);await flush0()}
    lostBlocks=!!meta.lost;
  }catch(e){console.error('abrir plays',e);
    // o banco novo não abriu: usa a última cópia do formato antigo; o que falta desce da nuvem
    legacy=true;lostBlocks=true;S.plays=await dbGet('plays')||{};await loadLegacyPend()}
}
async function loadLegacyPend(){const l=await dbGet('pend');pend=new Map(l||[]);keysOf=new Map();for(const k in S.plays)index(k,blockOf(S.plays[k]))}

/* ---------- mudança do formato antigo ----------
   1. copia tudo para o banco novo; 2. lê de volta e compara play por play com o original; 3. só então marca como concluída.
   Se fechar no meio, ou se algo não bater, o que foi copiado é descartado e o app segue no formato antigo.
   O registro antigo não é apagado em nenhum caso: é a cópia de segurança (ver oldCopy). */
async function migrate(){
  const old=await dbGet('plays')||{},shadow=await dbGet('shadow'),lp=await dbGet('pend');
  S.plays=old;keysOf=new Map();pend=new Map(lp||[]);const sh=shadow?.data?.plays||{},t0=Date.now();
  for(const k in old){const b=blockOf(old[k]);index(k,b);if(!lp){const j=JSON.stringify(old[k]);if(sh[k]!==j)pend.set(k,{s:sh[k],b})}}
  // play que a nuvem tem e aqui não: exclusão sua ainda não enviada, se estiver anotada. Sem anotação o aparelho perdeu dados: baixa de novo
  const del=await dbGet('deleted')||{};
  if(!lp)for(const k in sh)if(!(k in old)){if(k in del||k.startsWith('m|'))pend.set(k,{s:sh[k],b:0});else lostBlocks=true}
  if(lostBlocks)for(const [k] of pend)if(!(k in old))pend.delete(k);
  const n=Object.keys(old).length;
  try{
    const c=pdb.transaction(['b','m'],'readwrite');c.objectStore('b').clear();c.objectStore('m').clear();await done(c);
    meta={b:{}};const bs=new Set([...keysOf.keys(),...[...pend.values()].map(x=>x.b)]),U=new Map();
    for(const [k,x] of pend){let u=U.get(x.b);if(!u)U.set(x.b,u={});u[k]=x.s===undefined?null:x.s}
    for(const b of bs){const o=block(b);o.u=U.get(b)||{};const t=pdb.transaction('b','readwrite');t.objectStore('b').put(o,b);await done(t);meta.b[b]=o.n}
    // confere: cada play, texto por texto
    let ok=0,total=0;for await(const [,x] of readBlocks()){for(const k in x.d){total++;if(k in old&&JSON.stringify(x.d[k])===JSON.stringify(old[k]))ok++}await breathe()}
    if(ok!==n||total!==n)throw new Error(`conferência não bateu: ${n} antes, ${total} depois, ${ok} iguais`);
    if(lostBlocks)meta.lost=true;
    meta.mig={em:Date.now(),antes:n,depois:total,iguais:ok,ms:Date.now()-t0};
    const t=pdb.transaction('m','readwrite');t.objectStore('m').put(meta,'meta');await done(t);touched.clear();
  }catch(e){
    console.error('mudança do banco',e);legacy=true;
    try{const c=pdb.transaction(['b','m'],'readwrite');c.objectStore('b').clear();c.objectStore('m').clear();await done(c)}catch(x){}
    setTimeout(()=>msg('Não consegui passar para o banco novo. Nada foi perdido: o app continua no formato antigo e tenta de novo na próxima abertura.'),3000);
  }
}
// a nuvem já está mandando de novo o que faltava
export async function healed(){if(!lostBlocks)return;lostBlocks=false;if(!meta?.lost||legacy||!pdb)return;delete meta.lost;try{const t=pdb.transaction('m','readwrite');t.objectStore('m').put(meta,'meta');await done(t)}catch(e){}}
// Troca de conta: esvazia os dois bancos, inclusive a cópia de antes da mudança, e confere. Depois disso esta página não grava mais nada
export async function wipeAll(){
  await flushing.catch(()=>{});
  const count=(d,n)=>req(d.transaction(n).objectStore(n).count());
  if(pdb){const t=pdb.transaction(['b','m'],'readwrite');t.objectStore('b').clear();t.objectStore('m').clear();await done(t);if(await count(pdb,'b')+await count(pdb,'m'))throw new Error('banco de plays não esvaziou')}
  if(state.db){await kvWrite(s=>s.clear());if(await count(state.db,'kv'))throw new Error('banco não esvaziou')}
  touched.clear();pend.clear();pdb?.close();state.db?.close();pdb=null;state.db=null;
}
// Integridade: lê o banco inteiro de novo e compara com o que está na tela, play por play. Não altera nada
export async function checkPlays(){
  await flushPlays();const r={app:Object.keys(S.plays).length,banco:0,iguais:0,ruins:0};
  if(legacy||!pdb){const o=await dbGet('plays')||{};for(const k in o){r.banco++;if(k in S.plays&&JSON.stringify(o[k])===JSON.stringify(S.plays[k]))r.iguais++}}
  else for await(const [,x] of readBlocks()){let n=0;for(const k in x.d){n++;r.banco++;if(k in S.plays&&JSON.stringify(x.d[k])===JSON.stringify(S.plays[k]))r.iguais++}if(n!==x.n)r.ruins++;await breathe()}
  for(const k in S.plays){const p=S.plays[k];if(!Array.isArray(p)||!Number.isFinite(p[0])||!p[1]||!p[2])r.ruins++}
  r.ok=r.app===r.banco&&r.app===r.iguais&&!r.ruins;return r;
}
export const migInfo=()=>legacy?null:meta?.mig||null;
// o histórico como estava antes da mudança
export const oldCopy=()=>dbGet('plays');
