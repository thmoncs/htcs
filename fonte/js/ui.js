// Componentes: cartões, linhas, abas, cabeçalhos, janela de pergunta
import {cover, imgTag, scanCovers} from './covers.js';
import {fitBoxes} from './layout.js';
import {aNm, akn, albArt, baseTitle, splitArtists} from './library.js';
import {menuBtn} from './menu.js';
import {VIEWS, render, sortSel} from './screens.js';
import {OPEN, S, state} from './state.js';
import {durMap} from './stats.js';
import {savePrefs} from './sync.js';
import {$, calm, esc, fmtTime, norm, num, okImg} from './utils.js';

function albumCard(k,ar,al){
  return `<div class="alb" data-alb="${esc(k)}">${cover(k,al)}<div class="tl"><div class="t" role="link" tabindex="0" title="${esc(al)}">${esc(al)}</div>${menuBtn('album',k)}</div>${ar?`<div class="t mu">${esc(ar)}</div>`:''}</div>`;
}

export const vbar=id=>`<div class="cnt vbar"><span id="${id}" class="mu"></span>${sortSel()}<div class="vt" role="group" aria-label="Exibição">`
  +`<button type="button" data-view="cards" class="${state.view==='cards'?'on':''}" aria-label="Cartões" title="Cartões"><svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><rect x="3.5" y="4" width="7.5" height="4.5" rx="1"/><rect x="13" y="4" width="7.5" height="4.5" rx="1"/><rect x="3.5" y="10" width="7.5" height="4.5" rx="1"/><rect x="13" y="10" width="7.5" height="4.5" rx="1"/><rect x="3.5" y="16" width="7.5" height="4.5" rx="1"/><rect x="13" y="16" width="7.5" height="4.5" rx="1"/></svg></button>`
  +`<button type="button" data-view="list" class="${state.view==='list'?'on':''}" aria-label="Lista" title="Lista"><svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><path d="M9 6h11M9 12h11M9 18h11M4 6h.01M4 12h.01M4 18h.01"/></svg></button></div></div>`;

const nPlays=n=>n?num(n)+(n===1?' play':' plays'):'na biblioteca';

// uma linha do modo lista: capa, nome, linha de baixo, plays e ⋮
const lrow=(attr,kind,k,ck,name,sub,n,cls='')=>`<div class="row lr${cls}" ${attr}="${esc(k)}">${ck?cover(ck,name):''}<div class="tx"><span role="link" tabindex="0" title="${esc(name)}">${esc(name)}</span>${sub?`<span class="mu">${esc(sub)}</span>`:''}</div>${n===null?'':`<span class="mu np">${nPlays(n)}</span>`}${menuBtn(kind,k)}</div>`;

export const songLine=o=>{const p=o.p,t=baseTitle(p[2]);return lrow('data-song','song',o.k,p[3]?akn(p):o.k,t,p[1],null)};

export const albLine=o=>lrow('data-alb','album',o.k,o.k,aNm(o.k,o.p[3]),albArt(o.p),null); // plays: no menu ⋮

export const artLine=([a,n])=>{const k=norm(a);return lrow('data-art','artist',k,'@'+k,a,'',null,' art')};

// modo cartões: retângulo como as abas, sem foto e sem plays; nome em até 2 linhas e, embaixo, o artista
// palavra única comprida (BROCKHAMPTON) ganha letra um pouco menor, para não quebrar no meio
export const crd=(attr,kind,k,name,sub,cv)=>`<div class="cd" ${attr}="${esc(k)}"><div class="tx"><span class="nm${String(name).split(/\s+/).some(w=>w.length>11)?' sm':''}" role="link" tabindex="0" title="${esc(name)}">${esc(name)}</span>${sub?`<span class="mu">${esc(sub)}</span>`:''}</div>${cv||''}${menuBtn(kind,k)}</div>`;

export const albCd=o=>crd('data-alb','album',o.k,aNm(o.k,o.p[3]),albArt(o.p),cover(o.k,aNm(o.k,o.p[3])));

export const artCd=([a])=>crd('data-art','artist',norm(a),a,'',cover('@'+norm(a),a));

export const items=(list,line,cd)=>state.view==='list'?list.map(line).join(''):`<div class="grid cards">${list.map(cd).join('')}</div>`;

// a mesma capa vira o fundo da página (o .bd também é [data-cv], então recebe a foto quando ela chega)
const bdHTML=(own,k)=>{const b=S.ban[k]&&okImg(S.covers[S.ban[k]])?S.ban[k]:'',u=S.covers[b||own];
  return `<div class="bd${b?' own':''}" aria-hidden="true" data-own="${esc(own)}" data-cv="${esc(b||own)}">${okImg(u)?imgTag(u):''}</div>`};

export const heroHTML=(cv,name,kind,k,info)=>`${bdHTML(cv.match(/data-cv="([^"]*)"/)[1].replace(/&(amp|lt|gt|quot|#39);/g,(m,x)=>({amp:'&',lt:'<',gt:'>',quot:'"','#39':"'"})[x]),kind+'|'+k)}<div class="hero ${kind==='artist'?'rd':''}">${cv}<div class="ht"><h2 aria-level="1">${esc(name)}</h2>${info}</div>${menuBtn(kind,k)}</div>`;

// seções da página em abas: [id, título, conteúdo]
export function tabsHTML(list){
  const a=list.filter(Boolean),i=Math.max(0,a.findIndex(x=>x[0]===OPEN.tb));
  return `<div class="tabs" role="tablist" style="--n:${a.length};--i:${i}">${a.map(([id,t],j)=>`<button type="button" role="tab" data-tb="${id}" aria-selected="${j===i}" class="${j===i?'on':''}">${t}</button>`).join('')}</div>
  <div class="panes">${a.map(([id,,b],j)=>`<div class="sb" role="tabpanel" data-sec="${id}" ${j===i?'':'hidden'}>${b}</div>`).join('')}</div>`;
}

// entrada suave ao abrir uma página. O fundo colorido fica fora: se ele também começasse invisível, a tela piscaria preto
export function enter(){if(calm.matches)return;for(const e of [...$('#top').children,...$('#main').children])if(!e.matches('.bd'))e.animate([{opacity:0,transform:'translateY(8px)'},{opacity:1,transform:'none'}],{duration:240,easing:'cubic-bezier(.2,.8,.2,1)'})}

// trocar a capa à mão: link do álbum no Apple Music, endereço de uma imagem, ou vazio para tirar a foto
/* ---------- perguntas no visual do app ---------- */
// devolve true/false; com campo de texto, o texto digitado ou null
export let askEnd=null;

export function ask(title,text,{ok='OK',no='Cancelar',input=''}={}){
  askEnd?.(input?null:false);
  return new Promise(res=>{
    const back=document.activeElement,b=document.createElement('div');b.id='ask';b.setAttribute('role','dialog');b.setAttribute('aria-modal','true');b.setAttribute('aria-label',title);
    b.innerHTML=`<form class="bx"><h3 aria-level="2">${esc(title)}</h3><p>${esc(text)}</p>${input?`<input type="text" placeholder="${esc(input)}" autocomplete="off">`:''}<div class="bf"><button type="button" data-no>${esc(no)}</button><button type="submit">${esc(ok)}</button></div></form>`;
    askEnd=v=>{askEnd=null;b.remove();back?.focus?.({preventScroll:true});res(v)};
    b.addEventListener('submit',e=>{e.preventDefault();askEnd?.(input?b.querySelector('input').value:true)});
    b.addEventListener('click',e=>{e.stopPropagation();if(e.target===b||e.target.closest('[data-no]'))askEnd?.(input?null:false)});
    b.addEventListener('keydown',e=>{if(e.key==='Escape'){e.stopPropagation();askEnd?.(input?null:false)}
      if(e.key==='Tab'){const l=[...b.querySelectorAll('input,button')],a=l.indexOf(document.activeElement),n=(a+(e.shiftKey?-1:1)+l.length)%l.length;e.preventDefault();l[n].focus()}});
    document.body.append(b);(b.querySelector('input')||b.querySelector('[type=submit]')).focus();
  });
}

export const artistLink=a=>`<button class="lk" data-art="${esc(norm(a))}">${esc(a)}</button>`;

// vários artistas: um link para cada um
export const artistLinks=a=>{const l=splitArtists(a).map(x=>artistLink(x.n));return l.length>1?l.slice(0,-1).join(', ')+' &amp; '+l.at(-1):l.join('')};

// na linha da música o artista é só texto: a linha inteira abre a música (os links dos artistas ficam na página dela)
const artistText=a=>{const l=splitArtists(a).map(x=>esc(x.n));return l.length>1?l.slice(0,-1).join(', ')+' &amp; '+l.at(-1):l.join('')};

export const songRows=list=>{const dm=durMap();return list.map(o=>`<div class="row op"><span class="st"><button class="lk" data-song="${esc(o.k)}">${esc(baseTitle(o.p[2]))}</button> <span class="mu">${artistText(o.p[1])}${dm.get(o.k)?' · '+fmtTime(dm.get(o.k)):''}</span></span>${menuBtn('song',o.k)}</div>`).join('')};

// own: página do próprio artista, não precisa repetir o nome dele em cada disco
export const albumCards=(list,own=false)=>`<div class="grid">${list.map(o=>albumCard(o.k,own?'':albArt(o.p),aNm(o.k,o.p[3]))).join('')}</div>`;

export const det=(id,title,body,def=false)=>`<details data-sec="${id}" ${(OPEN[id]??def)?'open':''}><summary><h2>${title}</h2></summary><div class="sb">${body}</div></details>`;

/* ---------- eventos ---------- */
export function initUi(){
  document.addEventListener('click',e=>{const b=e.target.closest('[data-view]');if(!b)return;
    state.view=VIEWS.includes(b.dataset.view)?b.dataset.view:'cards';try{localStorage.setItem('htcs-view2',state.view)}catch(x){}savePrefs();render()});
  document.addEventListener('click',e=>{
    const b=e.target.closest('[data-tb]');if(!b)return;
    OPEN.tb=b.dataset.tb;const t=b.parentElement;
    [...t.children].forEach((x,i)=>{const on=x===b;x.classList.toggle('on',on);x.setAttribute('aria-selected',on);if(on)t.style.setProperty('--i',i)});
    document.querySelectorAll('.panes>[data-sec]').forEach(p=>{p.hidden=p.dataset.sec!==OPEN.tb});
    fitBoxes();scanCovers();
  });
}
