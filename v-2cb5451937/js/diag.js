// Diagnóstico: tempos e travadas medidos neste aparelho. Fica só aqui; não vai para a nuvem
import {lastSync, sState} from './sync.js';
import {rest, sess} from './auth.js';
import {copyList} from './copies.js';
import {checkPlays, legacy, unsent} from './plays.js';
import {ALL} from './library.js';
import {S, state} from './state.js';
import {$, esc, msg, num} from './utils.js';

const KEY='htcs-diag',LIVE='htcs-diag-aberto';
const rd=k=>{try{return JSON.parse(localStorage.getItem(k))}catch(e){return null}},wr=(k,v)=>{try{localStorage.setItem(k,JSON.stringify(v))}catch(e){}};
let D={abrir:[],est:[],trava:[],caiu:[],onde:[],...rd(KEY)};
const add=(k,v)=>{D[k]=[...D[k],v].slice(-20);wr(KEY,D)};
export const timed=(k,f)=>{const t=performance.now(),r=f();add(k,Math.round(performance.now()-t));return r};

// chamado quando o histórico está carregado e a 1ª tela desenhada
export function opened(){
  add('abrir',Math.round(performance.now()));
  // "aberto" é gravado enquanto o app está na frente e apagado ao sair. Se ainda está lá na abertura, ele parou sem avisar
  const was=rd(LIVE);if(was)add('caiu',was);
  const live=()=>document.hidden?localStorage.removeItem(LIVE):wr(LIVE,{em:Date.now(),n:ALL.length});
  try{live();document.addEventListener('visibilitychange',live);addEventListener('pagehide',()=>localStorage.removeItem(LIVE));addEventListener('pageshow',live)}catch(e){}
  navigator.storage?.estimate?.().then(e=>{const f=x=>num(Math.round(x/1048576))+' MB';room=`${f(e.usage||0)} de ${f(e.quota||0)}`}).catch(()=>{});
  // travada: a tela deveria redesenhar a cada 16 ms; intervalo acima de 200 ms é sentido no dedo
  let last=0;const tick=t=>{if(last&&t-last>200&&!document.hidden)add('trava',Math.round(t-last)),add('onde',[Math.round(t-last),state.song?'música':state.album?'álbum':state.artist?'artista':state.tab,Math.round(t/1000)]);last=t;requestAnimationFrame(tick)};
  document.addEventListener('visibilitychange',()=>{last=0});requestAnimationFrame(tick);
}
const s=ms=>ms>=1000?(ms/1000).toLocaleString('pt-BR',{maximumFractionDigits:1})+' s':num(ms)+' ms';
const sum=l=>l.length?`último ${s(l.at(-1))}, pior ${s(Math.max(...l))} (${l.length} ${l.length>1?'medidas':'medida'})`:'ainda sem medida';
// quanto o navegador deixa guardar
let room='—';
const fails=()=>{const l=rd('htcs-falhas')||[];return l.length?`${l.length}, a última em ${new Date(l.at(-1).em).toLocaleString('pt-BR')}: ${l.at(-1).t}`:'nenhuma'};
let kb='';
export const noteKb=x=>{kb=x};
const ver=import.meta.url.match(/v-[0-9a-f]{10}/)?.[0]||'desenvolvimento',day=t=>t?new Date(t).toLocaleString('pt-BR',{dateStyle:'short',timeStyle:'short'}):'nunca';let copies='—';
const ls=k=>{try{return localStorage.getItem(k)}catch(e){return null}};
function lines(){
  const m=performance.memory?.usedJSHeapSize,st=matchMedia('(display-mode: standalone)').matches||navigator.standalone;
  return [['Versão instalada',ver],['Reproduções',num(ALL.length)+(Object.keys(S.lib).length?` e ${num(Object.keys(S.lib).length)} na biblioteca`:'')],['Abrir o histórico',sum(D.abrir)],['Calcular Estatísticas',sum(D.est)],['Travadas acima de 0,2 s',D.trava.length?`${D.trava.length>=20?'20 ou mais':D.trava.length}, pior ${s(Math.max(...D.trava))}. Onde (ms, tela, segundos após abrir): ${D.onde.slice(-8).map(x=>x.join(' ')).join('; ')}`:'nenhuma'],['Teclado',kb||'—'],
    ['Parou sem avisar',D.caiu.length?`${D.caiu.length}×, a última em ${new Date(D.caiu.at(-1).em).toLocaleString('pt-BR')}`:'nenhuma vez'],['Memória dos dados',m?num(Math.round(m/1048576))+' MB':'o Safari não informa'],
    ['Aberto como',st?'app na tela inicial':'página no navegador'],['Falhas ao salvar',fails()],['Espaço do navegador',room],['Banco dos plays',(legacy?'formato antigo':'novo')+(chk?` · conferido em ${day(chk.em)}: ${chk.ok?'íntegro':'com problema'}`:'')],['Sincronização',sState||(lastSync?'última às '+day(lastSync):sess?'ainda não sincronizou nesta abertura':'sem conta')],['Cópias automáticas',copies],['Último backup em arquivo',day(+ls('htcs-bk'))],['Tela',`${innerWidth} × ${innerHeight}`]];
}
export const diagHTML=()=>`<div class="card"><p style="margin-top:0"><button type="button" data-dcheck>Verificar dados</button></p>${lines().map(([a,b])=>`<div class="row"><span class="st">${a}<span class="mu">${esc(b)}</span></span></div>`).join('')}
  <p class="mu">Fica só neste aparelho e não inclui nomes de músicas nem de artistas.</p>
  <div class="two"><button type="button" data-dcopy>Copiar</button><button type="button" data-dzero>Zerar</button></div></div>`;
const redraw=()=>{const c=$('[data-sec=odiag] .card');if(c)c.outerHTML=diagHTML()};
let chk=rd('htcs-conf');
// confere o banco deste aparelho e, com internet, se a nuvem tem a mesma quantidade
async function verify(){
  msg('Verificando os dados…');try{
    const r=await checkPlays();let cloud='';
    if(sess&&navigator.onLine){const q=await rest('kv?select=k&store=eq.plays&deleted=eq.false&limit=1',{headers:{Prefer:'count=exact'}}),n=parseInt((q.headers.get('Content-Range')||'').split('/')[1]),wait=[...unsent()].length;
      if(Number.isFinite(n))cloud=n===r.app?` A nuvem tem as mesmas ${num(n)}.`:wait?` A nuvem tem ${num(n)}; ${num(wait)} mudanças ainda vão subir.`:` A nuvem tem ${num(n)}: toque em Sincronizar agora.`}
    chk={em:Date.now(),ok:r.ok};wr('htcs-conf',chk);redraw();
    msg((r.ok?`Dados íntegros: ${num(r.iguais)} reproduções conferidas uma a uma.`:`Problema nos dados: ${num(r.app)} no app, ${num(r.banco)} no banco, ${num(r.iguais)} iguais. Baixe um backup e feche e abra o app.`)+cloud);
  }catch(e){msg('Não consegui verificar: '+e.message)}
}
/* ---------- eventos ---------- */
export function initDiag(){
  document.addEventListener('toggle',async e=>{if(e.target.dataset?.sec!=='odiag'||!e.target.open)return;try{const l=await copyList();copies=l.length?`${l.length}, a última em ${day(l[0].em)} (${num(Math.round(l.reduce((a,x)=>a+x.kb,0)/102.4)/10)} MB)`:'nenhuma ainda'}catch(x){copies='não consegui ler'}redraw()},true);
  document.addEventListener('click',async e=>{
  if(e.target.closest('[data-dcheck]'))return verify();
  if(e.target.closest('[data-dcopy]')){const t='htcs diagnóstico\n'+lines().map(x=>x.join(': ')).join('\n')+'\n'+navigator.userAgent;try{await navigator.clipboard.writeText(t);msg('Copiado. É só colar na conversa.')}catch(x){msg('Não consegui copiar. Tire uma foto da tela.')}}
  if(e.target.closest('[data-dzero]')){D={abrir:[],est:[],trava:[],caiu:[],onde:[]};wr(KEY,D);try{localStorage.removeItem('htcs-falhas')}catch(x){}redraw();msg('Medidas zeradas.')}
})}
