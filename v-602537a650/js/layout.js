// Ajuste de altura das listas e dos nomes ao espaço da tela
import {scanCovers} from './covers.js';
import {sw} from './navigation.js';
import {state} from './state.js';
import {isVirtual, vAfter, vBefore} from './virtual.js';
import {$, calm} from './utils.js';

// ---------- nada cortado atrás da barra ----------
// lista que fecha a tela: termina na barra, e a sobra é dividida entre as linhas para a última caber inteira.
// páginas comuns: a sobra vira respiro entre os itens da primeira tela. Não há nada tampando o conteúdo.
const topOf=e=>{let y=0;for(;e;e=e.offsetParent)y+=e.offsetTop;return y}; // não muda com animação nem rolagem

const barLine=()=>Math.floor($('#bar .bp').getBoundingClientRect().top-10);

// o nome tenta caber na letra normal; se não der, diminui um pouco por vez, sem partir palavra.
// não coube nem assim: fica só a parte principal ("Sleep Music - 101 Sleep Music Lullabies…" → "Sleep Music"). O nome completo está na página dele
const shortName=n=>{const a=String(n).trim().split(/\s+[-–—|\/•]\s+|:\s+|\s+[([]/)[0].trim();return a.length>1?a:n};

const NFIT=[['.sb .cd .nm',[[12.5,1.2,1],[11,1.13,2],[10.3,1.13,2]]],
  ['.sb .alb .tl .t',[[11.5,1.22,3],[10.5,1.22,3],[9.8,1.22,3]]],
  ['.sb .alb>.t.mu',[[11,1.3,1],[10.2,1.3,1],[9.4,1.3,1],[8.8,1.3,1]]],
  ['.sb .lr .tx>span:first-child',[[15,1.2,1],[14,1.2,2],[12.5,1.2,2]]]];

function fitNames(){
  for(const [sel,st] of NFIT){
    let l=[...document.querySelectorAll('#main '+sel+':not([data-nf])')].filter(x=>x.offsetParent);
    l.forEach(x=>{x.dataset.nf='';x.classList.add('nfm')});
    const run=l=>{st.forEach(([f,h,n])=>{
      for(const x of l){x.style.fontSize=f+'px';x.style.lineHeight=h;x.style.webkitLineClamp=n}
      const no=l.map(x=>x.offsetHeight>f*h*n+2||x.scrollWidth>x.clientWidth+.5);l=l.filter((x,j)=>no[j])});return l};
    const big=run(l).filter(x=>shortName(x.textContent)!==x.textContent);
    if(big.length){big.forEach(x=>{x.textContent=shortName(x.textContent)});run(big)}
    document.querySelectorAll('#main .nfm').forEach(x=>x.classList.replace('nfm','nfd'));
  }
}

export function fitBoxes(){
  fitNames();
  if(!$('#bar .bp'))return; // a tela ainda não foi desenhada
  const end=$('.end'),main=$('#main'),free=barLine(),last=main.lastElementChild;let fill=false;
  main.querySelectorAll('.sb').forEach(b=>{
    if(!b.offsetParent||b.closest('details'))return; // escondida, ou dentro de uma seção que abre e fecha
    const vt=isVirtual(b);if(vt&&!vBefore(b,free+'|'+innerWidth+'|'+topOf(b))){if(b.classList.contains('fill')){fill=true;hideCut(b)}return}
    const air=b.matches('#sres,#res,#alist')?10:0,top=topOf(b),H=free-air-top,isLast=topOf(last)+last.offsetHeight-top-b.offsetHeight<2,e0=parseFloat(b.style.getPropertyValue('--e'))||0;
    const its=[...b.querySelectorAll(':scope>.row,:scope .grid>*')].slice(0,160);
    const nr=new Set([...b.querySelectorAll(':scope>.row,:scope .grid>*')].map(x=>x.offsetTop+'|'+(x.parentElement===b?'':x.parentElement.offsetTop))).size; // quantas fileiras
    const f=isLast&&its.length>0&&b.scrollHeight-e0*nr>H&&H>=200; // com pouco espaço (celular deitado), a página inteira rola
    b.classList.toggle('fill',f);
    if(!f){b.style.maxHeight='none';b.style.setProperty('--e','0px');if(vt)vAfter(b);return}
    // fileiras que cabem inteiras, na altura natural
    const b0=b.getBoundingClientRect().top-b.scrollTop;let n=0,h=0,y=-99,h1=0,t0=0,pt=0;
    for(const x of its){const q=x.getBoundingClientRect(),t=q.top-b0;if(t<y+2)continue;y=t;if(!n)t0=t;else if(n===1)pt=t-t0-e0;
      const bt=q.bottom-b0-e0*(n+1);if(n&&bt>H+.5){h1=bt;break}n++;h=bt}
    let e=Math.floor((H-h)/n*100)/100;
    // falta pouco para caber mais uma fileira: todas encolhem um tiquinho
    const it=its[0],lim=air?0:it.matches('.lr')?6:it.matches('.cd')?3:it.matches('.alb')?4:0;
    if(h1&&(h1-H)/(n+1)<=lim&&(h1-H)/(n+1)<e*1.5)e=Math.floor((H-h1)/(n+1)*100)/100;
    if(Math.abs(e-e0)>.05)b.style.setProperty('--e',e+'px');
    if(pt)b.style.setProperty('--p',pt+e+'px');
    const mh=H+'px';if(b.style.maxHeight!==mh)b.style.maxHeight=mh;
    // com títulos no meio, as fileiras não são todas iguais: a folga no fim deixa a última parada também começar numa fileira inteira
    if(b.querySelector(':scope>.ol')){b.style.setProperty('--pb','0px');const y0=b.getBoundingClientRect().top-b.scrollTop,mx=b.scrollHeight-H,sp=parseFloat(getComputedStyle(b).scrollPaddingTop)||0;
      const stop=[...b.querySelectorAll('.ol,.grid>*,.row')].filter(x=>getComputedStyle(x).scrollSnapAlign!=='none').map(x=>x.getBoundingClientRect().top-y0-sp).find(v=>v>=mx-1);
      if(stop>mx)b.style.setProperty('--pb',Math.ceil(stop-mx)+'px')}
    if(vt)vAfter(b);
    fill=true;hideCut(b);
  });
  cutPage();
  // Estatísticas: folga no fim, para a última parada também começar numa linha inteira
  if(document.documentElement.classList.contains('snp')&&!sw){end.style.display='';main.style.paddingBottom='';const p0=parseFloat(getComputedStyle(main).paddingBottom),mx=document.documentElement.scrollHeight-innerHeight,sp=parseFloat(getComputedStyle(document.documentElement).scrollPaddingTop)||0;
    const st=[...main.querySelectorAll('.rhd,.kpi,.card')].filter(x=>getComputedStyle(x).scrollSnapAlign!=='none').map(x=>topOf(x)-sp).find(v=>v>=mx-1);
    if(mx>0&&st>mx)main.style.paddingBottom=p0+Math.ceil(st-mx)+'px';cutPage()}
  else main.style.paddingBottom='';
  // o htcs do fim da página: some quando a lista ocupa a tela, ou quando só ele ficaria atrás da barra
  if(fill){end.style.display='none';return}
  fitPage(free);
  end.style.display='';
  const bottom=last?topOf(last)+last.offsetHeight:0,eb=topOf(end)+end.offsetHeight-parseFloat(getComputedStyle(end).paddingBottom);
  if(bottom<=free&&(eb>free||document.documentElement.scrollHeight>innerHeight+1))end.style.display='none';
}

function hideCut(b){
  const end=b.getBoundingClientRect().bottom+1.5,all=[...b.querySelectorAll(':scope>.row,:scope>.ol,:scope .grid>*')];
  const t0=b.getBoundingClientRect().top,last=b.scrollTop>2&&b.scrollTop+b.clientHeight>=b.scrollHeight-2;
  const cut=all.map(x=>{const q=x.getBoundingClientRect();return q.top<end&&q.bottom>end||last&&q.top<t0-1.5&&q.bottom>t0+2});
  all.forEach((x,i)=>{ // título sozinho no fim, sem nenhuma fileira embaixo, some junto
    const alone=x.matches('.ol')&&all[i+1]&&all[i+1].getBoundingClientRect().bottom>end&&x.getBoundingClientRect().top<end;
    x.classList.toggle('cut',cut[i]||!!alone)});
}

// páginas sem lista própria (busca, celular deitado): o mesmo, medido pela barra
function cutPage(){
  const end=barLine()+1.5;
  document.querySelectorAll('#main .row,#main .alb,#main .cd,#main .lc,#main .hub-card,#main .lnew.cat,#main .kpi,.snp #main .rhd,.snp #rep .card').forEach(x=>{if(x.closest('.sb.fill'))return;
    const q=x.getBoundingClientRect(),y=x.matches('.rhd')?x.nextElementSibling?.firstElementChild:0;
    if(y&&q.bottom<=end&&q.top<end){const u=y.getBoundingClientRect().bottom>end;if(u||x.classList.contains('cut'))x.classList.toggle('cut',u);return}
    const c=q.height>0&&q.top<end&&q.bottom>end&&scrollY+innerHeight<document.documentElement.scrollHeight-2;
    if(c||x.classList.contains('cut'))x.classList.toggle('cut',c)});
}

// páginas comuns (Estatísticas, Adicionar, Opções, Buscar, página de música)
const ATOM='.gtop,.kpi,.sx>div,.ol,.opt,.opx>summary,.fm>label,.fm>button,.chart,.row,.alb,.rhd,h2,.card:not(.chart)',HEAD='.ol,.rhd,h2';

let fitKey='';

function fitPage(free){
  const main=$('#main');if(state.tab==='Estatísticas'&&!state.artist&&!state.album&&!state.song)return main.querySelectorAll('[data-fit]').forEach(x=>{x.style.minHeight=x.style.marginBottom='';x.removeAttribute('data-fit')});
  if(scrollY>2||sw)return; // só mexe com a página no começo: quem está rolando não sente nada
  const key=[state.tab,state.artist,state.album,state.song,innerWidth,free,main.scrollHeight,main.querySelectorAll('details[open]').length].join('|');if(key===fitKey)return;
  main.querySelectorAll('[data-fit]').forEach(x=>{x.style.minHeight='';x.style.marginBottom='';x.removeAttribute('data-fit')});
  const bars=main.querySelector('.chart .bars');if(bars){bars.dataset.h||=parseFloat(bars.style.height);bars.style.height=bars.dataset.h+'px'}
  const done=()=>{fitKey=[state.tab,state.artist,state.album,state.song,innerWidth,free,main.scrollHeight,main.querySelectorAll('details[open]').length].join('|')};
  const box=x=>{const t=topOf(x);return {x,t,b:t+x.offsetHeight}};
  const L=[...main.querySelectorAll(ATOM)].filter(x=>x.offsetParent&&!x.parentElement.closest('.card,.hero,.rhd')&&(x.matches('summary')||!x.closest('details:not([open])'))).map(box).sort((a,b)=>a.t-b.t||a.b-b.b);
  let i=L.findIndex(a=>a.b>free);if(i<=0||L[i].t>=free)return done();
  // gráfico: muda de altura para terminar certinho na barra, se ainda ficar bom de ler
  if(bars&&L[i].x===bars.closest('.chart')){const h=bars.offsetHeight-(L[i].b-free);if(h>=80){bars.style.height=h+'px';return done()}}
  while(i>1&&L[i-1].x.matches(HEAD))i--; // título não fica sozinho no fim
  if(bars&&L[i-1].x===bars.closest('.chart')){bars.style.height=bars.offsetHeight+Math.min(160,free-L[i].t)+'px';return done()}
  const y=L[i].t,rows=[];for(const a of L.slice(0,i)){a.h=a.b-a.t;const q=rows.at(-1);if(q&&a.t<q.t+4)q.l.push(a);else rows.push({t:a.t,l:[a]})}
  // quadros e linhas absorvem a sobra; sem eles (Adicionar), ela vai para o espaço entre os campos
  const soft='.kpi,.sx>div,.opt,summary,.row',some=rows.filter(q=>q.l[0].x.matches(soft)),use=some.length?some:rows;
  let e=(free-y)/use.length;if(e>=46)return done();
  for(const q of use)for(const a of q.l){a.x.dataset.fit='';a.m=parseFloat(getComputedStyle(a.x).marginBottom)}
  for(let k=0;k<4;k++){
    for(const q of use)for(const a of q.l)if(a.x.matches(soft))a.x.style.minHeight=a.h+e+'px';else a.x.style.marginBottom=a.m+e+'px';
    const g=free-topOf(L[i].x);if(g<1)break;e+=g/use.length} // margens que se juntam: confere e completa
  done();
}

/* ---------- eventos ---------- */
export function initLayout(){
  // confere a cada quadro da rolagem: a fileira só acende quando cabe inteira
  {let q=0;document.addEventListener('scroll',e=>{const b=e.target;if(q)return;
    q=requestAnimationFrame(()=>{q=0;if(b.matches?.('.sb.fill'))hideCut(b);else if(b===document&&$('#bar .bp'))cutPage()})},{capture:true,passive:true})}
  // abriu uma seção (Importar, Backup, Sincronizar): sobe a página o bastante para ela aparecer inteira
  document.addEventListener('toggle',e=>{const d=e.target;if(!d.open||!d.matches?.('.opx'))return;
    setTimeout(()=>{const over=d.getBoundingClientRect().bottom-barLine();if(over>0)scrollBy({top:over,behavior:calm.matches?'auto':'smooth'})},30)},true);
  {let fq=0;const go=()=>{cancelAnimationFrame(fq);fq=requestAnimationFrame(()=>{fitBoxes();scanCovers()})};
   new MutationObserver(go).observe(document.body,{childList:true,subtree:true});
   addEventListener('resize',go);document.addEventListener('toggle',go,true);}
}
