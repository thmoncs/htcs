// Modo print: dois toques numa parte vazia (ou um toque com dois dedos em qualquer lugar) escondem os botões e deixam só linhas inteiras.
// Um toque volta. Nada é redesenhado: a tela de antes fica como estava, no mesmo ponto
import {state} from './state.js';
import {$} from './utils.js';

const TAP='button,a,input,select,textarea,label,summary,[role=link],[data-song],[data-alb],[data-art],[data-list],[data-hub],[data-cu]';
const ATOM='.kpi,.sx>div,.card:not(.rctl),.rhd,.ol,h2,.row,.cd,.alb,.lr,.lc,#rep p,.sb p',HEAD='.ol,.rhd,h2',FOOT=56;
let was=null; // como a tela estava antes; null = desligado
export const printing=()=>!!was;

const can=()=>!was&&!$('#lock')&&!$('#pop')&&!$('#ask')&&!$('#lsh')&&!$('#bsh')&&!document.body.classList.contains('mz')
  &&(state.song||state.album||state.artist||state.list||['Músicas','Álbuns','Artistas','Estatísticas'].includes(state.tab)||['dia','recentes'].includes(state.sub1));
const rect=x=>x.getBoundingClientRect();

function open(){
  if(!can())return;
  document.activeElement?.blur?.();getSelection()?.removeAllRanges();
  const box=[...document.querySelectorAll('#main .sb.fill')].find(b=>b.offsetParent)||null;
  const atoms=()=>[...(box||$('#main')).querySelectorAll(ATOM)].filter(x=>x.offsetParent&&!x.parentElement.closest('.card,.kpi,.row')&&!x.closest('details:not([open])'));
  // começa na primeira linha que está inteira na tela
  const edge=box?rect(box).top:0,moved=box?box.scrollTop>4:scrollY>40,first=moved?atoms().find(x=>rect(x).top>=edge-4):null;
  was={box,y:scrollY,top:box?.scrollTop||0,max:box?.style.maxHeight||''};
  document.body.classList.add('pr');
  const o=document.createElement('div');o.id='prv';o.innerHTML='<span>HTCS</span>';document.body.append(o);
  const safe=parseFloat(getComputedStyle(o).paddingTop)||0,end=innerHeight-FOOT;
  if(box){box.style.maxHeight=innerHeight-rect(box).top-scrollY+'px';box.scrollTop=first?box.scrollTop+rect(first).top-rect(box).top:0}
  else scrollTo(0,first?scrollY+rect(first).top-safe-16:0);
  // o que passaria da borda de cima ou de baixo some; título sem nada embaixo some junto. Quadro maior que a tela fica
  const top=box?rect(box).top:moved?safe:-1,L=atoms(),off=x=>{const q=rect(x);return q.bottom>end&&(q.top>top+4||q.height<end-top)||q.top<top-2&&q.bottom>top};
  const hide=L.map(off);
  for(let i=L.length-1;i>=0;i--)if(L[i].matches(HEAD)&&!hide[i]&&rect(L[i]).top>=top&&(i+1>=L.length||hide[i+1]))hide[i]=true;
  L.forEach((x,i)=>x.classList.toggle('prx',hide[i]));
  was.at=Date.now();
}
export function closePrint(){
  if(!was)return;const {box,y,top,max}=was;was=null;
  $('#prv')?.remove();document.body.classList.remove('pr');document.querySelectorAll('.prx').forEach(x=>x.classList.remove('prx'));
  if(box?.isConnected){box.style.maxHeight=max;box.scrollTop=top}scrollTo(0,y);
}

/* ---------- eventos ---------- */
export function initPrint(){
  let d=null,last=null,two=null;
  document.addEventListener('pointerdown',e=>{d=e.isPrimary&&!e.button?{x:e.clientX,y:e.clientY,t:Date.now()}:null},true);
  document.addEventListener('pointerup',e=>{
    const p=d;d=null;if(!p||was||Date.now()-p.t>300||Math.hypot(e.clientX-p.x,e.clientY-p.y)>10||!e.target.closest?.('#view,header')||e.target.closest(TAP)){last=null;return}
    if(last&&p.t-last.t<350&&Math.hypot(p.x-last.x,p.y-last.y)<40){last=null;return open()}
    last={x:p.x,y:p.y,t:Date.now()}},true);
  // dois dedos: vale também em cima de um álbum ou de uma música, onde o primeiro toque já abriria a página
  const at=t=>[...t].map(x=>[x.clientX,x.clientY]);
  document.addEventListener('touchstart',e=>{if(e.touches.length===2)two={t:Date.now(),p:at(e.touches)};else if(e.touches.length>2)two=null;if(two)last=d=null},{passive:true,capture:true});
  document.addEventListener('touchmove',e=>{if(two&&at(e.touches).some((q,i)=>two.p[i]&&Math.hypot(q[0]-two.p[i][0],q[1]-two.p[i][1])>12))two=null},{passive:true,capture:true});
  document.addEventListener('touchend',e=>{if(e.touches.length||!two)return;const ok=Date.now()-two.t<400;two=null;if(ok&&!was)open()},{passive:true,capture:true});
  // um toque volta (o clique que sobra do gesto de abrir não conta)
  document.addEventListener('click',e=>{if(!was)return;e.preventDefault();e.stopPropagation();if(Date.now()-was.at>450)closePrint()},true);
  document.addEventListener('keydown',e=>{if(was&&e.key==='Escape')closePrint()},true);
  for(const t of ['resize','popstate'])addEventListener(t,closePrint);
}
