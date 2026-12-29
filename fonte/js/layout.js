// Ajuste de altura das listas e dos nomes ao espaço da tela
import {scanCovers} from './covers.js';
import {printing} from './printmode.js';
import {isVirtual, vAfter, vBefore} from './virtual.js';
import {$, calm} from './utils.js';

// ---------- listas ----------
// lista que fecha a tela: vai até o fim dela, por trás da barra, e rola solta. A folga no fim deixa a última linha subir acima da barra.
const topOf=e=>{let y=0;for(;e;e=e.offsetParent)y+=e.offsetTop;return y}; // não muda com animação nem rolagem

const barLine=()=>Math.floor($('#bar .bp').getBoundingClientRect().top-10);

// o nome tenta caber na letra normal; se não der, diminui um pouco por vez, sem partir palavra.
// não coube nem assim: fica só a parte principal ("Sleep Music - 101 Sleep Music Lullabies…" → "Sleep Music"). O nome completo está na página dele
const shortName=n=>{const a=String(n).trim().split(/\s+[-–—|\/•]\s+|:\s+|\s+[([]/)[0].trim();return a.length>1?a:n};

const NFIT=[['.sb .cd .nm',[[12.5,1.2,1],[11,1.13,2],[10.3,1.13,2]]],
  ['.sb .alb .tl .t',[[11.5,1.22,2],[10.5,1.22,2],[9.8,1.22,2]]],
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
  if(printing())return; // modo print: a tela está arrumada para a foto
  fitNames();
  if(!$('#bar .bp'))return; // a tela ainda não foi desenhada
  const end=$('.end'),main=$('#main'),free=barLine(),last=main.lastElementChild;let fill=false;
  main.querySelectorAll('.sb').forEach(b=>{
    if(!b.offsetParent||b.closest('details'))return; // escondida, ou dentro de uma seção que abre e fecha
    const top=topOf(b),was=b.classList.contains('fill'),vt=isVirtual(b);if(vt&&!vBefore(b,free+'|'+innerWidth+'|'+top)){if(was)fill=true;return}
    const isLast=topOf(last)+last.offsetHeight-top-b.offsetHeight<2,h=b.scrollHeight-(was?parseFloat(getComputedStyle(b).paddingBottom):0);
    const f=isLast&&!!b.querySelector(':scope>.row,:scope .grid>*')&&h>free-top&&free-top>=200; // com pouco espaço (celular deitado), a página inteira rola
    b.classList.toggle('fill',f);
    b.style.maxHeight=f?innerHeight-top+'px':'none';
    if(f){b.style.setProperty('--pb',innerHeight-free+6+'px');fill=true}
    if(vt)vAfter(b);
  });
  // o htcs do fim da página: some quando a lista ocupa a tela, ou quando só ele ficaria atrás da barra
  if(fill){end.style.display='none';return}
  end.style.display='';
  const bottom=last?topOf(last)+last.offsetHeight:0,eb=topOf(end)+end.offsetHeight-parseFloat(getComputedStyle(end).paddingBottom);
  if(bottom<=free&&(eb>free||document.documentElement.scrollHeight>innerHeight+1))end.style.display='none';
}

/* ---------- eventos ---------- */
export function initLayout(){
  // abriu uma seção (Importar, Backup, Sincronizar): sobe a página o bastante para ela aparecer inteira
  document.addEventListener('toggle',e=>{const d=e.target;if(!d.open||!d.matches?.('.opx'))return;
    setTimeout(()=>{const over=d.getBoundingClientRect().bottom-barLine();if(over>0)scrollBy({top:over,behavior:calm.matches?'auto':'smooth'})},30)},true);
  {let fq=0;const go=()=>{cancelAnimationFrame(fq);fq=requestAnimationFrame(()=>{fitBoxes();scanCovers()})};
   new MutationObserver(go).observe(document.body,{childList:true,subtree:true});
   addEventListener('resize',go);document.addEventListener('toggle',go,true);}
}
