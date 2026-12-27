// Importação dos históricos (Spotify, Apple Music, SoundCloud) e leitura de ZIP/CSV
import {safetyCopy} from './copies.js';
import {jsonp} from './catalog.js';
import {queueCover} from './covers.js';
import {JO} from './data/library-seal.js';
import {autoDurations} from './durations.js';
import {ALL, CVID, LIB, addPlay, albKey, artKey, baseTitle, group, mainArtist, rebuild, skn, songKey} from './library.js';
import {render} from './screens.js';
import {allOrNothing, delPlay, editPlay} from './plays.js';
import {S, state} from './state.js';
import {save, softRender, told} from './sync.js';
import {$, canZip, lzName, msg, norm, num, okImg, sleep} from './utils.js';

/* ---------- leitura de ZIP (sem bibliotecas) ---------- */
async function unzip(blob){
  const tail=new DataView(await blob.slice(Math.max(0,blob.size-70000)).arrayBuffer());
  let e=tail.byteLength-22;while(e>=0&&tail.getUint32(e,true)!==0x06054b50)e--;
  if(e<0)throw new Error('ZIP inválido');
  let n=tail.getUint16(e+10,true),size=tail.getUint32(e+12,true),off=tail.getUint32(e+16,true);
  const big=x=>{if(x>BigInt(Number.MAX_SAFE_INTEGER))throw new Error('ZIP grande demais');return Number(x)};
  // ZIP64 (arquivos grandes, ou zips feitos por alguns servidores, como o do SoundCloud): os números de verdade ficam num registro à parte
  if(n===0xffff||size===0xffffffff||off===0xffffffff){
    if(e<20||tail.getUint32(e-20,true)!==0x07064b50)throw new Error('ZIP inválido');
    const z=big(tail.getBigUint64(e-12,true)),r=new DataView(await blob.slice(z,z+56).arrayBuffer());
    if(r.getUint32(0,true)!==0x06064b50)throw new Error('ZIP inválido');
    n=big(r.getBigUint64(32,true));size=big(r.getBigUint64(40,true));off=big(r.getBigUint64(48,true));
  }
  const cd=await blob.slice(off,off+size).arrayBuffer(),v=new DataView(cd),out=[];
  for(let i=0,p=0;i<n;i++){
    const method=v.getUint16(p+10,true),nl=v.getUint16(p+28,true),xl=v.getUint16(p+30,true),cl=v.getUint16(p+32,true);
    let csize=v.getUint32(p+20,true),usize=v.getUint32(p+24,true),lo=v.getUint32(p+42,true);
    // campo extra ZIP64 (id 1): traz, nesta ordem, só os valores que vieram como 0xffffffff
    if(csize===0xffffffff||usize===0xffffffff||lo===0xffffffff)
      for(let x=p+46+nl,end=x+xl;x+4<=end;){const id=v.getUint16(x,true),len=v.getUint16(x+2,true);
        if(id===1){let q=x+4;
          if(usize===0xffffffff){usize=big(v.getBigUint64(q,true));q+=8}
          if(csize===0xffffffff){csize=big(v.getBigUint64(q,true));q+=8}
          if(lo===0xffffffff){lo=big(v.getBigUint64(q,true));q+=8}
          break}
        x+=4+len}
    const name=new TextDecoder().decode(new Uint8Array(cd,p+46,nl));p+=46+nl+xl+cl;
    out.push({name,read:async()=>{
      const h=new DataView(await blob.slice(lo,lo+30).arrayBuffer());
      const start=lo+30+h.getUint16(26,true)+h.getUint16(28,true);
      const data=blob.slice(start,start+csize);
      if(method===0)return data;
      if(typeof DecompressionStream==='undefined')throw new Error('este navegador não abre ZIP. Atualize o iPhone/iPad/Mac (iOS 16.4 ou mais novo) ou extraia o ZIP no app Arquivos e escolha os arquivos de dentro');
      return new Response(data.stream().pipeThrough(new DecompressionStream('deflate-raw'))).blob();
    }});
  }
  return out;
}

const WANTED=/((?:^|\/)tracks\.csv|(?:^|\/)user\.csv|play-history\.csv|Streaming_?History.*\.json|endsong.*\.json|Play History Daily Tracks\.csv|Play Activity\.csv|Track Play History\.csv|Recently Played Tracks\.csv|Container Details\.csv|Library Tracks\.json(\.zip)?|ja-ouvi\.json|CarPlay and Android Auto History\.csv|\.zip)$/i;

async function collect(name,blob,out){
  if(/\.zip$/i.test(name)){
    for(const f of await unzip(blob)) if(WANTED.test(f.name)&&!f.name.startsWith('__MACOSX')) await collect(f.name,await f.read(),out);
  }else out.push({name:name.split('/').pop(),blob});
}

/* ---------- parsers ---------- */
function csv(text){
  const rows=[];let row=[],f='',q=false;
  for(let i=0;i<text.length;i++){const c=text[i];
    if(q){if(c==='"'){if(text[i+1]==='"'){f+='"';i++}else q=false}else f+=c}
    else if(c==='"')q=true;
    else if(c===','){row.push(f);f=''}
    else if(c==='\n'){row.push(f);rows.push(row);row=[];f=''}
    else if(c!=='\r')f+=c}
  if(f||row.length){row.push(f);rows.push(row)}
  const head=(rows.shift()||[]).map(h=>h.replace(/^﻿/,'').trim());
  return rows.map(r=>Object.fromEntries(head.map((h,i)=>[h,r[i]||''])));
}

// A mesma música mais de uma vez no mesmo minuto: o 1º play fica com a chave de sempre (s|minuto|artista|música)
// e cada outro ganha no fim o seu segundo exato (|@@37). Quem é quem sai da data guardada no play, não da ordem dos arquivos
const REP=/^(s\|.*)\|@@([\d.]+)$/s;

function parseSpotify(list){ // list: os registros de todos os arquivos juntos
  const reps=new Map(),mins=new Map(); // reps: chave de sempre → segundos que já têm chave própria (no diário ou apagados)
  for(const o of [S.plays,S.deleted])for(const k in o){const m=REP.exec(k);if(m){if(!reps.has(m[1]))reps.set(m[1],new Set());reps.get(m[1]).add(m[2])}}
  for(const x of list){
    const ext='ts' in x;
    const tr=ext?x.master_metadata_track_name:x.trackName, ar=ext?x.master_metadata_album_artist_name:x.artistName;
    const ms=ext?x.ms_played:x.msPlayed;
    // conta tudo que tocou, mesmo menos de 30 s (só não entra o que nem chegou a tocar)
    if(!(ms>0))continue;
    const t=Date.parse(ext?x.ts:x.endTime.replace(' ','T')+'Z');
    if(!t||!tr||!ar)continue;
    const key=`s|${Math.floor(t/60000)}|${norm(ar)}|${norm(tr)}`;
    let g=mins.get(key);if(!g)mins.set(key,g={ext:new Map(),basic:null});
    const p=[t,ar,tr,ext?x.master_metadata_album_album_name:'',ms];
    // mesmo horário exato em dois arquivos é o mesmo play; o histórico básico só tem o minuto, então vale 1 por minuto
    if(!ext)g.basic||=p;else if(!g.ext.has(t))g.ext.set(t,p);else if(!g.ext.get(t)[3])g.ext.get(t)[3]=p[3];
  }
  let n=0;
  for(const [key,g] of mins){
    // apagado: não dá para saber qual dos plays do minuto era (antes todos viravam um só), então nenhum volta
    if(S.deleted[key])continue;
    const known=reps.get(key),l=[...g.ext.values()].sort((a,b)=>a[0]-b[0]),sec=p=>String(p[0]%60000/1000);
    if(!l.length){if(!known||S.plays[key])n+=addPlay(key,...g.basic,'s');continue}
    const old=S.plays[key],free=p=>!known?.has(sec(p));
    // de quem é a chave de sempre: do play com a data guardada; se ela só tem o minuto (histórico básico) ou se a chave é nova, do 1º
    let first=old&&l.find(p=>p[0]===old[0]);
    if(!first&&(!old||old[0]%60000===0))first=l.find(free);
    for(const p of l)n+=addPlay(p===first?key:`${key}|@@${sec(p)}`,...p,'s');
  }
  return n;
}

function parseApple(files){
  const find=re=>files.filter(f=>re.test(f.name));
  const albums={},artists={},songAlb={};
  for(const f of find(/Library Tracks\.json$/i)) for(const x of JSON.parse(f.text)){
    const k=norm(x.Title);if(x.Album)albums[norm(x.Artist)+'|'+k]=x.Album;if(x.Artist)artists[k]=x.Artist}
  const activity=[];
  for(const f of find(/Play Activity\.csv$/i)) for(const r of csv(f.text)){
    const song=r['Song Name']||r['Content Name'];if(!song)continue;
    const al=r['Album Name']||r['Container Album Name'];
    if(al)(songAlb[norm(song)]||=new Set()).add(al);
    activity.push(r);
  }
  // pelo nome da música só quando ela aparece em um único álbum (senão "Intro" ia parar no álbum de outro artista)
  for(const [k,set] of Object.entries(songAlb))if(set.size===1)albums['|'+k]=[...set][0];
  const album=(ar,tr)=>albums[norm(ar)+'|'+norm(tr)]||albums['|'+norm(tr)]||'';
  // biblioteca: cada faixa salva vira um item (sem play), para aparecer nas abas mesmo sem ter sido ouvida
  const lib={};let libN=0;
  for(const f of find(/Library Tracks\.json$/i)) for(const x of JSON.parse(f.text)){
    if(!x.Title||!x.Artist)continue;
    const key='l'+(x['Track Identifier']||norm(x.Artist+'|'+x.Title+'|'+(x.Album||'')));
    if(S.deleted[key])continue;
    lib[key]=[x.Artist,x.Title,x.Album||'',x['Album Artist']||'',+x['Track Duration']||0,x.Genre||''];libN++;
    const cid=x['Audio Matched Track Identifier']||x['Purchased Track Identifier'];
    if(cid)S.tid[norm(x.Artist+'|'+x.Title)]=String(cid);
  }
  if(libN){for(const k in S.lib)if(!(k in lib))delete S.lib[k];Object.assign(S.lib,lib);state.libCount=libN}
  // o Play Activity não traz o nome do artista: descobre pelo nome da música ou do álbum nos outros arquivos
  const byAlbum={};
  // nome do álbum sem "(10th Anniversary Edition)", "[Deluxe Version]", "(Remastered)" etc.: uma edição nova que não está na biblioteca acha o artista pela versão original
  const baseAlb=a=>norm(a).replace(/\s*[([][^)\]]*(anniversary|deluxe|edition|remaster|expanded|version|bonus)[^)\]]*[)\]]/g,'').replace(/\s+-\s+(single|ep)$/,'').trim();
  for(const f of find(/Library Tracks\.json$/i)) for(const x of JSON.parse(f.text))
    if(x.Album&&(x['Album Artist']||x.Artist)){byAlbum[norm(x.Album)]||=x['Album Artist']||x.Artist;byAlbum['~'+baseAlb(x.Album)]||=x['Album Artist']||x.Artist}
  const learn=desc=>{const i=String(desc||'').indexOf(' - ');if(i>0){const k=norm(desc.slice(i+3));if(!artists[k])artists[k]=desc.slice(0,i)}};
  for(const f of find(/Track Play History\.csv$/i)) for(const r of csv(f.text))learn(r['Track Name']);
  // músicas e álbuns tocados sem estar na biblioteca: esses dois arquivos trazem "Artista - Música" e "Artista - Álbum"
  const albLearn=(type,desc)=>{if(!/^album$/i.test(type||''))return;const i=String(desc||'').indexOf(' - ');if(i<=0)return;
    const ar=desc.slice(0,i),al=desc.slice(i+3);byAlbum[norm(al)]||=ar;byAlbum['~'+baseAlb(al)]||=ar};
  for(const f of find(/Recently Played Tracks\.csv$/i)) for(const r of csv(f.text)){learn(r['Track Description']);albLearn(r['Container Type'],r['Container Description'])}
  for(const f of find(/Container Details\.csv$/i)) for(const r of csv(f.text))albLearn(r['Container Type'],r['Container Description']);
  const daily=find(/Daily Tracks\.csv$/i);
  let n=0,from=Infinity,to=-Infinity;
  if(daily.length){
    const days={};
    for(const f of daily) for(const r of csv(f.text)){
      const d=r['Date Played'],desc=r['Track Description'],i=desc.indexOf(' - ');
      if(!/^\d{8}$/.test(d)||i<0)continue;
      learn(desc);
      if(/^\d+$/.test(r['Track Identifier']||''))S.tid[norm(desc.slice(0,i)+'|'+desc.slice(i+3))]=r['Track Identifier'];
      const ms=+r['Play Duration Milliseconds']||0;
      // plays e pulos contam (o Apple só chama de play o que passou de uns 30 s); sem nenhum dos dois, conta 1 se tocou algo
      const c=(+r['Play Count']||0)+(+r['Skip Count']||0)||(ms>0?1:0);if(!c)continue;
      const k=d+'|'+norm(desc);
      const o=days[k]||(days[k]={d,ar:desc.slice(0,i),tr:desc.slice(i+3),c:0,ms:0,h:parseInt(r['Hours'])});
      o.c+=c;o.ms+=ms;
    }
    for(const [k,o] of Object.entries(days)){
      // começo do dia mais antigo do arquivo diário: antes disso, completa com o Play Activity
      from=Math.min(from,new Date(+o.d.slice(0,4),+o.d.slice(4,6)-1,+o.d.slice(6)).getTime());
      // fim do dia mais recente do arquivo diário: depois disso também completa com o Play Activity
      to=Math.max(to,new Date(+o.d.slice(0,4),+o.d.slice(4,6)-1,+o.d.slice(6)+1).getTime());
      const t=new Date(+o.d.slice(0,4),+o.d.slice(4,6)-1,+o.d.slice(6),Number.isNaN(o.h)?12:o.h).getTime();
      const al=album(o.ar,o.tr);
      // o Apple registra pulos com 0 ms: conta o play com 1 ms (tempo quase zero), para não aparecer como "sem duração"
      const each=Math.max(1,Math.round(o.ms/o.c));
      for(let i=0;i<o.c;i++){const pk=`a|${k}|${i}`,old=S.plays[pk];if(old&&old[5]==='a'&&(old[3]!==al||!old[4]))editPlay(pk,p=>{p[3]=al;if(!p[4])p[4]=each});n+=addPlay(`a|${k}|${i}`,t+i*1000,o.ar,o.tr,al,each,'a')}
    }
  }
  // plays que vieram do Play Activity num import antigo e que agora o diário cobre: saem, para não contar duas vezes
  if(to>from)for(const [key,p] of Object.entries(S.plays))if(/^a\|\d{13}\|/.test(key)&&p[0]>=from&&p[0]<to){delPlay(key);S.deleted[key]=1}
  // sem arquivo diário: usa todo o Play Activity; com ele, só o período que o diário não cobre (antes do primeiro dia e depois do último)
  for(const r of activity){
    if(r['Event Type']&&r['Event Type']!=='PLAY_END')continue;
    const ms=+r['Play Duration Milliseconds']||0;if(!(ms>0))continue;
    const t=Date.parse(r['Event End Timestamp']||r['Event Start Timestamp']);
    if(!(t<from||t>=to))continue;
    const tr=r['Song Name']||r['Content Name'],al=r['Album Name']||r['Container Album Name']||'';
    const ar=r['Artist Name']||r['Container Artist Name']||artists[norm(tr)]||(al&&(byAlbum[norm(al)]||byAlbum['~'+baseAlb(al)]))||'Artista desconhecido';
    n+=addPlay(`a|${t}|${norm(tr)}`,t,ar,tr,al||album(ar,tr),ms,'a');
  }
  // sobra: a data da última vez que tocou, guardada à parte. Só entra se a música não tem nenhum play, e conta 1
  const id=(ar,tr)=>mainArtist(ar)+'|'+lzName(baseTitle(tr)),have=new Set(Object.values(S.plays).map(p=>id(p[1],p[2]))),ev=new Map(),lo=Date.UTC(2005,0,1),hi=Date.now();
  const names=new Map();for(const k in lib){const x=lib[k];names.set(norm(x[0]+' - '+x[1]),x)}
  const seen=(ar,tr,al,t,ms)=>{if(!ar||!lzName(baseTitle(tr))||!(t>lo&&t<hi))return;const k=id(ar,tr);if(have.has(k))return;const o=ev.get(k);if(!o||t>o[0])ev.set(k,[t,ar,tr,al,ms])};
  for(const f of find(/Library Tracks\.json$/i)) for(const x of JSON.parse(f.text))if(x.Artist&&x.Title&&+x['Track Play Count']>0)seen(x.Artist,x.Title,x.Album||'',Date.parse(x['Last Played Date']||''),+x['Track Duration']||0);
  for(const f of find(/Track Play History\.csv$/i)) for(const r of csv(f.text)){
    const d=String(r['Track Name']||''),l=names.get(norm(d)),i=d.indexOf(' - ');if(i<1)continue;
    const ar=l?l[0]:d.slice(0,i),tr=l?l[1]:d.slice(i+3);seen(ar,tr,l?l[2]:album(ar,tr),+r['Last Played Date'],l?l[4]:0)}
  for(const [k,[t,ar,tr,al,ms]] of ev)n+=addPlay(`a|h|${t}|${norm(tr)}`,t,ar,tr,al,ms,'a');
  return n;
}

// ---------- SoundCloud (pedido de dados pela LGPD: play-history.csv) ----------
// o arquivo só traz data e hora (UTC), título e link: o artista vem do oEmbed do SoundCloud (guardado em S.scm)
// e o tempo ouvido é o intervalo até a próxima música (no máximo 15 min). Toda faixa conta, mesmo as que tocaram menos de 30 s.
// às vezes o SoundCloud registra várias faixas no mesmo segundo; todas contam, mas sem tempo estimado (para não somar duas vezes)
let scNote='';

const scSlug=u=>decodeURIComponent(String(u).split('/')[3]||'');

async function scMeta(urls){ // só busca: quem guarda é parseSoundCloud
  const out={},todo=urls.filter(u=>!S.scm[u]);if(!todo.length)return out;
  let done=0,i=0;
  const one=async u=>{
    try{const j=await jsonp('https://soundcloud.com/oembed',{format:'js',url:u});
      const a=String(j?.author_name||'').trim();
      if(a)out[u]={a,c:okImg(j.thumbnail_url)?String(j.thumbnail_url).replace('-large.','-t500x500.'):''}}
    catch(e){} // faixa apagada ou privada: fica sem nome (usa o perfil do link)
    msg(`Buscando os artistas no SoundCloud… ${num(++done)} de ${num(todo.length)}`);
  };
  // 4 pedidos por vez, com uma pausa curta, para não incomodar o SoundCloud
  await Promise.all(Array.from({length:Math.min(4,todo.length)},async()=>{while(i<todo.length){await one(todo[i++]);await sleep(120)}}));
  return out;
}

function readSoundCloud(files){
  const rows=[],seen=new Set();
  for(const f of files)for(const r of csv(f.text)){
    const t=Date.parse(String(r.play_time||'').trim().replace(/\s*UTC$/,'Z').replace(' ','T'));
    const url=String(r.track_url||'').trim().split(/[?#]/)[0].replace(/\/+$/,'');
    const title=String(r.track_title||'').trim();
    if(!Number.isFinite(t)||!title||!/^https:\/\/(www\.)?soundcloud\.com\/[^/]+\/[^/]+$/.test(url))continue;
    const k=t+'|'+url;if(seen.has(k))continue;seen.add(k); // a mesma faixa duas vezes no mesmo segundo é uma só
    rows.push({t,url,title});
  }
  return rows;
}
function parseSoundCloud(rows,meta){
  if(!rows.length)return 0;
  Object.assign(S.scm,meta);
  // nome do perfil aprendido com as outras faixas dele (para as faixas que o oEmbed não achou)
  const bySlug={};for(const [u,m] of Object.entries(S.scm))if(m?.a)bySlug[scSlug(u).toLowerCase()]||=m.a;
  const artistOf=u=>S.scm[u]?.a||bySlug[scSlug(u).toLowerCase()]||scSlug(u);
  // "momentos": cada horário diferente; quantas faixas tem e quando começa o próximo
  const times=[...new Set(rows.map(x=>x.t))].sort((a,b)=>a-b),next=new Map(times.map((t,i)=>[t,times[i+1]]));
  const many=new Map();for(const x of rows)many.set(x.t,(many.get(x.t)||0)+1);
  let n=0;
  for(const x of rows){
    const nx=next.get(x.t),gap=nx?nx-x.t:Infinity;
    const ms=many.get(x.t)===1&&gap<=15*60000?gap:0;
    const ar=artistOf(x.url),key=`c|${x.t}|${norm(x.url)}`,old=S.plays[key];
    // importado antes, quando o nome ainda não tinha sido achado: atualiza
    if(old&&old[5]==='c'&&old[1]!==ar&&S.scm[x.url]?.a)editPlay(key,p=>{p[1]=ar});
    n+=addPlay(key,x.t,ar,x.title,'',ms,'c');
    const ck=norm(songKey([0,ar,x.title])),cv=S.scm[x.url]?.c;
    if(okImg(cv)&&!S.covers[ck])S.covers[ck]=cv;
  }
  scNote=` SoundCloud: ${num(rows.length)} plays no arquivo.`;
  return n;
}

// as suas próprias faixas (tracks.csv): você já ouviu todas, então cada uma vira 1 play na data em que foi publicada,
// com a duração completa, no nome do seu perfil (user.csv: só o nome é lido; e-mail, IP etc. ficam de fora)
function parseScOwn(trackFiles,userFiles){
  let me='',slug='';
  for(const f of userFiles){const u=csv(f.text)[0];if(u){me=String(u.username||'').trim();slug=String(u.permalink||'').trim()}}
  let n=0,total=0;
  for(const f of trackFiles)for(const r of csv(f.text)){
    const url=String(r.url||'').trim().split(/[?#]/)[0].replace(/\/+$/,''),title=String(r.title||'').trim();
    if(!title||!/^https:\/\/(www\.)?soundcloud\.com\/[^/]+\/[^/]+$/.test(url))continue;
    const t=Date.parse(String(r.published_at||r.created_at||'').trim().replace(' ','T').replace(/\s*([+-]\d{2})(\d{2})$/,'$1:$2').replace(/\s*UTC$/,'Z'));
    if(!Number.isFinite(t))continue;
    // nome do artista: o mesmo que o SoundCloud mostra (o do oEmbed, se já veio no histórico), senão o do user.csv
    const ar=S.scm[url]?.a||Object.entries(S.scm).find(([u,m])=>m?.a&&scSlug(u).toLowerCase()===scSlug(url).toLowerCase())?.[1].a||me||slug||scSlug(url);
    total++;n+=addPlay(`u|${norm(url)}`,t,ar,title,'',+r.duration||0,'c');
    const ck=norm(songKey([0,ar,title])),cv=String(r.image_url||'');
    if(okImg(cv)&&!S.covers[ck])S.covers[ck]=cv;
    // gênero que você escolheu no SoundCloud ("funk" e "Funk" contam juntos)
    const g=String(r.genre||'').trim();if(g&&!S.genre[ck])S.genre[ck]=g[0].toUpperCase()+g.slice(1).toLowerCase();
  }
  if(total)scNote+=` Suas faixas: ${num(total)} (1 play cada, na data em que você publicou).`;
  return n;
}

// play manual que a importação também trouxe (mesma música, mesmo dia): fica só o importado, para não contar duas vezes.
// é um para um: 2 manuais e 1 importado no mesmo dia → sai 1 manual e fica 1
function dedupManual(had){ // had: o que já estava antes desta importação (já foi conferido, não conta de novo)
  const day=t=>{const d=new Date(t);return d.getFullYear()*10000+(d.getMonth()+1)*100+d.getDate()};
  const imp=new Map(),man=new Map();
  for(const [key,p] of Object.entries(S.plays)){
    const k=skn(p)+'|'+day(p[0]);
    if(p[5]==='m'){if(!man.has(k))man.set(k,[]);man.get(k).push(key)}
    else if(!had.has(key))imp.set(k,(imp.get(k)||0)+1);
  }
  let n=0;
  for(const [k,keys] of man){const c=imp.get(k)||0;for(const key of keys.slice(0,c)){delPlay(key);n++}}
  return n;
}

export async function markLib(){
  if(S.cfg.jo1||!canZip||!window.crypto?.subtle||!ALL.length||!Object.keys(S.lib).length||$('#lock'))return;
  let L;
  try{
    const ks=Object.keys(S.plays).filter(k=>S.plays[k][5]==='s'&&!REP.test(k)).sort((a,b)=>{const x=[...a],y=[...b];for(let i=0;i<x.length&&i<y.length;i++)if(x[i]!==y[i])return x[i].codePointAt(0)-y[i].codePointAt(0);return x.length-y.length}).slice(0,40).join('\n');
    const b=Uint8Array.from(atob(JO),c=>c.charCodeAt(0)),key=await crypto.subtle.importKey('raw',await crypto.subtle.digest('SHA-256',new TextEncoder().encode(ks)),'AES-GCM',false,['decrypt']);
    const z=await crypto.subtle.decrypt({name:'AES-GCM',iv:b.slice(0,12)},key,b.slice(12));
    L=JSON.parse(await new Response(new Blob([z]).stream().pipeThrough(new DecompressionStream('gzip'))).text());
  }catch(e){return}
  const id=(ar,tr)=>mainArtist(ar)+'|'+lzName(baseTitle(tr)),have=new Set();let i=0,n=0;
  const rest1=async()=>{if(++i%1500===0)await sleep(0)}; // em pedaços, para não travar a tela
  for(const p of Object.values(S.plays)){have.add(id(p[1],p[2]));await rest1()}
  for(const [t,ar,tr,al,ms] of L){const k=id(ar,tr);if(!have.has(k)){have.add(k);n+=addPlay(`a|h|${t}|${norm(tr)}`,t,ar,tr,al,ms,'a')}}
  for(const x of Object.values(S.lib)){const [ar,tr,al,,ms]=x;await rest1();if(!ar||!tr)continue;const k=id(ar,tr);if(have.has(k))continue;have.add(k);n+=addPlay(`x|${norm(ar)}|${norm(tr)}`,1,ar,tr,al,ms,'x')}
  S.cfg.jo1=1;await save('plays','cfg');if(n)softRender();
}

// sem nenhum await: nem a sincronização nem um toque na tela acontecem no meio
function apply(files,sc,scRows,meta){
  const keep={};for(const st of ['lib','tid','deleted','scm','covers','genre','car'])keep[st]={...S[st]};
  const lc=state.libCount;
  try{return allOrNothing(()=>{
    const had=new Set(Object.keys(S.plays));const spot=[];let n=0,found=0;state.libCount=0;
    for(const f of files) if(/(Streaming_?History.*|endsong.*)\.json$/i.test(f.name)){found++;for(const x of JSON.parse(f.text))spot.push(x)}
    if(spot.length)n+=parseSpotify(spot);
    const apple=files.filter(f=>/(Daily Tracks\.csv|Play Activity\.csv|Track Play History\.csv|Recently Played Tracks\.csv|Container Details\.csv|Library Tracks\.json)$/i.test(f.name));
    if(apple.length){found+=apple.length;n+=parseApple(apple)}
    scNote='';if(sc.length){found+=sc.length;n+=parseSoundCloud(scRows,meta)}
    const own=files.filter(f=>/^tracks\.csv$/i.test(f.name));
    if(own.length){found+=own.length;n+=parseScOwn(own,files.filter(f=>/^user\.csv$/i.test(f.name)))}
    // música no carro (CarPlay e Bluetooth): um resumo por dia
    for(const f of files) if(/CarPlay and Android Auto History\.csv$/i.test(f.name)){found++;
      for(const x of csv(f.text)){const t=Date.parse(x['Event Date Time']);if(!t||!x['Event ID'])continue;
        S.car[x['Event ID']]={t,ms:+x['Play Duration']||0,n:+x['Play Count']||0,cp:/carplay/i.test(x['Action Context']||'')}}}
    for(const f of files) if(/^ja-ouvi\.json$/i.test(f.name)){found++; // [artista, música, álbum, duração]: 1 play sem data, só no que não tem nenhum
      const id=(ar,tr)=>mainArtist(ar)+'|'+lzName(baseTitle(tr)),have=new Set(Object.values(S.plays).map(p=>id(p[1],p[2])));let i=0;
      for(const [ar,tr,al,ms] of JSON.parse(f.text)){i++;if(!have.has(id(ar,tr)))n+=addPlay(`x|${norm(ar)}|${norm(tr)}`,i,ar,tr,al,ms,'x')}}
    if(!found){state.libCount=lc;return null}
    const dup=dedupManual(had);
    rebuild();
    // capas achadas por busca de nome (podem estar erradas) dão lugar à capa exata pelo código da música
    for(const k of CVID.keys())if(S.covers[k]&&/mzstatic\.com/.test(S.covers[k])&&!S.cvx[k])delete S.covers[k];
    return {n,dup};
  })}catch(e){Object.assign(S,keep);state.libCount=lc;rebuild();throw e}
}

export async function importFiles(list){
  try{
    msg('Lendo arquivos… (históricos grandes levam um tempinho)');
    await safetyCopy('antes de importar');
    const files=[];for(const f of list)await collect(f.name,f,files);
    // 1) lê e busca tudo o que demora, sem mexer no diário
    for(const f of files)if(/\.(csv|json)$/i.test(f.name))f.text=await f.blob.text();
    const sc=files.filter(f=>/play-history\.csv$/i.test(f.name)),scRows=readSoundCloud(sc),meta=await scMeta([...new Set(scRows.map(x=>x.url))]);
    // 2) põe no diário de uma vez só. Se algo falhar, tudo volta a ser como era
    const r=apply(files,sc,scRows,meta);
    if(!r)return msg('Não achei arquivos de histórico do Spotify, do Apple Music ou do SoundCloud aí.');
    const {n,dup}=r;
    const ok=await save('plays','lib','tid','covers','deleted','scm','genre','car');render();setTimeout(()=>autoDurations(),3000);
    // já busca todas as capas pelo código (150 por pedido), sem esperar aparecerem na tela; elas sincronizam com o celular
    for(const k of CVID.keys())if(!k.startsWith('@'))queueCover(k);
    told(ok,`${num(n)} ${n===1?'play novo importado':'plays novos importados'}.`+scNote+(dup?` ${num(dup)} ${dup>1?'plays manuais já estavam':'play manual já estava'} no histórico e ${dup>1?'foram trocados':'foi trocado'} pelo importado.`:'')+(state.libCount?` Biblioteca: ${num(state.libCount)} músicas, ${num(group(LIB,albKey).length)} álbuns, ${num(group(LIB,artKey).length)} artistas.`:''));
  }catch(e){console.error(e);msg('Erro na importação: '+e.message)}
}
