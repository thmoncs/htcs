// Cópias automáticas do diário, para poder voltar atrás. Neste aparelho: uma por dia e uma antes de cada operação arriscada.
// Na nuvem: uma por semana, em duas vagas alternadas, para o caso de o aparelho sumir ou o navegador limpar os dados
import {rest, sess} from './auth.js';
import {build, readBackup} from './backup.js';
import {sbOn} from './config.js';
import {done, saveErrors} from './database.js';
import {rebuild} from './library.js';
import {delPlay, putPlay} from './plays.js';
import {render} from './screens.js';
import {OPEN, S, state} from './state.js';
import {getKV, lastSync, putKV, sBad, save, syncing} from './sync.js';
import {ask} from './ui.js';
import {$, canZip, esc, msg, num, pool, sleep, toB64, unB64} from './utils.js';

const DAY=864e5,KEEP_DAY=4,KEEP_WEEK=3,KEEP_RISK=3;
const req=r=>new Promise((ok,no)=>{r.onsuccess=()=>ok(r.result);r.onerror=()=>no(r.error)});
const openC=()=>new Promise((ok,no)=>{const r=indexedDB.open('htcs-copias',1);r.onupgradeneeded=()=>{r.result.createObjectStore('i',{keyPath:'id'});r.result.createObjectStore('z')};r.onsuccess=()=>ok(r.result);r.onerror=()=>no(r.error)});
async function withC(fn){const d=await openC();try{return await fn(d)}finally{d.close()}}
// só as fichas das cópias (data, motivo, quantos plays), sem o conteúdo
export const copyList=()=>withC(d=>req(d.transaction('i').objectStore('i').getAll())).then(l=>l.sort((a,b)=>b.em-a.em));
export const wipeCopies=()=>withC(async d=>{const t=d.transaction(['i','z'],'readwrite');t.objectStore('i').clear();t.objectStore('z').clear();await done(t);if(await req(d.transaction('i').objectStore('i').count()))throw new Error('cópias não apagadas')});

const gz=b=>new Response(b.stream().pipeThrough(new CompressionStream('gzip'))).arrayBuffer();
const ungz=b=>new Response(new Blob([b]).stream().pipeThrough(new DecompressionStream('gzip'))).blob();
let busy=null;
// Faz uma cópia e lê de volta antes de aceitar. why: 'dia', 'risco' ou 'pedido'
export function makeCopy(why,note=''){return busy=(busy||Promise.resolve()).catch(()=>{}).then(()=>make(why,note))}
async function make(why,note){
  if(!canZip||!Object.keys(S.plays).length)return null;
  const uid=sess?.user.id||'',{blob,n}=await build({...S,countries:state.OLDC}),z=await gz(blob);
  await readBackup(await ungz(z)); // se não der para restaurar, não vale como cópia
  if((sess?.user.id||'')!==uid)return null; // a conta mudou no meio
  const c={id:Date.now(),em:Date.now(),why,note,n:n.plays,kb:Math.round(z.byteLength/1024),uid};
  await withC(async d=>{
    const t=d.transaction(['i','z'],'readwrite');t.objectStore('i').put(c);t.objectStore('z').put(z,c.id);await done(t);
    // guarda as últimas de cada dia, depois uma por semana; e as últimas feitas antes de algo arriscado
    const l=(await req(d.transaction('i').objectStore('i').getAll())).sort((a,b)=>b.em-a.em),keep=new Set(l.filter(x=>x.why!=='dia').slice(0,KEEP_RISK).map(x=>x.id)),day=l.filter(x=>x.why==='dia');
    day.slice(0,KEEP_DAY).forEach(x=>keep.add(x.id));const wk=new Set();for(const x of day.slice(KEEP_DAY)){const w=Math.floor(x.em/DAY/7);if(!wk.has(w)&&wk.size<KEEP_WEEK){wk.add(w);keep.add(x.id)}}
    // a cópia com mais reproduções nunca sai: se o diário encolher por defeito, ela continua lá
    const top=l.reduce((a,b)=>b.n>a.n?b:a);keep.add(top.id);
    const t2=d.transaction(['i','z'],'readwrite');for(const x of l)if(!keep.has(x.id)){t2.objectStore('i').delete(x.id);t2.objectStore('z').delete(x.id)}await done(t2)});
  drawCopies();return {c,z};
}
// antes de restaurar, excluir muita coisa ou importar. Não impede a operação, mas avisa se não deu
export async function safetyCopy(note){try{return !!await makeCopy('risco',note)}catch(e){console.warn('cópia de segurança',e);return false}}

/* ---------- nuvem ---------- */
// store 'snap' (o mesmo do retrato, que a sincronização normal não baixa): cmeta diz qual vaga vale; a vaga só vale depois de completa
async function cloudCopy(z,n){
  const m=await getKV('snap','cmeta')||{v:[]},last=Math.max(0,...m.v.map(x=>x.em));if(Date.now()-last<7*DAY)return;
  const slot=m.v.length<2?['c0','c1'].find(s=>!m.v.some(x=>x.slot===s)):m.v.slice().sort((a,b)=>a.em-b.em)[0].slot;
  const t=await toB64(new Blob([z])),parts=[];for(let i=0;i<t.length;i+=6e5)parts.push([slot+':'+parts.length,t.slice(i,i+6e5)]);
  const rest1=m.v.filter(x=>x.slot!==slot);await putKV('snap',[['cmeta',{v:rest1}]]);await pool(2,parts,p=>putKV('snap',[p]));
  await putKV('snap',[['cmeta',{v:[...rest1,{slot,parts:parts.length,len:t.length,em:Date.now(),n}]}]]);
}
const cloudList=async()=>sess&&sbOn()&&navigator.onLine?((await getKV('snap','cmeta'))?.v||[]):[];
async function cloudBlob(x){const P=[];await pool(4,Array.from({length:x.parts},(_,i)=>i),async i=>{P[i]=await getKV('snap',x.slot+':'+i)});const t=P.join('');if(t.length!==x.len)throw new Error('a cópia da nuvem está incompleta');return unB64(t)}

/* ---------- rotina ---------- */
export async function daily(){
  // só com o diário completo: no meio do download a cópia sairia pela metade
  if(document.hidden||syncing||$('#lock')||state.opening||online()&&(!lastSync||sBad))return false;
  try{const l=await copyList(),d=l.find(x=>x.why==='dia');
    if(!d||Date.now()-d.em>DAY*.9){for(let i=0;i<20&&Date.now()-touched<8000;i++)await sleep(3000); // a cópia pesa um pouco: espera a pessoa parar de mexer
      const r=await makeCopy('dia');if(r&&online()&&!sBad&&sess.user.id===r.c.uid)await cloudCopy(r.z,r.c.n)}
  }catch(e){console.warn('cópia automática',e);saveErrors.push({em:Date.now(),t:'cópia automática: '+(e?.name||'')+' '+(e?.message||'')});try{localStorage.setItem('htcs-falhas',JSON.stringify(saveErrors.slice(-20)))}catch(x){}}
  await remind().catch(e=>console.warn('lembrete',e));return true;
}
// o arquivo baixado é o único que sobrevive a perder a conta e o aparelho: lembra a cada 30 dias, sem insistir (no máximo 1 vez por semana).
// As datas ficam também na conta: a aba anônima esquece tudo ao fechar
const BK=['htcs-bk','htcs-bk-1','htcs-bk-aviso'],bkGet=()=>BK.map(k=>{try{return +localStorage.getItem(k)||0}catch(e){return 0}});
const online=()=>sess&&sbOn()&&navigator.onLine;
async function bkDates(){
  const l=bkGet();if(!online())return l;
  const u=sess.user.id,c=(await getKV('snap','bk'))?.d||[0,0,0];if(sess?.user.id!==u)return l;
  const d=[Math.max(l[0],c[0]),Math.min(l[1]||Infinity,c[1]||Infinity),Math.max(l[2],c[2])];if(!Number.isFinite(d[1]))d[1]=Date.now();
  BK.forEach((k,i)=>{try{localStorage.setItem(k,d[i])}catch(e){}});if(d.some((x,i)=>x!==c[i]))await putKV('snap',[['bk',{d}]]);return d;
}
export function fileSaved(){try{localStorage.setItem(BK[0],Date.now())}catch(e){}bkDates().catch(e=>console.warn('data do backup',e))}
async function remind(){
  const [b,first,said]=await bkDates();if(!first){try{localStorage.setItem(BK[1],Date.now())}catch(e){}return}
  if(Date.now()-(b||first)<30*DAY||Date.now()-said<7*DAY||$('#msg').textContent)return;
  try{localStorage.setItem(BK[2],Date.now())}catch(e){}
  msg(b?`Seu último backup em arquivo tem ${num(Math.floor((Date.now()-b)/DAY))} dias.`:'Você ainda não baixou um backup em arquivo.');$('#msg').insertAdjacentHTML('beforeend','<button type="button" data-backup>Baixar agora</button>');
  await bkDates();
}

/* ---------- voltar a uma versão ---------- */
async function goBack(id){
  const cloud=String(id).startsWith('c');msg('Abrindo a cópia…');
  try{
    const x=cloud?(await cloudList()).find(v=>v.slot===id):(await copyList()).find(c=>c.id===+id);if(!x)throw new Error('essa cópia não existe mais');
    const z=cloud?await cloudBlob(x):await withC(d=>req(d.transaction('z').objectStore('z').get(x.id))),{data:j,n}=await readBackup(await ungz(z));msg('');
    let out=0,add=0,chg=0;for(const k in S.plays)if(!(k in j.plays))out++;for(const k in j.plays){const p=S.plays[k];if(!p)add++;else if(JSON.stringify(p)!==JSON.stringify(j.plays[k]))chg++}
    if(!await ask('Voltar a esta versão?',`O diário fica como estava em ${new Date(x.em).toLocaleString('pt-BR',{dateStyle:'short',timeStyle:'short'})}: ${num(n)} reproduções. Em relação a agora, ${num(out)} saem, ${num(add)} voltam e ${num(chg)} mudam. Isso vale para todos os seus aparelhos. Antes, guardo uma cópia de como está agora, para você poder desfazer.`,{ok:'Voltar'}))return;
    if(!await safetyCopy('antes de voltar a uma versão'))throw new Error('não consegui guardar a cópia de agora, então não mexi em nada');
    for(const k of Object.keys(S.plays))if(!(k in j.plays))delPlay(k);
    for(const k in j.plays){const p=S.plays[k];if(!p||JSON.stringify(p)!==JSON.stringify(j.plays[k]))putPlay(k,j.plays[k])}
    for(const st of Object.keys(S))if(st!=='plays'&&j[st])S[st]=j[st];
    rebuild();const ok=await save(...Object.keys(S));render();
    if(!ok||Object.keys(S.plays).length!==n)throw new Error('a gravação não terminou. Feche e abra o app');
    msg(`Pronto: ${num(n)} reproduções, como em ${new Date(x.em).toLocaleDateString('pt-BR')}.`);
  }catch(e){console.error(e);msg('Não consegui voltar: '+e.message)}
}
const WHY={dia:'automática',risco:'antes de mudar',pedido:'feita por você'};
export async function drawCopies(){
  const b=$('#copias');if(!b)return;const row=(id,em,t,n)=>`<div class="row"><span class="st">${new Date(em).toLocaleString('pt-BR',{dateStyle:'short',timeStyle:'short'})}<span class="mu">${num(n)} reproduções · ${esc(t)}</span></span><button type="button" data-volta="${esc(id)}" aria-label="Voltar à versão de ${new Date(em).toLocaleString('pt-BR')}">Voltar</button></div>`;
  let l=[],c=[];try{l=await copyList()}catch(e){}
  let f=bkGet()[0];const show=()=>{const q=$('#copias');if(!q)return;$('#bkdata').textContent=`Último backup em arquivo: ${f?new Date(f).toLocaleDateString('pt-BR'):'nenhum'}.`;q.innerHTML=`${l.map(x=>row(x.id,x.em,x.note||WHY[x.why],x.n)).join('')}${c.sort((a,z)=>z.em-a.em).map(x=>row(x.slot,x.em,'na nuvem',x.n)).join('')}${l.length||c.length?'':'<p class="mu">A primeira cópia é feita um minuto depois de abrir o app.</p>'}`};
  show();try{c=await cloudList();f=(await bkDates())[0];show()}catch(e){}
}
// a lista fica fechada: só aparece para quem quer voltar a uma versão
export const copiesHTML=()=>`<p class="mu" id="bkdata"></p><details class="ovs" data-sec="ovol" ${OPEN.ovol?'open':''}><summary>Voltar a uma versão anterior</summary><p class="mu">O app guarda cópias sozinho: uma por dia neste aparelho e uma por semana na nuvem.</p><div id="copias"></div><p style="margin-bottom:0"><button type="button" data-copia>Guardar uma agora</button></p></details>`;
/* ---------- eventos ---------- */
let touched=0;
export function initCopies(){
  for(const t of ['pointerdown','scroll','keydown'])addEventListener(t,()=>{touched=Date.now()},{passive:true,capture:true});
  document.addEventListener('click',async e=>{
    const v=e.target.closest('[data-volta]');if(v)return goBack(v.dataset.volta);
    if(e.target.closest('[data-copia]')){msg('Guardando…');try{const r=await makeCopy('pedido');msg(r?`Versão guardada e conferida: ${num(r.c.n)} reproduções.`:'Ainda não há nada para guardar.')}catch(x){msg('Não consegui guardar: '+x.message)}}
  });
  document.addEventListener('toggle',e=>{if(e.target.dataset?.sec==='obak'&&e.target.open)drawCopies()},true);
  // aparelho sem cópias (ou aba anônima, que pode fechar logo): começa mais cedo. Se ainda está sincronizando, tenta de novo em 10 s
  (async()=>{const l=await copyList().catch(()=>[]);await sleep(l.length?60000:15000);for(;;)await sleep(await daily()===false?10000:30*60000)})();
}
