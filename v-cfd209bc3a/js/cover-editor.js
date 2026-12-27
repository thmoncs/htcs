// Trocar capa e trocar banner
import {cover, cvMiss, imgTag, songCoverKey} from './covers.js';
import {mosaico} from './globe.js';
import {
  ALL, ALLX, aNm, akn, albArt, albKey, artKey, artName, artistsOf, baseTitle, discs, group, hasArtist,
  matcher, skn, songKey, splitArtists
} from './library.js';
import {closeMenu, placePop} from './menu.js';
import {putBack, scrolls} from './navigation.js';
import {NOART} from './places.js';
import {render} from './screens.js';
import {find} from './search.js';
import {S, state} from './state.js';
import {save, told} from './sync.js';
import {$, calm, esc, msg, okImg} from './utils.js';

/* ---------- trocar o fundo desfocado (só ele; a foto e a capa continuam as mesmas) ---------- */
export let BN=null; // {id, sel: capa escolhida, tabs, i}

export function openBan(kind,k){
  const hits=ALLX.filter(matcher(kind,k)),p0=hits[0];if(!p0&&kind!=='artist')return;
  const who=kind==='artist'?[{k,n:artName(k)||S.artists['$'+k]||k}]:splitArtists(kind==='album'?albArt(p0):p0[1]).filter(a=>!NOART.test(a.k));
  const al=[],si=[],so=[],sa=new Set(),ss=new Set();
  for(const a of who){
    const ps=ALLX.filter(p=>hasArtist(p,a.k)),D=discs(a.k,group(ps,albKey));
    for(const [l,out] of [[D.album,al],[D.single,si]])for(const o of l)if(!sa.has(o.k)){sa.add(o.k);out.push([o.k,aNm(o.k,o.p[3])])}
    for(const o of group(ps,songKey))if(!ss.has(o.k)){ss.add(o.k);const p=o.p[3]?o.p:ps.find(x=>x[3]&&skn(x)===o.k)||o.p;so.push([p[3]?akn(p):o.k,baseTitle(o.p[2])])}
  }
  // disco de coletânea, que não é de nenhum artista só
  if(kind==='album'&&!sa.has(k))al.unshift([k,aNm(k,p0[3])]);
  const id=kind+'|'+k,tabs=[[who.length>1?'Artistas':'Artista',who.map(a=>['@'+a.k,a.n])],['Álbuns',al],['Singles',si],['Músicas',so]].filter(t=>t[1].length);
  const cur=S.ban[id]||'',bd=$('.bd');if(!bd)return;
  BN={id,sel:cur,old:cur,tabs,i:Math.max(0,tabs.findIndex(t=>t[1].some(x=>x[0]===(cur||bd.dataset.own)))),own:bd.dataset.own};
  $('#bsh')?.remove();scrollTo(0,0);
  const b=document.createElement('div');b.id='bsh';b.setAttribute('role','dialog');b.setAttribute('aria-modal','true');b.setAttribute('aria-label','Trocar banner');
  b.innerHTML=`<div class="bx"><div class="bt1"><span>Trocar banner</span><button type="button" data-borig>Voltar ao original</button></div>
    <div class="bn" style="--n:${tabs.length}">${tabs.map(([t],i)=>`<button type="button" data-bt="${i}">${t}</button>`).join('')}</div><div class="bg"></div>
    <div class="bf"><button type="button" data-bcancel>Cancelar</button><button type="button" data-bsave>Salvar</button></div></div>`;
  document.body.append(b);document.body.style.overflow='hidden';banList();
  if(!calm.matches)b.firstChild.animate([{transform:'translateY(100%)'},{transform:'none'}],{duration:260,easing:'cubic-bezier(.2,.8,.2,1)'});
}

function banList(){
  const b=$('#bsh'),l=BN.tabs[BN.i],cur=BN.sel||BN.own;let done=false;
  b.querySelectorAll('[data-bt]').forEach((x,i)=>{x.classList.toggle('on',i===BN.i);x.setAttribute('aria-pressed',i===BN.i)});
  const g=b.querySelector('.bg');g.scrollTop=0;
  g.innerHTML=`<div class="bgg">${l[1].map(([k,n])=>{const on=!done&&k===cur;if(on)done=true;
    return `<button type="button" class="bk${k.startsWith('@')?' rdd':''}${on?' on':''}" data-bk="${esc(k)}" aria-pressed="${on}">${cover(k,n)}<span class="t">${esc(n)}</span></button>`}).join('')}</div>`;
}

// mostra na hora, atrás da folha, como vai ficar
export function banShow(k){const bd=$('.bd');if(!bd)return;const c=k||bd.dataset.own,u=S.covers[c];
  bd.dataset.cv=c;bd.classList.toggle('own',!!k);bd.innerHTML=okImg(u)?imgTag(u):''}

export function banClose(){$('#bsh')?.remove();document.body.style.overflow=$('#lock')?'hidden':'';const w=BN?.wait;BN=null;if(w)render()}

export function changeCover(t,btn){
  const k=t.kind==='album'?t.k:t.kind==='artist'?'@'+t.k:songCoverKey(t.k),p0=ALLX.find(matcher(t.kind,t.k));if(!p0)return;
  const who=new Set((t.kind==='artist'?[{k:t.k}]:t.kind==='album'?splitArtists(albArt(p0)):artistsOf(p0)).map(a=>a.k));
  const own=okImg(S.covers[k])?S.covers[k]:'',first=S.cfg['co|'+k],seen=new Set(),top=[],mine=[],rest=[],pics=[];
  const put=(l,u,n,a,r)=>{if(okImg(u)&&!seen.has(u)){seen.add(u);l.push({u,n,a,r})}};
  // a de agora, a original, as do mesmo artista e depois todas, as mais ouvidas primeiro
  const me=t.kind==='artist';put(top,own,me?artName(t.k):p0[3]?aNm(akn(p0),p0[3]):p0[2],p0[1],me);put(top,first,'Capa original','',me);
  for(const o of group(ALL,albKey)){const a=albArt(o.p);put(splitArtists(a).some(x=>who.has(x.k))?mine:rest,S.covers[o.k],aNm(o.k,o.p[3]),a)}
  for(const o of group(ALL,artKey))put(who.has(o.k)?mine:pics,S.covers['@'+o.k],o.name,'',1);
  const m=document.createElement('div');m.id='pop';m.className='cp';m.setAttribute('role','dialog');m.setAttribute('aria-label','Trocar capa');
  m.innerHTML='<input type="search" id="cq" placeholder="Buscar" aria-label="Buscar álbum ou artista" autocomplete="off"><div class="cg"></div>';
  state.CP={k,own,first,all:[...top,...mine,...rest,...pics]};
  const g=m.lastChild;document.body.append(m);cpList('');placePop(m,btn);
  g.addEventListener('scroll',()=>{if(state.CP&&g.scrollTop+g.clientHeight>g.scrollHeight-400&&state.CP.n<state.CP.l.length){state.CP.n+=60;cpMore()}},{passive:true});
  let tm;m.firstChild.addEventListener('input',e=>{clearTimeout(tm);const v=e.target.value.trim();tm=setTimeout(()=>{if(state.CP)cpList(v)},180)});
  m.addEventListener('click',e=>{e.stopPropagation();const b=e.target.closest('[data-cu]');if(b)cpPick(state.CP.l[+b.dataset.cu].u)});
}

const cpSmall=u=>/mzstatic\.com/.test(u)?u.replace(/\/\d+x\d+(bb|cc|sr)?/,'/200x200$1'):/dzcdn\.net|deezer\.com/.test(u)?u.replace(/\/\d+x\d+-/,'/250x250-'):u;

function cpList(q){
  const F=q?find(state.CP.all,q,x=>x.a+' '+x.n):null,g=$('#pop .cg');state.CP.l=F?F.hit.concat(F.near):state.CP.all;state.CP.n=60;g.scrollTop=0;
  g.innerHTML=state.CP.l.length?'':'<p>Nada encontrado.</p>';if(state.CP.l.length)cpMore();
}

function cpMore(){
  const g=$('#pop .cg'),from=g.children.length;
  g.insertAdjacentHTML('beforeend',state.CP.l.slice(from,state.CP.n).map((x,i)=>`<button type="button" class="${x.r?'rdd ':''}${x.u===state.CP.own?'on':''}" data-cu="${from+i}" title="${esc(x.n)}" aria-label="${esc(x.n)}"><div class="cv has">${imgTag(cpSmall(x.u))}</div></button>`).join(''));
}

let cpOld=null;

async function cpSet(k,u,first,hand){
  if(hand)S.cfg['cm|'+k]=1;else delete S.cfg['cm|'+k];
  if(u)S.covers[k]=u;else delete S.covers[k];
  if(first&&first!==u)S.cfg['co|'+k]=first;else delete S.cfg['co|'+k];
  S.cvx[k]=1;cvMiss.delete(k);mosaico.fresh();const p=scrolls();render();putBack(p);return save('covers','cvx','cfg');
}

async function cpPick(u){
  const {k,own,first}=state.CP;closeMenu();if(u===own)return;
  cpOld={k,own,first,hand:!!S.cfg['cm|'+k]};const ok=await cpSet(k,u,first||own,u!==first);
  if(told(ok,'Capa trocada.'))$('#msg').insertAdjacentHTML('beforeend','<button type="button" data-undoc>Desfazer</button>');
}

/* ---------- eventos ---------- */
export function initCoverEditor(){
  document.addEventListener('click',async e=>{
    const b=e.target.closest('#bsh');if(!b||!BN)return;
    const t=e.target.closest('button');
    if(!t){if(e.target===b){banShow(BN.old);banClose()}return}
    const d=t.dataset;
    if('bt' in d){BN.i=+d.bt;return banList()}
    if('bk' in d){if(!okImg(S.covers[d.bk]))return msg('Essa ainda está sem imagem. Espere um pouquinho ou escolha outra.');
      BN.sel=d.bk;b.querySelectorAll('.bk').forEach(x=>{x.classList.toggle('on',x===t);x.setAttribute('aria-pressed',x===t)});return banShow(d.bk)}
    if('borig' in d){BN.sel='';banShow('');return banList()}
    if('bcancel' in d){banShow(BN.old);return banClose()}
    if('bsave' in d){const {id,sel,own}=BN;if(sel&&sel!==own)S.ban[id]=sel;else delete S.ban[id];
      banShow(S.ban[id]||'');banClose();told(await save('ban'),'Banner salvo.')}
  });
  document.addEventListener('click',async e=>{if(!e.target.closest('[data-undoc]')||!cpOld)return;const o=cpOld;cpOld=null;told(await cpSet(o.k,o.own,o.first,o.hand),'Capa de antes de volta.')});
}
