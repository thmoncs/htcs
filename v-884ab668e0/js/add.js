// Adicionar músicas: por busca, por link ou à mão
import {PL_RE, itunes, playlistFromLink, soundcloud, spotifyTitle} from './catalog.js';
import {addMine, baseTitle, rebuild, songKey} from './library.js';
import {S} from './state.js';
import {save, told} from './sync.js';
import {tableHTML} from './table.js';
import {ask} from './ui.js';
import {$, esc, fmtTime, msg, norm, num, parseTime} from './utils.js';

export function renderAdd(m){
  const now=new Date(Date.now()-new Date().getTimezoneOffset()*6e4).toISOString().slice(0,16);
  m.innerHTML=`<button data-back>← Voltar</button><div class="ol">Procurar para adicionar</div><form class="fm" id="find">
  <label>Nome, artista ou link<input type="search" name="q" placeholder="Cole um link ou digite" required></label>
  <label>O que procurar<select name="kind"><option value="song">Músicas</option><option value="album">Álbuns</option></select></label>
  <label>Quando ouvi<input type="datetime-local" id="when" value="${now}"></label>
  <button class="go">Procurar</button>
  <div id="found"></div></form>
  <div class="ol">À mão</div><form class="fm" id="add">
  <label>Música<input type="text" name="tr" placeholder="Nome da música" required></label>
  <label>Artista<input type="text" name="ar" placeholder="Nome do artista" required></label>
  <label>Álbum (opcional)<input type="text" name="al" placeholder="Nome do álbum"></label>
  <label>Duração (opcional)<input type="text" name="dur" inputmode="numeric" placeholder="3:45" autocomplete="off"></label>
  <label>Quando ouvi<input type="datetime-local" name="t" value="${now}" required></label>
  <button class="go">Adicionar</button></form>
  ${tableHTML()}`;
}

let found=[];

export async function search(form){
  const box=$('#found');box.textContent='Procurando…';
  // busca nova invalida a anterior: resposta velha não mexe mais na tela
  const my=search.n=(search.n||0)+1,live=()=>my===search.n;
  const row=(x,i)=>{const song=!!x.trackName;
      return `<div class="row" style="align-items:center"><img src="${esc(x.artworkUrl60)}" alt="" width="48" height="48"><span style="flex:1">${esc(song?x.trackName:x.collectionName)}<div class="mu">${esc(x.artistName)}${song&&x.collectionName?' · '+esc(x.collectionName):''}${x.scTracks?' · playlist com '+num(x.scTracks.length)+' faixas':''}${x.trackTimeMillis?' · '+fmtTime(x.trackTimeMillis):''}${x.partial?`<div>Só deu para ler ${num(x.scTracks.length)} de ${num(x.scTracks.length+x.partial)} faixas.</div>`:x.cut?`<div>Só deu para ler as ${num(x.scTracks.length)} primeiras. Se a playlist for maior, divida em playlists de até 100 músicas e cole um link de cada vez.</div>`:''}${x.missing?`<div>Não deu para ler ${x.missing>1?'as faixas nas posições':'a faixa na posição'} ${x.missingPos.join(', ')} da playlist. Adicione à mão se quiser.</div>`:''}</div></span><button type="button" data-pick="${i}">${x.scTracks?'Adicionar as músicas':song?'Ouvi':'Já ouvi'}</button></div>`};
  try{
    const q=form.q.value.trim();
    const link=q.match(/music\.apple\.com\/([a-z]{2})\/(album|song)\/(?:[^/?]+\/)?(\d+)(?:\?(?:.*&)?i=(\d+))?/i);
    const sc=q.match(/https?:\/\/(?:www\.|m\.|on\.)?soundcloud\.com\/\S+/i);
    const pl=q.match(PL_RE);
    let fromSpotify=false,list=[];
    if(pl){
      box.textContent='Lendo a playlist…';
      list=[await playlistFromLink(pl[0])];
    }else if(sc){
      list=[await soundcloud(sc[0],live)];
    }else if(link){
      list=(await itunes('lookup',{id:link[4]||link[3],country:link[1]},{now:true})).filter(x=>x.collectionName);
    }else{
      // procura na loja do Brasil e na dos EUA e junta sem repetir: mostra a que chegar primeiro e põe a outra no fim
      // link do Spotify: só dá para ler o nome (o artista não vem), então procura esse nome no catálogo
      let termo=q,entity=form.kind.value;
      const sp=q.match(/open\.spotify\.com\/(?:intl-[a-z-]+\/)?(track|album)\/[A-Za-z0-9]+/i);
      if(sp){
        termo=await spotifyTitle('https://'+sp[0]);if(!live())return;entity=sp[1].toLowerCase()==='track'?'song':'album';
        form.kind.value=entity;fromSpotify=true;box.textContent='Procurando “'+termo+'”…';
      }
      const seen=new Set();let shown=0;
      const r=await Promise.allSettled(['BR','US'].map(async country=>{
        const got=await itunes('search',{term:termo,entity,media:'music',country,limit:50},{now:true});
        if(!live())return;
        const more=got.filter(x=>{const id=x.trackId||x.collectionId;return !seen.has(id)&&seen.add(id)});
        if(!more.length)return;
        // só acrescenta: os botões que já estão na tela guardam a posição em found
        if(!shown){found=[];box.innerHTML=fromSpotify?'<div class="mu">Pelo link do Spotify só dá para saber o nome. Confira o artista antes de escolher.</div>':''}
        found.push(...more);
        box.insertAdjacentHTML('beforeend',more.map((x,i)=>row(x,shown+i)).join(''));
        shown=found.length;
      }));
      if(!live()||shown)return;
      if(r.every(x=>x.status==='rejected'))throw r[0].reason;
    }
    if(!live())return;
    found=list;box.innerHTML=found.map(row).join('')||'Nada encontrado.';
  }catch(e){if(live())box.textContent=e.message}
}

export async function pick(i){
  if(new Date($('#when').value||Date.now()).getTime()>Date.now()+6e4)return msg('Essa data ainda não chegou. Confira o dia e a hora.');
  // capa: pelo álbum; se não houver álbum (faixa do SoundCloud), pela própria música
  if(found[i].scTracks)return addScTracks(found[i],new Date($('#when').value||Date.now()).getTime());
  const x=found[i],ar=x.artistName,al=x.collectionName||'',ref=al||baseTitle(x.trackName),k=norm(ar+'|'+ref);
  const u=String(x.artworkUrl100||'').replace('100x100','600x600');
  if(ref&&!S.covers[k]&&/^https:\/\/[^'"()\s]+$/.test(u)){S.covers[k]=u;await save('covers')}
  const t=new Date($('#when').value||Date.now()).getTime();
  if(x.sc&&!x.trackTimeMillis){
    const v=await ask('Duração da faixa','O SoundCloud não informou. Se souber, digite; senão, pule.',{ok:'Salvar',no:'Pular',input:'3:45'});
    const ms=parseTime(v);if(ms)x.trackTimeMillis=ms;
  }
  if(!x.trackName||x.wrapperType==='collection')return addAlbum(x,t);
  if(!addMine(`m|${t}|${norm(ar)}|${norm(x.trackName)}`,t,ar,x.trackName,al,x.trackTimeMillis))return msg('Essa já está registrada nesse horário.');
  rebuild();told(await save('plays'),`Adicionada: ${x.trackName}, de ${ar}.`);
}

// playlist (SoundCloud, Apple Music ou Spotify): cada faixa entra como música, com o álbum quando vier, e com a capa dela
async function addScTracks(x,t){
  let n=0;
  x.scTracks.forEach((y,i)=>{
    const tt=t+i*1000;
    n+=addMine(`m|${tt}|${norm(y.artist)}|${norm(y.title)}`,tt,y.artist,y.title,y.album||'',y.duration,i);
    const k=y.album?norm(y.artist+'|'+y.album):norm(songKey([0,y.artist,y.title]));
    if(!S.covers[k]&&/^https:\/\/[^'"()\s]+$/.test(y.art))S.covers[k]=y.art;
  });
  rebuild();told(await save('plays','covers'),n?`Playlist adicionada: ${num(n)} ${n>1?'músicas':'música'}${x.missing?` (ficou de fora: posição ${x.missingPos.join(', ')} da playlist)`:''}.`:'Essas músicas já estão registradas nesse horário.');
}

async function addAlbum(x,t){
  const ar=x.artistName,al=x.collectionName;
  msg('Adicionando o álbum…');
  let tracks=[];
  if(x.collectionId)for(const country of ['BR','US']){
    try{tracks=(await itunes('lookup',{id:x.collectionId,entity:'song',country,limit:200},{now:true})).filter(y=>y.trackName)}catch(e){return msg(e.message)}
    if(tracks.length)break;
  }
  // sem lista de faixas (ex.: playlist do SoundCloud): registra o álbum como um item só
  if(!tracks.length)tracks=[{trackName:al,trackTimeMillis:x.trackTimeMillis}];
  let n=0;
  tracks.forEach((y,i)=>{n+=addMine(`m|${t+i*1000}|${norm(ar)}|${norm(y.trackName)}`,t+i*1000,ar,y.trackName,al,y.trackTimeMillis,i)});
  rebuild();told(await save('plays'),n?`Álbum adicionado: ${al} (${n} ${n>1?'músicas':'item'}).`:'Esse álbum já está registrado nesse horário.');
}

/* ---------- eventos ---------- */
export function initAdd(){
  document.addEventListener('submit',async e=>{
    if(e.target.id==='find'){e.preventDefault();return search(e.target)}
    if(e.target.id!=='add')return;
    e.preventDefault();
    const f=Object.fromEntries(new FormData(e.target)),t=new Date(f.t).getTime();
    if(t>Date.now()+6e4)return msg('Essa data ainda não chegou. Confira o dia e a hora.');
    const ar=f.ar.trim(),tr=f.tr.trim();
    const ms=parseTime(f.dur);
    if(f.dur&&f.dur.trim()&&!ms)return msg('Duração inválida. Digite minutos e segundos: 345 ou 3:45.');
    if(!addMine(`m|${t}|${norm(ar)}|${norm(tr)}`,t,ar,tr,f.al.trim(),ms))return msg('Essa já está registrada, ou falta preencher algo.');
    rebuild();const ok=await save('plays');
    e.target.tr.value='';e.target.dur.value='';e.target.tr.focus();
    told(ok,`Adicionada: ${tr}, de ${ar}${ms?` (${fmtTime(ms)})`:''}.`);
  });
}
