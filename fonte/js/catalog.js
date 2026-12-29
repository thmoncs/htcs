// Serviços externos: Apple, Deezer, SoundCloud, Spotify, Wikidata
import {SB_URL} from './config.js';
import {GEN_ID} from './library.js';
import {$, okImg, sleep} from './utils.js';

// busca no catálogo da Apple (JSONP, o formato que a documentação deles indica para páginas)
let calls=0;

// a Apple aceita uns 20 pedidos por minuto: no máximo 18 em 60 s, somando tudo.
// Pedido da pessoa ({now:true}) sai na hora; o de fundo sai um por vez, a cada 3,3 s, e deixa 4 vagas livres para ela
const IT_WIN=60000,IT_MAX=18,IT_BG=14;

let itSent=[],itFast=[],itSlow=[],itBusy=false,itBgLast=-Infinity,itTimer;

export function itunes(path,params,{now=false}={}){
  return new Promise((ok,fail)=>{
    (now?itFast:itSlow).push({path,params,ok,fail,at:performance.now()});
    itPump();
  });
}

function itPump(){
  clearTimeout(itTimer);
  for(;;){
    const t=performance.now(),bg=itBusy?null:itSlow[0];
    itSent=itSent.filter(x=>t-x<IT_WIN);
    const n=itSent.length,free=max=>n<max?0:itSent[n-max]+IT_WIN-t; // quanto falta para abrir vaga
    const late=bg&&t-Math.max(itBgLast,bg.at)>=IT_WIN; // fundo parado há 1 min: passa um na frente
    const fast=itFast.length&&!late;
    if(!fast&&!bg)return;
    const w=fast||late?free(IT_MAX):Math.max(free(IT_BG),n?itSent[n-1]+3300-t:0);
    if(w>0){itTimer=setTimeout(itPump,w);return}
    const r=(fast?itFast:itSlow).shift();
    itSent.push(t);
    if(!fast){itBusy=true;itBgLast=t}
    jsonp(`https://itunes.apple.com/${r.path}`,r.params).then(j=>r.ok(j.results||[])).catch(r.fail)
      .finally(()=>{if(!fast){itBusy=false;itPump()}});
  }
}

// capas exatas pelo código das músicas: até 150 num pedido só. Devolve {código: endereço} ou null se a Apple não respondeu
export async function lookupIds(ids){
  const out={};let left=[...new Set(ids.map(String))];
  for(const country of ['BR','US']){
    if(!left.length)break;
    let r;try{r=await itunes('lookup',{id:left.join(','),country})}catch(e){return Object.keys(out).length?out:null}
    for(const x of r){const u=String(x.artworkUrl100||'').replace('100x100','600x600');
      if(x.trackId&&x.primaryGenreName)GEN_ID[String(x.trackId)]=x.primaryGenreName;
      if(x.trackId&&/^https:\/\/[^'"()\s]+$/.test(u))out[String(x.trackId)]=u}
    left=left.filter(id=>!out[id]);
  }
  return out;
}

// foto do artista pelo Deezer: só aceita nome igual (ignorando acento e pontuação) e foto de verdade (não o desenho padrão)
let dzNext=0;

export async function deezer(path,params){
  for(let k=0;;k++){
    const now=Date.now();dzNext=Math.max(now,dzNext+125);if(dzNext>now)await sleep(dzNext-now);
    const j=await jsonp('https://api.deezer.com/'+path,{...params,output:'jsonp'});
    if(j?.error?.code===4&&k<5){dzNext=Date.now()+3000;continue} // pediu calma
    return j}
}

export function jsonp(url,params){
  return new Promise((ok,fail)=>{
    const cb='it'+Date.now()+'_'+(++calls),el=document.createElement('script');
    const end=()=>{clearTimeout(tm);el.remove();window[cb]=()=>{}};
    const bad=()=>{end();fail(new Error('A busca não respondeu. Tente de novo.'))};
    const tm=setTimeout(bad,10000);
    window[cb]=j=>{end();ok(j)};
    el.onerror=bad;
    el.src=url+'?'+new URLSearchParams({...params,callback:cb});
    document.head.append(el);
  });
}

// player do SoundCloud num iframe escondido: duração da faixa ou lista de faixas da playlist
// devolve {duration, tracks, missing}; tracks só vem para playlist (/sets/)
export function scLoad(link,onProgress){
  return new Promise(ok=>{
    let fr,finished=false;
    const empty={duration:0,tracks:null,missing:0};
    const done=v=>{if(finished)return;finished=true;clearTimeout(tm);fr?.remove();ok(v)};
    const tm=setTimeout(()=>done(empty),15000);
    const go=()=>{try{
      // o player precisa ser ligado ao widget logo ao nascer, senão o aviso de "pronto" se perde
      fr=document.createElement('iframe');
      fr.allow='autoplay';
      fr.style.cssText='position:absolute;width:2px;height:2px;border:0;opacity:0;pointer-events:none';
      fr.src='https://w.soundcloud.com/player/?auto_play=false&visual=false&url='+encodeURIComponent(link);
      document.body.append(fr);
      const w=SC.Widget(fr);
      // chamada ao player com limite de tempo (se ele travar, segue em frente)
      const call=fn=>Promise.race([new Promise(r=>w[fn](r)),sleep(8000).then(()=>null)]);
      w.bind(SC.Widget.Events.READY,async()=>{
        clearTimeout(tm);
        try{
          if(!/\/sets\//.test(link))return done({...empty,duration:await call('getDuration')||0});
          done(await scTracks(w,call,onProgress));
        }catch(e){done(empty)}
      });
    }catch(e){done(empty)}};
    if(window.SC)go();else{const s=document.createElement('script');s.src='https://w.soundcloud.com/player/api.js';s.onload=go;s.onerror=()=>done(empty);document.head.append(s)}
  });
}

// o player só entrega os dados completos das primeiras faixas; as outras vêm sem título
// até serem carregadas, então pula para cada uma (sem som) e espera os dados chegarem
async function scTracks(w,call,onProgress){
  w.setVolume(0);
  w.bind(SC.Widget.Events.PLAY,()=>w.pause());
  const ok=s=>!!(s&&s.title);
  const filled={},failed=new Set();
  let sounds=await call('getSounds')||[];
  const cur=j=>filled[j]||sounds[j];
  for(;;){
    const n=sounds.length,i=sounds.findIndex((s,j)=>!ok(cur(j))&&!failed.has(j));
    onProgress?.(sounds.filter((s,j)=>ok(cur(j))).length,n);
    if(i<0)break;
    w.skip(i);
    const t0=Date.now();
    while(Date.now()-t0<8000){
      await sleep(400);
      sounds=await call('getSounds')||sounds;
      if(ok(sounds[i]))break;
      const c=await call('getCurrentSound');
      if(ok(c)&&c.id===sounds[i]?.id){filled[i]=c;break}
    }
    if(!ok(cur(i)))failed.add(i);
  }
  // 2ª tentativa: as que falharam, esperando mais (às vezes o player só demora)
  for(const i of [...failed]){
    w.skip(i);
    const t0=Date.now();
    while(Date.now()-t0<20000){
      await sleep(600);
      sounds=await call('getSounds')||sounds;
      if(ok(sounds[i]))break;
      const c=await call('getCurrentSound');
      if(ok(c)&&c.id===sounds[i]?.id){filled[i]=c;break}
    }
    if(ok(cur(i)))failed.delete(i);
  }
  w.pause();
  const one=s=>({
    title:s.title.trim(),
    artist:(s.publisher_metadata?.artist||s.user?.username||'Artista desconhecido').trim(),
    duration:s.full_duration||s.duration||0,
    art:String(s.artwork_url||s.user?.avatar_url||'').replace('-large.','-t500x500.')
  });
  const tracks=sounds.map((s,j)=>ok(cur(j))?one(cur(j)):null);
  // 3ª tentativa: pelo número da faixa no SoundCloud (vem sempre, mesmo sem título), via oEmbed
  for(const i of [...failed]){
    const id=sounds[i]?.id;if(!id)continue;
    try{
      const j=await jsonp('https://soundcloud.com/oembed',{format:'js',url:'https://api.soundcloud.com/tracks/'+id});
      const ar=j.author_name||'',suf=' by '+ar,ti=j.title?.endsWith(suf)?j.title.slice(0,-suf.length):j.title;
      if(ar&&ti){tracks[i]={title:ti.trim(),artist:ar.trim(),duration:0,art:String(j.thumbnail_url||'')};failed.delete(i)}
    }catch(e){}
  }
  const list=tracks.filter(Boolean);
  return {duration:list.reduce((t,x)=>t+x.duration,0),tracks:list,missing:failed.size,
    missingPos:[...failed].sort((a,b)=>a-b).map(i=>i+1)};
}

export async function soundcloud(link,live=()=>true){
  const isSet=/\/sets\//.test(link),auto=/\/discover\/sets\//.test(link);
  let j=null;
  try{j=await jsonp('https://soundcloud.com/oembed',{format:'js',url:link})}
  catch(e){
    // playlists automáticas (Playback, mixes do Discover) não têm oEmbed: tenta direto pelo player
    if(!isSet)throw new Error('Não consegui ler esse link do SoundCloud. Confira se a faixa é pública ou use o link de compartilhamento.');
  }
  // nome tirado do próprio link quando o oEmbed não responde (ex.: your-playback::tcpvx:2026-liked-by)
  const slug=decodeURIComponent(link.split('?')[0].split('/sets/')[1]||'playlist');
  const artist=j?.author_name||'SoundCloud',suffix=' by '+artist;
  const title=(j?.title?.endsWith(suffix)?j.title.slice(0,-suffix.length):j?.title)||(/playback/i.test(slug)?'Playback '+(slug.match(/\d{4}/)?.[0]||''):slug.replace(/[-:_]+/g,' ')).trim();
  if(!title)throw new Error('Não consegui ler esse link do SoundCloud.');
  const x={artistName:artist,collectionName:'',artworkUrl60:j?.thumbnail_url||'',artworkUrl100:j?.thumbnail_url||'',sc:true};
  if(isSet){
    // playlist: cada faixa vira uma música separada
    const box=$('#found');
    const r=await scLoad(link,(a,b)=>{if(live())box.textContent=`Lendo a playlist… ${a} de ${b} faixas`});
    if(!r.tracks?.length)throw new Error(auto
      ?'O SoundCloud não deixou ler essa playlist automática (Playback, mixes do Discover). Copie as faixas para uma playlist sua comum e use o link dela.'
      :'Não consegui ler as faixas dessa playlist. Se ela for privada, use o link de compartilhamento dela (o que tem /s-… no final).');
    if(!j?.thumbnail_url&&r.tracks[0]?.art){x.artworkUrl60=x.artworkUrl100=r.tracks[0].art}
    x.collectionName=title;x.scTracks=r.tracks;x.missing=r.missing;x.missingPos=r.missingPos||[];x.trackTimeMillis=r.duration;
    return x;
  }
  // faixa avulsa entra como música, sem álbum
  x.trackName=title;
  x.trackTimeMillis=(await scLoad(link)).duration;
  return x;
}

export async function spotifyTitle(link){
  let j;
  try{const r=await fetch('https://open.spotify.com/oembed?url='+encodeURIComponent(link));if(!r.ok)throw 0;j=await r.json()}
  catch(e){throw new Error('Não consegui ler esse link do Spotify. Tente digitar o nome.')}
  if(!j.title)throw new Error('Não consegui ler esse link do Spotify.');
  return j.title;
}

// playlist do Apple Music ou do Spotify: quem lê é a função "playlist" no Supabase (o navegador não pode ler essas páginas direto)
export const PL_RE=/https?:\/\/(?:music\.apple\.com\/[a-z]{2}\/playlist\/\S+|open\.spotify\.com\/(?:intl-[a-z-]+\/)?playlist\/[A-Za-z0-9]+\S*|spotify\.(?:app\.)?link\/\S+)/i;

export async function playlistFromLink(link){
  if(!SB_URL)throw new Error('Para ler playlists, o app precisa do Supabase configurado.');
  let r,j;
  try{r=await fetch(SB_URL+'/functions/v1/playlist?url='+encodeURIComponent(link))}
  catch(e){throw new Error('Não consegui falar com o servidor para ler a playlist. Confira a internet e tente de novo.')}
  if(r.status===404)throw new Error('A função "playlist" ainda não foi criada no Supabase.');
  if(r.status===401)throw new Error('A função "playlist" no Supabase está pedindo login. Desligue o "Verify JWT" dela.');
  try{j=await r.json()}catch(e){throw new Error('O servidor respondeu '+r.status+' ao ler a playlist.')}
  if(j.error)throw new Error('Não consegui ler essa playlist: '+j.error);
  const tracks=(j.tracks||[]).filter(t=>t&&t.title&&t.artist).map(t=>({artist:String(t.artist),title:String(t.title),album:String(t.album||''),duration:+t.duration||0,art:okImg(t.art)?t.art:''}));
  if(!tracks.length)throw new Error('Essa playlist está vazia ou não é pública.');
  const art=okImg(j.art)?j.art:tracks.find(t=>t.art)?.art||'';
  return {artistName:j.owner||(/spotify/i.test(link)?'Spotify':'Apple Music'),collectionName:j.name||'Playlist',artworkUrl60:art,artworkUrl100:art,
    scTracks:tracks,missing:0,missingPos:[],cut:!!j.cut,partial:Math.max(0,(+j.total||0)-tracks.length),trackTimeMillis:tracks.reduce((s,t)=>s+t.duration,0)};
}

let wdTimeout=40000;

// consulta ao Wikidata (com pausa e nova tentativa quando ele pede calma)
export async function sparql(q){
  for(let i=0;i<6;i++){
    let r;const ac=new AbortController(),tm=setTimeout(()=>ac.abort(),wdTimeout);
    try{r=await fetch('https://query.wikidata.org/sparql?format=json',{method:'POST',body:new URLSearchParams({query:q}),signal:ac.signal})}
    catch(e){throw new Error(e.name==='AbortError'?'o Wikidata demorou demais para responder':'não consegui falar com o Wikidata ('+(e.message||'rede')+')')}
    finally{clearTimeout(tm)}
    if([429,500,502,503,504].includes(r.status)){await sleep(10000*(i+1));continue}
    if(!r.ok)throw new Error('o Wikidata respondeu '+r.status);
    return (await r.json()).results.bindings;
  }
  throw new Error('o Wikidata continua ocupado');
}

export const WD_MUS=`FILTER EXISTS { { ?a wdt:P434 [] } UNION { ?a wdt:P1902 [] } UNION { ?a wdt:P2850 [] } UNION { ?a wdt:P2722 [] } UNION { ?a wdt:P1953 [] } UNION { ?a wdt:P3192 [] }
  UNION { ?a wdt:P106/wdt:P279* wd:Q639669 } UNION { ?a wdt:P31/wdt:P279* wd:Q2088357 } }`;
