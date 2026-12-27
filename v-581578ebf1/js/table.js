// Importar músicas de uma tabela (CSV, TSV ou Excel), inclusive as que não existem em nenhum catálogo.
// Cada música da tabela já foi ouvida: conta 1 play. Com a coluna "Quando ouvi" ele fica naquela data; sem ela, é um play sem data (fonte 'x'), que soma
// nos totais e não aparece em dia nenhum. A coluna "Plays" diz quantas vezes; sem ela, 1.
// Nada é procurado na internet na hora de importar: nome, artistas, duração e capa ficam como estão na tabela
import {safetyCopy} from './copies.js';
import {CC} from './data/countries.js';
import {csv, unzip} from './import.js';
import {baseTitle, mainArtist, rebuild, songId, songKey, splitArtists, splitRaw} from './library.js';
import {allOrNothing, delPlay, editPlay, putPlay} from './plays.js';
import {render} from './screens.js';
import {S, state} from './state.js';
import {save, told} from './sync.js';
import {modelo} from './table-model.js';
import {ask} from './ui.js';
import {$, esc, lzName, msg, norm, num, okImg, parseTime, saveFile} from './utils.js';

const MAXR=50000,MAXP=10000,MAXT=300000; // linhas, plays por música e plays por tabela
// nomes aceitos para cada coluna, do preferido ao menos provável (sem acento, espaço nem maiúscula)
const COLS={
  tr:['titulo','musica','nomedamusica','faixa','title','song','songname','track','trackname','tracktitle','nome','name'],
  ar:['artistaprincipal','artista','nomedoartista','cantor','interprete','artist','artistname','mainartist','trackartist'],
  f1:['segundoartista','artista2','artistasecundario','segundocantor','secondartist'],
  f2:['outrosartistas','participacao','participacoes','convidado','convidados','feat','feats','ft','featuring','featuredartists'],
  al:['album','nomedoalbum','disco','projeto','albumname','albumtitle'],
  aa:['artistadoalbum','albumartist'],
  vs:['versao','version'],
  sg:['duracaosegundos','duracaoemsegundos','segundos','durationseconds','seconds'],
  ms:['duracaoms','duracaomilissegundos','durationms','milliseconds','mspl'],
  du:['duracao','tempo','duration','length','tracktime'],
  cv:['capaurl','linkdacapa','capalink','urldacapa','capa','coverurl','cover','artwork','artworkurl','imagem','image'],
  ge:['genero','genre'],
  fx:['faixasdoalbum','numerodefaixas','totaldefaixas','totaltracks','trackcount'],
  ft:['fotodoartistalink','fotodoartista','artistphoto','artistimage'],
  es:['estilosdoartista','estilodoartista','estilos','artistgenres'],
  pa:['paisdoartista','pais','artistcountry','country'],
  li:['listas','lista','playlists','playlist'],
  pl:['plays','nodeplays','numerodeplays','quantidadedeplays','reproducoes','vezes','quantasvezes','vezesqueouvi','playcount','playcounts'],
  qd:['quandoouvi','ouvidoem','ouviem','dataouvida','dataqueouvi','playedat','listenedat','dateplayed']};
const NAMES={tr:'música',ar:'artista',f1:'segundo artista',f2:'outros artistas',al:'álbum',aa:'artista do álbum',fx:'faixas do álbum',vs:'versão',du:'duração',cv:'capa',ge:'gênero',pl:'plays',qd:'quando ouvi',ft:'foto do artista',es:'estilos do artista',pa:'país do artista',li:'listas'};

// tabela da pessoa: Excel, TSV, ou CSV que não tem nome de arquivo de histórico (known)
export const isTable=(name,known)=>/\.(xlsx?|tsv)$/i.test(name)||/\.csv$/i.test(name)&&!known.test(name);

/* ---------- leitura ---------- */
// o Excel em português salva CSV em Windows-1252, com ponto e vírgula
async function text(blob){
  const b=new Uint8Array(await blob.arrayBuffer());
  if(b[0]===255&&b[1]===254)return new TextDecoder('utf-16le').decode(b);
  try{return new TextDecoder('utf-8',{fatal:true}).decode(b)}catch(e){return new TextDecoder('windows-1252').decode(b)}
}
function sepOf(t){
  const n={';':0,',':0,'\t':0};let q=false;
  for(const c of t){if(c==='"')q=!q;else if(!q&&c==='\n'){if(n[';']+n[',']+n['\t'])break}else if(!q&&c in n)n[c]++}
  return Object.entries(n).sort((a,b)=>b[1]-a[1])[0][0];
}
const tags=(n,t)=>[...n.getElementsByTagNameNS('*',t)];
async function xlsx(blob){
  const z=new Map((await unzip(blob)).map(f=>[f.name.replace(/^\//,''),f]));
  const xml=async n=>{const f=z.get(n);if(!f)return null;const d=new DOMParser().parseFromString(await (await f.read()).text(),'text/xml');if(d.querySelector('parsererror'))throw new Error('a planilha está danificada');return d};
  const wb=await xml('xl/workbook.xml');if(!wb)throw new Error('não é uma planilha do Excel');
  // texto de uma célula, sem a leitura fonética que o Excel guarda junto em japonês (rPh)
  const txt=n=>tags(n,'t').filter(t=>t.parentNode.localName!=='rPh').map(t=>t.textContent).join('');
  const rel=await xml('xl/_rels/workbook.xml.rels'),to=new Map((rel?tags(rel,'Relationship'):[]).map(r=>[r.getAttribute('Id'),r.getAttribute('Target')])),ss=await xml('xl/sharedStrings.xml'),str=ss?tags(ss,'si').map(txt):[];
  const out=[];
  for(const s of tags(wb,'sheet')){
    const id=[...s.attributes].find(a=>a.localName==='id'&&a.name!=='id')?.value,t=to.get(id);if(!t)continue;
    const d=await xml(t.startsWith('/')?t.slice(1):'xl/'+t);if(!d)continue;
    const rows=[];
    for(const r of tags(d,'row')){const row=[];let i=0;
      for(const c of tags(r,'c')){
        const ref=/^([A-Z]+)/.exec(c.getAttribute('r')||'');if(ref)i=[...ref[1]].reduce((a,x)=>a*26+x.charCodeAt(0)-64,0)-1;
        const ty=c.getAttribute('t'),v=tags(c,'v')[0]?.textContent??'';
        if(i<500)row[i]=ty==='s'?str[+v]??'':ty==='inlineStr'?txt(c):ty==='e'?'':v;i++}
      rows.push(Array.from(row,x=>x??''))}
    out.push(rows);
  }
  return out;
}

/* ---------- colunas ---------- */
export function colunas(head){
  const h=head.map(x=>lzName(x)),m={};
  for(const [k,l] of Object.entries(COLS)){const n=l.map(x=>h.indexOf(x)).find(i=>i>=0);if(n!==undefined)m[k]=n}
  return m;
}
// o cabeçalho é a primeira linha (das 15 do começo) que tem música e artista
function heading(rows){
  for(let i=0;i<Math.min(15,rows.length);i++){const m=colunas(rows[i]);if('tr' in m&&'ar' in m)return {m,body:rows.slice(i+1)}}
  return null;
}
// hora do Excel: 3:45 digitado vira "3 horas e 45", guardado como fração do dia. Hora cheia no lugar dos segundos = minutos e segundos
function duration(r,m){
  const n=k=>k in m?Number(String(r[m[k]]).trim().replace(',','.')||NaN):NaN;
  if(n('ms')>0)return Math.round(n('ms'));
  if(n('sg')>0)return Math.round(n('sg')*1000);
  const s=String(r[m.du]??'').trim().replace(/^~/,'');if(!s)return 0;
  if(/^\d*\.\d{3,}(e-?\d+)?$/i.test(s)){const x=Math.round(+s*86400);return (x>=3600&&x%60===0?x/60:x)*1000}
  if(/^\d{5,}$/.test(s))return +s;
  return parseTime(s);
}
// data: 2024-05-31 21:30, 31/05/2024 21:30 ou o número de dia do Excel. Só o dia, sem hora: meio-dia
function when(s){
  s=String(s??'').trim();if(!s)return 0;let d;
  if(/^\d{5}(\.\d+)?$/.test(s)){const x=new Date(Math.round((+s-25569)*864e5));d=new Date(x.getUTCFullYear(),x.getUTCMonth(),x.getUTCDate(),+s%1?x.getUTCHours():12,x.getUTCMinutes(),x.getUTCSeconds())}
  else{
    if(/T.*(Z|[+-]\d{2}:?\d{2})$/.test(s))d=new Date(s);
    else{const a=/^(\d{4})-(\d{1,2})-(\d{1,2})/.exec(s),b=/^(\d{1,2})[/.-](\d{1,2})[/.-](\d{4})/.exec(s),h=/[ T](\d{1,2}):(\d{2})(?::(\d{2}))?/.exec(s);if(!a&&!b)return 0;
      const [y,mo,da]=a?[+a[1],+a[2],+a[3]]:[+b[3],+b[2],+b[1]];d=new Date(y,mo-1,da,h?+h[1]:12,h?+h[2]:0,h?+(h[3]||0):0);if(d.getMonth()!==mo-1||d.getDate()!==da)return 0}}
  const t=d.getTime();return t>1e11&&t<=Date.now()+6e4?t:0;
}

// país pelo nome (português ou inglês) ou pela sigla de 2 letras → centro dele no globo
let PAIS=null;
function country(s){
  if(!s)return null;if(/^[a-z]{2}$/i.test(s))return CC[s.toUpperCase()]||null;
  if(!PAIS){PAIS=new Map([['eua','US'],['usa','US'],['inglaterra','GB'],['england','GB'],['escocia','GB'],['holanda','NL'],['coreia','KR'],['korea','KR']].map(([n,c])=>[n,CC[c]]));
    for(const l of ['pt-BR','en'])try{const d=new Intl.DisplayNames([l],{type:'region'});for(const c in CC)PAIS.set(lzName(d.of(c)),CC[c])}catch(e){}}
  return PAIS.get(lzName(s))||null;
}
const many=s=>[...new Set(s.split(/\s*[;|]\s*/).filter(Boolean))];

// linhas da tabela → músicas
function songs(rows,m){
  const out=[],seen=new Set();let bad=0,rep=0,noDate=0,cut=0,noPais=0;
  const g=(r,k)=>k in m?String(r[m[k]]??'').replace(/\s+/g,' ').trim():'';
  for(const r of rows){
    if(!r.some(x=>String(x??'').trim()))continue;
    let tr=g(r,'tr');const main=g(r,'ar');if(!tr||!main){bad++;continue}
    // "Oficial" não é versão; o resto vai para o nome, como nos catálogos: "(Demo)" e "(Remix)" aparecem como versões da mesma música, "(V2)" como outra música
    const v=g(r,'vs');if(v&&!/^oficial\b/i.test(v)&&!lzName(tr).includes(lzName(v)))tr+=` (${v.replace(/\s*[([]\s*/g,', ').replace(/[)\]]/g,'').replace(/^, /,'')})`;
    const has=new Set([lzName(main)]),ft=[g(r,'f1'),...g(r,'f2').split(/\s*[;|]\s*/)].filter(x=>{const k=lzName(x);return k&&!has.has(k)&&has.add(k)});
    const ar=main+(ft.length?' feat. '+ft.join(', '):''),al=g(r,'al'),raw='qd' in m?String(r[m.qd]??'').trim():'',t=when(raw);if(raw&&!t)noDate++;
    const id=norm(ar)+'|'+norm(tr)+'|'+norm(al)+'|'+t;if(seen.has(id)){rep++;continue}seen.add(id);
    const cv=g(r,'cv'),q=Math.floor(Number(g(r,'pl').replace(/[.\s](?=\d{3}\b)/g,'').replace(',','.'))),c=q>1?Math.min(q,MAXP):1;if(q>MAXP)cut++;
    out.push({tr,main,ft,ar,al,aa:g(r,'aa')||(al?main:''),ms:Math.min(duration(r,m),864e5)||0,cv:okImg(cv)?cv:'',ge:g(r,'ge'),t,c,fx:Math.floor(+g(r,'fx'))||0,ft_:okImg(g(r,'ft'))?g(r,'ft'):'',es:many(g(r,'es')).slice(0,15),pa:country(g(r,'pa')),li:many(g(r,'li')).map(x=>x.slice(0,80))});if(g(r,'pa')&&!country(g(r,'pa')))noPais++;
  }
  return {out,bad,rep,noDate,cut,noPais};
}

/* ---------- gravar ---------- */
// play de tabela: tb|artista|música|álbum → [nº da linha, artista, música, álbum, duração, 'x', artista do álbum, nome da tabela]
// os plays a mais da mesma música (coluna Plays) têm a mesma chave com |@@2, |@@3… no fim
const PRE='tb|',MORE=/\|@@\d+$/;
const bareT=t=>lzName(String(t).replace(/\s*[([]\s*(feat|ft|featuring|with|com|part)\b\.?\s[^)\]]*[)\]]/gi,''));
// músicas que já têm play por outro caminho: artista principal + nome → {s: os nomes de todos os artistas delas, k: chave da primeira}
function known(){
  const ix=new Map(),seen=new Set();
  for(const key in S.plays){if(key.startsWith(PRE)||key.startsWith('lb|'))continue;const [,ar,tr]=S.plays[key],u=ar+'\u0001'+tr;if(seen.has(u))continue;seen.add(u);
    const k=mainArtist(ar)+'|'+bareT(tr);const o=ix.get(k);if(o)o.s+=' '+lzName(ar)+lzName(tr);else ix.set(k,{s:lzName(ar)+lzName(tr),k:norm(songKey([0,ar,tr]))})}
  return ix;
}
function put(list,name){
  const old={};for(const st of ['deleted','covers','cvx','genre','alt','agen','geo','lists'])old[st]={...S[st]};
  try{return allOrNothing(()=>{
    const ix=known(),lists=new Map(),n={add:0,upd:0,had:0,plays:0},was=new Map();let i=0;
    for(const k in S.plays)if(k.startsWith(PRE)&&MORE.test(k)){const b=k.replace(MORE,'');was.set(b,Math.max(was.get(b)||1,+k.slice(b.length+3)))}
    for(const x of list){i++;delPlay('lb|'+songId(x.ar,x.tr)); // o play automático da biblioteca dá lugar ao da tabela
      // do artista principal: foto (a escolhida à mão nunca muda), estilos e país
      if(x.ft_||x.es.length||x.pa){const l=splitArtists(x.main),k=l.length===1?l[0].k:norm(x.main);
        if(x.ft_&&!S.cfg['cm|@'+k]){S.covers['@'+k]=x.ft_;S.cvx['@'+k]=1}
        if(x.es.length)S.agen[k]=x.es;if(x.pa)S.geo[k]=[...x.pa,2]}
      if(x.fx>0&&x.al)S.alt[norm(x.aa+'|'+x.al)]=x.fx;
      let sk=norm(songKey([0,x.ar,x.tr]));const toList=()=>{for(const l of x.li){if(!lists.has(l))lists.set(l,new Map());lists.get(l).set(sk,baseTitle(x.tr))}};
      // com data: os plays a mais ficam de segundo em segundo, no mesmo dia
      if(x.t){let c=0;for(let j=0;j<x.c;j++){const t=x.t+j*1000,k=`m|${t}|${norm(x.ar)}|${norm(x.tr)}`;if(!S.plays[k]){delete S.deleted[k];putPlay(k,[t,x.ar,x.tr,x.al,x.ms,'m',x.aa]);c++}}if(c)n.add++;n.plays+=c}
      else{
        const key=`${PRE}${norm(x.ar)}|${norm(x.tr)}|${norm(x.al)}`,h=ix.get(mainArtist(x.ar)+'|'+bareT(x.tr)),p=[i,x.ar,x.tr,x.al,x.ms,'x',x.aa,name];
        const kj=j=>j>1?key+'|@@'+j:key;
        if(S.plays[key]){ // a mesma tabela de novo: atualiza, e o número de plays passa a ser o de agora (não soma)
          n.upd++;const top=was.get(key)||1;
          for(let j=1;j<=Math.max(top,x.c);j++){const k=kj(j);
            if(j>x.c)delPlay(k);else if(S.plays[k])editPlay(k,o=>{o.splice(1,7,...p.slice(1))});else{delete S.deleted[k];putPlay(k,[...p])}}}
        else if(h&&x.ft.every(a=>h.s.includes(lzName(a)))){n.had++;sk=h.k;toList();continue} // já tem play no diário, com os mesmos artistas: não conta de novo
        else{n.add++;n.plays+=x.c;for(let j=1;j<=x.c;j++){delete S.deleted[kj(j)];putPlay(kj(j),[...p])}} // está na tabela que você escolheu agora: volta, mesmo que já tenha sido excluída
      }
      toList();
      // capa: a do álbum só se ele ainda não tem; a da música, a da tabela. A escolhida à mão nunca muda
      if(x.cv){const k=norm(x.al?x.aa+'|'+x.al:songKey([0,x.ar,x.tr]));
        if(!S.cfg['cm|'+k]&&(!x.al||!okImg(S.covers[k]))){S.covers[k]=x.cv;S.cvx[k]=1}}
      if(x.ge){const k=norm(x.al?x.aa+'|'+x.al:songKey([0,x.ar,x.tr]));S.genre[k]||=x.ge}
    }
    // listas: usa a que já tem esse nome, ou cria; a música que já está nela não repete
    for(const [name,m] of lists){const id=Object.keys(S.lists).find(k=>norm(S.lists[k].name)===norm(name))||'l'+Date.now().toString(36)+Math.random().toString(36).slice(2,6),
      L=S.lists[id]||{name,desc:'',banner:'',items:[]},has=new Set(L.items.filter(y=>y.kind==='song').map(y=>y.k));
      S.lists[id]={...L,items:[...L.items,...[...m].filter(([k])=>!has.has(k)).map(([k,t])=>({kind:'song',k,n:t}))],t:Date.now()}}
    state.geoRev++;rebuild();return n;
  })}catch(e){Object.assign(S,old);rebuild();throw e}
}

/* ---------- playlists do Spotify exportadas no Exportify ---------- */
// Só entra a música que ainda não tem play nenhum: 1 play sem data, na chave lb|artista|música (a mesma do play automático da biblioteca, com o nome
// da playlist em [7]). Por isso não repete entre playlists, nem ao mandar de novo, e sai sozinha se um histórico importado depois trouxer o play de verdade
const isPlaylist=h=>{const l=h.map(x=>lzName(x));return l.includes('trackname')&&l.includes('artistnames')&&l.some(x=>['trackuri','spotifyuri','spotifyid','trackid'].includes(x))};
function playlist(rows,name){
  const h=rows[0].map(x=>lzName(x)),at=(...n)=>n.map(x=>h.indexOf(x)).find(i=>i>=0)??-1,c={tr:at('trackname'),ar:at('artistnames'),al:at('albumname'),ms:at('trackdurationms','durationms'),cv:at('albumimageurl')},out=[];let bad=0;
  const g=(r,i)=>i<0?'':String(r[i]??'').replace(/\s+/g,' ').trim();
  for(const r of rows.slice(1)){if(!r.some(x=>String(x??'').trim()))continue;
    const tr=g(r,c.tr),as=many(g(r,c.ar));if(!tr||!as.length){bad++;continue}
    const cv=g(r,c.cv);out.push({tr,as,ar:as[0]+(as.length>1?' feat. '+as.slice(1).join(', '):''),al:g(r,c.al),ms:Math.min(+g(r,c.ms)||0,864e5),cv:okImg(cv)?cv:'',name})}
  return {out,bad};
}
// a mesma música: mesmo nome (sem "Remastered", "Ao vivo", "feat."…, como no resto do app) e algum artista em comum.
// O histórico do Spotify só traz o artista do álbum, e a playlist traz todos os da faixa: por isso basta um
const bare=t=>lzName(baseTitle(t))||norm(t);
const ids=(as,ar,tr)=>{const t=bare(tr);return new Set([...as.map(a=>lzName(a)||norm(a)),lzName(mainArtist(ar))||mainArtist(ar)].map(a=>a+'|'+t))};
function fresh(list){
  const have=new Set(),seen=new Set();
  for(const k in S.plays){const p=S.plays[k],u=p[1]+'\u0001'+p[2]+'\u0001'+(p[6]||'');if(seen.has(u))continue;seen.add(u);
    for(const n of p[6]?[p[1],p[6]]:[p[1]])for(const i of ids([n,...splitRaw(n).map(a=>a.n)],n,p[2]))have.add(i)}
  const add=[];let rep=0;const now=new Set();
  for(const x of list){const l=[...ids(x.as,x.ar,x.tr)];if(l.some(i=>now.has(i))){rep++;continue}if(l.some(i=>have.has(i))||S.plays['lb|'+songId(x.ar,x.tr)]){for(const i of l)now.add(i);continue}
    for(const i of l)now.add(i);add.push(x)}
  return {add,rep};
}
async function importPlaylists(l){
  const list=l.flatMap(x=>x.out),bad=l.reduce((a,x)=>a+x.bad,0),{add,rep}=fresh(list);msg('');
  if(!list.length)throw new Error('a playlist não tem nenhuma música');
  const had=list.length-rep-add.length,of=`${some(list.length,'música','músicas')} em ${some(l.filter(x=>x.out.length).length,'playlist','playlists')}`,
    obs=`${had?` ${some(had,'já tem play no diário e não muda','já têm play no diário e não mudam')}.`:''}${rep?` ${some(rep,'aparece repetida e conta','aparecem repetidas e contam')} uma vez só.`:''}${bad?` ${some(bad,'linha sem música ou artista fica','linhas sem música ou artista ficam')} de fora.`:''}`;
  if(!add.length)return msg(`Nada novo: ${of}, e todas já têm play.`);
  if(!await ask(`Adicionar ${some(add.length,'música nova','músicas novas')}?`,`São ${of}.${obs} ${add.length===1?'A nova conta 1 play, sem data.':'Cada música nova conta 1 play, sem data.'}`,{ok:'Adicionar'}))return;
  await safetyCopy('antes de importar playlists');
  const old={};for(const st of ['deleted','covers','cvx'])old[st]={...S[st]};let n=0;
  try{allOrNothing(()=>{ // confere de novo: a sincronização pode ter trazido plays enquanto a pergunta estava aberta
    for(const x of fresh(list).add){const k='lb|'+songId(x.ar,x.tr);delete S.deleted[k];putPlay(k,[++n,x.ar,x.tr,x.al,x.ms,'x',x.al?x.as[0]:'',x.name]);
      if(x.cv&&x.al){const c=norm(x.as[0]+'|'+x.al);if(!S.cfg['cm|'+c]&&!okImg(S.covers[c])){S.covers[c]=x.cv;S.cvx[c]=1}}}
    rebuild()})}catch(e){Object.assign(S,old);rebuild();throw e}
  const ok=await save('plays','deleted','covers','cvx');render();
  told(ok,`${some(n,'música nova adicionada, com 1 play','músicas novas adicionadas, com 1 play cada')}.${had?` ${some(had,'já tinha play e não mudou','já tinham play e não mudaram')}.`:''}`);
}

const some=(n,a,b)=>`${num(n)} ${n===1?a:b}`;
export async function importTables(files){
  const ps=[];
  for(const f of files)try{
    if(/\.xls$/i.test(f.name))throw new Error('esse é o formato antigo do Excel. Abra a planilha e salve como .xlsx ou .csv');
    msg('Lendo a tabela…');
    let sheets;
    if(/\.xlsx$/i.test(f.name))sheets=await xlsx(f);
    else{const t=(await text(f)).replace(/^\uFEFF/,'').replace(/^sep=.\r?\n/i,'');sheets=[csv(t,sepOf(t),true)]}
    const pl=sheets.find(x=>x[0]&&isPlaylist(x[0]));if(pl){ps.push(playlist(pl,f.name.replace(/\.\w+$/,'').slice(0,80)));continue} // todas juntas, no fim, numa pergunta só
    const h=sheets.map(heading).find(Boolean);
    if(!h)throw new Error('não achei as colunas. A primeira linha precisa ter pelo menos Música e Artista');
    if(h.body.length>MAXR)throw new Error(`a tabela tem mais de ${num(MAXR)} linhas. Divida em arquivos menores`);
    const {out,bad,rep,noDate,cut,noPais}=songs(h.body,h.m);msg('');
    if(!out.length)throw new Error('a tabela não tem nenhuma música com nome e artista');
    const total=out.reduce((a,x)=>a+x.c,0);if(total>MAXT)throw new Error(`a tabela soma mais de ${num(MAXT)} plays. Confira a coluna Plays`);
    const plays=out.filter(x=>x.t).length,free=out.length-plays,cols=Object.keys(NAMES).filter(k=>k in h.m||k==='du'&&('sg' in h.m||'ms' in h.m)).map(k=>NAMES[k]),name=f.name.replace(/\.\w+$/,'').slice(0,80);
    const obs=[bad&&`${some(bad,'linha sem música ou artista fica','linhas sem música ou artista ficam')} de fora`,rep&&`${some(rep,'linha repetida conta','linhas repetidas contam')} uma vez só`,noDate&&`${some(noDate,'data não foi entendida: esse play fica','datas não foram entendidas: esses plays ficam')} sem data`,noPais&&`${some(noPais,'país não foi reconhecido','países não foram reconhecidos')}`,cut&&`o máximo é ${num(MAXP)} plays por linha`].filter(Boolean);
    if(!await ask(`Importar ${some(out.length,'música','músicas')}?`,`${total>out.length?`São ${num(total)} plays no total.`:'Cada uma conta 1 play.'} ${plays?`${some(plays,'fica','ficam')} na data da tabela${free?`, e ${some(free,'fica','ficam')} sem data`:''}. `:'Como a tabela não diz quando você ouviu, os plays ficam sem data. '}Colunas usadas: ${cols.join(', ')}.${obs.length?' '+obs.join('; ')+'.':''}`,{ok:'Importar'}))continue;
    await safetyCopy('antes de importar uma tabela');
    const n=put(out,name),ok=await save('plays','deleted','covers','cvx','genre','alt','agen','geo','lists');render();
    const said=[n.add&&(n.plays>n.add?`${some(n.add,'música adicionada','músicas adicionadas')}, com ${num(n.plays)} plays`:some(n.add,'música adicionada, com 1 play','músicas adicionadas, com 1 play cada')),n.upd&&some(n.upd,'atualizada','atualizadas'),n.had&&some(n.had,'já tinha play no diário','já tinham play no diário')].filter(Boolean).join(' · ');
    told(ok,said?said+'.':'Nada novo na tabela.');
  }catch(e){console.error(e);msg('Erro na tabela: '+e.message+'.')}
  if(ps.length)try{await importPlaylists(ps)}catch(e){console.error(e);msg('Erro na playlist: '+e.message+'.')}
}

/* ---------- tela (dentro de Adicionar música) ---------- */
const ofTable=k=>k.startsWith(PRE)||k.startsWith('lb|')&&!!S.plays[k][7];
function tables(){const m=new Map();for(const k in S.plays)if(ofTable(k)&&!MORE.test(k)){const n=S.plays[k][7]||'Tabela';m.set(n,(m.get(n)||0)+1)}return [...m]}
export const tableHTML=()=>`<div class="ol">Por tabela</div><div class="card tbx">
  <p class="mu" style="margin-top:0">Traga uma lista de músicas de uma vez, inclusive as que não foram lançadas. Cada uma conta 1 play, ou quantos você puser em Plays. Só <b>Música</b> e <b>Artista</b> são obrigatórias.</p>
  <button type="button" class="tbm" data-modelo>Baixar tabela padrão</button>
  <p class="mu">Um Excel com todas as colunas que o app usa e uma aba que explica cada uma. Preencha o que souber e deixe o resto vazio.</p>
  <p class="mu">Playlist do Spotify exportada no Exportify também serve, várias de uma vez. Só entram as músicas que você ainda não tem.</p>
  <label class="drop"><span>Escolher tabela</span><span class="mu">Excel (.xlsx), CSV ou TSV</span><input type="file" id="tabela" class="vh" multiple accept=".xlsx,.xls,.csv,.tsv"></label>
  ${tables().map(([n,c])=>`<div class="row"><span class="st">${esc(n)}<div class="mu">${some(c,'música','músicas')}</div></span><button type="button" data-tirar="${esc(n)}">Tirar</button></div>`).join('')}</div>`;

export function initTable(){
  document.addEventListener('change',async e=>{const t=e.target;if(t.id!=='tabela')return;const l=[...t.files];t.value='';if(l.length)await importTables(l)});
  document.addEventListener('click',async e=>{
    if(e.target.closest('[data-modelo]'))return saveFile('tabela-htcs.xlsx',modelo());
    const b=e.target.closest('[data-tirar]');if(!b)return;
    const n=b.dataset.tirar,l=Object.keys(S.plays).filter(k=>ofTable(k)&&(S.plays[k][7]||'Tabela')===n),c=l.filter(k=>!MORE.test(k)).length;
    if(!await ask(`Tirar “${n}”?`,`${some(c,'música sai','músicas saem')} do diário, com ${some(l.length,'play que veio','plays que vieram')} da tabela. Os plays que você registrou de outro jeito continuam.`,{ok:'Tirar'}))return;
    await safetyCopy('antes de tirar uma tabela');for(const k of l)delPlay(k);
    rebuild();const ok=await save('plays');if(state.sub1==='add'&&$('#tabela'))render();told(ok,`Tabela tirada: ${n}.`);
  });
}
