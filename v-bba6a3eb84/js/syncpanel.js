// Painel "Sincronizar" das Opções: estado, última vez, o que falta enviar, aparelhos e erros
import {canLink, deleteAccount, myLink, rest, sess} from './auth.js';
import {sbOn} from './config.js';
import {pend, unsent} from './plays.js';
import {S, state} from './state.js';
import {dirty, lastSync, putKV, sBad, sState, syncing} from './sync.js';
import {$, esc, nOf} from './utils.js';

const OK='htcs-sync-ok',ERR='htcs-sync-erros',DEV='htcs-dev',DEVEM='htcs-dev-em';
const rd=k=>{try{return JSON.parse(localStorage.getItem(k))}catch(e){return null}},wr=(k,v)=>{try{localStorage.setItem(k,JSON.stringify(v))}catch(e){}};
// cada anotação leva o dono: a de outra conta não aparece
const mine=k=>{const x=rd(k);return x&&sess&&x.u===sess.user.id?x:null};
const hm=t=>new Date(t).toLocaleTimeString('pt-BR',{hour:'2-digit',minute:'2-digit'});
const day=t=>{const n=new Date(),d=new Date(t),y=new Date(n);y.setDate(n.getDate()-1);
  return (d.toDateString()===n.toDateString()?'hoje':d.toDateString()===y.toDateString()?'ontem':d.toLocaleDateString('pt-BR'))+' às '+hm(t)};
const ago=t=>{const m=Math.floor((Date.now()-t)/6e4);return m<2?'agora há pouco':m<60?`há ${m} min`:m<1440?'há '+nOf(Math.floor(m/60),'hora','horas'):'há '+nOf(Math.floor(m/1440),'dia','dias')};

/* ---------- anotações que sync() faz ---------- */
export function noteOk(){cnt=null;if(sess)wr(OK,{u:sess.user.id,em:Date.now()});regDev()}
// o texto entre aspas sai: um erro de leitura pode citar um pedaço dos dados (nome de música)
export function noteErr(t){
  cnt=null;if(!sess)return;t=String(t).replace(/["“'‘].*["”'’]/g,'…').slice(0,160);
  const l=mine(ERR)?.l||[],a=l.at(-1);
  // o mesmo erro seguido (sem internet, tentando de novo) conta uma vez só, com a hora da última
  if(a?.t===t)l.pop();l.push({em:Date.now(),t});wr(ERR,{u:sess.user.id,l:l.slice(-5)});
}

/* ---------- quanto falta enviar ---------- */
let cnt=null; // {em,n}: vale 5 s, para não comparar tudo a cada desenho
function waiting(){
  if(!state.shadow||syncing)return null; // ainda não se sabe o que a nuvem tem
  if(cnt&&Date.now()-cnt.em<5000)return cnt.n;
  let n=0;
  if(pend.size>3000)n=pend.size;else n=[...unsent()].length; // muitos (1º envio): a conta exata não compensa
  for(const st of dirty){if(st==='plays')continue;const sh=state.shadow.data[st]||{},cur=S[st]||{};
    for(const k in cur)if(sh[k]!==JSON.stringify(cur[k]))n++;for(const k in sh)if(!(k in cur))n++}
  cnt={em:Date.now(),n};return n;
}

/* ---------- aparelhos ---------- */
let id='';
const devId=()=>{if(id)return id;try{id=localStorage.getItem(DEV)||'';if(!id)localStorage.setItem(DEV,id=[...crypto.getRandomValues(new Uint8Array(8))].map(b=>b.toString(16).padStart(2,'0')).join(''))}catch(e){id||='temp'}return id};
function devName(){const u=navigator.userAgent;
  // o Safari do iPad se apresenta como Macintosh; a tela de toque entrega
  const n=/iPhone|iPod/.test(u)?'iPhone':/iPad/.test(u)||/Macintosh/.test(u)&&navigator.maxTouchPoints>1?'iPad':/Android/.test(u)?'Android':/Macintosh/.test(u)?'Mac':/Windows/.test(u)?'Windows':'Outro aparelho';
  return n+(matchMedia('(display-mode: standalone)').matches||navigator.standalone?' · app':'')}
const ver=import.meta.url.match(/v-[0-9a-f]{10}/)?.[0]||'desenvolvimento';
// registra este aparelho na conta, no máximo a cada 15 min. Se falhar, a sincronização segue normal
async function regDev(){
  const a=mine(DEVEM);if(!sess||a&&Math.abs(Date.now()-a.em)<9e5||devId()==='temp')return;
  const u=sess.user.id,em=Date.now();wr(DEVEM,{u,em});
  try{await putKV('snap',[['dev:'+devId(),{nome:devName(),em,v:ver}]])}catch(e){console.warn('aparelho',e);try{localStorage.removeItem(DEVEM)}catch(x){}}
}
let devs=null,devsU='',readAt=0,devBad=false;
async function readDevs(){
  if(!sess||!navigator.onLine||$('#lock')||devsU===sess.user.id&&Date.now()-readAt<6e4)return;
  const u=sess.user.id;if(devsU!==u){devs=null;devsU=u}readAt=Date.now();
  try{const l=await (await rest('kv?select=k,v&store=eq.snap&deleted=eq.false&k=like.dev:*')).json();if(sess?.user.id!==u)return;
    devs=l.filter(x=>x.k?.startsWith('dev:')&&x.v?.em>Date.now()-60*864e5).map(x=>({id:x.k.slice(4),nome:x.v.nome,em:+x.v.em}));devBad=false}
  catch(e){console.warn('aparelhos',e);devBad=true}
  drawSync();
}
function devsHTML(){
  // a aba anônima chega como aparelho novo a cada abertura: junta os de mesmo nome e mostra a última vez
  const me=devId(),all=(devs||[]).filter(x=>x.id!==me).sort((a,b)=>b.em-a.em),by=new Map();for(const x of all){const g=by.get(x.nome);g?g.n++:by.set(x.nome,{...x,n:1})}
  const same=by.get(devName());by.delete(devName());const l=[...by.values()];
  return [{nome:devName(),me:true},...l].map(x=>`<div class="row"><span class="st">${esc(x.nome)}<span class="mu">${x.me?'este aparelho'+(same?' · outro acesso '+ago(same.em):''):'visto '+ago(x.em)}</span></span></div>`).join('')+
    (devs&&!devBad?'':`<p class="mu">${devBad?'Não consegui ver os outros aparelhos agora.':navigator.onLine?'Procurando os outros aparelhos…':'Sem internet para ver os outros aparelhos.'}</p>`);
}

/* ---------- desenho ---------- */
const isOpen=()=>!!$('#syncbox')?.closest('details')?.open;
// [estado, detalhe, sinal]. O sinal muda de forma, não só de cor
function status(n){
  if(!navigator.onLine||!syncing&&sBad&&/^Não sincronizou: Sem conexão/.test(sState))return ['Sem internet','Tudo continua salvo neste aparelho e sobe sozinho quando a internet voltar.','–'];
  if(syncing)return ['Sincronizando…',sBad?'':sState,'↻'];
  if(sBad)return ['Não sincronizou',sState.replace(/^Não sincronizou: /,''),'!'];
  if(!state.db)return ['Não sincronizou','O navegador não deixou guardar dados neste aparelho.','!'];
  return lastSync&&!n?['Sincronizado','','✓']:['Sincronizando…',sState,'↻'];
}
// só troca o que mudou: o leitor de tela anuncia o estado uma vez, e o botão não perde o foco
const put=(q,h)=>{const e=$('#syncbox '+q);if(e&&e._h!==h){e._h=h;e.innerHTML=h}};
const HEAD='<h2 style="margin-top:0">Sincronizar entre aparelhos</h2>';
export function drawSync(){
  const box=$('#syncbox');if(!box)return;
  const t0=$('#synct'),shape=!sbOn()?'cfg':sess?'on':'off';
  if(shape!=='on'){
    if(t0)t0.textContent='';box.dataset.f=shape;
    box.innerHTML=HEAD+(shape==='cfg'?'<p class="mu">Falta colocar o endereço e a chave do Supabase no começo do código (SB_URL e SB_KEY).</p>':
      `<p class="mu">Entre com seu e-mail para sincronizar.</p><div class="two"><button data-lock>Entrar</button></div>${sState?`<p role="status">${esc(sState)}</p>`:''}`);
    return;
  }
  const open=isOpen(),n=open?waiting():0,[s,more,ic]=status(n),em=lastSync||mine(OK)?.em;
  if(t0){const x=s==='Sincronizado'?hm(lastSync):s.toLowerCase();if(t0.textContent!==x)t0.textContent=x}
  if(box.dataset.f!=='on'){box.dataset.f='on';
    box.innerHTML=HEAD+`<p class="mu">O mesmo e-mail em todos os aparelhos mostra o mesmo diário.</p>
    <p class="sy-s" role="status"></p><p class="mu sy-m"></p>
    <div class="row"><span class="st">Última sincronização<span class="mu sy-u"></span></span></div>
    <div class="row"><span class="st">Alterações<span class="mu sy-n"></span></span></div>
    <div class="two"><button data-syncnow>Sincronizar agora</button><button data-lock>Bloquear</button></div>
    <h3 class="sy-h" aria-level="2">Aparelhos conectados</h3><div class="sy-d"></div>
    <div class="sy-e"></div>
    ${canLink()?'<h3 class="sy-h" aria-level="2">Aba anônima</h3><p class="mu">Salve um favorito com a sua conta: abrindo por ele, só pede os 6 números. Ele leva o seu e-mail, então não mande para outras pessoas.</p><p><button data-meulink>Criar favorito</button></p>':''}
    <p style="margin-bottom:0"><button class="lk mu" data-logout>Sair deste aparelho</button></p>
    <p style="margin-bottom:0"><button class="lk mu" data-delacc>Excluir conta</button></p>`}
  put('.sy-s',`<span class="sy-i" aria-hidden="true">${ic}</span>${esc(s)}`);put('.sy-m',esc(more));
  if(!open)return; // fechado: não conta nem busca nada
  put('.sy-u',em?day(em):'ainda não aconteceu neste aparelho');
  put('.sy-n',n===null?'Conferindo…':n?nOf(n,'alteração neste aparelho esperando','alterações neste aparelho esperando')+(s==='Sem internet'?' a internet':' para enviar'):'Tudo enviado');
  put('.sy-d',devsHTML());
  const l=mine(ERR)?.l||[];
  put('.sy-e',l.length?'<h3 class="sy-h" aria-level="2">Últimos erros</h3>'+l.slice().reverse().map(x=>`<div class="row"><span class="st">${esc(x.t)}<span class="mu">${day(x.em)}</span></span></div>`).join(''):'');
  readDevs();
}
export function initSyncPanel(){
  document.addEventListener('click',e=>{if(e.target.closest('[data-meulink]'))myLink();if(e.target.closest('[data-delacc]'))deleteAccount()});
  addEventListener('online',drawSync);addEventListener('offline',drawSync);
  document.addEventListener('toggle',e=>{if(e.target.dataset?.sec==='osyn'&&e.target.open)drawSync()},true);
  setInterval(()=>{if(!document.hidden&&isOpen())drawSync()},30000);
}
