// Barra de baixo, troca de telas, gestos e volta ao mesmo ponto
import {noteKb} from './diag.js';
import {gs} from './gestures.js';
import {mosaico} from './globe.js';
import {mosaicoSync} from './globe-data.js';
import {fitBoxes} from './layout.js';
import {inList} from './lists.js';
import {render, renderFind} from './screens.js';
import {OPEN, state} from './state.js';
import {vsyncAll} from './virtual.js';
import {$, calm} from './utils.js';

// telas que passam arrastando pro lado, nesta ordem
export const PAGES=[]; // hoje nenhuma: Estatísticas e Opções moram dentro de Buscar

export const inB=()=>['Buscar','Estatísticas','Opções'].includes(state.tab);

export const onPage=()=>PAGES.includes(state.tab)&&!state.song&&!state.album&&!state.artist;

// topo da tela
export function topHTML(){
  if(state.song||state.album||state.artist||inList()||inSub())return '';
  return `${inB()&&state.tab!=='Buscar'?'<button data-back class="hbk">← Voltar</button>':''}<h1 class="tt">${state.tab==='Início'?'htcs':state.tab}</h1>`;
}

// barra de baixo: uma pílula só, com os cinco ícones. Dentro de Buscar ela vira casinha + campo de busca
const BAR=[['Início','<path d="M3.5 11.2 12 3.8l8.5 7.4"/><path d="M5.5 9.6V18.5a1.7 1.7 0 0 0 1.7 1.7h9.6a1.7 1.7 0 0 0 1.7-1.7V9.6"/><path d="M9.7 20.2v-5.2a1 1 0 0 1 1-1h2.6a1 1 0 0 1 1 1v5.2"/>'],
  ['Artistas','<circle cx="10" cy="7" r="4.2"/><path d="M10.2 20.8H4.2a1.2 1.2 0 0 1-1.2-1.2v-1.4a7 7 0 0 1 9.6-6.5"/><path d="M17.1 12.2L18.4 15.1L21.6 15.4L19.2 17.6L19.9 20.7L17.1 19.1L14.3 20.7L15.0 17.6L12.6 15.4L15.8 15.1z" stroke-width="1.6"/>'],
  ['Álbuns','<rect x="4.5" y="8.8" width="15" height="12" rx="2.6"/><path d="M6.7 5.8h10.6M8.9 3h6.2"/>'],
  ['Músicas','<ellipse cx="8.3" cy="18" rx="3" ry="2.4" fill="currentColor"/><path d="M11.3 18V5.2l6.2-1.7v4.2l-6.2 1.7"/>'],
  ['Buscar','<circle cx="10.5" cy="10.5" r="6.5"/><path d="M15.4 15.4 20.5 20.5"/>']];

export function updBar(){
  const b=$('#bar');
  if(!b.firstChild){
    const bt=([t,svg])=>`<button type="button" data-tab="${t}" aria-label="${t}" title="${t}"><svg class="ico" viewBox="0 0 24 24" aria-hidden="true">${svg}</svg></button>`;
    b.innerHTML=`<div class="bp bm"><i class="lq"></i>${BAR.map(bt).join('')}<div class="lqi" aria-hidden="true">${BAR.map(([,svg])=>`<span><svg class="ico" viewBox="0 0 24 24">${svg}</svg></span>`).join('')}</div></div>`;
    b.insertAdjacentHTML('beforeend',`<div class="bq"><button type="button" class="bp bh" data-tab="Início" aria-label="Início" title="Início"><svg viewBox="0 0 24 24" aria-hidden="true"><path fill-rule="evenodd" d="M12 2.9 3.2 10.3c-.5.4-.2 1.2.4 1.2H5v7.3c0 1 .8 1.7 1.7 1.7h10.6c1 0 1.7-.8 1.7-1.7v-7.3h1.4c.6 0 .9-.8.4-1.2zM9.9 20.5v-4.9c0-.6.4-1 1-1h2.2c.6 0 1 .4 1 1v4.9z"/></svg></button>
      <label class="bp bs2">${BAR.at(-1)[1].replace(/^/,'<svg class="ico" viewBox="0 0 24 24" aria-hidden="true">')}</svg><input type="search" id="find-all" placeholder="Artistas, músicas, álbuns…" aria-label="Buscar no diário" autocomplete="off" autocorrect="off" enterkeyhint="search"><button type="button" class="bx2" data-clr aria-label="Limpar busca" hidden><svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><path d="M7 7l10 10M17 7 7 17"/></svg></button></label></div>`);
    gota.init(b.firstChild);
  }
  const sm=inB(),fi=$('#find-all');b.classList.toggle('sm',sm);b.firstChild.inert=sm;b.querySelector('.bq').inert=!sm;
  if(fi!==document.activeElement)fi.value=state.term;$('[data-clr]').hidden=!fi.value;
  const bi=sm?BAR.length-1:BAR.findIndex(x=>x[0]===state.tab),bm=b.querySelector('.bm');bm.classList.toggle('no',bi<0);if(bi>=0)gota.to(bi);
  b.querySelectorAll('button').forEach(x=>{const on=x.dataset.tab===state.tab;x.classList.toggle('on',on);on?x.setAttribute('aria-current','page'):x.removeAttribute('aria-current')});
}

/* a gota da barra: segue o dedo com mola, estica conforme a velocidade e, ao soltar, encaixa no ícone mais perto.
   x = meio da gota, em casas (0 = primeiro ícone); up = quanto ela está "levantada" pelo dedo (0 a 1) */
export const gota=(()=>{
  const N=BAR.length;let bm,lq,li,ic=[],W=0,H=0,cur=0,x=null,v=0,goal=0,up=0,raf=0,last=0,d=null,skip=0,tm=0;
  const cw=()=>(W-8)/N,lim=a=>Math.max(0,Math.min(N-1,a));
  const size=()=>{W=bm.clientWidth;H=bm.clientHeight};
  function paint(){
    const c=cw(),st=Math.min(.5,Math.abs(v)*.035),w=c*(1+.26*up+st),h=(H-8)*(1+.07*up-.1*st);
    // perto das pontas a gota encosta na borda, sem sair da barra
    const l=Math.max(2,Math.min(W-2-w,4+(x+.5)*c-w/2)),t=(H-h)/2;
    lq.style.width=w+'px';lq.style.height=h+'px';lq.style.transform=`translate3d(${l}px,${t}px,0)`;
    li.style.clipPath=`inset(${t}px ${W-l-w}px ${t}px ${l}px round ${h/2}px)`;
    ic.forEach((p,i)=>{const k=up*.16*Math.max(0,1-Math.abs(i-x)),s=k>.002?`scale(${1+k})`:'';p.forEach(e=>{e.style.transform=s})}); // lente
  }
  function step(t){
    let dt=Math.min(.05,(t-last)/1000||.016);last=t;
    const K=d?620:330,C=d?44:27,on=d?1:0;
    for(;dt>0;dt-=.004){const q=Math.min(.004,dt);v+=(K*(goal-x)-C*v)*q;x+=v*q}
    up+=(on-up)*.2;
    if(Math.abs(goal-x)<.002&&Math.abs(v)<.02&&Math.abs(on-up)<.01){x=goal;v=0;up=on;raf=0}else raf=requestAnimationFrame(step);
    paint();
  }
  function run(){
    if(!W)size();if(!W)return;
    if(x===null||calm.matches){x=goal;v=up=0;paint();return}
    if(!raf){last=performance.now();raf=requestAnimationFrame(step)}
  }
  const at=e=>lim((e.clientX-bm.getBoundingClientRect().left-4)/cw()-.5);
  function end(e,ok){
    if(!d||e.pointerId!==d.id)return;const o=d;d=null;
    if(!ok)goal=cur;
    else if(o.on){
      skip=performance.now()+80; // o clique que vem junto com o arraste não conta
      const i=Math.round(at(e));goal=i;if(i!==cur)bm.querySelectorAll('button')[i].click();
    }else{goal=Math.round(at(e));clearTimeout(tm);tm=setTimeout(()=>{if(!d){goal=cur;run()}},400)} // toque simples: o clique do botão troca a aba
    run();
  }
  return{
    init(el){
      bm=el;lq=bm.querySelector('.lq');li=bm.querySelector('.lqi');
      const a=bm.querySelectorAll('button svg'),b=li.querySelectorAll('svg');ic=[...a].map((e,i)=>[e,b[i]]);
      bm.addEventListener('pointerdown',e=>{if(d||e.button||$('#lock'))return;size();d={id:e.pointerId,x0:e.clientX,on:false};goal=Math.round(at(e));run()});
      bm.addEventListener('pointermove',e=>{
        if(!d||e.pointerId!==d.id)return;
        if(!d.on){if(Math.abs(e.clientX-d.x0)<6)return;d.on=true;try{bm.setPointerCapture(d.id)}catch(x){}}
        goal=at(e);run()});
      addEventListener('pointerup',e=>end(e,true));addEventListener('pointercancel',e=>end(e,false));
      bm.addEventListener('click',e=>{if(e.isTrusted&&performance.now()<skip){e.stopPropagation();e.preventDefault()}},true);
      new ResizeObserver(()=>{size();if(x!==null&&W)paint();else run()}).observe(bm);
    },
    to(i){cur=i;if(!d){goal=i;if(bm)run()}}
  };
})();

// busca no diário inteiro: tela própria, aberta pela lupa
// digitar no campo da barra leva aos resultados, de qualquer tela dentro de Buscar
export function findGo(v){
  if(!inB())return;state.limit=60;const hub=state.tab==='Buscar'&&!state.sub1&&!state.list&&!state.song&&!state.album&&!state.artist;
  if(hub){state.term=v;const b=$('#findres');if(b)renderFind(b);scrollTo(0,0);return}
  if(!v)return;state.term=v;state.tab='Buscar';state.sub1=state.list=state.song=state.album=state.artist='';render();scrollTo(0,0);
}
const inSub=()=>state.tab==='Buscar'&&!!state.sub1&&!state.song&&!state.album&&!state.artist;
export const inAdd=()=>state.tab==='Buscar'&&state.sub1==='add'&&!state.song&&!state.album&&!state.artist;

// lugar em cada tela (rolagem e quantos itens estavam abertos): "Voltar" e "Ver mais" não mandam para o começo
export const PLACE=new Map(),where=()=>[state.tab,state.sub1,state.term,state.list,state.artist,state.album,state.song].join('\u0001');

export const scrolls=()=>({pos:[...document.querySelectorAll('#main .sb')].map(b=>b.scrollTop),y:scrollY});

export function putBack(p){fitBoxes();document.querySelectorAll('#main .sb').forEach((b,i)=>{b.scrollTop=p.pos[i]||0});scrollTo(0,p.y);vsyncAll()}

export function seeMore(){
  const get=()=>[...document.querySelectorAll('#main .sb')].map(b=>[...b.querySelectorAll('.row,.grid>*')]);
  const id=e=>{const x=e.matches('[data-song],[data-alb],[data-art]')?e:e.querySelector('[data-song],[data-alb],[data-art]');return x&&(x.dataset.song||x.dataset.alb||x.dataset.art)};
  const p=scrolls(),old=get();state.limit+=120;render(true);
  // os itens que já estavam na tela são reaproveitados: as capas não piscam
  get().forEach((l,b)=>l.forEach((e,i)=>{const o=old[b]?.[i];if(o&&id(o)===id(e))e.replaceWith(o)}));
  putBack(p);
}

/* ---------- arrastar pro lado troca de tela ---------- */
// sw = troca em andamento. A tela que sai vai inteira (com o que você digitou) para #ghost; a que entra é desenhada em #main.
// se você desistir no meio, a antiga volta do jeito que estava.
// posição x: onde está a tela que sai (0 = no lugar); a que entra fica sempre colada nela, uma largura para o lado
export let sw=null,mv=null;

const tx=x=>`translate3d(${x}px,0,0)`;

export function swBegin(to){
  swStop();document.activeElement?.blur?.();
  const y=scrollY,g=document.createElement('div'),h=document.createElement('header'),t=document.createElement('div'),m=document.createElement('main');
  g.id='ghost';g.style.top=-y+'px';g.style.height=$('#view').offsetHeight+'px';t.className='top';h.append(t);g.append(h,m);
  t.append(...$('#top').childNodes);m.append(...$('#main').childNodes);
  sw={from:state.tab,y,g,t,m,dir:PAGES.indexOf(to)>PAGES.indexOf(state.tab)?1:-1,ok:false};
  document.documentElement.classList.add('swiping');document.body.append(g);
  state.tab=to;state.limit=60;render();scrollTo(0,0);place(0);
}

// quem se mexe e a partir de onde
// (o globo do Início é uma camada à parte: vai junto com a tela dele)
const layers=()=>sw?[[sw.g,0],[$('#view'),sw.dir*innerWidth],...(sw.from==='Início'||state.tab==='Início'?mosaico.els.map(e=>[e,sw.from==='Início'?0:sw.dir*innerWidth]):[])]:[[$('#view'),0]];

export function place(x){for(const [el,o] of layers())el.style.transform=tx(x+o)}

// solta com mola: continua na velocidade do dedo e vai freando até o destino, sem passar do ponto. v em px por segundo
const SPRING=16;

export function glide(from,to,v){
  const d=from-to;
  if(!d||calm.matches)return swStop();
  if(v*d<0)v=-Math.sign(d)*Math.min(Math.abs(v),SPRING*Math.abs(d));else v=0;
  const pos=s=>to+(d+(v+SPRING*d)*s)*Math.exp(-SPRING*s);
  let end=.1;while(end<.9&&Math.abs(pos(end)-to)>.4)end+=1/60;
  const n=Math.ceil(end*60),xs=Array.from({length:n+1},(_,i)=>i===n?to:pos(i*end/n));
  const as=layers().map(([el,o])=>el.animate(xs.map(x=>({transform:tx(x+o)})),{duration:end*1000,easing:'linear',fill:'forwards'}));
  mv={as,at:()=>pos(Math.min(end,(as[0].currentTime||0)/1000))};
  as[0].onfinish=swStop;
}

// termina: ok = fica na tela nova; senão volta para a antiga
export function swEnd(ok,x=0,v=0){sw.ok=ok;glide(x,ok?-sw.dir*innerWidth:0,v)}

// segura a animação no ponto em que ela está
export function grab(){if(!mv)return 0;const x=mv.at();mv.as.forEach(a=>{a.onfinish=null;a.cancel()});mv=null;place(x);return x}

export function swStop(){
  if(mv){mv.as.forEach(a=>{a.onfinish=null;a.cancel()});mv=null}
  $('#view').style.transform='';mosaico.els.forEach(e=>{e.style.transform=''});
  const o=sw;sw=null;
  if(o){
    if(!o.ok){state.tab=o.from;$('#top').replaceChildren(...o.t.childNodes);$('#main').replaceChildren(...o.m.childNodes);updBar()}
    o.g.remove();
  }
  if(!gs?.on)document.documentElement.classList.remove('swiping');
  if(o&&!o.ok)scrollTo(0,o.y);
  if(o)mosaicoSync();
}

export function goPage(t){swBegin(t);swEnd(true)}

/* ---------- eventos ---------- */
export function initNavigation(){
  document.addEventListener('click',e=>{if(!e.target.closest('[data-clr]'))return;e.preventDefault();const f=$('#find-all');clearTimeout(state.timer);f.value='';f.blur();$('[data-clr]').hidden=true;findGo('')});
  document.addEventListener('keydown',e=>{if(e.target.id==='find-all'&&e.key==='Enter')e.target.blur()});
  // com o teclado aberto, a barra sobe junto com ele
  // mede onde a barra está de fato e onde termina a parte visível: innerHeight não serve, porque no iPad ele encolhe junto com o teclado
  {const vv=window.visualViewport,touch=navigator.maxTouchPoints>0;let full=0,t0=0;
   const lift=()=>{const b=$('#bar');if(!b||!vv)return;const on=document.activeElement?.id==='find-all';
     b.style.transform='';b.classList.remove('kb');if(!on){full=Math.max(vv.height,vv.width===lift.w?full:0);lift.w=vv.width;return}
     const r=b.querySelector('.bq').getBoundingClientRect(),end=vv.offsetTop+vv.height,over=r.bottom-end,shrunk=full-vv.height;
     let dy=0;if(over>-4)dy=-(over+8); // atrás do teclado: sobe até ficar logo acima dele
     else if(touch&&shrunk<80&&performance.now()-t0>650)dy=vv.offsetTop+12-r.top; // o navegador não disse que abriu o teclado: vai para o alto, que nunca é coberto
     if(dy){b.style.transform=`translateY(${Math.round(dy)}px)`;b.classList.add('kb')}
     noteKb([innerHeight,document.documentElement.clientHeight,Math.round(vv.height),Math.round(vv.offsetTop),Math.round(full),Math.round(r.bottom),Math.round(dy)].join(' '))};
   vv?.addEventListener('resize',lift);vv?.addEventListener('scroll',lift);setTimeout(lift,500);
   for(const t of ['focusin','focusout'])document.addEventListener(t,e=>{if(e.target.id==='find-all'){t0=performance.now();for(const ms of [0,350,700,1200])setTimeout(lift,ms)}});}
  document.addEventListener('toggle',e=>{if(e.target.dataset?.sec)OPEN[e.target.dataset.sec]=e.target.open},true);
}
