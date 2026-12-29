// O diário em memória: chaves, artistas, álbuns, agrupamentos
import {itunes} from './catalog.js';
import {saveLocal} from './database.js';
import {delPlay, editPlay, putPlay} from './plays.js';
import {render} from './screens.js';
import {S, state} from './state.js';
import {tCache} from './stats.js';
import {$, lzName, norm, okImg, titleCase} from './utils.js';

// play: [timestamp, artista, faixa, álbum, ms, fonte, artista do álbum, nome da playlist ou tabela, quando foi adicionada]. Os três últimos podem faltar
export function addPlay(key,t,ar,tr,al,ms,src){
  if(!t||!tr||!ar||S.deleted[key])return 0;
  const old=S.plays[key];
  if(old){if(!old[3]&&al)editPlay(key,p=>{p[3]=al});return 0}
  putPlay(key,[t,ar,tr,al||'',ms||0,src]);return 1;
}

// ---------- adições recentes ----------
// p[8]: a hora em que você adicionou a música (não a hora em que ouviu). Só vai no play de música que ainda não estava no diário.
// Históricos importados e a biblioteca não têm: não foram adicionados um a um
let KN=null; // as músicas que já estavam aqui antes desta adição
export function isNew(ar,tr){if(KN?.all!==ALLX)KN={all:ALLX,s:new Set(group(ALLX,songKey).map(o=>o.k))};return !KN.s.has(norm(songKey([0,ar,tr])))}
export const stamp=(p,at)=>{p[6]||='';p[7]||='';p[8]=at;return p};
// música adicionada por você: à mão, pela busca ou por link. i: posição no álbum ou na playlist, para a lista sair na mesma ordem
export function addMine(key,t,ar,tr,al,ms,i=0){
  const novo=isNew(ar,tr),n=addPlay(key,t,ar,tr,al,ms,'m');if(n&&novo)stamp(S.plays[key],Date.now()-i);return n;
}
// [{k, p, t: quando entrou}], da mais nova para a mais antiga. O que foi adicionado antes de existir a marca usa a data do
// primeiro play, se foi você que pôs esse play
let AD=null;
export function recentAdds(){
  if(AD?.all===ALL)return AD.v;const m=new Map();
  for(const p of ALL){const k=skn(p);let o=m.get(k);if(!o)m.set(k,o={k,p,t:0,old:null});
    if(typeof p[8]==='number'&&p[8]>o.t&&p[8]<864e13)o.t=p[8];if(dated(p))o.old=p}
  const v=[];for(const o of m.values()){const t=o.t||(o.old?.[5]==='m'?o.old[0]:0);if(t)v.push({k:o.k,p:o.p,t})}
  AD={all:ALL,v:v.sort((a,b)=>b.t-a.t)};return AD.v;
}

// Se está na biblioteca, foi ouvida: a música da biblioteca sem nenhum play conta 1, sem data (chave lb|artista|música). Só acrescenta.
// A mesma música com play em outra grafia ou versão já conta. Quem chama faz o rebuild() depois. Devolve quantas entraram
export const songId=(ar,tr)=>mainArtist(ar)+'|'+(lzName(baseTitle(tr))||norm(tr));
export function libPlays(dry){
  if(!LIB.length)return 0;
  const have=new Set();for(const {p} of tally(ALL))have.add(songId(p[1],p[2]));
  let n=0;for(const p of LIB){const k=songId(p[1],p[2]),key='lb|'+k;
    if(!p[1]||!p[2]||have.has(k)||S.plays[key]||S.deleted[key])continue;have.add(k);n++;
    if(!dry)putPlay(key,[1,p[1],p[2],p[3],p[4]||0,'x',p[6]||''])}
  return n;
}
// a importação trouxe os plays de verdade dessas músicas: o play sem data que estava no lugar deles sai
export function libReal(had){
  const l=Object.keys(S.plays).filter(k=>k.startsWith('lb|'));if(!l.length)return;
  const now=new Set();for(const k in S.plays)if(!had.has(k)&&!/^(m|lb)\|/.test(k))now.add('lb|'+songId(S.plays[k][1],S.plays[k][2]));
  for(const k of l)if(now.has(k))delPlay(k);
}

/* ---------- agregação ---------- */
export let ALL=[],LIB=[],ALLX=[],AA=new Map(),CVID=new Map(),G=new Map();

export const GEN_ID={}; // código da música na Apple → gênero (vem junto com a capa)

// item da biblioteca: [0, artista, música, álbum, duração, 'l', artista do álbum, chave]
// ---------- caches: os cálculos pesados ficam guardados até o próximo rebuild() ----------
// (as chaves de cada play, os agrupamentos de ALL/ALLX, as durações e as contagens do menu ⋮)
export let GC=new Map(),SIDX=new Map();

// O índice do diário. Cada combinação artista + música + álbum é uma "ficha", e todo play aponta para a sua (p[F]).
// Chave da música, chave do álbum e artistas são calculados uma vez por ficha, não por play: 500 mil plays costumam ter umas 25 mil fichas.
// F é um Symbol: não vai para o IndexedDB nem para o JSON
export const F=Symbol('ficha');
let EP=0,FM=new Map(); // EP muda a cada rebuild(): ficha de antes não vale mais
export function ficha(p){
  const f0=p[F];if(f0&&f0.ep===EP)return f0;
  const m=sub(sub(sub(FM,p[1]),p[2]),p[3]),x=p[6]||'';let f=m.get(x);
  if(!f)m.set(x,f={ep:EP,sk:undefined,ak:undefined,ar:undefined,row:null,tg:0,mn:0,gx:0});
  p[F]=f;return f;
}
const knownF=p=>FM.get(p[1])?.get(p[2])?.get(p[3])?.get(p[6]||'');
// Uma passada só pelos plays: uma linha por ficha, na ordem em que aparece.
// {f: ficha, p: 1º play, c: quantos, n: quantos sem contar a biblioteca, l e o: data mais nova e mais antiga, mx: maior duração}
let TL=new WeakMap(),TG=0;
export function tally(plays){
  let T=TL.get(plays);if(T)return T;
  if(plays===ALLX&&ALLX!==ALL){ // plays + biblioteca: aproveita a contagem dos plays
    T=[];const by=new Map();for(const r of tally(ALL)){const q={...r};by.set(r.f,q);T.push(q)}
    for(const r of tally(LIB)){const q=by.get(r.f);if(q){q.c+=r.c;if(r.mx>q.mx)q.mx=r.mx}else T.push({...r})}
  }else{
    T=[];const tg=++TG;
    for(const p of plays){const f=ficha(p);let r;
      if(f.tg===tg)r=f.row;else{f.tg=tg;f.row=r={f,p,c:0,n:0,l:0,o:0,mx:0};T.push(r)}
      r.c++;const lib=p[5]==='l';if(!lib)r.n++;
      if(dated(p)){if(p[0]>r.l)r.l=p[0];if(!r.o||p[0]<r.o)r.o=p[0]}
      if((lib?p[4]>0:p[4]>=30000)&&p[4]>r.mx)r.mx=p[4]}
  }
  TL.set(plays,T);return T;
}

const sub=(m,x)=>{let n=m.get(x);if(!n)m.set(x,n=new Map());return n};

export const skn=p=>{const f=ficha(p);return f.sk??=norm(songKey(p))};

export const akn=p=>{const f=ficha(p);return f.ak??=norm(albKey(p))};

export const artKey=p=>p[1];

// ---------- artistas um por um ----------
// "Serena Assumpção, Curumin & Anelis Assumpção" vira três artistas; cada play conta para cada um deles.
// duplas e bandas que têm "&" ou vírgula no próprio nome continuam inteiras:
const ART_KEEP=new Set(['tyler, the creator','earth, wind & fire','emerson, lake & palmer','crosby, stills & nash','crosby, stills, nash & young','blood, sweat & tears','peter, paul & mary',
  'simon & garfunkel','hall & oates','daryl hall & john oates','ike & tina turner','mumford & sons','belle & sebastian','iron & wine','angus & julia stone','tegan & sara','above & beyond','macklemore & ryan lewis','dimitri vegas & like mike',
  'bob marley & the wailers','florence & the machine','nick cave & the bad seeds','kool & the gang','sly & the family stone','echo & the bunnymen','tom petty & the heartbreakers','joan jett & the blackhearts','prince & the revolution','siouxsie & the banshees',
  'sandy & junior','leandro & leonardo','chitãozinho & xororó','zezé di camargo & luciano','jorge & mateus','henrique & juliano','maiara & maraisa','simone & simaria','victor & leo','bruno & marrone','zé neto & cristiano','matheus & kauan','milionário & josé rico','tonico & tinoco',
  'joão bosco & vinícius','césar menotti & fabiano','fernando & sorocaba','edson & hudson','rionegro & solimões','gian & giovani','marcos & belutti','jads & jadson','munhoz & mariano','guilherme & benuto','israel & rodolffo','hugo & guilherme','diego & victor hugo','george henrique & rodrigo',
  'claudinho & buchecha','antônio carlos & jocafi','kleiton & kledir','cidinho & doca']);

let ARTC=new Map(),artEv=null;

// nome da lista escrito sem a pontuação ("Tyler The Creator") vira o nome certo ("Tyler, The Creator")
let keepLz=null;

function canon(x){
  keepLz||=new Map([...ART_KEEP].map(n=>[lzName(n),n]));
  const n=keepLz.get(lzName(x));return n&&n!==norm(x)?titleCase(n):x;
}

function artTokens(name){
  const t=[],sep=[];let i=0;
  for(const m of name.matchAll(/\s*,\s+|\s+&\s+|\s+(?:feat\.?|ft\.?|featuring)\s+/gi)){t.push(name.slice(i,m.index).trim());sep.push(m[0]);i=m.index+m[0].length}
  t.push(name.slice(i).trim());return {t:t.map(canon),sep};
}

const isFeat=x=>/f/i.test(x);

// olha todos os nomes do diário para saber quem aparece sozinho ou com gente diferente (= é um artista à parte)
function artEvidence(){
  const solo=new Set(),tok=new Map(),pair=new Map(),names=new Set();
  for(const {p} of tally(ALLX)){names.add(p[1]);if(p[6])names.add(p[6])}
  for(const n of names){const {t}=artTokens(n),k=t.map(norm);
    if(k.length===1)solo.add(k[0]);
    for(const x of new Set(k))tok.set(x,(tok.get(x)||0)+1);
    for(let i=0;i+1<k.length;i++){const q=k[i]+'\u0001'+k[i+1];pair.set(q,(pair.get(q)||0)+1)}}
  const apart=(x,a,b)=>(tok.get(x)||0)-(pair.get(a+'\u0001'+b)||0);
  // quem está na lista já é um artista completo: "Tyler The Creator & Nigo" são dois
  const duo=(a,b)=>!ART_KEEP.has(a)&&!ART_KEEP.has(b)&&!solo.has(a)&&!solo.has(b)&&apart(a,a,b)<2&&apart(b,a,b)<2;
  const duos=new Set();
  for(const n of names){const {t,sep}=artTokens(n);if(t.length===2&&!isFeat(sep[0])&&duo(norm(t[0]),norm(t[1])))duos.add(norm(t[0])+'\u0001'+norm(t[1]))}
  return {solo,duos};
}

// O mesmo artista escrito com e sem acento ("MC Guimê" e "MC Guime") conta como um só: vale a escrita mais ouvida.
// É só na hora de mostrar e contar artistas. Nada muda no que está guardado, nem músicas, álbuns, tempo ou o globo (que usam splitRaw).
// Nome curto fica de fora: "bôa" e "BoA" são artistas diferentes. Nome de uma palavra só junta se as duas escritas aparecem sozinhas:
// o "Vinicius" de uma dupla não é o "Vinícius" de outra
let SAME=null,ONEC=new Map();
const bare=k=>k.normalize('NFD').replace(/[\u0300-\u036f]/g,'');
function same(){
  if(SAME)return SAME;SAME=new Map();const n=new Map(),g=new Map();
  for(const r of tally(ALLX))for(const a of splitRaw(r.p[1])){const o=n.get(a.k);if(o)o.c+=r.n;else n.set(a.k,{k:a.k,n:a.n,c:r.n})}
  for(const x of Object.values(S.artists)){const k=norm(x);if(k&&!n.has(k))n.set(k,{k,n:String(x).trim(),c:-1})}
  const {solo}=artEv||=artEvidence();
  for(const o of n.values()){const b=bare(o.k);if((/\s/.test(o.k)||solo.has(o.k))&&b.replace(/[^\p{L}\p{N}]/gu,'').length>=5)sub(g,b).set(o.k,o)}
  // empate: fica a escrita com acento
  for(const [b,m] of g)if(m.size>1){const l=[...m.values()].sort((x,y)=>y.c-x.c||(x.k===b)-(y.k===b)||(x.k<y.k?-1:1));for(const o of l.slice(1))SAME.set(o.k,l[0])}
  return SAME;
}
export const artK=k=>same().get(k)?.k||k; // chave que vale para esse nome
export function splitArtists(name){
  let out=ONEC.get(name);if(out)return out;
  const raw=splitRaw(name),m=same();out=raw;
  if(m.size&&raw.some(a=>m.has(a.k))){const seen=new Set();out=raw.map(a=>{const o=m.get(a.k);return o?{n:o.n,k:o.k}:a}).filter(a=>!seen.has(a.k)&&seen.add(a.k))}
  ONEC.set(name,out);return out;
}

export function splitRaw(name){
  let out=ARTC.get(name);if(out)return out;
  const {t,sep}=artTokens(name);out=[];
  if(t.length===1)out=[t[0]||name];else if(t.some(x=>!x))out=[name];
  else{
    artEv||=artEvidence();
    const raw=(i,n)=>{let x=t[i];for(let j=1;j<n;j++)x+=sep[i+j-1]+t[i+j];return x};
    for(let i=0;i<t.length;){
      let n=1;
      for(let l=Math.min(4,t.length-i);l>1;l--)if(ART_KEEP.has(norm(raw(i,l)))){n=l;break}
      if(n===1&&i+1<t.length&&!isFeat(sep[i])){const a=norm(t[i]),b=norm(t[i+1]);
        // "Fulano & Os Tais": a banda de apoio faz parte do nome, a não ser que ela também apareça sozinha
        if(artEv.duos.has(a+'\u0001'+b)||(/&/.test(sep[i])&&/^(the|os|as|his|her)\s/.test(b)&&!artEv.solo.has(b)))n=2}
      out.push(raw(i,n));i+=n;
    }
  }
  const seen=new Set();out=out.map(n=>({n,k:norm(n)})).filter(x=>x.k&&!seen.has(x.k)&&seen.add(x.k));
  ARTC.set(name,out);return out;
}

export const artistsOf=p=>{const f=ficha(p);return f.ar??=splitArtists(p[1])};

export const hasArtist=(p,k)=>{k=artK(k);return artistsOf(p).some(a=>a.k===k)};

export const artName=k=>{k=artK(k);return group(ALLX,artKey).find(o=>o.k===k)?.name};

// Entraram ou saíram alguns plays: atualiza as contagens sem refazer o diário inteiro.
// Só vale para músicas que já têm play; se aparece um nome novo, ou some o último play de uma música, refaz tudo com rebuild().
// (os nomes dos discos juntados em mergeAlbums ficam como estão até a próxima abertura)
export function rebuildDelta(added,removed=[]){
  const T=TL.get(ALL),rows=new Map();if(!T)return rebuild();
  for(const r of T)rows.set(r.f,r);
  for(const p of [...added,...removed]){const f=knownF(p);if(!f||f.ep!==EP||!rows.has(f))return rebuild()}
  const gone=new Set(removed);for(const p of removed)rows.get(ficha(p)).c--;
  if(removed.some(p=>rows.get(ficha(p)).c<1))return rebuild();
  let L=gone.size?ALL.filter(p=>!gone.has(p)):ALL.slice();
  for(const p of [...added].sort((a,b)=>a[0]-b[0])){let a=0,b=L.length;while(a<b){const m=(a+b)>>1;if(L[m][0]>=p[0])a=m+1;else b=m}L.splice(a,0,p)}
  // refaz só as linhas das músicas que mudaram
  const fs=new Set([...added,...removed].map(ficha));for(const f of fs)Object.assign(rows.get(f),{p:null,c:0,n:0,l:0,o:0,mx:0});
  for(const p of L){const f=ficha(p);if(!fs.has(f))continue;const r=rows.get(f);r.p||=p;r.c++;r.n++;
    if(dated(p)){if(p[0]>r.l)r.l=p[0];if(!r.o||p[0]<r.o)r.o=p[0]}if(p[4]>=30000&&p[4]>r.mx)r.mx=p[4]}
  ALL=L;ALLX=ALL.concat(LIB);TL=new WeakMap();TL.set(ALL,T.sort((a,b)=>b.p[0]-a.p[0]));
  GC=new Map();SIDX=new Map();state.DUR=null;tCache.clear();
}

export function rebuild(){
  EP++;FM=new Map();TL=new WeakMap();GC=new Map();state.DUR=null;SIDX=new Map();ARTC=new Map();ONEC=new Map();SAME=null;artEv=null;tCache.clear();
  ALL=Object.values(S.plays).sort((a,b)=>b[0]-a[0]);
  LIB=Object.entries(S.lib||{}).map(([k,v])=>[0,v[0],v[1],v[2],v[4]||0,'l',v[3]||'',k,v[5]||'']);
  G=new Map();for(const p of LIB)if(p[8])G.set(norm(p[1]+'|'+p[2]),p[8]);
  // artista do álbum (para coletâneas e participações não dividirem o álbum em vários)
  AA=new Map();for(const p of LIB)if(p[3]&&p[6])AA.set(norm(p[1]+'|'+p[3]),p[6]);
  // abas mostram tudo: o que você ouviu (mesmo que tenha apagado da biblioteca) + tudo da biblioteca
  ALLX=ALL.concat(LIB);mergeAlbums();
  CVID=new Map();
  const seen=new Set(),hasTid=Object.keys(S.tid).length>0;
  if(hasTid)for(const {p} of tally(ALLX)){
    const tk=p[1]+'\u0001'+p[2]+'\u0001'+p[3];if(seen.has(tk))continue;seen.add(tk);
    const id=S.tid[norm(p[1]+'|'+p[2])];if(!id)continue;
    const ck=p[3]?akn(p):skn(p);
    if(!CVID.has(ck))CVID.set(ck,id);
  }
}

// agrupa plays por música, álbum ou artista (mais ouvidos primeiro). Para ALL e ALLX o resultado fica guardado:
// quem usa não deve alterar a lista devolvida (filter/slice/[...] criam cópias, tudo bem)
export function group(plays,keyFn){
  const whole=plays===ALL?'A':plays===ALLX?'X':'';
  const ck=whole&&keyFn;let c=whole&&GC.get(whole);
  if(c&&c.has(ck))return c.get(ck);
  const kf=keyFn===songKey?skn:keyFn===albKey?akn:null;
  const m=new Map();
  if(keyFn===artKey)for(const {p,n} of tally(plays))for(const a of artistsOf(p)){
    let o=m.get(a.k);if(!o)m.set(a.k,o={k:a.k,name:a.n,p,n:0});o.n+=n}
  else if(kf)for(const {p,n} of tally(plays)){const k=kf(p);if(!k)continue;
    let o=m.get(k);if(!o)m.set(k,o={k,p,n:0});o.n+=n}
  else for(const p of plays){const k=norm(keyFn(p));if(!k)continue;
    let o=m.get(k);if(!o)m.set(k,o={k,p,n:0});if(p[5]!=='l')o.n++}
  const out=[...m.values()].sort((a,b)=>b.n-a.n);
  if(whole){if(!c)GC.set(whole,c=new Map());c.set(ck,out)}
  return out;
}

const albArt0=p=>p[6]||AA.get(norm(p[1]+'|'+p[3]))||p[1];

export const albArt=p=>{const a=albArt0(p);return CAN.size&&CAN.get(norm(a+'|'+p[3]))?.a||a};

export const albKey=p=>{if(!p[3])return '';const a=albArt0(p),c=CAN.size&&CAN.get(norm(a+'|'+p[3]));return c?c.a+'|'+c.t:a+'|'+p[3]};

// o mesmo disco vinha repetido quando cada faixa tem um convidado ("Fred again.. & Fulano", "Fred again.. & Beltrano").
// mesmo nome + um artista em comum = um disco só. Mesmo nome + mesma capa também (coletâneas e trilhas).
// CAN: chave antiga → {a: artista do disco, t: nome do disco}
let CAN=new Map();

const albName=t=>norm(String(t).normalize('NFKC').replace(/[\u2018\u2019\u00b4`]/g,"'").replace(/[\u201c\u201d]/g,'"').replace(/\s+/g,' '));

function mergeAlbums(){
  CAN=new Map();const names=new Map(),seen=new Map();
  for(const {p,c} of tally(ALLX)){if(!p[3])continue;
    const m=sub(sub(seen,p[1]),p[3]),x=p[6]||'';let v=m.get(x);
    if(!v){const a=albArt0(p),k=norm(a+'|'+p[3]),g=sub(names,albName(p[3]));v=g.get(k);if(!v)g.set(k,v={k,a,t:p[3],n:0});m.set(x,v)}
    v.n+=c}
  for(const g of names.values()){
    if(g.size<2)continue;
    let left=[...g.values()].sort((a,b)=>b.n-a.n);const sets=[];
    for(const v of left){v.ar=splitRaw(v.a);{const u=S.cfg['cm|'+v.k]?S.cfg['co|'+v.k]:S.covers[v.k];v.c=okImg(u)?u:''}}
    for(;;){ // o artista que aparece em mais versões do disco junta todas elas
      const cnt=new Map();for(const v of left)for(const a of v.ar){const o=cnt.get(a.k)||{k:a.k,name:a.n,c:0};o.c++;cnt.set(a.k,o)}
      const hub=[...cnt.values()].sort((a,b)=>b.c-a.c)[0];if(!hub||hub.c<2)break;
      const vs=left.filter(v=>v.ar.some(a=>a.k===hub.k));left=left.filter(v=>!vs.includes(v));
      // disco de dupla: se os dois estão em todas as faixas, o disco continua sendo dos dois
      const both=vs[0].ar.filter(a=>vs.every(v=>v.ar.some(b=>b.k===a.k))),exact=vs.find(v=>v.ar.length===both.length&&both.every(a=>v.ar.some(b=>b.k===a.k)));
      sets.push({a:exact?exact.a:hub.name,vs})}
    for(const v of left){if(!v.c)continue;
      const q=sets.find(x=>x.vs.some(w=>w.c===v.c));
      if(q)q.vs.push(v);else sets.push({a:'',vs:[v]})}
    for(const q of sets){if(q.vs.length<2)continue;
      const c={a:q.a||'V\u00e1rios artistas',t:[...q.vs].sort((x,y)=>y.n-x.n)[0].t},nk=norm(c.a+'|'+c.t);
      for(const v of q.vs){CAN.set(v.k,c);
        // capa, gênero e número de faixas que já eram conhecidos continuam valendo
        for(const st of ['covers','cvx','genre','alt'])if(S[st][nk]===undefined&&S[st][v.k]!==undefined&&S[st][v.k]!=='none')S[st][nk]=S[st][v.k]}
      if(!CAN.has(nk))CAN.set(nk,c)}
  }
}

// todos os artistas: os que você ouviu (mais ouvidos primeiro) + a planilha
export function allNames(){
  const seen=new Set(),out=[];
  const add=n=>{const k=artK(norm(n));if(k&&!seen.has(k)){seen.add(k);out.push(n)}};
  for(const o of group(ALLX,artKey))add(o.name);
  for(const n of Object.values(S.artists))add(n);
  return out;
}

// cada play com a duração (os sem duração usam a da mesma música vinda de outro registro)
export const dated=p=>p[0]>1e11; // play sem data: guardado com um número pequeno no lugar da hora

export const lastDated=l=>{for(let i=l.length-1;i>=0;i--)if(dated(l[i]))return l[i]};

// artista principal do nome ("Frank Ocean & JAY-Z" → "frank ocean")
export const mainArtist=a=>norm(String(a||'').split(/\s*(?:,|&|\bfeat\.?|\bft\.|\bx\b|\bwith\b)\s*/i)[0]);

// exclui música, álbum ou artista e lembra disso, para a importação não trazer de volta
export const matcher=(kind,k)=>({song:p=>skn(p)===k,album:p=>akn(p)===k,artist:p=>hasArtist(p,k)}[kind]);

// versões da mesma música contam como uma só: tira do fim do título "(Remix)", "[Ao Vivo]",
// "- Remastered 2011", "feat. Fulano" etc. O título original de cada reprodução fica guardado.
const VER_P=/\b(re-?mix|rmx|mix|edit|re-?edit|vers[aã]o|version|vip|live|ao vivo|ac[uú]stic[oa]|acoustic|unplugged|remaster(ed)?|remasterizad[oa]|feat|ft|featuring|extended|radio|instrumental|bootleg|rework|refix|flip|cover|sped up|slowed|reverb|demo|mono|stereo|deluxe|single|original|club|dub|mashup|prod|bonus|explicit|clean|brega funk|funk|eletromelody|melody)\b/i;

// participação no começo do parêntese: (part. Fulano), (com Fulano), (with Fulano)
const VER_F=/^\s*(part\.|participa[cç][aã]o|com|with)\s/i;

const VER_D=/\b(re-?mix|rmx|mix|edit|re-?edit|vers[aã]o|version|vip|live|ao vivo|ac[uú]stic[oa]|acoustic|unplugged|remaster(ed)?|remasterizad[oa]|instrumental|extended|radio edit|bootleg|rework|refix|sped up|slowed)\b/i;

const BT=new Map();

export function baseTitle(t){
  const key=String(t??'');let r=BT.get(key);if(r!==undefined)return r;
  r=baseTitle0(key);if(BT.size>200000)BT.clear();BT.set(key,r);return r;
}

function baseTitle0(t){
  const orig=String(t||'').trim();let s=orig,prev;
  do{prev=s;
    s=s.replace(/\s*[\(\[]([^\(\)\[\]]*)[\)\]]\s*$/,(m,x)=>VER_P.test(x)||VER_F.test(x)?'':m);
    s=s.replace(/\s+[-–—]\s+([^-–—]*)$/,(m,x)=>VER_D.test(x)?'':m);
    s=s.replace(/\s+(feat\.?|ft\.|featuring)\s.*$/i,'');
  }while(s!==prev&&s);
  return s.trim()||orig;
}

export const songKey=p=>p[1]+'|'+baseTitle(p[2]);

// ---------- álbum, single ou participação ----------
// single = até 3 faixas. S.alt guarda quantas faixas o disco tem no catálogo da Apple; sem essa informação, decide pelo nome e pelas músicas
const discName=t=>lzName(String(t||'').replace(/\s+-\s+(single|ep)$/i,'').replace(/\s*[([](explicit|clean)[^)\]]*[)\]]/i,''));

function discKind(o,songs){
  const al=o.p[3];
  if(/\s-\s+single$/i.test(al))return 'single';
  if(/\s-\s+ep$/i.test(al)||songs.size>3)return 'album';
  if(S.alt[o.k])return S.alt[o.k]<=3?'single':'album';
  const names=new Set([...songs].map(lzName));
  return songs.size<3&&[al,...al.split('/')].some(x=>names.has(lzName(baseTitle(x))))?'single':'album';
}

// separa os discos do artista; os que são de outra pessoa (ele só aparece numa faixa) ficam à parte
export function discs(k,albums){
  k=artK(k);
  const songs=new Map(),out={album:[],single:[],guest:[],ask:false};
  for(const {p} of tally(ALLX)){if(!p[3])continue;const a=akn(p);let x=songs.get(a);if(!x)songs.set(a,x=new Set());x.add(baseTitle(p[2]))}
  for(const o of albums){
    if(!splitArtists(albArt(o.p)).some(a=>a.k===k)){out.guest.push(o);continue}
    const so=songs.get(o.k);out[discKind(o,so)].push(o);
    if(!S.alt[o.k]&&so.size<=3&&!/\s-\s+(single|ep)$/i.test(o.p[3]))out.ask=true;
  }
  return out;
}

// confere no catálogo da Apple quantas faixas cada disco tem (um pedido por artista, só quando falta)
const altTried=new Set();

export async function askDiscs(k,name,list){
  if(altTried.has(k))return;altTried.add(k);
  let r;try{r=await itunes('search',{term:name,entity:'album',attribute:'artistTerm',media:'music',country:'BR',limit:200})}catch(e){altTried.delete(k);return}
  const cat=new Map();
  for(const x of r){if(!x.trackCount||!splitArtists(x.artistName||'').some(a=>a.k===k))continue;
    const n=discName(x.collectionName);if(!cat.has(n))cat.set(n,[]);cat.get(n).push(x.trackCount)}
  let ch=false;
  for(const o of list){const c=cat.get(discName(o.p[3]));
    // existe álbum e single com o mesmo nome: não dá para saber qual é, fica a regra do nome
    if(c&&c.every(n=>n<=3===c[0]<=3)&&S.alt[o.k]!==c[0]){S.alt[o.k]=c[0];ch=true}}
  if(!ch)return;await saveLocal('alt');
  if(state.artist===k&&!state.album&&!state.song&&!$('#pop')){const pos=[...document.querySelectorAll('.sb')].map(b=>b.scrollTop),y=scrollY;
    render();document.querySelectorAll('.sb').forEach((b,i)=>{b.scrollTop=pos[i]||0});scrollTo(0,y)}
}

// nome que você escolheu para o álbum (fica na sua conta); sem ele, o original. As buscas de capa e gênero usam sempre o original
export const aNm=(k,t)=>S.cfg['nm|'+k]||t;

export const itemName=(kind,k)=>{if(kind==='artist')k=artK(k);const o=group(ALLX,{album:albKey,song:songKey,artist:artKey}[kind]).find(o=>o.k===k);return !o?k:kind==='artist'?o.name:kind==='album'?aNm(k,o.p[3]):baseTitle(o.p[2])};
