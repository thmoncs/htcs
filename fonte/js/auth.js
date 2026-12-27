// Sessão no Supabase e tela de entrada (e-mail + código, e os 6 números deste aparelho)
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
import {$, msg, nOf, sleep} from './utils.js';

export let sess=null;
try{sess=JSON.parse(localStorage.getItem('mbx-sess'))}catch(e){}

export function setSess(s){sess=s;try{s?localStorage.setItem('mbx-sess',JSON.stringify(s)):localStorage.removeItem('mbx-sess')}catch(e){}}

const keepSess=j=>setSess({access_token:j.access_token,refresh_token:j.refresh_token,
  expires_at:j.expires_at||Math.floor(Date.now()/1000)+(j.expires_in||3600),user:{id:j.user.id,email:j.user.email}});

export function sbError(m){
  const t={'Invalid login credentials':'Esse código não existe. Entre com seu e-mail.','Email not confirmed':'Confirme o e-mail antes (veja sua caixa de entrada) e tente de novo.'};
  return t[m]||(/load failed|failed to fetch|network/i.test(m)?'Sem conexão com a internet. Tento de novo sozinho depois.':m);
}

// Pedido que nunca responde não pode prender a sincronização: desiste depois de 2 minutos (vale também para o corpo da resposta)
const LIMIT=120000;
const limit=()=>{const c=new AbortController();setTimeout(()=>c.abort(new Error('O servidor demorou demais para responder. Tento de novo sozinho depois.')),LIMIT);return c.signal};

async function auth(path,body,{method='POST',token=''}={}){
  const r=await fetch(SB_URL+'/auth/v1/'+path,{method,signal:limit(),headers:{apikey:SB_KEY,'Content-Type':'application/json',...(token&&{Authorization:'Bearer '+token})},body:JSON.stringify(body)});
  const j=await r.json().catch(()=>({}));
  if(!r.ok){const e=new Error(j.msg||j.error_description||j.message||('erro '+r.status));e.server=true;e.status=r.status;e.code=j.error_code;throw e}
  return j;
}

let refreshing=null;

function refresh(){return refreshing||=refreshOnce().finally(()=>{refreshing=null})}

async function refreshOnce(){
  try{keepSess(await auth('token?grant_type=refresh_token',{refresh_token:sess.refresh_token}))}
  // só sai da conta se o servidor recusou a sessão. Erro passageiro (429, 5xx) não desconecta: a próxima sincronização tenta de novo
  catch(e){if([400,401,403].includes(e.status)){
    setSess(null);state.shadow=null;ls('mbx-lock',null);
    // quem já está no meio de uma entrada nova continua de onde estava
    if(!($('#lock')&&!mig&&['conta','codigo','novo','repete'].includes(st)))showLock(REFUSED);throw new Error(REFUSED)}throw e}
}

export async function rest(path,opts={},retry=true){
  if(sess.expires_at*1000<Date.now()+60000)await refresh();
  const r=await fetch(SB_URL+'/rest/v1/'+path,{signal:limit(),...opts,headers:{apikey:SB_KEY,Authorization:'Bearer '+sess.access_token,'Content-Type':'application/json',...(opts.headers||{})}});
  if(r.status===401&&retry){await refresh();return rest(path,opts,false)}
  if(!r.ok){const j=await r.json().catch(()=>({}));throw new Error(j.message||('o servidor respondeu '+r.status))}
  return r;
}

/* ---------- tela de entrada ---------- */
// Aparelho novo ou aba anônima: e-mail + 6 números. Onde já entrou, só os 6 números, até sem internet.
// O e-mail só recebe um código para criar a conta ou trocar os números esquecidos.
// Antes, 4 números viravam por dentro uma conta @htcs.app (creds). Essas contas ainda entram, e o app pede um e-mail para elas.
const REFUSED='Entre de novo para continuar sincronizando. O diário deste aparelho continua aqui.';
const MAX=10,WAIT=60; // erros seguidos antes de pedir o e-mail; segundos entre um envio e outro
const STEPS={ // [quantos números, título, texto]
  pin:[6,'Digite seus 6 números','Digite seus 6 números'],
  email:[0,'Entre com seu e-mail','Entre com seu e-mail.'],
  conta:[6,'Digite seus 6 números',''],
  codigo:[6,'Digite o código do e-mail',''],
  novo:[6,'Escolha 6 números','Escolha 6 números para abrir o app neste aparelho.'],
  repete:[6,'Repita os 6 números','Digite os mesmos 6 números de novo.'],
  antigo:[4,'Digite seu código de 4 números','Digite seu código de 4 números']};

let st='pin',pin='',pinFirst='',pinBusy=false;
let mail='',sentAt=0,tick=0; // e-mail digitado e a hora do último envio
let forgot=false; // esqueceu os números: do e-mail vai direto para o código
let pend=null; // entrada confirmada por e-mail, esperando os 6 números
let mig=null; // conta de 4 números ganhando um e-mail: {v: trava antiga, fresh: acabou de entrar neste aparelho}

function ls(k,v){try{if(v===undefined)return localStorage.getItem(k)||'';v===null?localStorage.removeItem(k):localStorage.setItem(k,v)}catch(e){}return ''}

const toHex=b=>[...new Uint8Array(b)].map(x=>x.toString(16).padStart(2,'0')).join('');
const hex=async t=>toHex(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(t)));

async function creds(code){return {email:'u'+(await hex('htcs-email|'+SB_URL+'|'+code)).slice(0,24)+'@htcs.app',password:await hex('htcs-pass|'+SB_URL+'|'+code)}}
// senha da conta, tirada do e-mail e dos 6 números
const passOf=(email,code)=>hex('htcs-conta|'+SB_URL+'|'+email+'|'+code);
const isOld=e=>/@htcs\.app$/i.test(e||'');

// trava deste aparelho: v2:<sal>:<PBKDF2 dos 6 números>
async function makeLock(code,salt=toHex(crypto.getRandomValues(new Uint8Array(16)))){
  const k=await crypto.subtle.importKey('raw',new TextEncoder().encode(code),'PBKDF2',false,['deriveBits']);
  return 'v2:'+salt+':'+toHex(await crypto.subtle.deriveBits({name:'PBKDF2',hash:'SHA-256',salt:Uint8Array.from(salt.match(/../g),x=>parseInt(x,16)),iterations:100000},k,256));
}

// Favorito com a conta (#conta=…): a aba anônima esquece tudo, então é ele que lembra o e-mail. Essa parte do endereço não vai para o servidor
// e nunca abre nada sozinha: os 6 números continuam sendo pedidos
const inLink=()=>{try{const x=location.hash.match(/^#conta=([\w-]+)$/)?.[1],m=x&&new TextDecoder().decode(Uint8Array.from(atob(x.replace(/-/g,'+').replace(/_/g,'/')),c=>c.charCodeAt(0))).toLowerCase();
  return m&&m.length<255&&/^[^\s@]+@[^\s@]+$/.test(m)&&!isOld(m)?m:''}catch(e){return ''}};
export const canLink=()=>!!sess&&!isOld(sess.user.email);
export function myLink(){
  if(!canLink())return;
  const x=btoa(String.fromCharCode(...new TextEncoder().encode(sess.user.email))).replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/,'');
  history.replaceState(null,'','#conta='+x);msg('Agora salve esta página nos favoritos. Abrindo por ele, só pede os 6 números.');
}
// quem digitou o e-mail num aparelho vazio (é o caso da aba anônima) fica sabendo do favorito
function tellLink(){msg('Para não digitar o e-mail na próxima vez:');$('#msg').insertAdjacentHTML('beforeend','<button type="button" data-meulink>Criar favorito</button>')}

export function showLock(t=''){
  if(!sbOn())return;
  if(!$('#lock')){
    const l=document.createElement('div');l.id='lock';l.setAttribute('role','dialog');
    const k=n=>`<button type="button" data-pk="${n}">${n}</button>`;
    l.innerHTML=`<div class="lt">htcs</div><div class="lm" role="status"></div><div class="dt"></div>
      <form class="em"><input type="email" name="email" aria-label="Seu e-mail" placeholder="Seu e-mail" autocomplete="email" autocapitalize="none" spellcheck="false" maxlength="254" required><button type="submit">Continuar</button></form>
      <div class="kp">${[1,2,3,4,5,6,7,8,9].map(k).join('')}<span></span>${k(0)}<button type="button" class="nb" data-pk="del">Apagar</button></div><div class="la"></div>`;
    l.addEventListener('submit',e=>{e.preventDefault();e.stopPropagation();byMail(l.querySelector('.em input').value.trim().toLowerCase())});
    l.addEventListener('click',e=>{const b=e.target.closest('[data-lk]');if(b){e.stopPropagation();second(b.dataset.lk)}});
    document.body.append(l);for(const q of ['#view','#bar'])$(q).inert=true; // atrás da entrada, nada recebe foco nem é lido
  }
  closeMenu();askEnd?.(false);if(BN){BN.wait=false;banShow(BN.old);banClose()}swStop();pend=mig=null;forgot=false;document.body.style.overflow='hidden';
  const v=ls('mbx-lock'),m=inLink();if(m&&(!sess||!v))mail=m;step(!sess||!v?m?'conta':'email':v.startsWith('v2:')?'pin':'antigo',t);
}

function step(s,t=''){
  const l=$('#lock');if(!l)return;
  st=s;pin='';if(s!=='repete')pinFirst='';
  const [n,name,text]=STEPS[s],em=s==='email',lk=(k,x)=>`<button type="button" data-lk="${k}">${x}</button>`;
  l.dataset.step=s;l.setAttribute('aria-label',name);l.classList.remove('shake');
  l.querySelector('.dt').innerHTML='<i></i>'.repeat(n);l.querySelector('.dt').hidden=l.querySelector('.kp').hidden=em;l.querySelector('.em').hidden=!em;
  l.querySelector('.la').innerHTML=em?(mig?lk('depois','Agora não'):lk('antigo','Já uso o código de 4 números')):
    s==='pin'?lk('esqueci','Esqueci os 6 números'):s==='conta'?lk('codigo','Primeira vez ou esqueci os números')+lk('email','Trocar e-mail'):s==='codigo'?lk('reenviar','Mandar outro código')+lk('email','Trocar e-mail'):s==='antigo'?lk('email','Entrar com e-mail'):'';
  lockMsg(t||(em&&!navigator.onLine?'Sem internet. Para entrar com o e-mail, conecte o aparelho.':
    em&&forgot?'Digite seu e-mail. Mando um código para você escolher outros 6 números.':
    s==='conta'?`Digite os 6 números da conta ${mail}.`:
    em&&mig?'Agora a conta precisa de um e-mail, para você não perder o diário. Digite o seu.':
    s==='codigo'?`Digite o código de 6 números que chegou em ${mail}. Veja também o spam.`:text));
  clearInterval(tick);if(s==='codigo'){tick=setInterval(count,1000);count()}
}

// "Mandar outro código" só depois de um minuto
function count(){
  const b=$('#lock [data-lk="reenviar"]');if(!b)return clearInterval(tick);
  const s=Math.ceil(WAIT-(Date.now()-sentAt)/1000);b.disabled=s>0;b.textContent='Mandar outro código'+(s>0?` (${s} s)`:'');
}

function second(k){
  if(pinBusy)return;
  if(k==='esqueci'){forgot=true;step('email')}
  else if(k==='antigo'||k==='email'){if(k==='antigo')forgot=false;step(k)}
  else if(k==='codigo')sendCode(mail);
  else if(k==='reenviar')sendCode(mail);
  else if(k==='depois'&&mig)run(()=>mig.fresh?unlocked(sess,mig.v):openNow());
}

function hideLock(){clearInterval(tick);$('#lock')?.remove();for(const q of ['#view','#bar'])$(q).inert=false;setTimeout(()=>coverFill(),4000);document.body.style.overflow=''}

export function lockMsg(t){const e=$('#lock .lm');if(e)e.textContent=t}

function updDots(){document.querySelectorAll('#lock .dt i').forEach((d,i)=>d.classList.toggle('f',i<pin.length))}

function shake(t){const l=$('#lock');if(!l)return;l.classList.remove('see');lockMsg(t);pin='';updDots();l.classList.remove('shake');void l.offsetWidth;l.classList.add('shake')}

const lockErr=e=>e.status===429?'Muitas tentativas. Espere um pouco e tente de novo.':/load failed|failed to fetch|network/i.test(e.message)?'Sem conexão com a internet. Confira e tente de novo.':
  e.status>=500?'O servidor não respondeu direito. Tente de novo daqui a pouco.':sbError(e.message);

// uma coisa de cada vez: enquanto confere, nenhum outro toque vale
async function run(f){
  pinBusy=true;
  try{
    if(!window.crypto?.subtle)throw new Error('Este navegador não deixa entrar por aqui. Abra o app pelo endereço https.');
    await f();
  }catch(e){shake(lockErr(e))}
  finally{pinBusy=false}
}

export function pinKey(k){
  const n=STEPS[st][0];if(pinBusy||!n)return;
  if(k==='del')pin=pin.slice(0,-1);else if(pin.length<n)pin+=k;
  updDots();
  if(pin.length===n){const c=pin,f={pin:byPin,conta:byAccount,codigo:byCode,novo:byNew,repete:byRepeat,antigo:byOld}[st];pinBusy=true;setTimeout(()=>run(()=>f(c)),40)}
}

// já desbloqueado antes neste aparelho: abre na hora, mesmo sem internet
function openNow(){hideLock();mosaico.cloud();updSyncBox();queueSync(0);setTimeout(()=>markLib().catch(e=>console.warn('biblioteca',e)),8000)}
const mine=async()=>['',sess.user.id].includes(await dataOwner());

async function byPin(code){
  const saved=ls('mbx-lock'),n=(+ls('mbx-erros')||0)+1;ls('mbx-erros',n); // conta antes de conferir: fechar o app no meio não zera
  if(sess&&saved===await makeLock(code,saved.split(':')[1])){
    ls('mbx-erros',null);if(await mine())return openNow();
    return step('email','O diário deste aparelho é de outra conta. Entre com seu e-mail.')}
  if(n<MAX)return shake('Número errado. Tente de novo.');
  // só a entrada sai; o diário continua guardado no aparelho
  setSess(null);state.shadow=null;ls('mbx-lock',null);ls('mbx-erros',null);
  step('email',`Você errou ${MAX} vezes. Entre com seu e-mail. O diário deste aparelho continua aqui.`);
}

/* ---------- e-mail e código ---------- */
// só manda código para quem pediu; quem já tem conta digita os 6 números
function byMail(email){
  if(pinBusy||!email)return;
  if(mig)return run(async()=>{ // aqui não vai código: a própria pessoa confere o que digitou
    if(await ask('Este é o seu e-mail?',`${email} — confira letra por letra. É com ele que você vai entrar no seu diário.`,{ok:'É esse',no:'Corrigir'})&&mig){mail=email;step('novo')}});
  if(forgot)return sendCode(email);
  mail=email;step('conta');
}

async function enter(j,v){const tell=!ALL.length&&inLink()!==mail;await unlocked(j,v);if(tell&&!$('#lock'))tellLink()}

async function byAccount(code){
  lockMsg('Conferindo…');let j;
  try{j=await auth('token?grant_type=password',{email:mail,password:await passOf(mail,code)})}
  catch(e){if(e.status===400)return shake('E-mail ou números errados. Se é a sua primeira vez, ou se esqueceu, toque em “Primeira vez ou esqueci os números”.');throw e}
  return enter(j,await makeLock(code));
}

function sendCode(email){
  if(pinBusy||!email)return;
  if(!navigator.onLine)return shake('Sem internet. Conecte o aparelho e tente de novo.');
  lockMsg('Mandando o código…');
  return run(async()=>{
    try{
      await auth('otp',{email,create_user:true});
    }catch(e){
      if(e.status>=500)return shake('Não consegui mandar o e-mail. Confira o endereço e tente de novo daqui a pouco.');
      if([400,422].includes(e.status))return shake('Não consegui mandar para esse e-mail. Confira se está certo.');
      throw e}
    mail=email;sentAt=Date.now();step('codigo');
  });
}

async function byCode(code){
  lockMsg('Conferindo…');let j;
  try{j=await auth('verify',{type:'email',email:mail,token:code})}
  catch(e){if([400,401,403,422].includes(e.status))return shake('Código errado ou vencido. Confira o último e-mail ou peça outro código.');throw e}
  if(!j.access_token||!j.user?.id)return shake('Não consegui entrar. Peça outro código.');
  pend=j;
  step('novo');
}

function byNew(code){step('repete');pinFirst=code}

async function byRepeat(code){
  if(code!==pinFirst){step('novo');return shake('Os números não batem. Escolha 6 números de novo.')}
  lockMsg('Conferindo…');const v=await makeLock(code),m=mig;
  if(m){
    // e-mail e senha mudam juntos no banco (função htcs_por_email): se falhar, a entrada pelos 4 números continua igual
    try{await rest('rpc/htcs_por_email',{method:'POST',body:JSON.stringify({novo:mail,senha:await passOf(mail,code)})})}
    catch(e){if(!mig)throw e;step('email');return shake('Não consegui trocar. '+lockErr(e))}
    setSess({...sess,user:{...sess.user,email:mail}});return enter(sess,v);
  }
  // os 6 números passam a ser a senha da conta; os de antes deixam de valer
  try{await auth('user',{password:await passOf(pend.user.email.toLowerCase(),code)},{method:'PUT',token:pend.access_token})}
  catch(e){if(e.code!=='same_password'){step('novo');return shake('Não consegui guardar os números. '+lockErr(e)+' Escolha os 6 números de novo.')}}
  return enter(pend,v);
}

/* ---------- código antigo, de 4 números ---------- */
async function byOld(code){
  const v=await hex('htcs-lock|'+SB_URL+'|'+code);
  if(sess&&ls('mbx-lock')===v&&await mine())return navigator.onLine&&needMail()?askMail(v,false):openNow();
  lockMsg('Conferindo…');let j;
  try{j=await auth('token?grant_type=password',await creds(code))}
  catch(e){if(e.status===400||/invalid login credentials/i.test(e.message))return shake('Esse código não existe. Entre com seu e-mail.');throw e}
  return enterOld(j,v);
}
const needMail=()=>isOld(sess.user.email);

// outra conta: pergunta e limpa o aparelho antes de pedir o e-mail (switchAccount recarrega e volta para cá)
async function enterOld(j,v){
  if(await otherOwner(j,v))return;
  if(!isOld(j.user.email))return unlocked(j,v);
  keepSess(j);ls('mbx-lock',v);ls('mbx-owner',j.user.id);state.shadow=null;askMail(v,true);
}
function askMail(v,fresh){mig={v,fresh};step('email')}

// de quem são os dados guardados neste aparelho
async function dataOwner(){
  return ls('mbx-owner')||(await dbGet('sync2'))?.user||(await dbGet('shadow'))?.user||'';
}
const NEXT='htcs-entrar';
const KEYS=['mbx-sess','mbx-lock','mbx-erros','mbx-owner','mbx-paises','htcs-diag','htcs-falhas','htcs-bk','htcs-bk-1','htcs-bk-aviso','htcs-sync-ok','htcs-sync-erros','htcs-conf']; // o que é da conta neste aparelho
// Outra conta: apaga tudo da anterior ANTES de guardar a sessão nova, e recarrega, para nada dela sobrar nem na memória.
// Se a limpeza falhar ou o app fechar no meio, a conta nova não entra e nada se mistura
async function switchAccount(j,v){
  lockMsg('Trocando de conta…');
  try{await wipeCopies();await wipeAll()}catch(e){console.error('limpar',e);throw new Error('Não consegui apagar os dados da outra conta. Feche as outras abas do htcs e tente de novo.')}
  try{for(const k of KEYS)localStorage.removeItem(k);
    localStorage.setItem('mbx-owner',j.user.id);sessionStorage.setItem(NEXT,JSON.stringify({j,v}))}catch(e){}
  location.reload();await new Promise(()=>{});
}
// Excluir a conta: primeiro na nuvem (função htcs_excluir_conta, que só apaga a conta de quem chama), depois neste aparelho.
// Se a nuvem não confirmar, nada é apagado aqui
export async function deleteAccount(){
  if(!sess)return;if(!navigator.onLine)return msg('Sem internet. Conecte o aparelho para excluir a conta.');
  const v=await ask('Excluir sua conta?',`Apaga para sempre a conta ${sess.user.email} e o diário inteiro, na nuvem e neste aparelho. Não dá para desfazer. Se quiser guardar uma cópia, cancele e faça um backup antes. Para confirmar, digite EXCLUIR.`,{ok:'Excluir para sempre',input:'EXCLUIR'});
  if(v===null)return;if(v.trim().toUpperCase()!=='EXCLUIR')return msg('A conta não foi excluída: faltou digitar EXCLUIR.');
  msg('Excluindo a conta…');
  try{await rest('rpc/htcs_excluir_conta',{method:'POST',body:'{}'})}
  catch(e){console.error('excluir conta',e);return msg('Não consegui confirmar a exclusão. O diário deste aparelho continua aqui. Tente de novo daqui a pouco.')}
  let ok=true;try{await wipeCopies();await wipeAll()}catch(e){ok=false;console.error('limpar',e)}
  try{for(const k of KEYS)localStorage.removeItem(k)}catch(e){}
  if(!ok){setSess(null);return showLock('A conta foi excluída, mas não consegui limpar este aparelho. Apague os dados do site nos ajustes do navegador.')}
  location.reload();
}
// continua a entrada depois de recarregar
export async function resumeLogin(){
  let x;try{x=JSON.parse(sessionStorage.getItem(NEXT));sessionStorage.removeItem(NEXT)}catch(e){}
  if(!x?.j?.user)return;return run(()=>x.v.startsWith('v2:')?unlocked(x.j,x.v):enterOld(x.j,x.v));
}

// Pode ser a conta de outra pessoa: nada é apagado sem confirmar
function okSwitch(){
  const n=[...unsent()].length;
  return ask('Trocar de diário?',`Esta conta é de outro diário. Para abrir, o app apaga deste aparelho o diário que está aqui e as cópias automáticas dele. O que já subiu continua na nuvem, na outra conta; o que ainda não subiu se perde${n?`: ${nOf(n,'alteração','alterações')} em reproduções`:''}.`,{ok:'Apagar e trocar'});
}

async function otherOwner(j,v){
  const owner=await dataOwner();if(!owner||owner===j.user.id)return false;
  if(await okSwitch())await switchAccount(j,v);else showLock();return true;
}

async function unlocked(j,v){
  if(await otherOwner(j,v))return;
  keepSess(j);ls('mbx-lock',v);ls('mbx-owner',sess.user.id);ls('mbx-erros',null);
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
