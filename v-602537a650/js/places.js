// De onde é cada artista
import {kvWrite} from './database.js';
import {rest, sess} from './auth.js';
import {sparql} from './catalog.js';
import {sbOn} from './config.js';
import {CC, GCC, KLIST} from './data/countries.js';
import {ALLX, G, akn, albArt, albKey, artistsOf, group, splitArtists, tally} from './library.js';
import {S, state} from './state.js';
import {save} from './sync.js';
import {caseVariants, cleanName, lzName, norm, sleep} from './utils.js';

// artistas conhecidos, por país: valem na hora, sem internet, e corrigem quando a busca pega outro artista com o mesmo nome
let KNW=null;
const KNC=new Map();

export function known(k){
  if(!KNW){KNW=new Map();for(const l of KLIST.split('\n')){const c=l.slice(0,2);for(const n of l.slice(3).split('|')){const x=lzName(n);if(!KNW.has(x))KNW.set(x,CC[c])}}}
  let r=KNC.get(k);if(r===undefined)KNC.set(k,r=KNW.get(lzName(k))||null);return r;
}

const genCC=g=>g?GCC.find(x=>x[1].test(g.trim()))?.[0]||'':'';

const inBR=g=>g[0]>-34.5&&g[0]<6&&g[1]>-74.5&&g[1]<-34;

// distância em graus entre dois lugares
const degs=(a,b)=>{const r=Math.PI/180,x=Math.sin(a[0]*r)*Math.sin(b[0]*r)+Math.cos(a[0]*r)*Math.cos(b[0]*r)*Math.cos((a[1]-b[1])*r);return Math.acos(Math.max(-1,Math.min(1,x)))/r};

export const NOART=/^(artista desconhecido|unknown artist|v[aá]rios artistas|various artists|v[aá]rios)$/;

export const putOldC=()=>{if(state.db)kvWrite(s=>s.put(state.OLDC,'countries')).catch(()=>{})};

export const oldCC=k=>{const c=state.OLDC[k];return typeof c==='string'?CC[c]:undefined};

let ocBusy=false;

export async function oldCountries(){ // baixa da nuvem uma vez por aparelho
  if(ocBusy||!sess||!sbOn())return;
  const u=sess.user.id;try{if(localStorage.getItem('mbx-paises')===u)return}catch(e){}
  ocBusy=true;
  try{
    const m={};
    for(let off=0;;off+=1000){
      const l=await (await rest('kv?select=k,v&store=eq.countries&deleted=eq.false&order=k.asc',{headers:{Range:`${off}-${off+999}`,'Range-Unit':'items'}})).json();
      for(const x of l)m[x.k]=x.v;
      if(l.length<1000)break}
    if(sess?.user.id!==u)return;
    state.OLDC={...state.OLDC,...m};putOldC();state.geoRev++;try{localStorage.setItem('mbx-paises',u)}catch(e){}
    const n=Object.keys(state.OLDC).filter(oldCC).length;if(n)console.info('países da lista antiga:',n);
  }catch(e){console.warn('países antigos',e)}finally{ocBusy=false}
}

// quais artistas e gêneros aparecem em cada álbum (uma passada só, refeita quando o diário muda)
let abC=null;

export function albFacts(){
  if(abC?.all===ALLX)return abC;
  const by=new Map(),br=new Map(),seen=new Set();
  for(const {p} of tally(ALLX)){if(!p[3])continue;const id=p[1]+'\u0001'+p[2]+'\u0001'+p[3];if(seen.has(id))continue;seen.add(id);
    const k=akn(p);let o=by.get(k);if(!o)by.set(k,o={ar:new Map(),cc:new Map(),n:0});o.n++;
    const c=genCC(G.get(norm(p[1]+'|'+p[2]))||S.genre[k]);if(c)o.cc.set(c,(o.cc.get(c)||0)+1);
    for(const a of artistsOf(p)){o.ar.set(a.k,(o.ar.get(a.k)||0)+1);
      let b=br.get(a.k);if(!b)br.set(a.k,b={n:0,cc:new Map()});b.n++;if(c)b.cc.set(c,(b.cc.get(c)||0)+1)}}
  return abC={all:ALLX,by,br};
}

export const most=(m,min)=>{let b='',n=0;for(const [k,v] of m)if(v>n){b=k;n=v}return n>=min?b:''};

// lugar de um artista: o que a busca achou, conferido com a lista de conhecidos e com o gênero das músicas dele
export function artPlace(k,F){
  if(NOART.test(k))return null;
  const g=Array.isArray(S.geo[k])?S.geo[k]:null,kn=known(k)||oldCC(k),b=F.br.get(k),c=b?most(b.cc,Math.max(1,b.n*.4)):'';
  if(kn)return g&&degs(g,kn)<(kn===CC.BR?26:kn===CC.US||kn===CC.CA||kn===CC.AU?32:14)&&(kn!==CC.BR||inBR(g))?g:kn;
  if(c==='BR')return g&&inBR(g)?g:CC.BR; // toca música brasileira e a busca apontou para fora: era outro com o mesmo nome
  return g||(c?CC[c]:null);
}

// de onde é cada artista: cidade onde a banda se formou ou onde a pessoa nasceu; sem isso, o país.
// 120 artistas por pergunta e 4 perguntas ao mesmo tempo, os mais ouvidos primeiro. Quem o Wikidata não conhece é procurado
// no MusicBrainz (1 por segundo, é o limite deles). Fica guardado (e sincroniza): só busca quem falta
let geoBusy=false,geoSeen=null;

async function geoAsk(names,varsOf){
  const back={},lits=new Set();
  for(const n of names)for(const v of varsOf(n)){lits.add(v);(back[v]||=new Set()).add(norm(n))}
  if(!lits.size)return {};
  const vals=[...lits].flatMap(v=>['en','mul','pt'].map(l=>`"${v}"@${l}`)).join(' ');
  const rows=await sparql(`SELECT ?n ?a ?l ?s ?c1 ?k1 ?c2 ?k2 ?k ?c3 WHERE { VALUES ?n { ${vals} }
    { ?a rdfs:label ?n . BIND(1 AS ?l) } UNION { ?a skos:altLabel ?n . BIND(0 AS ?l) }
    FILTER EXISTS { { ?a wdt:P434 [] } UNION { ?a wdt:P1902 [] } UNION { ?a wdt:P2850 [] } UNION { ?a wdt:P1953 [] } }
    ?a wikibase:sitelinks ?s .
    OPTIONAL { ?a wdt:P740 ?f . ?f wdt:P625 ?c1 . OPTIONAL { ?f wdt:P17 ?k1 } } OPTIONAL { ?a wdt:P19 ?b . ?b wdt:P625 ?c2 . OPTIONAL { ?b wdt:P17 ?k2 } }
    OPTIONAL { ?a (wdt:P495|wdt:P27) ?k . ?k wdt:P625 ?c3 } }`);
  const pt=x=>{const m=x?.value.match(/Point\(([-\d.eE]+) ([-\d.eE]+)\)/);return m?[+(+m[2]).toFixed(2),+(+m[1]).toFixed(2),2]:null};
  // junta as linhas de cada artista: cidades possíveis (banda formada em, nascido em) e nacionalidades
  const ents={};
  for(const x of rows){const id=x.n.value+'\u0001'+x.a.value,e=ents[id]||={n:x.n.value,sc:0,f:[],b:[],k:new Map()};
    // nome igual vale mais que apelido; entre homônimos, o mais conhecido
    e.sc=Math.max(e.sc,(+x.l.value)*1e4+ +x.s.value);
    if(x.c1)e.f.push([x.k1?.value,pt(x.c1)]);if(x.c2)e.b.push([x.k2?.value,pt(x.c2)]);if(x.k&&x.c3)e.k.set(x.k.value,pt(x.c3))}
  const best={};
  for(const e of Object.values(ents)){
    const cit=[...e.f,...e.b].filter(x=>x[1]);
    // a cidade só vale se for no país do artista (quem nasceu fora mas é brasileiro fica no Brasil)
    const g=(cit.find(x=>!e.k.size||!x[0]||e.k.has(x[0]))||[])[1]||[...e.k.values()].find(Boolean)||cit[0]?.[1];if(!g)continue;
    for(const k of back[e.n]||[])if(!best[k]||e.sc>best[k].sc)best[k]={sc:e.sc,g}}
  const out={};for(const k in best)out[k]=best[k].g;return out;
}

// MusicBrainz: conhece muito artista pequeno e brasileiro que o Wikidata não tem. Devolve o lugar, '' (não achou) ou null (não respondeu)
async function mbPlace(name){
  let j;const ac=new AbortController(),tm=setTimeout(()=>ac.abort(),20000);
  try{const r=await fetch('https://musicbrainz.org/ws/2/artist?fmt=json&limit=10&query='+encodeURIComponent('artist:"'+cleanName(name)+'"'),{signal:ac.signal});
    if(!r.ok)return null;j=await r.json()}catch(e){return null}finally{clearTimeout(tm)}
  const want=lzName(name),cc=new Set((j.artists||[]).filter(a=>lzName(a.name)===want&&CC[a.country]).map(a=>a.country));
  // homônimos de países diferentes: não dá para saber qual é, melhor ficar no mar do que no país errado
  return cc.size===1?[...CC[[...cc][0]],2]:'';
}

const geoTodo=v=>v===undefined||v===0||(Array.isArray(v)&&v[2]!==2); // nunca buscado, ou da busca antiga

export async function geoFill(){
  if(geoBusy||geoSeen===ALLX||!ALLX.length||!navigator.onLine)return;geoSeen=ALLX;
  const seen=new Set(),todo=[],add=a=>{if(seen.has(a.k)||NOART.test(a.k))return;seen.add(a.k);if(geoTodo(S.geo[a.k]))todo.push(a.n)};
  const L=group(ALLX,albKey);for(const o of L)splitArtists(albArt(o.p)).forEach(add);
  if(!todo.length)return;
  geoBusy=true;let ok=0,fails=0;
  const one=n=>[cleanName(n)].filter(Boolean),more=n=>caseVariants(cleanName(n)).filter(v=>v!==cleanName(n));
  const retry=()=>setTimeout(()=>{geoSeen=null;geoFill()},600000); // alguma busca falhou: tenta o que faltou daqui a 10 minutos
  // devolve quem não foi encontrado; pergunta que falhou é dividida ao meio
  const run=async(list,size,vars)=>{
    const q=[],miss=[];for(let i=0;i<list.length;i+=size)q.push(list.slice(i,i+size));let done=0;
    await Promise.all(Array.from({length:4},async()=>{
      while(q.length&&fails<8){const b=q.shift();let got;
        try{got=await geoAsk(b,vars)}catch(e){if(b.length>20){q.push(b.slice(0,b.length>>1),b.slice(b.length>>1))}else fails++;continue}
        for(const n of b){const k=norm(n);if(got[k]){S.geo[k]=got[k];ok++}else miss.push(n)}
        state.geoRev++;if(++done%6===0)await save('geo')}
    }));
    return miss;
  };
  try{
    const miss=await run(todo,120,one),none=await run(miss.filter(n=>more(n).length),40,more),kn=new Set(none);
    await save('geo');state.geoRev++;
    // os que o Wikidata respondeu que não conhece: um por um no MusicBrainz, sem atrapalhar o uso
    let bad=0,i=0;
    for(const n of miss.filter(n=>kn.has(n)||!more(n).length)){
      const k=norm(n);if(!geoTodo(S.geo[k]))continue;if(oldCC(k)){S.geo[k]='';continue}
      const g=await mbPlace(n);await sleep(1200);
      if(g===null){if(++bad>=5)break;await sleep(5000*bad);continue}
      bad=0;S.geo[k]=g;if(g)state.geoRev++;if(++i%20===0)await save('geo');
    }
    await save('geo');
    if([...seen].some(k=>geoTodo(S.geo[k])))retry();
  }finally{geoBusy=false}
}
