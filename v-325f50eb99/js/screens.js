// Telas: Início, Músicas, Álbuns, Artistas, Buscar, Opções e páginas de item
import {backupHTML} from './backup.js';
import {diagHTML} from './diag.js';
import {renderAdd} from './add.js';
import {closePrint} from './printmode.js';
import {itemStats, renderReport, setMetric} from './charts.js';
import {cover, coverFill, ensureCover} from './covers.js';
import {mosaicoSync, warmPlaces} from './globe-data.js';
import {
  ALL, ALLX, aNm, akn, albArt, albKey, allNames, artKey, artName, askDiscs, baseTitle, dated,
  discs, group, hasArtist, recentAdds, skn, songKey
} from './library.js';
import {SVGP, lcount, listAll, renderList, renderLists} from './lists.js';
import {closeMenu, holdTip, menuBtn} from './menu.js';
import {topHTML, updBar} from './navigation.js';
import {geoFill} from './places.js';
import {find, forms} from './search.js';
import {OPEN, S, state} from './state.js';
import {byRank, durMap, sortItems, statIdx} from './stats.js';
import {cold, save, savePrefs, updSyncBox} from './sync.js';
import {
  albCd, albLine, albumCards, artCd, artLine, artistLink, artistLinks, crd, heroHTML, songLine,
  songRows, tabsHTML, vbar
} from './ui.js';
import {vlist} from './virtual.js';
import {$, MO, MOL, esc, fmtTime, nOf, norm, num} from './utils.js';

// estado vazio: o que houve, o que fazer e, quando dá, o botão que faz
const empty=(t,d,btn='')=>`<div class="card vz"><b>${t}</b><p>${d}</p>${btn}</div>`;
const emptyApp=()=>empty('Ainda não há nada aqui','Traga seu histórico do Spotify, do Apple Music ou do SoundCloud, ou entre na sua conta para ver o que já salvou.','<button class="go" data-tab="Opções">Importar ou entrar na conta</button>');
// lista filtrada sem nada: a lista virtual fica vazia e o quadro entra depois dela
const noHit=(box,list,q)=>{if(!list.length)box.insertAdjacentHTML('beforeend',q?empty(`Nada com “${esc(q)}”`,'Confira como está escrito ou apague a busca para ver tudo.',`<button class="go" data-lookup="${esc(q)}">Procurar no catálogo</button>`):emptyApp())};

function renderSearch(m){
  m.innerHTML='<div id="findres"></div>';
  renderFind($('#findres'));
}

// Opções: capas e fotos dos artistas começam ligadas (fica salvo e sincroniza)
const OPT_DEF={capas:true,fotos:true};

const optOn=k=>!!(S.cfg['o_'+k]??OPT_DEF[k]);

function applyOpts(){const b=document.body.classList;b.toggle('nocv',!optOn('capas'));b.toggle('noart',!optOn('fotos'))}

function renderOpts(m){
  const T=[['capas','Mostrar capas','Desligado: só nome e artista.'],['fotos','Foto dos artistas','Desligado: só o nome.']];
  const row=(id,l,body,extra='',def=false)=>`<details class="opx" data-sec="${id}" ${(OPEN[id]??def)?'open':''}><summary>${l}${extra}</summary>${body}</details>`;
  m.innerHTML=`<div class="ol">Visual</div><div class="opts">${T.map(([k,l,d])=>`<div class="opt"><div><div class="ot" id="ol-${k}">${l}</div><div class="mu">${d}</div></div><button type="button" role="switch" aria-checked="${optOn(k)}" aria-labelledby="ol-${k}" data-opt="${k}" class="sw${optOn(k)?' on':''}"><i></i></button></div>`).join('')}</div>
  <div class="ol">Ordem</div><div class="opts"><div class="opt"><span class="ot">Ordenar por</span>${sortSel()}</div><div class="opt"><div><label class="ot" for="rankby">Mais ouvidos por</label><div class="mu">Vale para músicas, álbuns, artistas e Estatísticas.</div></div>${rankSel()}</div></div>
  <div class="ol">Dados e conta</div><div class="opts">${row('oimp','Importar histórico',importHTML(),'',!ALL.length)}${row('obak','Backup',backupHTML())}${row('osyn','Sincronizar','<div class="card" id="syncbox"></div>','<span class="mu" id="synct"></span>')}${row('odiag','Diagnóstico',diagHTML())}</div>`;
  updSyncBox();
}

export function render(){
  closePrint();closeMenu();applyOpts();
  $('#top').innerHTML=topHTML();updBar();mosaicoSync();
  const m=$('#main');
  if(state.song){renderSong(m);return}
  if(state.album){renderAlbum(m);return}
  if(state.artist){renderArtist(m);return}
  if(state.tab==='Opções')return renderOpts(m);
  if(state.tab==='Importar'){state.tab='Opções';return renderOpts(m)}
  if(state.tab==='Artistas'){if(state.view!=='list'&&ALL.length&&!$('#lock'))setTimeout(holdTip,400);return renderArtists(m)}
  if(state.tab==='Buscar'){if(state.list&&!S.lists[state.list])state.list='';return state.list?renderList(m):state.sub1==='add'?renderAdd(m):state.sub1?renderSub(m):renderSearch(m)}
  if(ALL.length&&state.view!=='list'&&['Álbuns','Músicas'].includes(state.tab)&&!$('#lock'))setTimeout(holdTip,400);
  if(!ALL.length){m.innerHTML=emptyApp();return}
  const plays=ALL;
  if(state.tab==='Início'){
    m.innerHTML='';
    warm();
  }else if(state.tab==='Estatísticas'){
    // um período só para a tela inteira: tudo, ano, mês ou duas datas
    m.innerHTML='<div id="rep"></div>';
    renderReport($('#rep'));
  }
  else if(state.tab==='Músicas'){
    m.innerHTML=`<input type="search" id="sq" placeholder="Buscar música ou artista" value="${esc(state.songQuery)}">${vbar('scnt')}<div id="sres" class="sb"></div>`;
    renderSongs(ALLX);
  }else if(state.tab==='Álbuns'){
    m.innerHTML=`<input type="search" id="q" placeholder="Buscar álbum ou artista" value="${esc(state.query)}">${vbar('alcnt')}<div id="res" class="sb"></div>`;
    renderAlbums(ALLX);

  }
}

let warmTm,wsFor=null;
// deixa prontos os nomes para a busca, em fatias de poucos milésimos, para a 1ª letra digitada não travar
function warmSearch(){
  if(wsFor===ALLX)return;const all=wsFor=ALLX,L=[...group(ALLX,artKey).map(o=>o.k),...group(ALLX,songKey).map(o=>o.p[2]),...group(ALLX,songKey).map(o=>o.k),...group(ALLX,albKey).flatMap(o=>[o.k,o.p[3]+' '+(S.cfg['nm|'+o.k]||'')])];let i=0;
  const go=()=>{if(all!==ALLX)return;const end=performance.now()+5;while(i<L.length&&performance.now()<end)forms(L[i++]);if(i<L.length)warmTm=setTimeout(go,document.hidden?500:25)};go();
}

function warm(){setTimeout(warmPlaces,100);setTimeout(geoFill,2500);setTimeout(coverFill,4000);clearTimeout(warmTm);warmTm=setTimeout(warmSearch,Date.now()-cold<30000?15000:1500)}

// cartões ou lista: vale para Músicas, Álbuns e Artistas e fica guardado neste aparelho
export const VIEWS=['cards','list'];
try{const v=localStorage.getItem('htcs-view2');if(VIEWS.includes(v))state.view=v;
  if(!localStorage.getItem('htcs-vis1')){localStorage.setItem('htcs-vis1','1');localStorage.setItem('htcs-view2',state.view='cards')}}catch(e){}

// ordenar: vale para Músicas, Álbuns e Artistas e fica guardado neste aparelho
export const SORTS=[['top','Mais ouvidos'],['low','Menos ouvidos'],['az','A → Z'],['za','Z → A'],['last','Ouvidos recentemente'],['new','Descobertas recentes'],['old','Descobertas antigas']];
try{const v=localStorage.getItem('htcs-sort');if(SORTS.some(x=>x[0]===v))state.sortBy=v}catch(e){}

export const sortSel=()=>`<select id="sortby" class="srt" aria-label="Ordenar">${SORTS.map(([k,l])=>`<option value="${k}" ${k===state.sortBy?'selected':''}>${l}</option>`).join('')}</select>`;

// mais ouvidos por tempo ou por plays: também fica na conta
export const RANKS=[['t','Tempo'],['p','Plays']];
export function setRank(v){if(!RANKS.some(x=>x[0]===v)||v===state.rankBy)return;state.rankBy=v;setMetric(v);try{localStorage.setItem('htcs-rank',v)}catch(e){}}
const rankSel=()=>`<select id="rankby" class="srt" style="flex:none">${RANKS.map(([k,l])=>`<option value="${k}" ${k===state.rankBy?'selected':''}>${l}</option>`).join('')}</select>`;

export function renderSongs(plays){
  const F=find(byRank(group(plays,songKey),'song'),state.songQuery,o=>o.k),list=sortItems(F.hit,{key:o=>o.k,name:o=>baseTitle(o.p[2]),n:o=>o.n,keyFn:songKey,id:'s'}).concat(F.near);
  $('#scnt').textContent=`${num(list.length)} ${list.length===1?'música':'músicas'}`;
  vlist($('#sres'),list,songLine,o=>crd('data-song','song',o.k,baseTitle(o.p[2]),o.p[1],cover(o.p[3]?akn(o.p):o.k,baseTitle(o.p[2]))));
  noHit($('#sres'),list,state.songQuery);
}

export function renderAlbums(plays){
  const F=find(byRank(group(plays,albKey),'album'),state.query,o=>o.k+' '+(S.cfg['nm|'+o.k]||'')),list=sortItems(F.hit,{key:o=>o.k,name:o=>aNm(o.k,o.p[3]),n:o=>o.n,keyFn:albKey,id:'a'}).concat(F.near);
  const c=$('#alcnt');if(c)c.textContent=`${num(list.length)} ${list.length===1?'álbum':'álbuns'}`;
  vlist($('#res'),list,albLine,albCd);noHit($('#res'),list,state.query);
}

// importar e backup: ficam dentro das Opções
const importHTML=()=>`<div class="card"><h2 style="margin-top:0">Importar histórico</h2>
  <label class="drop"><svg class="ico" viewBox="0 0 24 24" aria-hidden="true" style="width:24px;height:24px"><path d="M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8z"/><path d="M14 3v5h5"/></svg><span>Escolher arquivo</span><span class="mu">ZIP, JSON, CSV ou Excel</span><input type="file" id="files" class="vh" multiple accept=".zip,.json,.csv,.tsv,.xlsx"></label></div>`;


function renderArtists(m){
  m.innerHTML=`<input type="search" id="aq" placeholder="Buscar artista" value="${esc(state.artistQuery)}">${vbar('acnt')}<div id="alist" class="sb"></div>`;
  renderArtistList();
}

export function renderArtistList(){
  const ix=statIdx('artist'),count={get:k=>ix.get(k)?.n};
  // todos os artistas do diário (os que você ouviu, de qualquer fonte) + os da planilha
  const F=find(byRank(allNames().map(a=>[a,count.get(norm(a))||0]).sort((a,b)=>b[1]-a[1]||a[0].localeCompare(b[0])),'artist',([a])=>norm(a)),state.artistQuery,([a])=>a);
  const list=sortItems(F.hit,{key:([a])=>norm(a),name:([a])=>a,n:([,n])=>n,keyFn:artKey,id:'r'}).concat(F.near);
  $('#acnt').textContent=`${num(list.length)} ${list.length===1?'artista':'artistas'}`;
  vlist($('#alist'),list,artLine,artCd);noHit($('#alist'),list,state.artistQuery);
}

export function renderFind(m){
  if(!state.term)return renderHub(m);
  const q=norm(state.term),all=(l,t)=>{const F=find(l,state.term,t);return F.hit.concat(F.near)};
  const ar=all(group(ALLX,artKey),o=>o.k),so=all(group(ALLX,songKey),o=>o.p[2]),al=all(group(ALLX,albKey),o=>o.p[3]+' '+(S.cfg['nm|'+o.k]||''));
  const li=all(listAll(),x=>x[1].name),link=/^https?:\/\//i.test(state.term);
  const more=`<button type="button" class="lnew cat" data-lookup="${esc(state.term)}">${SVGP}${link?'Adicionar por este link':'Procurar no catálogo para adicionar'}</button>`;
  if(link){m.innerHTML=more;return}
  if(!ar.length&&!so.length&&!al.length&&!li.length){
    m.innerHTML=empty(`Nada com “${esc(state.term)}” no seu diário`,(Object.keys(S.artists).some(k=>k.includes(q))?'Há um nome parecido na sua planilha de artistas. ':'')+'Confira como está escrito ou procure no catálogo para adicionar.')+more;return}
  m.innerHTML=(li.length?`<h2>Listas (${num(li.length)})</h2>${li.map(([id,L])=>`<div class="row op" data-list="${esc(id)}"><span class="st"><button type="button" class="lk">${esc(L.name)}</button> <span class="mu">${lcount(L)}</span></span></div>`).join('')}`:'')
    +(ar.length?`<h2>Artistas (${num(ar.length)})</h2>${ar.slice(0,state.limit/6).map(o=>`<div class="row op">${artistLink(o.name)}${menuBtn('artist',o.k)}</div>`).join('')}`:'')
    +(so.length?`<h2>Músicas (${num(so.length)})</h2>${songRows(so.slice(0,state.limit/3))}`:'')
    +(al.length?`<h2>Álbuns (${num(al.length)})</h2>${albumCards(al.slice(0,state.limit/5))}`:'')
    +(ar.length>state.limit/6||so.length>state.limit/3||al.length>state.limit/5?'<p><button data-more>Ver mais</button></p>':'')+more;
}

function renderArtist(m){
  const allp=ALLX.filter(p=>hasArtist(p,state.artist)),plays=allp.filter(p=>p[5]!=='l');
  if(!allp.length){
    const name=S.artists['$'+state.artist]||state.artist;
    m.innerHTML=`<button data-back>← Voltar</button>${heroHTML(cover('@'+state.artist,name),name,'artist',state.artist,'')}
    <div class="card">Você ainda não tem nada desse artista no diário.<p><button class="go" data-lookup="${esc(name)}">Procurar músicas e álbuns para adicionar</button></p></div>`;
    ensureCover('@'+state.artist,name);
    return}
  const songs=byRank(group(allp,songKey),'song'),albums=byRank(group(allp,albKey),'album');
  const ck='@'+state.artist,nome=artName(state.artist)||state.artist,D=discs(state.artist,albums);
  const counts=[nOf(songs.length,'música','músicas'),D.album.length&&nOf(D.album.length,'álbum','álbuns'),D.single.length&&nOf(D.single.length,'single','singles')].filter(Boolean).join(' · ');
  const part=(t,l,own)=>l.length?`<div class="ol">${t} · ${num(l.length)}</div>${albumCards(l,own)}`:'';
  m.innerHTML=`<button data-back>← Voltar</button>${heroHTML(cover(ck,nome),nome,'artist',state.artist,`<div class="mu">${counts}</div>`)}
  ${tabsHTML([albums.length&&['ag',D.single.length?'Álbuns e singles':'Álbuns',(D.album.length?albumCards(D.album,true):'')+part('Singles',D.single,true)+part('Participações',D.guest)],
    ['sg','Músicas',songRows(songs.slice(0,state.limit*2))+(songs.length>state.limit*2?'<p><button data-more>Ver mais</button></p>':'')],
    plays.length&&['st','Estatísticas',itemStats(plays,songs.length,D)]])}
  ${plays.length?'':'<div class="card" style="margin-top:12px">Está na sua biblioteca, mas você ainda não ouviu.</div>'}`;
  ensureCover(ck,nome);
  if(D.ask)askDiscs(state.artist,nome,[...D.album,...D.single]);
}

function renderAlbum(m){
  const plays=ALLX.filter(p=>akn(p)===state.album);
  if(!plays.length){state.album='';return render()}
  const songs=byRank(group(plays,songKey),'song'),heard=plays.filter(p=>p[5]!=='l');
  m.innerHTML=`<button data-back>← Voltar</button>${heroHTML(cover(state.album,aNm(state.album,plays[0][3])),aNm(state.album,plays[0][3]),'album',state.album,`<div class="mu">${artistLinks(albArt(plays[0]))}</div>`)}
  ${tabsHTML([['sg','Músicas',songRows(songs)],heard.length&&['st','Estatísticas',itemStats(heard,songs.length)]])}
  ${heard.length?'':'<div class="card" style="margin-top:12px">Está na sua biblioteca, mas você ainda não ouviu.</div>'}`;
  ensureCover(state.album,albArt(plays[0])+' '+plays[0][3]);
}

function renderSong(m){
  const plays=ALLX.filter(p=>skn(p)===state.song);
  if(!plays.length){state.song='';return render()}
  const p0=plays[0],pa=plays.find(p=>p[3]),al=pa?.[3]||'',name=baseTitle(p0[2]);
  let ck=al?akn(pa):state.song;
  if(!al&&!S.covers[ck])ck=plays.map(p=>norm(p[1]+'|'+p[2])).find(k=>S.covers[k])||ck;
  const vers=group(plays,p=>p[2]);
  const dur=durMap().get(state.song)||0,heard=plays.filter(p=>p[5]!=='l');
  m.innerHTML=`<button data-back>← Voltar</button>${heroHTML(cover(ck,name),name,'song',state.song,`<div class="mu">${artistLinks(p0[1])}${al?' · <button class="lk" data-alb="'+esc(ck)+'">'+esc(aNm(ck,al))+'</button>':''}${dur&&!heard.length?' · '+fmtTime(dur):''}</div>${vers.length>1?`<div class="mu">Versões: ${vers.map(o=>esc(o.p[2])+' ('+num(o.n)+'×)').join(' · ')}</div>`:''}`)}
  ${heard.length?`<h2 class="sh">Estatísticas</h2><div class="sb solo">${itemStats(heard,1,null,dur)}</div>`:'<div class="card" style="margin-top:12px">Está na sua biblioteca, mas você ainda não ouviu.</div>'}`;
  ensureCover(ck,al?albArt(pa)+' '+al:p0[1]+' '+name,al?'album':'song');
}

/* ---------- Buscar: os cartões ---------- */
const HSH=['<circle cx="50" cy="50" r="40"/>','<path d="M8 92V8L92 92z"/>','<path fill-rule="evenodd" d="M50 6a44 44 0 1 0 .01 0zM50 18a32 32 0 1 1-.01 0zM50 30a20 20 0 1 0 .01 0zM50 41a9 9 0 1 1-.01 0z"/>','<path d="M8 8a84 84 0 0 1 84 84H8z"/>','<path fill-rule="evenodd" d="M10 10h80v80H10zM32 32v36h36V32z"/>','<path d="M8 12h84v12H8zM8 33h84v12H8zM8 54h84v12H8zM8 75h84v12H8z"/>','<path d="M50 4 96 50 50 96 4 50z"/>','<path d="M50 8a42 42 0 0 0 0 84z"/><path d="M58 8a42 42 0 0 1 0 84z" opacity=".45"/>'];

const hcard=(id,name,f)=>`<button type="button" class="hub-card" data-hub="${esc(id)}"><svg viewBox="0 0 100 100" aria-hidden="true">${HSH[f%HSH.length]}</svg><b>${esc(name)}</b></button>`;

export const subTop=t=>`<button data-back>← Voltar</button><h1 class="tt stt">${esc(t)}</h1>`;

function renderHub(m){
  m.innerHTML=`<div class="sb hub"><div class="grid cards hg">${hcard('listas','Listas',4)}${hcard('add','Adicionar música',0)}${hcard('recentes','Adições recentes',3)}${hcard('Estatísticas','Estatísticas',5)}${hcard('dia','Neste dia',2)}${hcard('Opções','Opções',6)}</div></div>`;
}

function renderSub(m){
  if(state.sub1==='listas')return renderLists(m);
  const box=h=>`<div class="sb">${h}</div>`;
  if(state.sub1==='recentes'){
    // as músicas que você adicionou, separadas pelo dia em que entraram
    const all=recentAdds(),day=t=>new Date(t).toDateString(),now=new Date(),hoje=day(now),ontem=day(new Date(now.getFullYear(),now.getMonth(),now.getDate()-1)),tot=new Map();
    for(const o of all){const d=day(o.t);tot.set(d,(tot.get(d)||0)+1)}
    let last='',h='';for(const o of all.slice(0,state.limit)){const d=day(o.t);
      if(d!==last){last=d;const x=new Date(o.t);h+=`<div class="ol">${d===hoje?'Hoje':d===ontem?'Ontem':`${x.getDate()} ${MO[x.getMonth()]} ${x.getFullYear()}`} · ${nOf(tot.get(d),'música','músicas')}</div>`}
      h+=songLine(o)}
    m.innerHTML=subTop('Adições recentes')+(all.length?box(h+(all.length>state.limit?'<p><button data-more>Ver mais</button></p>':'')):empty('Você ainda não adicionou músicas','As que você adicionar pela busca, por link, à mão ou por tabela aparecem aqui, da mais nova para a mais antiga.','<button class="go" data-goadd>Adicionar música</button>'));
    return}
  // Neste dia: o que você ouviu nesta data, em outros anos
    const d=new Date(),by=new Map();for(const p of ALL){if(!dated(p))break;const x=new Date(p[0]);if(x.getDate()!==d.getDate()||x.getMonth()!==d.getMonth()||x.getFullYear()===d.getFullYear())continue;
      let y=by.get(x.getFullYear());if(!y)by.set(x.getFullYear(),y=[]);y.push(p)}
    m.innerHTML=subTop('Neste dia')+(by.size?box([...by].map(([y,l])=>{const g=group(l,songKey);return `<div class="ol">${d.getDate()} ${MO[d.getMonth()]} ${y} · ${nOf(g.length,'música','músicas')}</div>${g.slice(0,60).map(songLine).join('')}`}).join('')):empty(`Nada em ${d.getDate()} de ${MOL[d.getMonth()]} de outros anos`,'Quando você tiver ouvido algo neste dia em outro ano, aparece aqui. Volte amanhã para ver outra data.'));
}

/* ---------- eventos ---------- */
export function initScreens(){
  document.addEventListener('click',e=>{
    const o=e.target.closest('[data-opt]');
    if(o){const k='o_'+o.dataset.opt;S.cfg[k]=!optOn(o.dataset.opt);save('cfg');render()}
  });
  document.addEventListener('change',e=>{if(e.target.id!=='sortby')return;state.sortBy=e.target.value;try{localStorage.setItem('htcs-sort',state.sortBy)}catch(x){}savePrefs();state.limit=60;render()});
  document.addEventListener('change',e=>{if(e.target.id!=='rankby')return;setRank(e.target.value);savePrefs();state.limit=60;render()});
  try{setRank(localStorage.getItem('htcs-rank'))}catch(e){}
}
