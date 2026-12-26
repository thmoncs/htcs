// Gênero de cada play e estilos dos artistas
import {WD_MUS, lookupIds, sparql} from './catalog.js';
import {reRenderReport} from './charts.js';
import {ARTIST_GENRE, GPT} from './data/genres.js';
import {CVID, G, GEN_ID, akn, mainArtist, skn} from './library.js';
import {S} from './state.js';
import {save} from './sync.js';
import {caseVariants, cleanName, norm} from './utils.js';

export function genreOf(p){const fix=ARTIST_GENRE[mainArtist(p[1])];if(fix)return fix;const g=G.get(norm(p[1]+'|'+p[2]))||S.genre[p[3]?akn(p):skn(p)]||'';return g==='-'?'':(GPT[g]||g)}

let gfBusy=false,agBusy=false;
const gfTried=new Set(),agTried=new Set();

// busca o gênero (Apple, pelo código da música) de quem ainda não tem, 150 por pedido
export async function genreFill(keys){
  if(gfBusy)return;gfBusy=true;
  try{const ks=[...new Set(keys)].filter(k=>!S.genre[k]&&CVID.get(k)&&!gfTried.has(k)).slice(0,1500);ks.forEach(k=>gfTried.add(k));
    for(let i=0;i<ks.length;i+=150){const part=ks.slice(i,i+150);const got=await lookupIds(part.map(k=>CVID.get(k)));if(got===null)break;
      for(const k of part)S.genre[k]=GEN_ID[CVID.get(k)]||'-';await save('genre');reRenderReport()}
  }finally{gfBusy=false}
}

// estilos de cada artista no Wikidata (é de onde sai o nanogênero), 15 artistas por consulta
export async function artistGenres(names){
  if(agBusy)return;names=names.filter(n=>!agTried.has(norm(n)));if(!names.length)return;names.forEach(n=>agTried.add(norm(n)));agBusy=true;
  try{for(let i=0;i<names.length;i+=15){
      const batch=names.slice(i,i+15),back={},lits=new Set();
      for(const n of batch)for(const v of caseVariants(cleanName(n))){lits.add(v);(back[norm(v)]||=new Set()).add(norm(n))}
      const vals=[...lits].flatMap(v=>['en','mul','pt'].map(l=>`"${v.replace(/["\\]/g,'')}"@${l}`)).join(' ');
      const rows=await sparql(`SELECT ?n ?g ?gl WHERE { VALUES ?n { ${vals} } ?a rdfs:label ?n . ${WD_MUS} ?a wdt:P136 ?g . ?g rdfs:label ?gl . FILTER(LANG(?gl)="pt" || LANG(?gl)="en") }`);
      const got={};
      for(const r of rows)for(const o of back[norm(r.n.value)]||[]){const m=(got[o]||={}),g=r.g.value.split('/').pop();if(!m[g]||r.gl['xml:lang']==='pt')m[g]=r.gl.value}
      for(const n of batch)S.agen[norm(n)]=Object.values(got[norm(n)]||{}).slice(0,15);
      await save('agen');reRenderReport();
    }}catch(e){}finally{agBusy=false}
}
