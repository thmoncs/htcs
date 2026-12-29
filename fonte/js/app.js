// Inicialização e integração: liga os módulos, trata os toques gerais e abre o app
import {initSyncPanel} from './syncpanel.js';
import {initCopies} from './copies.js';
import {initDiag, opened} from './diag.js';
import {initVirtual} from './virtual.js';
import {initAdd, pick, search} from './add.js';
import {exportBackup, exportOld, importBackup} from './backup.js';
import {pinKey, resumeLogin, sess, setSess, showLock} from './auth.js';
import {sbOn} from './config.js';
import {initCoverEditor, changeCover, openBan} from './cover-editor.js';
import {dbGet, openDB} from './database.js';
import {autoDurations} from './durations.js';
import {mosaico} from './globe.js';
import {importFiles} from './import.js';
import {ALL, ALLX, artK, rebuild} from './library.js';
import {initLists, listChoices, listDel, lsOpen, lsay, renAlbum} from './lists.js';
import {initMenu, closeMenu, deleteItem, logNow, menuOwner, menuTarget, openMenu} from './menu.js';
import {initNavigation, PAGES, PLACE, findGo, goPage, inB, onPage, putBack, scrolls, seeMore, swStop, where} from './navigation.js';
import {editPlay, loadPlays, pend} from './plays.js';
import {initScreens, render, renderAlbums, renderArtistList, renderSongs} from './screens.js';
import {OPEN, S, state} from './state.js';
import {initPrint} from './printmode.js';
import {initTable} from './table.js';
import {initDurManual} from './durations-manual.js';
import {dirty, queueSync, sSet, save, sync, syncing} from './sync.js';
import {initUi, ask, enter} from './ui.js';
import {$, msg} from './utils.js';
import {initGlobeData} from './globe-data.js';
import {initLayout} from './layout.js';
import {initCovers} from './covers.js';
import {initCharts} from './charts.js';
import {initGestures} from './gestures.js';

/* ---------- eventos ---------- */
function initApp(){
  document.addEventListener('click',async e=>{
    const pk=e.target.closest('#lock [data-pk]');if(pk)return pinKey(pk.dataset.pk);
    if(e.target.closest('#lock'))return;
    // tocar em qualquer lugar da linha (fora do ⋮ e de outros botões) abre a página do item, sem precisar acertar o nome
    {const row=e.target.closest('.row.op');
     if(row&&!e.target.closest('button,a,input,select,textarea,form,[data-menu]')){
       const l=row.querySelector('[data-song],[data-art],[data-alb]');if(l){l.click();return}}}
    if(e.target.closest('[data-art],[data-alb],[data-song]')&&!e.target.closest('[data-menu],#pop'))PLACE.set(where(),{limit:state.limit,tb:OPEN.tb,...scrolls()});
    if(e.target.closest('#bar [data-tab]')){PLACE.clear();mosaico.keep=false}
    if(e.target.closest('[data-art],[data-alb],[data-song],[data-back],[data-tab],[data-lookup]'))for(const k in OPEN)delete OPEN[k];
    const act=e.target.closest('#pop [data-act]');
    if(act){const m=menuTarget,a=act.dataset.act;
      if(a==='lists')return listChoices();
      closeMenu();
      if(a==='ren')return renAlbum(m.k);
      if(a==='lto')return lsay(act.dataset.id,m);
      if(a==='lun')return lsay(state.list,m);
      if(a==='lnew')return lsOpen('edit','',m);
      if(a==='ledit')return lsOpen('edit',m.k);
      if(a==='ldel')return listDel(m.k);
      if(a==='now')return logNow(m.kind,m.k);
      if(a==='cover')return changeCover(m,menuOwner);
      if(a==='ban')return openBan(m.kind,m.k);
      return deleteItem(m.kind,m.k)}
    const mb=e.target.closest('[data-menu]'),again=mb&&mb===menuOwner&&$('#pop');
    closeMenu();
    if(mb){if(!again)openMenu(mb);return}
    const t=e.target.closest('[data-tab],[data-alb],[data-more],[data-backup],[data-oldcopy],[data-pick],[data-art],[data-song],[data-back],[data-lookup],[data-autodur],[data-lock],[data-syncnow],[data-logout]');if(!t)return;
    const d=t.dataset;
    if('lock' in d)return showLock();
    if('syncnow' in d){sSet('');return sync()}
    if('logout' in d){
      if(!await ask('Sair deste aparelho?','Seus dados continuam na nuvem, e você entra de novo com o seu e-mail.',{ok:'Sair'}))return;
      setSess(null);state.shadow=null;sSet('');try{for(const k of ['mbx-lock','mbx-erros'])localStorage.removeItem(k)}catch(x){}showLock();return}
    if('autodur' in d){if(!navigator.onLine)return msg('Sem internet agora. Tente de novo depois.');return autoDurations(true)}
    if(d.art){state.album=state.song='';state.artist=artK(d.art);state.limit=60;render();scrollTo(0,0);enter()}
    else if('back' in d){if(state.song)state.song='';else if(state.album)state.album='';else if(state.artist)state.artist='';else if(state.list)state.list='';else if(state.tab==='Buscar')state.sub1='';else if(inB())state.tab='Buscar';const p=PLACE.get(where());if(p){state.limit=p.limit;if(p.tb)OPEN.tb=p.tb}render();if(p)putBack(p);enter()}
    else if(d.lookup){if(state.tab!=='Buscar'||state.song||state.album||state.artist)state.term='';else PLACE.set(where(),{limit:state.limit,...scrolls()});state.album=state.artist=state.song=state.list='';state.tab='Buscar';state.sub1='add';render();scrollTo(0,0);enter();
      const f=$('#find');f.q.value=d.lookup;search(f)}
    else if(d.pick)pick(+d.pick);
    else if(d.tab&&d.tab!==state.tab&&onPage()&&PAGES.includes(d.tab)){msg('');goPage(d.tab)}
    else if(d.tab){swStop();state.album=state.artist=state.song=state.term=state.list='';state.sub1='';state.tab=d.tab;state.limit=60;msg('');render();scrollTo(0,0);enter();} // o teclado nunca abre sozinho: só ao tocar no campo
    else if(d.song){state.song=d.song;render();scrollTo(0,0);enter()}
    else if(d.alb){state.song='';state.album=d.alb;render();scrollTo(0,0);enter()}
    else if('more' in d)seeMore()
    else if('oldcopy' in d)exportOld();
    else if('backup' in d){
      exportBackup();
    }
  });
  // Enter abre o cartão ou a linha em foco, como um link
  document.addEventListener('keydown',e=>{if(e.key==='Enter'&&e.target.matches?.('[role=link]')){e.preventDefault();e.target.click()}});
  document.addEventListener('change',async e=>{
    const t=e.target;
    if(t.id==='files'){await importFiles([...t.files]);t.value=''}
    if(t.id==='restore'){
  await importBackup(t.files[0]);
      t.value='';
    }
  });
  document.addEventListener('input',e=>{
    if(e.target.id==='find-all'){clearTimeout(state.timer);$('[data-clr]').hidden=!e.target.value;state.timer=setTimeout(()=>findGo(e.target.value.trim()),200)}
    const soon=f=>{clearTimeout(state.timer);state.limit=60;state.timer=setTimeout(f,180)}; // espera a pessoa parar de digitar
    if(e.target.id==='sq'){state.songQuery=e.target.value;soon(()=>{if($('#sres'))renderSongs(ALLX)})}
    if(e.target.id==='aq'){state.artistQuery=e.target.value;soon(()=>{if($('#alist'))renderArtistList()})}
    if(e.target.id==='q'){state.query=e.target.value;soon(()=>{if($('#res'))renderAlbums(ALLX)})}
  });
}

/* ---------- atualização do app ---------- */
// O sw.js guarda cada versão inteira, separada das outras. A nova só assume quando você toca em Atualizar, ou ao fechar e abrir o app
function watchUpdates(){
  if(!('serviceWorker' in navigator)||!(location.protocol==='https:'||location.hostname==='localhost'))return;
  let mine=false;const sw=navigator.serviceWorker;
  sw.addEventListener('controllerchange',()=>{if(mine)location.reload()});
  const offer=w=>{if(!w||!sw.controller)return;
    const show=()=>{if($('#lock'))return setTimeout(show,2000);msg('Nova versão pronta.');$('#msg').insertAdjacentHTML('beforeend','<button type="button" data-upd>Atualizar</button>');
      $('[data-upd]').onclick=async()=>{if(await save()===false)return;mine=true;w.postMessage('assumir')}};show()};
  sw.register('sw.js',{updateViaCache:'none'}).then(r=>{offer(r.waiting);
    r.addEventListener('updatefound',()=>{const w=r.installing;w?.addEventListener('statechange',()=>{if(w.state==='installed')offer(w)})});
    document.addEventListener('visibilitychange',()=>{if(!document.hidden)r.update().catch(()=>{})})}).catch(()=>{});
}

/* ---------- abertura ---------- */
// a ordem importa: quando dois módulos escutam o mesmo evento, vale a ordem de registro
initGlobeData();
initNavigation();
initScreens();
initUi();
initLayout();
initAdd();
initPrint();
initTable();
initDurManual();
initCoverEditor();
initCovers();
initCharts();
initMenu();
initVirtual();
initDiag();
initCopies();
initSyncPanel();
initLists();
initApp();
initGestures();

(async()=>{
  // funciona offline e pode ser instalado (só em endereço https, não abrindo o arquivo direto)
  watchUpdates();
  // pede ao navegador para não apagar os dados sozinho
  try{navigator.storage?.persist?.()}catch(e){}
  state.db=await openDB();
  for(const k of Object.keys(S))if(k!=='plays')S[k]=await dbGet(k)||{};
  await loadPlays();
  state.OLDC=await dbGet('countries')||{};
  if(!S.cfg.cv2){for(const k in S.covers)if(/mzstatic\.com/.test(S.covers[k]))delete S.covers[k];S.cfg.cv2=1;await save('covers','cfg')}
  if(!S.cfg.vis1){S.cfg.o_capas=S.cfg.o_fotos=true;S.cfg.vis1=1;await save('cfg')}
  if(!S.cfg.sk0){for(const [k,p] of Object.entries(S.plays))if(/^a\|\d{8}\|/.test(k)&&!p[4])editPlay(k,p=>{p[4]=1});S.cfg.sk0=1;await save('plays','cfg')}
  if(!S.cfg.ap1){for(const k in S.covers)if(k.startsWith('@')&&/mzstatic\.com/.test(S.covers[k]))delete S.covers[k];S.cfg.ap1=1;await save('covers','cfg')}
  mosaico.thLoad();
  rebuild();if(!ALL.length){state.tab='Opções';state.autoImp=true}
  render();
  setTimeout(()=>autoDurations(),6000);
  // sincroniza ao abrir, ao voltar para o app, quando a internet volta e a cada 30 s com o app aberto
  // abre sempre na tela de entrada; a sincronização começa depois de desbloquear
  if(sbOn()){showLock();resumeLogin()}
  // outra aba trocou de conta: esta ainda tem os dados da anterior na memória
  addEventListener('storage',e=>{if(e.key==='mbx-owner'&&e.newValue&&e.oldValue!==e.newValue){state.db=null;location.reload()}});
  opened();
  document.addEventListener('visibilitychange',()=>{if(!sess)return;if(!document.hidden)queueSync(0);else if(dirty.size||pend.size)sync()}); // ao sair, sobe já: a aba anônima perde o que não subiu
  addEventListener('online',()=>{if(sess)queueSync(0)});
  setInterval(()=>{if(!document.hidden&&sess&&!syncing)sync()},30000);
  if(!state.db)msg('Este navegador não está deixando salvar dados. Tente no Chrome ou Firefox.');
})();
