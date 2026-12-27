// Listas personalizadas: criar, editar, reordenar
import {cover, imgTag} from './covers.js';
import {ALLX, aNm, akn, albArt, albKey, artKey, artK, baseTitle, group, itemName, matcher, songKey} from './library.js';
import {menuBtn, menuTarget, mrow} from './menu.js';
import {PLACE, putBack, scrolls, where} from './navigation.js';
import {render, subTop} from './screens.js';
import {find} from './search.js';
import {OPEN, S, state} from './state.js';
import {save, told} from './sync.js';
import {albumCards, artLine, ask, enter, songLine, tabsHTML} from './ui.js';
import {$, calm, esc, msg, nOf, okImg} from './utils.js';

let LS=null,lastUn=null; // list = lista aberta; LS = folha de criar, editar ou adicionar

export const inList=()=>state.tab==='Buscar'&&!!state.list&&!state.song&&!state.album&&!state.artist;

export const listAll=()=>Object.entries(S.lists).sort((a,b)=>(b[1].t||0)-(a[1].t||0));

const SVGO='<svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><path d="M5 8h14M5 12h14M5 16h14"/></svg>';

export const SVGP='<svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 5v14M5 12h14"/></svg>',SVGC='<svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>';

export const lcount=L=>[['album','álbum','álbuns'],['song','música','músicas'],['artist','artista','artistas']].map(([t,a,b])=>{const n=L.items.filter(x=>x.kind===t).length;return n&&nOf(n,a,b)}).filter(Boolean).join(' · ')||'Lista vazia';

// o banner é grande: pede a capa em tamanho maior; se ela não existir, usa a normal
const bigCv=u=>/mzstatic\.com/.test(u)?u.replace(/\/\d+x\d+(bb|cc|sr)?/,'/1200x1200$1'):/dzcdn\.net|deezer\.com/.test(u)?u.replace(/\/\d+x\d+-/,'/1000x1000-'):u;

const bnum=(v,a,b,d)=>Number.isFinite(+v)?Math.min(b,Math.max(a,+v)):d;

const bposOf=p=>({x:bnum(p?.x??50,0,100,50),y:bnum(p?.y??50,0,100,50),z:bnum(p?.z??100,100,300,100)});

const bcss=p=>`width:${p.z}%;left:${p.x}%;top:${p.y}%;transform:translate(${-p.x}%,${-p.y}%)`;

const bimg=L=>{const u=L.banner&&S.covers[L.banner];return okImg(u)?`<img src="${esc(bigCv(u))}" data-fb="${esc(u)}" alt="" style="${bcss(bposOf(L.bpos))}">`:''};

const lname=L=>`<div class="ln"><b>${esc(L.name)}</b><span>${lcount(L)}</span></div>`;

export function renderLists(m){
  const l=listAll();
  m.innerHTML=`${subTop('Listas')}<button type="button" class="lnew" data-lnew>${SVGP}Nova lista</button>`+(l.length
    ?`<div class="sb lcs"><div class="grid cards lg">${l.map(([id,L])=>`<button type="button" class="lb lc" data-list="${esc(id)}">${bimg(L)}${lname(L)}</button>`).join('')}</div></div>`
    :'<div class="card" style="margin-top:8px">Suas listas aparecem aqui. Crie uma em Nova lista, ou segure o dedo em qualquer música, álbum ou artista e escolha “Adicionar a uma lista”.</div>');
}

export function renderList(m){
  const L=S.lists[state.list],of=(kind,fn)=>{const its=L.items.filter(x=>x.kind===kind);if(!its.length)return [[],''];
    const ix=new Map(group(ALLX,fn).map(o=>[o.k,o])),ok=[],no=[];for(const x of its){const o=ix.get(kind==='artist'?artK(x.k):x.k);o?ok.push(o):no.push(x)}
    return [ok,no.map(x=>`<div class="row lr"><div class="tx"><span>${esc(x.n||x.k)}</span><span class="mu">Fora do diário</span></div>${menuBtn(kind,x.k)}</div>`).join('')]};
  const [al,al0]=of('album',albKey),[so,so0]=of('song',songKey),[ar,ar0]=of('artist',artKey),im=bimg(L);
  const ord=['album','song','artist'].some(t=>L.items.filter(x=>x.kind===t).length>1);
  const T=[(al.length||al0)&&['la','Álbuns',(al.length?albumCards(al):'')+al0],(so.length||so0)&&['lm','Músicas',so.map(songLine).join('')+so0],(ar.length||ar0)&&['lt','Artistas',ar.map(o=>artLine([o.name,o.n])).join('')+ar0]].filter(Boolean);
  m.innerHTML=`${im?`<div class="bd own lbd" aria-hidden="true">${imgTag(S.covers[L.banner])}</div>`:''}<button data-back>← Voltar</button><div class="lb pg">${im}${lname(L)}${menuBtn('list',state.list)}</div>
  ${L.desc?`<p class="ldesc">${esc(L.desc)}</p>`:''}${ord?'<div class="lb2">':''}<button type="button" class="lnew" data-ladd>${SVGP}Adicionar</button>${ord?`<button type="button" class="lnew" data-lord>${SVGO}Reordenar</button></div>`:''}
  ${T.length?tabsHTML(T):'<div class="card" style="margin-top:8px">Lista vazia. Toque em Adicionar para escolher músicas, álbuns e artistas do seu diário.</div>'}`;
}

const lkeep=()=>{const p=scrolls(),tb=$('#main .tabs .on')?.dataset.tb;if(tb)OPEN.tb=tb;render();putBack(p)}; // redesenha no mesmo ponto

export async function renAlbum(k){
  const p=ALLX.find(matcher('album',k));if(!p)return;const old=S.cfg['nm|'+k];
  const v=await ask('Mudar nome do álbum',`“${aNm(k,p[3])}” passa a aparecer com o nome que você escolher. Plays, capa e todo o resto continuam iguais.${old?' Deixe vazio para voltar ao nome original.':''}`,{ok:'Salvar',input:'Novo nome'});
  if(v===null)return;const n=v.trim().slice(0,120);if(!n&&!old)return;
  if(n&&n!==p[3])S.cfg['nm|'+k]=n;else delete S.cfg['nm|'+k];
  const ok=save('cfg');lkeep();told(await ok,n?'Nome trocado.':'Nome original de volta.');
}

const lhas=(L,t)=>L.items.findIndex(x=>x.kind===t.kind&&x.k===t.k);

let saving; // a gravação da última troca na lista
// põe ou tira; devolve true se entrou
function ltoggle(id,t){
  const L=S.lists[id],i=lhas(L,t),items=[...L.items];
  if(i>=0){lastUn={id,i,it:items[i]};items.splice(i,1)}else items.push({kind:t.kind,k:t.k,n:itemName(t.kind,t.k)});
  S.lists[id]={...L,items,t:Date.now()};saving=save('lists');return i<0;
}

export async function lsay(id,t){
  const n=itemName(t.kind,t.k),on=ltoggle(id,t),L=S.lists[id];if(inList())lkeep();
  if(told(await saving,on?`${n} entrou em “${L.name}”.`:`${n} saiu de “${L.name}”.`)&&!on)$('#msg').insertAdjacentHTML('beforeend','<button type="button" data-undol>Desfazer</button>');
}

// no menu ⋮: escolher a lista
export function listChoices(){
  const m=$('#pop'),t=menuTarget;if(!m)return;
  const c=m.querySelector('.cm');
  c.innerHTML=listAll().map(([id,L])=>mrow('lto',lhas(L,t)>=0?'now':'none',L.name,` data-id="${esc(id)}"`)).join('')+mrow('lnew','plus','Nova lista');c.scrollTop=0;
}

export async function listDel(id){
  const L=S.lists[id];if(!L||!await ask(`Excluir “${L.name}”?`,'Só a lista é apagada. As músicas, os álbuns e os artistas continuam no diário.',{ok:'Excluir'}))return;
  delete S.lists[id];if(state.list===id)state.list='';const ok=save('lists');render();scrollTo(0,0);told(await ok,'Lista excluída.');
}

/* folha que sobe de baixo: edit = nome e banner; pick = escolher a imagem; add = pôr itens na lista */
export function lsOpen(mode,id='',add=null){
  const L=S.lists[id];LS={mode,id,add,back:document.activeElement,kind:'album',q:'',d:{name:L?.name||'',desc:L?.desc||'',banner:L?.banner||'',bpos:bposOf(L?.bpos)}};
  $('#lsh')?.remove();const b=document.createElement('div');b.id='lsh';b.setAttribute('role','dialog');b.setAttribute('aria-modal','true');
  document.body.append(b);document.body.style.overflow='hidden';lsDraw();
  if(!calm.matches)b.firstChild.animate([{transform:'translateY(100%)'},{transform:'none'}],{duration:260,easing:'cubic-bezier(.2,.8,.2,1)'});
}

function lsClose(){const b=LS?.back,r=['add','ord'].includes(LS?.mode);LS=null;$('#lsh')?.remove();document.body.style.overflow='';if(r&&inList())lkeep();else b?.focus?.({preventScroll:true})}

function lsDraw(){
  const b=$('#lsh'),d=LS.d;
  if(LS.mode==='edit'){
    const im=bimg(d);b.setAttribute('aria-label',LS.id?'Editar lista':'Nova lista');
    b.innerHTML=`<div class="bx"><div class="bt1"><span>${LS.id?'Editar lista':'Nova lista'}</span></div><div class="ebody">
      ${im?`<div class="lb ed" tabindex="0" role="group" aria-label="Banner: arraste para ajustar">${im}<i class="v"></i><i class="h"></i><div class="ln"><b>${esc(d.name||'Nome da lista')}</b></div></div>
      <label class="zm">Zoom<input type="range" id="lz" min="100" max="300" value="${d.bpos.z}"></label>
      <div class="ch"><button type="button" data-lp>Trocar</button><button type="button" data-lmid>Centralizar</button><button type="button" data-lno>Tirar</button></div>`
      :`<button type="button" class="lb none" data-lp>${SVGP}Escolher banner</button>`}
      <input type="text" id="lsn" placeholder="Nome da lista" aria-label="Nome da lista" maxlength="80" autocomplete="off" value="${esc(d.name)}">
      <textarea id="lsd" placeholder="Descrição (opcional)" aria-label="Descrição" maxlength="600">${esc(d.desc)}</textarea></div>
      <div class="bf"><button type="button" data-lx>Cancelar</button><button type="button" class="ok" data-lsave>Salvar</button></div></div>`;
    return;
  }
  if(LS.mode==='ord'){
    const c=t=>S.lists[LS.id].items.filter(x=>x.kind===t).length,K=[['album','Álbuns','la'],['song','Músicas','lm'],['artist','Artistas','lt']].filter(x=>c(x[0])>1),tb=$('#main .tabs .on')?.dataset.tb;
    LS.kind=(K.find(x=>x[2]===tb)||K[0])[0];b.setAttribute('aria-label','Reordenar');
    b.innerHTML=`<div class="bx tall"><div class="bt1"><span>Reordenar</span><button type="button" data-lx>Pronto</button></div>${K.length>1?`<div class="sg" style="--n:${K.length}">${K.map(([k,t])=>`<button type="button" data-lt="${k}">${t}</button>`).join('')}</div>`:''}<div class="bg"></div></div>`;
    return lsOrd();
  }
  const pick=LS.mode==='pick',mine=pick&&lsMine().length,K=[mine&&['mine','Da lista'],['album','Álbuns'],!pick&&['song','Músicas'],['artist','Artistas']].filter(Boolean);
  if(!K.some(x=>x[0]===LS.kind))LS.kind=K[0][0];
  b.setAttribute('aria-label',pick?'Escolher banner':'Adicionar à lista');
  b.innerHTML=`<div class="bx tall"><div class="bt1"><span>${pick?'Escolher banner':'Adicionar à lista'}</span><button type="button" ${pick?'data-lb>Voltar':'data-lx>Pronto'}</button></div>
    <input type="search" id="lsq" placeholder="Buscar no diário" aria-label="Buscar no diário" autocomplete="off" value="${esc(LS.q)}">
    <div class="sg" style="--n:${K.length}">${K.map(([k,t])=>`<button type="button" data-lt="${k}">${t}</button>`).join('')}</div><div class="bg"></div></div>`;
  b.querySelector('.bg').addEventListener('scroll',e=>{const g=e.target;if(LS&&g.scrollTop+g.clientHeight>g.scrollHeight-500&&LS.n<LS.l.length)lsMore()},{passive:true});
  lsList();
}

export const lsCard=(kind,o)=>kind==='artist'?{kind,k:o.k,c:'@'+o.k,n:o.name,s:''}:kind==='album'?{kind,k:o.k,c:o.k,n:aNm(o.k,o.p[3]),s:albArt(o.p)}:{kind,k:o.k,c:o.p[3]?akn(o.p):o.k,n:baseTitle(o.p[2]),s:o.p[1]};

// as imagens do que já está na lista aparecem primeiro, sem repetir
function lsMine(){
  const its=LS.id?S.lists[LS.id]?.items||[]:LS.add?[LS.add]:[],seen=new Set(),F={album:albKey,song:songKey,artist:artKey};
  return its.map(x=>{const o=group(ALLX,F[x.kind]).find(o=>o.k===x.k);return o&&lsCard(x.kind,o)}).filter(x=>x&&!seen.has(x.c)&&seen.add(x.c));
}

function lsList(){
  const k=LS.kind,b=$('#lsh'),g=b.querySelector('.bg'),src=k==='mine'?lsMine():group(ALLX,{album:albKey,song:songKey,artist:artKey}[k]);
  b.querySelectorAll('[data-lt]').forEach(x=>{const on=x.dataset.lt===k;x.classList.toggle('on',on);x.setAttribute('aria-pressed',on)});
  const F=LS.q&&find(src,LS.q,k==='mine'?x=>x.n+' '+x.s:o=>o.k);LS.l=F?F.hit.concat(F.near):src;LS.n=0;g.scrollTop=0;
  g.innerHTML=LS.l.length?(LS.mode==='pick'?'<div class="bgg"></div>':''):'<p>Nada encontrado no seu diário.</p>';if(LS.l.length)lsMore();
}

// reordenar: arrasta pela alça da direita; no teclado, setas para cima e para baixo
function lsOrd(){
  const g=$('#lsh .bg'),ix=new Map(group(ALLX,{album:albKey,song:songKey,artist:artKey}[LS.kind]).map(o=>[o.k,o]));
  document.querySelectorAll('#lsh [data-lt]').forEach(x=>{const on=x.dataset.lt===LS.kind;x.classList.toggle('on',on);x.setAttribute('aria-pressed',on)});
  g.innerHTML=S.lists[LS.id].items.filter(x=>x.kind===LS.kind).map(it=>{const o=ix.get(it.kind==='artist'?artK(it.k):it.k),x=o?lsCard(it.kind,o):{k:it.k,c:it.kind==='artist'?'@'+it.k:it.k,n:it.n||it.k,s:'Fora do diário'};
    return `<div class="lw or${it.kind==='artist'?' rdd':''}" data-ok="${esc(it.k)}">${cover(x.c,x.n)}<div class="tx"><span>${esc(x.n)}</span>${x.s?`<span class="mu">${esc(x.s)}</span>`:''}</div><button type="button" class="gr" aria-label="Mover ${esc(x.n)}">${SVGO}</button></div>`}).join('');
  g.scrollTop=0;
}

function lsOrdSave(){
  const L=S.lists[LS.id],m=new Map(L.items.filter(x=>x.kind===LS.kind).map(x=>[x.k,x])),q=[...document.querySelectorAll('#lsh .or')].map(x=>m.get(x.dataset.ok)).filter(Boolean);
  if(q.length!==m.size)return; // a lista mudou em outro aparelho enquanto você arrastava
  let i=0;S.lists[LS.id]={...L,items:L.items.map(x=>x.kind===LS.kind?q[i++]:x),t:Date.now()};save('lists');
}

function lsMore(){
  const pick=LS.mode==='pick',g=$('#lsh .bg'),L=S.lists[LS.id],l=LS.l.slice(LS.n,LS.n+=60).map(o=>LS.kind==='mine'?o:lsCard(LS.kind,o));
  (pick?g.firstChild:g).insertAdjacentHTML('beforeend',l.map(x=>{const r=x.kind==='artist'?' rdd':'';
    if(pick)return `<button type="button" class="bk${r}${x.c===LS.d.banner?' on':''}" data-lc="${esc(x.c)}">${cover(x.c,x.n)}<span class="t">${esc(x.n)}</span></button>`;
    const on=lhas(L,x)>=0;return `<button type="button" class="lw${r}${on?' on':''}" data-lk="${esc(x.k)}" data-lkind="${x.kind}" aria-pressed="${on}">${cover(x.c,x.n)}<div class="tx"><span>${esc(x.n)}</span>${x.s?`<span class="mu">${esc(x.s)}</span>`:''}</div><em>${on?SVGC:SVGP}</em></button>`}).join(''));
}

function lsSave(){
  const d=LS.d,name=d.name.trim();if(!name){msg('Dê um nome para a lista.');return $('#lsn').focus()}
  const nw=!LS.id,id=LS.id||'l'+Date.now().toString(36)+Math.random().toString(36).slice(2,6),old=S.lists[id]||{items:[]},add=LS.add;
  S.lists[id]={...old,name,desc:d.desc.trim(),banner:d.banner,bpos:bposOf(d.bpos),t:Date.now()};
  if(add&&lhas(S.lists[id],add)<0)S.lists[id].items=[...old.items,{...add,n:itemName(add.kind,add.k)}];
  const ok=save('lists');lsClose();
  if(add){ok.then(x=>told(x,`${itemName(add.kind,add.k)} entrou em “${name}”.`));if(state.tab==='Buscar'&&!state.song&&!state.album&&!state.artist)lkeep();return}
  if(nw){PLACE.set(where(),{limit:state.limit,...scrolls()});state.list=id;delete OPEN.tb;render();scrollTo(0,0);enter()}else lkeep()
}

function lsPos(ch){
  const p=LS.d.bpos=bposOf({...LS.d.bpos,...ch}),i=$('#lsh .ed>img');if(i)i.style.cssText=bcss(p);
  const z=$('#lz');if(z&&document.activeElement!==z)z.value=p.z;
}

/* ---------- eventos ---------- */
export function initLists(){
  document.addEventListener('error',e=>{const i=e.target,f=i?.dataset?.fb;if(f){delete i.dataset.fb;i.src=f}},true);
  {let d=null;
   const draw=()=>{if(!d)return;const {g,row,rows,i0,h}=d,dy=Math.max(-i0*h,Math.min((rows.length-1-i0)*h,d.y-d.y0+g.scrollTop-d.s0));
     d.to=Math.round(i0+dy/h);row.style.transform=`translateY(${dy}px)`;
     rows.forEach((r,j)=>{if(r!==row)r.style.transform=j>i0&&j<=d.to?`translateY(${-h}px)`:j<i0&&j>=d.to?`translateY(${h}px)`:''})};
   // perto da borda, a lista rola sozinha
   const roll=()=>{if(!d)return;const r=d.g.getBoundingClientRect(),v=d.y<r.top+56?(d.y-r.top-56)/6:d.y>r.bottom-56?(d.y-r.bottom+56)/6:0;if(v){d.g.scrollTop+=Math.max(-10,Math.min(10,v));draw()}d.raf=requestAnimationFrame(roll)};
   const end=ok=>{if(!d)return;const {g,row,rows,i0,to,raf}=d;d=null;cancelAnimationFrame(raf);g.classList.remove('orde');row.classList.remove('up');rows.forEach(r=>{r.style.transform=''});
     if(ok&&to!==i0&&LS){to>i0?rows[to].after(row):rows[to].before(row);lsOrdSave()}};
   document.addEventListener('pointerdown',e=>{const b=e.target.closest?.('#lsh .gr');if(!b||e.button||d)return;e.preventDefault();
     const row=b.closest('.or'),g=row.parentElement,rows=[...g.children];try{b.setPointerCapture(e.pointerId)}catch(x){}
     d={id:e.pointerId,g,row,rows,i0:rows.indexOf(row),h:row.offsetHeight,y0:e.clientY,y:e.clientY,s0:g.scrollTop,to:rows.indexOf(row)};g.classList.add('orde');row.classList.add('up');roll()});
   document.addEventListener('pointermove',e=>{if(d&&e.pointerId===d.id){d.y=e.clientY;draw()}});
   document.addEventListener('pointerup',e=>{if(d&&e.pointerId===d.id)end(true)});document.addEventListener('pointercancel',e=>{if(d&&e.pointerId===d.id)end(false)});
   document.addEventListener('keydown',e=>{const b=e.target.closest?.('#lsh .gr'),row=b?.closest('.or');if(!row||!/^Arrow(Up|Down)$/.test(e.key))return;e.preventDefault();
     const n=e.key==='ArrowUp'?row.previousElementSibling:row.nextElementSibling;if(!n)return;e.key==='ArrowUp'?n.before(row):n.after(row);b.focus();lsOrdSave()});}
  // banner na prévia: 1 dedo arrasta, 2 dedos dão zoom. Perto do meio ele gruda no centro e mostra a linha
  {const P=new Map();let s=null;
   const start=el=>{const [a,b]=[...P.values()],r=el.getBoundingClientRect();s={el,w:r.width,h:r.height,p:{...LS.d.bpos},x:a.x,y:a.y,d:b?Math.hypot(a.x-b.x,a.y-b.y):0}};
   document.addEventListener('pointerdown',e=>{const el=e.target.closest?.('#lsh .ed');if(!el||e.button||P.size>1)return;P.set(e.pointerId,{x:e.clientX,y:e.clientY});try{el.setPointerCapture(e.pointerId)}catch(x){}start(el)});
   document.addEventListener('pointermove',e=>{if(!s||!LS||!P.has(e.pointerId))return;P.set(e.pointerId,{x:e.clientX,y:e.clientY});const [a,b]=[...P.values()];
     if(b)return lsPos({z:s.p.z*Math.hypot(a.x-b.x,a.y-b.y)/Math.max(20,s.d)});
     const iw=s.w*s.p.z/100,ox=iw-s.w,oy=iw-s.h,go=(v,d,o)=>{if(o<1)return 50;const n=v-d/o*100;return Math.abs(n-50)*o/100<5?50:n},n={x:go(s.p.x,a.x-s.x,ox),y:go(s.p.y,a.y-s.y,oy)};
     lsPos(n);s.el.classList.toggle('cx',n.x===50);s.el.classList.toggle('cy',n.y===50)});
   const end=e=>{if(!P.delete(e.pointerId)||!s)return;if(P.size&&LS)start(s.el);else{s.el.classList.remove('cx','cy');s=null}};
   document.addEventListener('pointerup',end);document.addEventListener('pointercancel',end);}
  document.addEventListener('input',e=>{if(!LS)return;const v=e.target.value;
    if(e.target.id==='lsn'){LS.d.name=v;const b=$('#lsh .ln b');if(b)b.textContent=v||'Nome da lista'}
    if(e.target.id==='lsd')LS.d.desc=v;
    if(e.target.id==='lz')lsPos({z:+v});
    if(e.target.id==='lsq'){LS.q=v.trim();clearTimeout(LS.tm);LS.tm=setTimeout(()=>{if(LS&&LS.mode!=='edit')lsList()},180)}});
  addEventListener('keydown',e=>{if(!LS||$('#ask')||$('#lock'))return;
    if(e.key==='Escape'){if(LS.mode==='pick'){LS.mode='edit';lsDraw()}else lsClose()}
    const m={ArrowLeft:[-2,0],ArrowRight:[2,0],ArrowUp:[0,-2],ArrowDown:[0,2]}[e.key];
    if(m&&e.target.matches?.('#lsh .ed')){e.preventDefault();lsPos({x:LS.d.bpos.x+m[0],y:LS.d.bpos.y+m[1]})}
    if(e.key==='Tab'){const l=[...document.querySelectorAll('#lsh button,#lsh input,#lsh textarea,#lsh [tabindex]')],a=document.activeElement;if(!l.includes(a)||a===l.at(e.shiftKey?0:-1)){e.preventDefault();l.at(e.shiftKey?-1:0)?.focus()}}});
  document.addEventListener('click',e=>{
    if(e.target.closest('[data-undol]')&&lastUn){const {id,i,it}=lastUn,L=S.lists[id];lastUn=null;msg('');if(!L||lhas(L,it)>=0)return;
      const items=[...L.items];items.splice(i,0,it);S.lists[id]={...L,items,t:Date.now()};save('lists');if(inList())lkeep();return}
    const sh=e.target.closest('#lsh');
    if(sh){if(!LS)return;if(e.target===sh)return ['add','ord'].includes(LS.mode)?lsClose():undefined; // tocar fora não joga fora o que você escreveu
      const t=e.target.closest('button');if(!t)return;const d=t.dataset;
      if('lx' in d)return lsClose();
      if('lp' in d){LS.mode='pick';LS.q='';LS.kind='mine';return lsDraw()}
      if('lb' in d){LS.mode='edit';return lsDraw()}
      if('lmid' in d)return lsPos({x:50,y:50});
      if('lno' in d){LS.d.banner='';return lsDraw()}
      if('lsave' in d)return lsSave();
      if(d.lt){LS.kind=d.lt;return LS.mode==='ord'?lsOrd():lsList()}
      if(d.lc){if(!okImg(S.covers[d.lc]))return msg('Essa ainda está sem imagem. Espere um pouquinho ou escolha outra.');
        if(d.lc!==LS.d.banner)LS.d.bpos=bposOf();LS.d.banner=d.lc;LS.mode='edit';return lsDraw()}
      if(d.lk){const on=ltoggle(LS.id,{kind:d.lkind,k:d.lk});t.classList.toggle('on',on);t.setAttribute('aria-pressed',on);t.querySelector('em').innerHTML=on?SVGC:SVGP}
      return}
    const t=e.target.closest('[data-list],[data-lnew],[data-ladd],[data-lord],[data-goadd],[data-hub]');if(!t)return;
    if('lnew' in t.dataset)return lsOpen('edit');
    if('ladd' in t.dataset)return lsOpen('add',state.list);
    if('lord' in t.dataset)return lsOpen('ord',state.list);
    PLACE.set(where(),{limit:state.limit,...scrolls()});for(const k in OPEN)delete OPEN[k];
    if('goadd' in t.dataset)state.sub1='add';else if(t.dataset.hub){const h=t.dataset.hub;if(h==='Estatísticas'||h==='Opções')state.tab=h;else state.sub1=h}else state.list=t.dataset.list;state.limit=60;render();scrollTo(0,0);enter();
  });
}
