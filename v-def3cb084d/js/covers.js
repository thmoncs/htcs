// Capas e fotos: exibição, fila de busca, tratamento de falhas
import {deezer, itunes, lookupIds} from './catalog.js';
import {mosaico} from './globe.js';
import {ALLX, CVID, GEN_ID, akn, albArt, albKey, artName, baseTitle, group, matcher, splitArtists} from './library.js';
import {NOART} from './places.js';
import {S} from './state.js';
import {save} from './sync.js';
import {$, esc, hue, lzName, norm, okImg, sleep} from './utils.js';

export const imgTag=u=>`<img src="${esc(u)}" alt="" loading="lazy" decoding="async">`;

export function cover(k,name){
  const u=S.covers[k]==='none'?'':S.covers[k],ok=okImg(u);
  return `<div class="cv${ok?' has':''}" data-cv="${esc(k)}" style="background-color:hsl(${hue(k)} 35% 32%)"><span>${esc(String(name||'?')[0]||'?')}</span>${ok?imgTag(u):''}</div>`;
}

/* ---------- trocar de página sem piscar ---------- */
// Uma foto recém-criada leva alguns quadros para aparecer, mesmo já baixada: nesse meio tempo só havia o fundo preto.
// Por isso as fotos que já estavam prontas são reaproveitadas, e o fundo da página anterior só sai quando o da nova está pronto
const prontas=new Map(),PRONTAS=60; // endereço -> a própria imagem, das vistas por último
const pronta=i=>!!i&&i.complete&&i.naturalWidth>0;
export function holdPhotos(m){ // chamar antes de redesenhar; a função devolvida, depois
  m.querySelectorAll('.cv>img').forEach(i=>{if(!pronta(i))return;const u=i.getAttribute('src');prontas.delete(u);prontas.set(u,i)});
  for(const u of prontas.keys()){if(prontas.size<=PRONTAS)break;prontas.delete(u)}
  const velho=[...m.querySelectorAll(':scope>.bd')].find(b=>pronta(b.querySelector('img')));
  return ()=>{
    m.querySelectorAll('.cv>img').forEach(i=>{const o=prontas.get(i.getAttribute('src'));if(!o||o===i||o.isConnected||!pronta(o))return;o.decoding='sync';i.replaceWith(o)});
    const novo=m.querySelector(':scope>.bd'),a=velho?.querySelector('img'),b=novo?.querySelector('img');
    if(!a||!b||velho.isConnected||getComputedStyle(novo).display==='none')return;
    if(a.getAttribute('src')===b.getAttribute('src')){b.replaceWith(a);return}
    velho.getAnimations().forEach(x=>x.cancel());velho.classList.add('ant');novo.after(velho);b.loading='eager';novo.style.opacity=0;
    let fim=false;const troca=()=>{if(fim)return;fim=true;novo.style.opacity='';if(!velho.isConnected||!novo.isConnected)return;
      const o={duration:220,easing:'linear',fill:'both'};
      novo.animate([{opacity:0},{opacity:1}],{duration:220,easing:'linear'});velho.animate([{opacity:1},{opacity:0}],o).onfinish=()=>velho.remove()};
    b.decode().then(troca,troca);setTimeout(troca,1500); // foto que demora ou falha: não segura a anterior para sempre
  };
}

// a tela de Estatísticas faz muita conta: fica pronta de antemão, para o arraste não engasgar (refeita quando os plays mudam)
let cvAll=null;

// capas que faltam, em silêncio: as que têm código da Apple vão em lotes de 150; as outras, pela lista de discos de cada artista no Deezer
let cfBusy=false;

export async function coverFill(){
  if(cfBusy||cvAll===ALLX||!navigator.onLine||$('#lock')||!ALLX.length)return;cvAll=ALLX;cfBusy=true;
  let ch=0,last=Date.now();
  const keep=async f=>{if(ch&&(f||Date.now()-last>20000)){ch=0;last=Date.now();await save('covers','cvx','cvm')}};
  try{
    const miss=S.cvm,today=Math.floor(Date.now()/864e5),old=today-30;let nm0=0;const by=new Map();
    for(const o of group(ALLX,albKey)){
      if(S.covers[o.k]||cvMiss.has(o.k)||miss[o.k]>old)continue;
      if(CVID.get(o.k)){queueCover(o.k);continue}
      const a=splitArtists(albArt(o.p))[0];if(!a||NOART.test(a.k))continue;
      let l=by.get(a.k);if(!l)by.set(a.k,l={n:a.n,l:[]});l.l.push(o)}
    const q=[...by.values()],cl=t=>lzName(baseTitle(String(t||'').replace(/\s+-\s+(single|ep)$/i,''))),okU=u=>okImg(u)&&!/\/cover\/\//.test(u);
    let bad=0,i=0;
    await Promise.all(Array.from({length:5},async()=>{
      while(i<q.length&&bad<15&&!document.hidden){const a=q[i++],want=lzName(a.n);
        try{
          const j=await deezer('search/album',{q:`artist:"${a.n.replace(/"/g,'')}"`,limit:100}),cat=new Map();bad=0;
          for(const x of j?.data||[]){const n=lzName(x.artist?.name);if(n===want&&okU(x.cover_xl)){const t=cl(x.title);if(t&&!cat.has(t))cat.set(t,x.cover_xl)}}
          for(const o of a.l){if(S.covers[o.k])continue;
            const u=cat.get(cl(o.p[3]));
            if(u){setCover(o.k,u,true);ch++}
            else{const [ar,nm]=[a.n,o.p[3]];if(!await deezerCover(o.k,ar,nm)){miss[o.k]=today;nm0++}else ch++}}
        }catch(e){bad++;await sleep(1500)}
        await keep()}
    }));
    if(nm0)await save('cvm');
    if(i<q.length)cvAll=null; // parou no meio: continua na próxima vez
  }catch(e){console.warn('capas',e)}finally{await keep(true);cfBusy=false}
}

async function artistPhoto(k){
  const name=S.artists['$'+k.slice(1)]||artName(k.slice(1))||k.slice(1);
  let j;try{j=await deezer('search/artist',{q:name,limit:10})}catch(e){return null}
  const want=lzName(name);
  const a=(j?.data||[]).find(x=>lzName(x.name)===want&&x.picture_xl&&!/\/artist\/\//.test(x.picture_xl));
  const u=String(a?.picture_xl||'');
  if(!/^https:\/\/[^'"()\s]+$/.test(u))return false;
  setCover(k,u,true);await save('covers','cvx');return true;
}

function setCover(k,u,exact){
  S.covers[k]=u;if(exact)S.cvx[k]=1;mosaico.fresh();
  if(!okImg(u))return;
  document.querySelectorAll('[data-cv]').forEach(el=>{if(el.dataset.cv===k){el.querySelector('img')?.remove();el.insertAdjacentHTML('beforeend',imgTag(u));el.classList.add('has')}});
}

// busca a capa no catálogo da Apple se ainda não temos, e atualiza a foto na tela
// devolve true (achou), false (não existe no catálogo) ou null (a busca falhou, tentar mais tarde)
export async function ensureCover(k,term,entity='album',skipId=false){
  if(S.covers[k])return true;
  if(k.startsWith('@'))return artistPhoto(k);
  const id=!skipId&&CVID.get(k);
  if(id){const got=await lookupIds([id]);if(got===null)return null;if(got[id]){setCover(k,got[id],true);await save('covers','cvx');return true}}
  if(!term)return false;
  // a chave diz o artista (e o álbum ou a música): só aceita capa do mesmo artista, para não pegar capa errada
  const art=k.startsWith('@'),i=k.indexOf('|');
  const ar=art?k.slice(1):i<0?'':k.slice(0,i),nm=art||i<0?'':k.slice(i+1);
  const sameAr=x=>{const a=norm(x.artistName);return !ar||a===ar||a.split(/\s*(?:,|&| e | and | x | feat\.? )\s*/).includes(ar)};
  const cln=t=>norm(baseTitle(String(t||'').replace(/\s+-\s+(single|ep)$/i,'')));
  const sameNm=x=>!nm||[x.collectionName,x.trackName].some(t=>t&&(norm(t)===nm||cln(t)===cln(nm)));
  let failed=false;
  for(const [ent,country] of entity==='album'?[['album','BR'],['album','US'],['song','BR']]:[[entity,'BR'],[entity,'US'],['album','BR']]){
    let r;
    try{r=await itunes('search',{term,entity:ent,media:'music',country,limit:10})}catch(e){failed=true;continue}
    const best=art?r.find(sameAr):r.find(x=>sameAr(x)&&sameNm(x));
    const u=String(best?.artworkUrl100||'').replace('100x100','600x600');
    if(!/^https:\/\/[^'"()\s]+$/.test(u))continue;
    setCover(k,u);await save('covers');
    return true;
  }
  // a Apple não tem: tenta o Deezer, só com artista e nome iguais
  if(!art){const d=await deezerCover(k,ar,nm);if(d)return true}
  return failed?null:false;
}

async function deezerCover(k,ar,nm){
  if(!ar||!nm)return false;
  const cl=t=>lzName(baseTitle(String(t||'').replace(/\s+-\s+(single|ep)$/i,''))),want=cl(nm),sameA=x=>{const a=lzName(x?.name);return a&&(a===lzName(ar)||lzName(ar).startsWith(a)||a.startsWith(lzName(ar)))};
  const okU=u=>okImg(u)&&!/\/cover\/\//.test(u);
  try{
    let j=await deezer('search/album',{q:ar+' '+nm,limit:15});
    let hit=(j?.data||[]).find(x=>sameA(x.artist)&&cl(x.title)===want&&okU(x.cover_xl));
    if(!hit){j=await deezer('search/track',{q:ar+' '+nm,limit:15});
      const t=(j?.data||[]).find(x=>sameA(x.artist)&&(cl(x.album?.title)===want||cl(x.title)===want)&&okU(x.album?.cover_xl));hit=t?.album}
    if(!hit)return false;
    setCover(k,hit.cover_xl,true);await save('covers','cvx');return true;
  }catch(e){return false}
}

// capa de uma música: a do álbum dela, se tiver; senão a da própria música
export function songCoverKey(k){const p=ALLX.find(matcher('song',k));return p&&p[3]?akn(p):k}

// imagem de capa que falhou: tira, mostra a letra e busca de novo (uma vez por endereço)
const badImg=new Set();

/* ---------- capas automáticas ---------- */
// toda capa que aparece na tela sem foto entra numa fila e é buscada no catálogo da Apple, uma de cada vez
export const cvMiss=new Set(),cvQ=[],cvQd=new Set();
let cvBusy=false;

const coverTerm=k=>k.startsWith('@')?k.slice(1):k.replace('|',' ');

const cvIO='IntersectionObserver' in window?new IntersectionObserver(es=>{
  for(const e of es)if(e.isIntersecting){cvIO.unobserve(e.target);queueCover(e.target.dataset.cv,true)}},{rootMargin:'400px'}):null;

export function scanCovers(){
  document.querySelectorAll('[data-cv]:not([data-cvw])').forEach(el=>{
    el.dataset.cvw='1';const k=el.dataset.cv;
    if(!k||S.covers[k]||cvMiss.has(k))return;
    cvIO?cvIO.observe(el):queueCover(k,true);
  });
}

// front=true: está na tela agora, passa na frente da fila
export function queueCover(k,front=false){
  if(!k||S.covers[k]||cvMiss.has(k))return;
  if(k.startsWith('@')){ // foto de artista: fila própria (Deezer), não espera as capas da Apple
    if(aQd.has(k)){if(front){const i=aQ.indexOf(k);if(i>0){aQ.splice(i,1);aQ.unshift(k)}}return}
    aQd.add(k);front?aQ.unshift(k):aQ.push(k);runArtists();return}
  if(cvQd.has(k)){if(front){const i=cvQ.indexOf(k);if(i>0){cvQ.splice(i,1);cvQ.unshift(k)}}return}
  cvQd.add(k);front?cvQ.unshift(k):cvQ.push(k);runCovers();
}

const aQ=[],aQd=new Set();
let aBusy=false;

async function runArtists(){
  if(aBusy)return;aBusy=true;
  try{while(aQ.length){const k=aQ[0];
      if(!S.covers[k]&&!cvMiss.has(k)){const ok=await artistPhoto(k);
        if(ok===null){await sleep(10000);continue} // o Deezer não respondeu: tenta de novo em 10 s
        if(ok===false)cvMiss.add(k)}
      aQ.shift();aQd.delete(k)}
  }finally{aBusy=false}
}

const cvTried=new Set();

async function runCovers(){
  if(cvBusy)return;cvBusy=true;
  try{
    while(cvQ.length){
      const k0=cvQ[0];
      if(S.covers[k0]||cvMiss.has(k0)){cvQ.shift();cvQd.delete(k0);continue}
      const batch=[];
      if(CVID.get(k0)&&!cvTried.has(k0))for(const k of cvQ){if(batch.length>=150)break;if(!S.covers[k]&&!cvMiss.has(k)&&!cvTried.has(k)&&CVID.get(k))batch.push(k)}
      if(batch.length){
        batch.forEach(k=>cvTried.add(k));
        const got=await lookupIds(batch.map(k=>CVID.get(k)));
        // a Apple não respondeu (ou pediu calma): espera 1 minuto e tenta de novo
        if(got===null){batch.forEach(k=>cvTried.delete(k));await sleep(20000);continue}
        let n=0;for(const k of batch){const id=CVID.get(k),u=got[id];if(u){setCover(k,u,true);n++}if(GEN_ID[id]&&!S.genre[k])S.genre[k]=GEN_ID[id]}
        if(batch.some(k=>S.genre[k]))save('genre');
        if(n)await save('covers','cvx');
        continue;
      }
      const k=cvQ.shift();
      if(!S.covers[k]&&!cvMiss.has(k)){
        const ok=await ensureCover(k,coverTerm(k),'album',true);
        if(ok===false)cvMiss.add(k);
        if(ok===null){cvQ.push(k);await sleep(20000);continue}
      }
      cvQd.delete(k);
    }
  }finally{cvBusy=false}
}

// A foto não carregou. Sem internet, ou com o site fora do ar, o endereço continua valendo: só é trocado se o site responde e a imagem falha de novo.
// A capa escolhida à mão nunca é apagada
async function imgFailed(k,u){
  if(badImg.has(u)||S.cfg['cm|'+k]||!navigator.onLine)return;badImg.add(u);
  try{await fetch(u,{mode:'no-cors',cache:'no-store'})}catch(e){badImg.delete(u);return}
  const ok=await new Promise(r=>{const i=new Image();i.onload=()=>r(true);i.onerror=()=>r(false);i.src=u});
  if(ok){badImg.delete(u);return showAgain()}
  if(!navigator.onLine){badImg.delete(u);return}
  if(S.covers[k]!==u||S.cfg['cm|'+k])return;
  delete S.covers[k];delete S.cvx[k];save('covers','cvx');
  cvMiss.delete(k);cvTried.delete(k);document.querySelectorAll('[data-cv]').forEach(el=>{if(el.dataset.cv===k)el.removeAttribute('data-cvw')});scanCovers();
}
// põe de volta as fotos que tinham falhado
function showAgain(){document.querySelectorAll('[data-cv]').forEach(el=>{const u=S.covers[el.dataset.cv];if(okImg(u)&&!badImg.has(u)&&!el.querySelector('img')){el.insertAdjacentHTML('beforeend',imgTag(u));el.classList.add('has')}})}

/* ---------- eventos ---------- */
export function initCovers(){
  document.addEventListener('error',e=>{
    const im=e.target;if(im?.tagName!=='IMG')return;const el=im.parentElement;if(!el?.dataset?.cv)return;
    const k=el.dataset.cv,u=im.getAttribute('src');im.remove();el.classList.remove('has');
    if(S.covers[k]===u)imgFailed(k,u);
  },true);
  addEventListener('online',showAgain);
}
