// Sessão no Supabase e tela de código
import {wipeCopies} from './copies.js';
import {SB_KEY, SB_URL, sbOn} from './config.js';
import {BN, banClose, banShow} from './cover-editor.js';
import {coverFill} from './covers.js';
import {dbGet} from './database.js';
import {mosaico} from './globe.js';
import {markLib} from './import.js';
import {ALL, rebuild} from './library.js';
import {closeMenu} from './menu.js';
import {gota, swStop} from './navigation.js';
import {render} from './screens.js';
import {unsent, wipeAll} from './plays.js';
import {S, state} from './state.js';
import {getKV, loadPrefs, queueSync, snapOpen, sync, updSyncBox} from './sync.js';
import {ask, askEnd} from './ui.js';
import {$, nOf, sleep} from './utils.js';

export let sess=null;
try{sess=JSON.parse(localStorage.getItem('mbx-sess'))}catch(e){}

export function setSess(s){sess=s;try{s?localStorage.setItem('mbx-sess',JSON.stringify(s)):localStorage.removeItem('mbx-sess')}catch(e){}}

const keepSess=j=>setSess({access_token:j.access_token,refresh_token:j.refresh_token,
  expires_at:j.expires_at||Math.floor(Date.now()/1000)+(j.expires_in||3600),user:{id:j.user.id,email:j.user.email}});

export function sbError(m){
  const t={'Invalid login credentials':'E-mail ou senha errados.','Email not confirmed':'Confirme o e-mail antes (veja sua caixa de entrada) e tente de novo.',
    'User already registered':'Já existe uma conta com esse e-mail. Toque em Entrar.'};
  return t[m]||(/load failed|failed to fetch|network/i.test(m)?'Sem conexão com a internet. Tento de novo sozinho depois.':m);
}

// Pedido que nunca responde não pode prender a sincronização: desiste depois de 2 minutos (vale também para o corpo da resposta)
const LIMIT=120000;
const limit=()=>{const c=new AbortController();setTimeout(()=>c.abort(new Error('O servidor demorou demais para responder. Tento de novo sozinho depois.')),LIMIT);return c.signal};

async function auth(path,body){
  const r=await fetch(SB_URL+'/auth/v1/'+path,{method:'POST',signal:limit(),headers:{apikey:SB_KEY,'Content-Type':'application/json'},body:JSON.stringify(body)});
  const j=await r.json().catch(()=>({}));
  if(!r.ok){const e=new Error(j.msg||j.error_description||j.message||('erro '+r.status));e.server=true;e.status=r.status;throw e}
  return j;
}

let refreshing=null;

function refresh(){return refreshing||=refreshOnce().finally(()=>{refreshing=null})}

async function refreshOnce(){
  try{keepSess(await auth('token?grant_type=refresh_token',{refresh_token:sess.refresh_token}))}
  // só sai da conta se o servidor recusou a sessão. Erro passageiro (429, 5xx) não desconecta: a próxima sincronização tenta de novo
  catch(e){if([400,401,403].includes(e.status)){setSess(null);state.shadow=null;try{localStorage.removeItem('mbx-lock')}catch(x){}showLock('Digite o código de novo para continuar sincronizando.');throw new Error('Digite o código de novo.')}throw e}
}

export async function rest(path,opts={},retry=true){
  if(sess.expires_at*1000<Date.now()+60000)await refresh();
  const r=await fetch(SB_URL+'/rest/v1/'+path,{signal:limit(),...opts,headers:{apikey:SB_KEY,Authorization:'Bearer '+sess.access_token,'Content-Type':'application/json',...(opts.headers||{})}});
  if(r.status===401&&retry){await refresh();return rest(path,opts,false)}
  if(!r.ok){const j=await r.json().catch(()=>({}));throw new Error(j.message||('o servidor respondeu '+r.status))}
  return r;
}

/* ---------- tela de código ---------- */
// o código vira, por dentro, uma conta no Supabase (e-mail e senha longos tirados do código);
// ninguém precisa digitar e-mail. Mesmo código = mesmo diário em qualquer aparelho.
const PIN_LEN=4; // quantos números tem o código

let pin='',pinFirst='',pinBusy=false;

const hex=async t=>[...new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(t)))].map(b=>b.toString(16).padStart(2,'0')).join('');

async function creds(code){return {email:'u'+(await hex('htcs-email|'+SB_URL+'|'+code)).slice(0,24)+'@htcs.app',password:await hex('htcs-pass|'+SB_URL+'|'+code)}}

export function showLock(t=''){
  if(!sbOn())return;
  let l=$('#lock');
  if(!l){
    l=document.createElement('div');l.id='lock';l.setAttribute('role','dialog');l.setAttribute('aria-label','Digite seu código');
    const k=n=>`<button type="button" data-pk="${n}">${n}</button>`;
    l.innerHTML=`<div class="lt">htcs</div><div class="lm" role="status"></div><div class="dt">${'<i></i>'.repeat(PIN_LEN)}</div>
      <div class="kp">${[1,2,3,4,5,6,7,8,9].map(k).join('')}<span></span>${k(0)}<button type="button" class="nb" data-pk="del">Apagar</button></div>`;
    document.body.append(l);for(const q of ['#view','#bar'])$(q).inert=true; // atrás do código, nada recebe foco nem é lido
  }
  closeMenu();askEnd?.(false);if(BN){BN.wait=false;banShow(BN.old);banClose()}swStop();pin='';pinFirst='';updDots();lockMsg(t||'Digite seu código');document.body.style.overflow='hidden';
}

function hideLock(){$('#lock')?.remove();for(const q of ['#view','#bar'])$(q).inert=false;setTimeout(()=>coverFill(),4000);document.body.style.overflow=''}

export function lockMsg(t){const e=$('#lock .lm');if(e)e.textContent=t}

function updDots(){document.querySelectorAll('#lock .dt i').forEach((d,i)=>d.classList.toggle('f',i<pin.length))}

function shake(t){const l=$('#lock');if(!l)return;l.classList.remove('see');lockMsg(t);pin='';updDots();l.classList.remove('shake');void l.offsetWidth;l.classList.add('shake')}

export function pinKey(k){
  if(pinBusy)return;
  if(k==='del')pin=pin.slice(0,-1);else if(pin.length<PIN_LEN)pin+=k;
  updDots();
  if(pin.length===PIN_LEN){const c=pin;setTimeout(()=>tryPin(c),40)}
}

async function tryPin(code){
  pinBusy=true;
  try{
    if(!window.crypto?.subtle)throw new Error('Este navegador não deixa usar o código aqui. Abra o app pelo endereço https.');
    const v=await hex('htcs-lock|'+SB_URL+'|'+code);
    let saved='';try{saved=localStorage.getItem('mbx-lock')||''}catch(e){}
    // já desbloqueado antes neste aparelho com esse código: abre na hora, mesmo sem internet
    if(sess&&saved===v&&['',sess.user.id].includes(await dataOwner())){hideLock();mosaico.cloud();updSyncBox();queueSync(0);setTimeout(()=>markLib().catch(e=>console.warn('biblioteca',e)),8000);return}
    lockMsg('Conferindo…');
    const c=await creds(code);
    if(pinFirst){
      // criando um diário novo: a segunda digitação tem que bater com a primeira
      if(code!==pinFirst){pinFirst='';return shake('Os códigos não batem. Digite seu código de novo.')}
      const j=await auth('signup',c);
      if(!j.access_token){pinFirst='';return shake('No Supabase, desligue “Confirm email” (Authentication → Sign In / Providers → Email) e tente de novo.')}
      return await unlocked(j,v);
    }
    try{await unlocked(await auth('token?grant_type=password',c),v)}
    catch(e){
      if(e.server&&/invalid login credentials/i.test(e.message)){
        pinFirst=code;pin='';updDots();
        lockMsg('Esse código ainda não existe. Digite de novo para criar um diário novo com ele.');return}
      throw e}
  }catch(e){shake(sbError(e.message))}
  finally{pinBusy=false}
}

// de quem são os dados guardados neste aparelho
async function dataOwner(){
  let o='';try{o=localStorage.getItem('mbx-owner')||''}catch(e){}
  return o||(await dbGet('sync2'))?.user||(await dbGet('shadow'))?.user||'';
}
const NEXT='htcs-entrar';
// Outra conta: apaga tudo da anterior ANTES de guardar a sessão nova, e recarrega, para nada dela sobrar nem na memória.
// Se a limpeza falhar ou o app fechar no meio, a conta nova não entra e nada se mistura
async function switchAccount(j,v){
  lockMsg('Trocando de conta…');
  try{await wipeCopies();await wipeAll()}catch(e){console.error('limpar',e);throw new Error('Não consegui apagar os dados da outra conta. Feche as outras abas do htcs e tente de novo.')}
  try{for(const k of ['mbx-sess','mbx-lock','mbx-owner','mbx-paises','htcs-diag','htcs-falhas','htcs-bk','htcs-bk-1','htcs-bk-aviso','htcs-sync-ok','htcs-sync-erros','htcs-conf'])localStorage.removeItem(k);
    localStorage.setItem('mbx-owner',j.user.id);sessionStorage.setItem(NEXT,JSON.stringify({j,v}))}catch(e){}
  location.reload();await new Promise(()=>{});
}
// continua a entrada depois de recarregar
export async function resumeLogin(){
  let x;try{x=JSON.parse(sessionStorage.getItem(NEXT));sessionStorage.removeItem(NEXT)}catch(e){}
  if(!x?.j?.user)return;pinBusy=true;try{await unlocked(x.j,x.v)}catch(e){shake(sbError(e.message))}finally{pinBusy=false}
}

// Um número errado pode ser o código de outra pessoa: nada é apagado sem confirmar
function okSwitch(){
  const n=[...unsent()].length;
  return ask('Trocar de diário?',`Este código é de outro diário. Para abrir, o app apaga deste aparelho o diário que está aqui e as cópias automáticas dele. O que já subiu continua na nuvem, no código antigo; o que ainda não subiu se perde${n?`: ${nOf(n,'alteração','alterações')} em reproduções`:''}.`,{ok:'Apagar e trocar'});
}

async function unlocked(j,v){
  const owner=await dataOwner();if(owner&&owner!==j.user.id)return await okSwitch()?switchAccount(j,v):showLock();
  keepSess(j);
  try{localStorage.setItem('mbx-lock',v);localStorage.setItem('mbx-owner',sess.user.id)}catch(e){}
  state.shadow=null;
  if(!ALL.length){ // aparelho vazio ou aba anônima: abre já com tudo, sem mostrar a tela pela metade
    S.cfg={};state.opening=true;lockMsg('Abrindo seu diário…');document.body.classList.add('opening');
    // 1º o pacote do globo (pequeno), que já aparece; o diário desce enquanto isso
    const mP=getKV('snap','meta');mP.catch(()=>{});
    const pk=mosaico.packOpen(()=>state.opening).catch(e=>{console.warn('pacote',e);return false});pk.then(ok=>{if(!ok||!state.opening)return;$('#lock')?.classList.add('see');
      document.querySelectorAll('#bar button').forEach(b=>b.classList.toggle('on',b.dataset.tab==='Início'));gota.to(0)});
    await Promise.race([pk,sleep(1800)]);
    let ok=false;try{ok=await snapOpen(mP)}catch(e){console.warn('retrato',e)}
    if(!ok){state.shadow=null;await sync(true)}
    state.opening=false;document.body.classList.remove('opening');
    if(ALL.length||ok){rebuild();loadPrefs();if(state.autoImp){state.autoImp=false;state.tab='Início'}}
  }
  hideLock();render();mosaico.cloud();
  await sync();
  if(ALL.length&&state.autoImp&&state.tab==='Opções'){state.autoImp=false;state.tab='Início';render()}
  setTimeout(()=>markLib().catch(e=>console.warn('biblioteca',e)),2500);
}
