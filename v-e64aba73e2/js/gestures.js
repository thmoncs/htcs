// Arraste para o lado (toque e mouse)
import {PAGES, glide, grab, onPage, place, sw, swBegin, swEnd, swStop} from './navigation.js';
import {state} from './state.js';
import {$} from './utils.js';

export let gs=null; // gesto atual

function gStart(x,y,el,mouse){
  gs=null;if($('#lock')||$('#pop')||!el?.closest||el.closest('#mz,#pv,#bar,#lsh')||!onPage())return;
  if(mouse&&el.closest('input,select,textarea'))return;
  if(el===document.activeElement&&/^(INPUT|TEXTAREA|SELECT)$/.test(el.tagName))return;
  // gráfico comprido: o dedo rola o gráfico, não a tela
  const c=el.closest('.scrollx');if(c&&c.scrollWidth>c.clientWidth+1)return;
  gs={x,y,on:false,base:0,lag:0,pts:[]};
}

function gMove(x,y,min){
  if(!gs)return false;
  if(!gs.on){
    const dx=x-gs.x,ax=Math.abs(dx),ay=Math.abs(y-gs.y);
    if(ax<min&&ay<min)return false;
    if(ay>=ax){gs=null;return false} // é rolagem normal da página
    gs.on=true;gs.x=x; // conta a partir daqui, para a tela não dar um pulinho no começo
    document.documentElement.classList.add('swiping');
    // pegou no meio de uma troca: segue de onde a tela está. Se ela já ia ficar e o dedo pede a próxima, passa adiante
    const at=grab();
    if(sw?.ok&&dx*sw.dir<0){gs.lag=at+sw.dir*innerWidth;swStop()}
    else{gs.base=at;if(sw)sw.ok=false}
  }
  gs.pts.push([performance.now(),x]);if(gs.pts.length>12)gs.pts.shift();
  let p=gs.base+x-gs.x;const W=innerWidth;
  if(sw&&-p*sw.dir>=W){const d=sw.dir*W;sw.ok=true;swStop();gs.base+=d;p+=d} // atravessou a tela toda: emenda na próxima
  else if(sw&&p*sw.dir>12){swStop();gs.base-=p;p=0} // voltou e passou para o outro lado
  if(!sw&&p){const to=PAGES[PAGES.indexOf(state.tab)+(p<0?1:-1)];if(to)swBegin(to)}
  const lag=gs.lag*Math.max(0,1-Math.abs(x-gs.x)/120);
  // sem mais tela para esse lado: estica cada vez menos, como elástico
  gs.p=(sw?(sw.dir>0?Math.min(0,p):Math.max(0,p)):p*.5/(1+Math.abs(p)/W))+lag;
  place(gs.p);return true;
}

function gEnd(){
  const g=gs;gs=null;if(!g?.on)return false;
  // velocidade do dedo no último décimo de segundo (parou antes de soltar = zero)
  const now=performance.now(),l=g.pts.filter(q=>now-q[0]<100),a=l[0],b=l.at(-1);
  const v=l.length>1&&b[0]>a[0]?(b[1]-a[1])/Math.max(8,b[0]-a[0])*1000:0;
  if(sw){const go=-g.p*sw.dir,vg=-v*sw.dir;swEnd(vg>200||(go>innerWidth*.3&&vg>-150),g.p,v)}
  else glide(g.p,0,v);
  return true;
}

// no Mac: arrastar com o mouse faz o mesmo; o clique que vem junto com o arraste é ignorado
let noClick=false;

/* ---------- eventos ---------- */
export function initGestures(){
  addEventListener('touchstart',e=>{if(e.touches.length>1){gEnd();gs=null;return}const t=e.touches[0];gStart(t.clientX,t.clientY,e.target,false)},{passive:true});
  addEventListener('touchmove',e=>{const t=e.touches[0];if(gs&&!gs.ax&&!e.cancelable){gs=null;return}if(gMove(t.clientX,t.clientY,6)&&e.cancelable)e.preventDefault()},{passive:false});
  addEventListener('touchend',gEnd);
  addEventListener('touchcancel',gEnd);
  addEventListener('mousedown',e=>{noClick=false;if(e.button===0)gStart(e.clientX,e.clientY,e.target,true)});
  addEventListener('mousemove',e=>{if(!gs)return;if(!e.buttons){gEnd();return}if(gMove(e.clientX,e.clientY,8)){e.preventDefault();getSelection()?.removeAllRanges()}});
  addEventListener('mouseup',()=>{noClick=gEnd();if(noClick)setTimeout(()=>{noClick=false},50)});
  addEventListener('click',e=>{if(noClick){noClick=false;e.stopPropagation();e.preventDefault()}},true);
  addEventListener('dragstart',e=>{if(gs)e.preventDefault()});
}
