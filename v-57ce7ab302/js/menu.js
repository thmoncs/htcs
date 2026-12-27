// Menu de um item: abrir, registrar play, excluir
import {safetyCopy} from './copies.js';
import {putBack, scrolls} from './navigation.js';
import {pinKey} from './auth.js';
import {BN, banClose, banShow} from './cover-editor.js';
import {cover} from './covers.js';
import {ALLX, LIB, aNm, addPlay, albKey, artKey, artK, artName, artistsOf, baseTitle, group, matcher, rebuild, rebuildDelta, skn, songKey} from './library.js';
import {inList, lcount, lsCard} from './lists.js';
import {render} from './screens.js';
import {delPlay} from './plays.js';
import {S, state} from './state.js';
import {durMap, statIdx} from './stats.js';
import {save, told} from './sync.js';
import {ask} from './ui.js';
import {$, calm, esc, msg, norm, num} from './utils.js';

/* ---------- menu ⋮ e exclusão ---------- */
export const menuBtn=(kind,k)=>`<button class="dots" data-menu="${kind}" data-k="${esc(k)}" aria-label="Mais opções" title="Mais opções">⋮</button>`;

export let menuTarget=null,menuOwner=null;

export function closeMenu(){const pop=$('#pop'),had=pop?.contains(document.activeElement);pop?.remove();if(had&&menuOwner?.isConnected)menuOwner.focus({preventScroll:true}); // o teclado volta para onde estava
  const w=state.CP?.wait;state.CP=null;if(w&&!$('#lock'))render()}

// quantas vezes você ouviu e por quanto tempo (todas as datas)
function playInfo(kind,k){
  const {n=0,ms=0}=statIdx(kind).get(k)||{},mins=Math.round(ms/6e4),tempo=!ms?'':mins<60?` · ${num(mins)} min`:` · ${num(Math.floor(mins/60))} h ${mins%60} min`;
  return n?`<b>${num(n)}</b> ${n>1?'plays':'play'}${tempo}`:'Nenhum play';
}

const MI=Object.fromEntries(Object.entries({
  now:'<path d="M4.5 12.5l5 5L19.5 7"/>',lists:'<path d="M4 6.5h16M4 12h9M4 17.5h9M17.5 13v7M14 16.5h7"/>',ren:'<path d="M4.5 19.5l1-4L16 5a2.1 2.1 0 0 1 3 3L8.500 18.500z"/>',
  cover:'<rect x="4" y="4" width="16" height="16" rx="3"/><circle cx="9" cy="9.300" r="1.500"/><path d="M4.500 17l4.800-4.300 3.200 2.800 3-2.600 4 3.600"/>',ban:'<rect x="3.500" y="5" width="17" height="14" rx="3"/><path d="M3.500 11.500h17"/>',
  del:'<path d="M4.500 7h15M9.500 7V4.500h5V7M6.500 7l.8 11.300a1.500 1.500 0 0 0 1.500 1.400h6.400a1.500 1.500 0 0 0 1.500-1.400L17.500 7"/>',lun:'<circle cx="12" cy="12" r="8.500"/><path d="M8.500 12h7"/>',plus:'<path d="M12 5v14M5 12h14"/>',none:''
}).map(([k,v])=>[k,`<svg class="ico" viewBox="0 0 24 24" aria-hidden="true">${v}</svg>`]));

export const mrow=(act,ic,t,x='')=>`<button type="button" data-act="${act}"${x}>${MI[ic]}<span>${esc(t)}</span></button>`;

export function openMenu(btn){
  const kind=btn.dataset.menu,k=btn.dataset.k;menuTarget={kind,k};menuOwner=btn;
  const m=document.createElement('div');m.id='pop';m.className='ctx';m.setAttribute('role','dialog');m.setAttribute('aria-modal','true');
  const mine=inList()&&btn.closest('#main'),L=kind==='list'&&S.lists[k],o=!L&&group(ALLX,{album:albKey,song:songKey,artist:artKey}[kind]).find(o=>o.k===k),
    c=L?{c:L.banner,n:L.name,s:lcount(L)}:o?lsCard(kind,o):{c:kind==='artist'?'@'+k:k,n:mine&&S.lists[state.list].items.find(x=>x.kind===kind&&x.k===k)?.n||artName(k)||S.artists['$'+k]||k,s:''},gone=mine&&!L&&!o;
  m.setAttribute('aria-label',c.n);
  const rows=L?[mrow('ledit','ren','Editar lista'),mrow('ldel','del','Excluir lista')]:gone?[mrow('lun','lun','Tirar da lista')]:[
    kind!=='artist'&&mrow('now','now','Acabei de escutar'),mrow('lists','lists','Adicionar a uma lista'),kind==='album'&&mrow('ren','ren','Mudar nome'),mrow('cover','cover','Trocar capa'),
    btn.closest('.hero')&&mrow('ban','ban','Trocar banner'),mine?mrow('lun','lun','Tirar da lista'):mrow('del','del','Excluir')].filter(Boolean);
  m.innerHTML=`<div class="ch2${kind==='artist'?' rdd':''}">${c.c?cover(c.c,c.n):''}<div class="tx"><b>${esc(c.n)}</b>${c.s?`<i>${esc(c.s)}</i>`:''}${L||gone?'':`<i>${playInfo(kind,k).replace(/<\/?b>/g,'')}</i>`}</div></div><div class="cm">${rows.join('')}</div>`;
  document.body.append(m);m.querySelector('.cm button')?.focus({preventScroll:true});
  m.addEventListener('keydown',e=>{const l=[...m.querySelectorAll('button')],i=l.indexOf(document.activeElement),d=e.key==='ArrowDown'||e.key==='Tab'&&!e.shiftKey?1:e.key==='ArrowUp'||e.key==='Tab'?-1:0;if(d){e.preventDefault();l[(i+d+l.length)%l.length]?.focus()}});
  if(!calm.matches){m.animate([{opacity:0},{opacity:1}],{duration:160});for(const x of m.children)x.animate([{transform:'scale(.92)'},{transform:'none'}],{duration:240,easing:'cubic-bezier(.2,1.2,.4,1)'})}
}

// aviso, uma vez por aparelho, de que o menu mudou de lugar
export function holdTip(){try{if(localStorage.getItem('htcs-tip'))return;localStorage.setItem('htcs-tip','1')}catch(e){return}msg('Segure o dedo em um cartão para abrir o menu.')}

export function placePop(m,btn){
  const r=btn.getBoundingClientRect();
  m.style.top=Math.max(8,Math.min(r.bottom+4,innerHeight-m.offsetHeight-8))+'px';
  m.style.left=Math.max(8,Math.min(r.right-m.offsetWidth,innerWidth-m.offsetWidth-8))+'px';
}

const menuGone=()=>{if(document.activeElement?.id!=='cq')closeMenu()};

// "Acabei de escutar": registra o play na hora. No álbum, 1 play para cada música dele que está no diário
let lastLog=[];

export async function logNow(kind,k){
  const hits=ALLX.filter(matcher(kind,k));if(!hits.length)return;
  const songs=group(hits,songKey),dm=durMap(),now=Date.now();
  if(kind==='album'&&!await ask('Acabei de escutar',`Registrar 1 play em cada uma das ${num(songs.length)} músicas de “${aNm(k,hits[0][3])}”?`,{ok:'Registrar'}))return;
  const add=[];let t=now;
  // no álbum, os horários vão para trás conforme a duração de cada música, terminando agora
  for(const o of [...songs].reverse()){
    const p=o.p[3]?o.p:hits.find(x=>skn(x)===o.k&&x[3])||o.p;
    const key=`m|${t}|${norm(p[1])}|${norm(p[2])}`;
    if(addPlay(key,t,p[1],p[2],p[3],dm.get(o.k)||0,'m'))add.push(key);
    t-=Math.max(1000,dm.get(o.k)||0);
  }
  if(!add.length)return;
  lastLog=add;const ok=await refreshPlays(add.map(k=>S.plays[k]));
  if(!told(ok,kind==='album'?`Álbum registrado: ${aNm(k,hits[0][3])} (${num(add.length)} ${add.length>1?'plays':'play'}).`:`Play registrado: ${baseTitle(hits[0][2])}.`))return;
  $('#msg').insertAdjacentHTML('beforeend','<button type="button" data-undo>Desfazer</button>');
}

// salva e redesenha sem perder a posição da lista
async function refreshPlays(added=[],removed=[]){
  rebuildDelta(added,removed);const p=scrolls();render();putBack(p);
  return save('plays');
}

export async function deleteItem(kind,k){
  const test=matcher(kind,k);
  const hits=Object.entries(S.plays).filter(([,p])=>test(p)),n=hits.length;
  const libHits=LIB.filter(test),first=hits[0]?.[1]||libHits[0];
  if(!n&&!libHits.length&&kind!=='artist')return;
  const name=kind==='song'?baseTitle(first[2]):kind==='album'?aNm(k,first[3]):(artName(k)||S.artists['$'+k]||k);
  const what=kind==='artist'?'o artista':kind==='album'?'o álbum':'a música';
  const extra=n?` (${num(n)} ${n>1?'plays':'play'})`:'';
  // artista: as músicas em parceria também saem, então avisa antes
  const duo=kind==='artist'?hits.filter(([,p])=>artistsOf(p).length>1).length:0;
  if(!await ask(`Excluir “${name}”?`,`Sai do diário ${what}${extra}.${duo?` Isso inclui ${num(duo)} ${duo>1?'plays':'play'} de músicas com outros artistas, que também saem deles.`:''}`,{ok:'Excluir'}))return;
  if(n>=20)await safetyCopy('antes de excluir '+(kind==='artist'?'um artista':kind==='album'?'um álbum':'uma música'));
  for(const [key,p] of hits){delPlay(key);if(p[5]!=='m')S.deleted[key]=1}
  for(const p of libHits){delete S.lib[p[7]];S.deleted[p[7]]=1}
  if(kind==='artist'){for(const x in S.artists)if(artK(x.slice(1))===artK(k))delete S.artists[x];if(state.artist===k)state.artist=''}
  if(kind==='album'&&state.album===k)state.album='';
  if(kind==='song'&&state.song===k)state.song='';
  rebuild();const ok=await save('plays','deleted','artists','lib');render();told(ok,`Excluído: ${name}.`);
}

/* ---------- eventos ---------- */
export function initMenu(){
  /* segurar o dedo num cartão ou numa linha abre o menu dele; no Mac, também o botão direito */
  {const SEL='#main :is(.cd,.alb,.lr,.row.op)';let h=null,done=false,until=0;
   const off=()=>{if(!h)return;clearTimeout(h.t);h.el.classList.remove('hold');h=null};
   const open=el=>{const b=el.querySelector('[data-menu]');if(!b)return false;closeMenu();if(/^Segure o dedo/.test($('#msg').textContent))msg('');openMenu(b);el.classList.add('held');
     const mo=new MutationObserver(()=>{if(!$('#pop')){el.classList.remove('held');mo.disconnect()}});mo.observe(document.body,{childList:true});return true};
   document.addEventListener('pointerdown',e=>{off();done=false;if(e.button||!e.isPrimary||e.target.closest?.('.dots'))return;const el=e.target.closest?.(SEL);if(!el||!el.querySelector('[data-menu]'))return;
     h={el,x:e.clientX,y:e.clientY,t:setTimeout(()=>{const x=el;off();if(x.isConnected&&open(x))done=true},430)};if(el.matches('.cd'))el.classList.add('hold')});
   document.addEventListener('pointermove',e=>{if(h&&Math.hypot(e.clientX-h.x,e.clientY-h.y)>10)off()});
   for(const t of ['pointerup','pointercancel'])document.addEventListener(t,()=>{off();if(done){done=false;until=performance.now()+150}});
   // soltar o dedo depois de abrir o menu não abre a página do item
   document.addEventListener('click',e=>{if(performance.now()<until){until=0;e.stopPropagation();e.preventDefault()}},true);
   document.addEventListener('contextmenu',e=>{const el=e.target.closest?.(SEL);if(!el||!el.querySelector('[data-menu]'))return;e.preventDefault();if(!$('#pop')){off();open(el)}});}
  addEventListener('keydown',e=>{
    if($('#ask'))return;
    if($('#lock')){if(e.target.closest?.('input')||e.metaKey||e.ctrlKey||e.altKey)return;if(/^[0-9]$/.test(e.key)){e.preventDefault();pinKey(e.key)}else if(e.key==='Backspace'){e.preventDefault();pinKey('del')}return}
    if(e.key==='Escape'){closeMenu();if(BN){banShow(BN.old);banClose()}}});
  addEventListener('scroll',menuGone,{passive:true});
  addEventListener('resize',menuGone);
  document.addEventListener('click',async e=>{
    if(!e.target.closest('[data-undo]'))return;
    const out=lastLog.map(k=>S.plays[k]).filter(Boolean);for(const key of lastLog)delPlay(key);
    lastLog=[];told(await refreshPlays([],out),'Play desfeito.');
  });
}
