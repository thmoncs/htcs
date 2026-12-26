// Liga o globo aos dados do diário
import {cvMiss, queueCover} from './covers.js';
import {CC} from './data/countries.js';
import {mosaico} from './globe.js';
import {ALL, ALLX, aNm, albArt, albKey, artKey, group, skn, songKey, splitArtists} from './library.js';
import {PLACE, sw, where} from './navigation.js';
import {NOART, albFacts, artPlace, known, most, oldCC} from './places.js';
import {render} from './screens.js';
import {S, state} from './state.js';
import {durMap, playTimes, statIdx} from './stats.js';
import {enter} from './ui.js';
import {durTxt, esc, norm, num, okImg} from './utils.js';

const CCX=new Set(Object.values(CC).map(g=>g[0]+','+g[1]));

let plC=null;

let pvKey='';

// o mosaico só aparece no Início, fora das páginas de artista, álbum e música
export function mosaicoSync(){
  // saindo do Início: o globo continua na tela, deslizando junto, até a troca terminar
  if(sw&&sw.from==='Início'&&ALL.length){document.body.classList.remove('mz');return}
  if(state.tab!=='Início'||state.song||state.album||state.artist||!ALL.length)return mosaico.hide();
  const dm=durMap(),mins=Math.round(ALL.reduce((a,p)=>a+(dm.get(skn(p))||0),0)/6e4);
  const al=group(ALLX,albKey).length;
  // no máximo três partes no tempo (1A 4M 6D), como no design
  mosaico.show(al,[['Tempo',durTxt(mins).split(' ').slice(0,3).join(' ')],['Plays',num(ALL.length)],['Músicas',num(group(ALLX,songKey).length)],['Álbuns',num(al)],['Artistas',num(group(ALLX,artKey).length)]]);
  document.body.classList.toggle('mz',!sw);
}

export function warmPlaces(i=0){const L=group(ALLX,albKey),end=performance.now()+6;while(i<L.length&&performance.now()<end)mosaico.place(i++);if(i<L.length&&state.tab==='Início')setTimeout(()=>warmPlaces(i),30)}

/* ---------- eventos ---------- */
export function initGlobeData(){
  // tocar numa figura da parede: cartão com nome, artista e desde quando você ouve. Tocar no cartão abre o álbum
  // capas da parede: a mesma opção "Mostrar capas". As que faltam entram na fila de busca quando você para em cima delas
  mosaico.capsOn=()=>true; // no mapa as capas aparecem sempre
  mosaico.tag=()=>group(ALLX,albKey);
  mosaico.nCov=()=>Object.keys(S.covers).length;
  mosaico.cover=i=>{const o=group(ALLX,albKey)[i],u=o&&S.covers[o.k];return okImg(u)?u:''};
  mosaico.want=i=>{const o=group(ALLX,albKey)[i];if(!o||S.covers[o.k]||cvMiss.has(o.k))return false;queueCover(o.k,true);return true};
  mosaico.rev=()=>state.geoRev;
  mosaico.vague=g=>CCX.has(g[0]+','+g[1]); // é o centro do país, não uma cidade
  mosaico.ready=()=>{const L=group(ALLX,albKey);return plC?.l===L&&plC.r===state.geoRev&&plC.m.size>=L.length};
  mosaico.place=i=>{
    const L=group(ALLX,albKey);if(plC?.l!==L||plC.r!==state.geoRev)plC={l:L,r:state.geoRev,m:new Map()};
    if(plC.m.has(i))return plC.m.get(i);
    const o=L[i];let r=null;
    if(o){const F=albFacts(),f=F.by.get(o.k);
      if(!NOART.test(norm(albArt(o.p))))r=splitArtists(albArt(o.p)).length>1?known(norm(albArt(o.p)))||oldCC(norm(albArt(o.p)))||null:null; // dupla com país próprio na lista
      if(!r)for(const a of splitArtists(albArt(o.p)))if(r=artPlace(a.k,F))break;
      // coletânea ou artista sem lugar: vale quem aparece nas faixas; por último, o gênero do disco
      if(!r&&f)for(const [k] of [...f.ar].sort((a,b)=>b[1]-a[1]))if(r=artPlace(k,F))break;
      if(!r&&f){const c=most(f.cc,f.n*.5);if(c)r=CC[c]}}
    plC.m.set(i,r);return r;
  };
  mosaico.onTap=h=>{
    if(state.opening)return;
    const o=group(ALLX,albKey)[h.i];if(!o)return;pvKey=o.k;
    const n=statIdx('album').get(o.k)?.n||0,f=playTimes(albKey,'a').get(o.k)?.f;
    const line=n?`${num(n)} ${n===1?'play':'plays'}${f?' desde '+new Date(f).getFullYear():''}`:'Você ainda não ouviu';
    mosaico.open(h,`<p class="n">${esc(aNm(o.k,o.p[3]))}</p><p class="a">${esc(albArt(o.p))}</p><p class="s">${line}</p>`,`${aNm(o.k,o.p[3])}, de ${albArt(o.p)}. ${line}. Abrir álbum`);
  };
  mosaico.onOpen=()=>{const o=group(ALLX,albKey).find(x=>x.k===pvKey);if(!o)return mosaico.close();PLACE.delete(where());mosaico.keep=true;state.song=state.artist='';state.album=o.k;state.limit=60;render();scrollTo(0,0);enter()};
}
