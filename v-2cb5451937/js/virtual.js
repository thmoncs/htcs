// Lista virtual: só as fileiras visíveis, mais uma margem, existem na página. Usada em Músicas, Álbuns e Artistas
import {state} from './state.js';
import {calm} from './utils.js';

const FIRST=60,MARGIN=14; // itens da 1ª pintura (os mesmos que o ajuste de altura mede) e fileiras a mais de cada lado
const V=new WeakMap();
export const isVirtual=b=>V.has(b);

// line e cd devolvem o HTML de um item no modo lista e no modo cartões
export function vlist(box,list,line,cd){
  const cards=state.view!=='list',fn=cards?cd:line,n=Math.min(FIRST,list.length);
  box.innerHTML=cards?`<div class="vs"></div><div class="grid cards">${list.slice(0,n).map(fn).join('')}</div><div class="vs"></div>`:`<div class="vs"></div>${list.slice(0,n).map(fn).join('')}<div class="vs"></div>`;
  box.scrollTop=0;
  V.set(box,{list,fn,cards,a:0,b:n,row:0,cols:1,key:'',top:box.firstElementChild,end:box.lastElementChild,at:cards?box.children[1]:box});
}
const nodes=v=>v.cards?[...v.at.children]:[...v.at.children].slice(1,-1);
// troca a janela [a,b) reaproveitando o que já está na página: as capas não piscam
function put(v,a,b){
  if(a===v.a&&b===v.b)return;
  const L=nodes(v),html=(x,y)=>v.list.slice(x,y).map(v.fn).join('');
  if(a>=v.b||b<=v.a){L.forEach(e=>e.remove());v.cards?v.at.insertAdjacentHTML('beforeend',html(a,b)):v.top.insertAdjacentHTML('afterend',html(a,b))}
  else{
    if(a>v.a)L.slice(0,a-v.a).forEach(e=>e.remove());if(b<v.b)L.slice(b-v.a).forEach(e=>e.remove());
    if(a<v.a)v.cards?v.at.insertAdjacentHTML('afterbegin',html(a,v.a)):v.top.insertAdjacentHTML('afterend',html(a,v.a));
    if(b>v.b)v.cards?v.at.insertAdjacentHTML('beforeend',html(v.b,b)):v.end.insertAdjacentHTML('beforebegin',html(v.b,b));
  }
  v.a=a;v.b=b;space(v);
}
const rows=v=>Math.ceil(v.list.length/v.cols);
function space(v){v.top.style.height=v.a/v.cols*v.row+'px';v.end.style.height=Math.max(0,(rows(v)-Math.ceil(v.b/v.cols))*v.row)+'px'}

// O ajuste de altura (layout.js) mede sempre a lista do começo e sem os espaçadores. key muda quando muda o tamanho disponível.
// Devolve false se nada mudou e não precisa medir
export function vBefore(box,key){
  const v=V.get(box);if(v.key===key)return false;
  v.key=key;v.keep=v.row?box.scrollTop/v.row:0;v.topRow=v.a/v.cols;
  if(v.row){v.row=0;put(v,0,Math.min(FIRST,v.list.length));space(v);box.scrollTop=0}
  return true;
}
export function vAfter(box){
  const v=V.get(box),L=nodes(v);if(L.length<2)return;
  const t0=L[0].getBoundingClientRect().top;let c=1;while(c<L.length&&L[c].getBoundingClientRect().top<t0+2)c++;
  v.cols=c;v.row=c<L.length?L[c].getBoundingClientRect().top-t0:0;if(!v.row)return;
  space(v);if(v.keep)box.scrollTop=v.keep*v.row;vsync(box);
}
// põe na página o que está à vista agora
export function vsync(box){
  const v=V.get(box);if(!v?.row||!box.isConnected)return;
  const q=box.getBoundingClientRect(),y0=Math.max(0,q.top),y1=Math.min(innerHeight,q.bottom),from=(y0-q.top+box.scrollTop)/v.row,to=from+Math.max(0,y1-y0)/v.row;
  const a=Math.max(0,Math.floor(from)-MARGIN),b=Math.min(rows(v),Math.ceil(to)+MARGIN);
  put(v,a*v.cols,Math.max(a*v.cols,Math.min(v.list.length,b*v.cols)));
}
export function vsyncAll(){document.querySelectorAll('#main .sb').forEach(b=>V.has(b)&&vsync(b))}

// Parou de rolar: encosta na fileira inteira mais perto
let touch=false,tm=0;
function settle(){
  if(touch)return;
  document.querySelectorAll('#main .sb.fill').forEach(b=>{const v=V.get(b);if(!v?.row)return;
    const end=b.scrollHeight-b.clientHeight,y=Math.min(end,Math.round(b.scrollTop/v.row)*v.row);
    if(b.scrollTop<end-1&&Math.abs(y-b.scrollTop)>1)b.scrollTo({top:y,behavior:calm.matches?'auto':'smooth'})});
}
const later=()=>{clearTimeout(tm);tm=setTimeout(settle,130)};

/* ---------- eventos ---------- */
export function initVirtual(){
  document.addEventListener('scroll',e=>{vsyncAll();if(V.has(e.target))later()},{capture:true,passive:true});
  addEventListener('touchstart',()=>{touch=true;clearTimeout(tm)},{passive:true});
  for(const t of ['touchend','touchcancel'])addEventListener(t,e=>{if(!e.touches.length){touch=false;later()}},{passive:true});
}
