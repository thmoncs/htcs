// Sincronização com o Supabase e retrato do diário na nuvem
import {lockMsg, rest, sbError, sess} from './auth.js';
import {sbOn} from './config.js';
import {BN} from './cover-editor.js';
import {dbGet, saveLocal, saveWith} from './database.js';
import {ALL, ALLX, libPlays, rebuild} from './library.js';
import {safetyCopy} from './copies.js';
import {inAdd, putBack, scrolls} from './navigation.js';
import {oldCountries, putOldC} from './places.js';
import {SORTS, VIEWS, render, setRank} from './screens.js';
import {allPending, cloudText, confirmed, fromCloud, healed, lostBlocks as lostPlays, setPlays, unsent} from './plays.js';
import {S, state} from './state.js';
import {drawSync, noteErr, noteOk} from './syncpanel.js';
import {$, canZip, msg, num, pool, sleep, unzipT, zip} from './utils.js';

// salva neste aparelho e avisa a sincronização que algo mudou
export function save(...keys){keys.forEach(k=>SYNC.includes(k)&&dirty.add(k));const p=saveLocal(...keys);if(sess&&sbOn())queueSync();return p}

// "Salvou" só aparece se salvou. Se falhou, fica na tela o aviso do erro (saveFailed). Sem banco no navegador, com conta aberta, o que vale é a nuvem
export const told=(ok,t)=>{if(ok||!state.db&&sess){msg(t);return true}if(!state.db)msg('Este navegador não deixou salvar. Isto some quando o app fechar.');return false};

const SYNC=['plays','ratings','covers','cfg','artists','deleted','lib','genre','agen','car','tid','cvx','len','lest','geo','ban','cvm','lists'];

// shadow = como cada item estava na última vez que bateu com a nuvem (para saber o que mudou). Os plays têm o controle deles em plays.js
export let dirty=new Set(),syncing=false,syncAgain=false,syncTimer,lastSync=0,sState='',sBad=false;

// stores que mudaram aqui por causa da nuvem, ou cuja marca mudou, e ainda não foram gravados
const unsaved=new Set(),marked=new Set();
// Grava o que desceu da nuvem e a marca de "conferido" juntos. A marca nunca vale sem os itens gravados:
// se valesse, na abertura seguinte eles pareceriam excluídos por você e seriam apagados da nuvem
async function keep(){
  if(!state.db||Date.now()-cold<19000)return;
  const l=[...unsaved],m=[...marked],sh=state.shadow,marks={sync2:{user:sh.user,pull:sh.pull,ls:sh.ls}};
  for(const st of new Set([...l,...m]))if(st!=='plays')marks['sh:'+st]=sh.data[st]||{};
  if(!await saveWith(['plays',...l.filter(k=>k!=='plays')],marks))throw new Error('não consegui salvar neste aparelho');
  l.forEach(k=>unsaved.delete(k));m.forEach(k=>marked.delete(k));healed();
}
// lê o que se sabia da nuvem (na 1ª vez, do formato antigo)
async function loadShadow(uid){
  const m=await dbGet('sync2'),old=m===undefined?await dbGet('shadow'):null,src=m||old,fresh=!src||src.user!==uid;
  const sh={user:uid,pull:fresh?'':src.pull||'',ls:fresh?0:src.ls,data:{}};
  if(!fresh)for(const st of SYNC)if(st!=='plays'){sh.data[st]=(m?await dbGet('sh:'+st):old.data?.[st])||{};if(old)marked.add(st)}
  if(fresh)allPending();
  // o aparelho perdeu parte dos dados: o que falta desce de novo, e nada é apagado da nuvem
  if(lostPlays){console.warn('faltavam dados neste aparelho: baixando de novo da nuvem');sh.pull='';for(const st of SYNC){const d=sh.data[st];for(const k in d)if(!(k in S[st])){delete d[k];marked.add(st)}}}
  return sh;
}

export const queueSync=(ms=1500)=>{clearTimeout(syncTimer);syncTimer=setTimeout(sync,ms)};

export const sSet=(t,bad=false)=>{sState=t;sBad=bad;updSyncBox();if(t&&state.opening)lockMsg(t.replace('Recebendo da nuvem…','Abrindo seu diário…'))};

// Outro aparelho pode terminar de gravar com um horário um pouco anterior ao que já li. Enquanto há movimento (e ao abrir),
// relê o último minuto; o que já chegou é reconhecido e ignorado
let movedAt=Date.now();
const overlap=t=>{const d=Date.parse(t);return !t||!d||Date.now()-movedAt>180000?t:new Date(d-60000).toISOString()};

export async function sync(force){
  if(!sbOn()||!sess||!state.db||($('#lock')&&force!==true))return;
  if(syncing){syncAgain=true;return}
  syncing=true;updSyncBox();
  try{
    if(!state.shadow){
      state.shadow=await loadShadow(sess.user.id);
      SYNC.forEach(k=>dirty.add(k)); // ao abrir o app, confere tudo uma vez
    }
    // 1) envia o que mudou aqui
    const rows=[];
    for(const st of dirty){if(st==='plays'){for(const x of unsent())rows.push({st,...x});continue}
      const sh=state.shadow.data[st]||={},cur=S[st]||{};
      for(const k in cur){const j=JSON.stringify(cur[k]);if(sh[k]!==j)rows.push({st,k,j,v:cur[k]})}
      for(const k in sh)if(!(k in cur))rows.push({st,k,del:true});
    }
    dirty.clear();
    // envia em pedaços de 1000, quatro pedaços ao mesmo tempo
    const parts=[];for(let i=0;i<rows.length;i+=1000)parts.push(rows.slice(i,i+1000));
    let sent=0,pi=0;
    await Promise.all(Array.from({length:Math.min(4,parts.length)},async()=>{
      while(pi<parts.length){const part=parts[pi++];
        await rest('kv?on_conflict=user_id,store,k',{method:'POST',headers:{Prefer:'resolution=merge-duplicates,return=minimal'},
          body:JSON.stringify(part.map(x=>({user_id:sess.user.id,store:x.st,k:x.k,v:x.del?null:x.v,deleted:!!x.del})))});
        for(const x of part){if(x.st==='plays'){confirmed(x.k,x.j);continue}const sh=state.shadow.data[x.st]||={};marked.add(x.st);if(x.del)delete sh[x.k];else sh[x.k]=x.j}
        sent+=part.length;if(rows.length>1000)sSet(`Enviando para a nuvem… ${num(sent)} de ${num(rows.length)}`);
      }
    }));
    if(rows.length)await keep();
    // 2) recebe o que mudou nos outros aparelhos
    const changed=new Set(unsaved),from=overlap(state.shadow.pull),PAGE=1000;let max=state.shadow.pull,got=0,news=0;
    const url='kv?select=store,k,v,deleted,updated_at&store=not.in.(snap,mz,countries)&order=updated_at.asc,store.asc,k.asc',since=t=>t?'&updated_at=gte.'+encodeURIComponent(t):'';
    const page=async(off,count,q=since(from))=>{
      const r=await rest(url+q,{headers:{Range:`${off}-${off+PAGE-1}`,'Range-Unit':'items',...(count?{Prefer:'count=exact'}:{})}});
      return {list:await r.json(),total:parseInt((r.headers.get('Content-Range')||'').split('/')[1])};
    };
    const apply=list=>{
      for(const x of list){
        if(x.updated_at>max)max=x.updated_at;
        if(!SYNC.includes(x.store))continue;
        if(x.store==='plays'){if(fromCloud(x.k,x.v,x.deleted)){changed.add('plays');unsaved.add('plays');news++}continue}
        const cur=S[x.store],sh=state.shadow.data[x.store]||={};
        const local=x.k in cur?JSON.stringify(cur[x.k]):undefined;
        if(local!==sh[x.k])continue; // mudou aqui e ainda não subiu: vale a daqui
        if(x.deleted){if(x.k in cur){news++;delete cur[x.k];changed.add(x.store);unsaved.add(x.store)}delete sh[x.k];marked.add(x.store)}
        else{const j=JSON.stringify(x.v);if(local!==j){news++;cur[x.k]=x.v;changed.add(x.store);unsaved.add(x.store)}if(sh[x.k]!==j){sh[x.k]=j;marked.add(x.store)}}
      }
      got+=list.length;
    };
    // Outro aparelho pode gravar durante a leitura: a linha mexida vai para o fim e as outras andam uma casa. Por isso cada pedaço
    // começa na última linha do anterior; se dois vizinhos não têm nenhuma linha em comum, o intervalo entre eles é lido de novo
    const STEP=PAGE-1,id=x=>x.updated_at+'|'+x.store+'|'+x.k,touch=(a,b)=>{const s=new Set(a.map(id));return b.some(x=>s.has(id(x)))};
    const serial=async(prev,off,q)=>{ // um pedaço por vez; se a lista andou, volta um pouco
      for(;;){const {list}=await page(off,false,q);
        if(prev&&off&&!touch(prev,list)){off=Math.max(0,off-200);continue}
        apply(list);if(list.length<PAGE)return;prev=list;off+=STEP;if(!q)sSet(`Recebendo da nuvem… ${num(got)} itens`)}
    };
    const first=await page(0,true);apply(first.list);
    if(first.list.length===PAGE){
      if(Number.isFinite(first.total)){
        const offs=[],L=[first.list];for(let o=STEP;o+1<first.total;o+=STEP)offs.push(o);
        // o que mudar depois deste ponto fica para a próxima leitura: um pedaço já lido pode ter ficado velho
        const top=(await page(first.total-1)).list[0]?.updated_at;
        let oi=0;
        await Promise.all(Array.from({length:Math.min(6,offs.length)},async()=>{
          while(oi<offs.length){const i=oi++,{list}=await page(offs[i]);L[i+1]=list;apply(list);sSet(`Recebendo da nuvem… ${num(Math.min(got,first.total))} de ${num(first.total)} itens`)}
        }));
        const G=L.filter(l=>l.length);
        for(let i=1;i<G.length;i++){const a=G[i-1],b=G[i];if(touch(a,b))continue;
          const [x,y]=[a.at(-1).updated_at,b.at(-1).updated_at].sort(),[,z]=[a[0].updated_at,b[0].updated_at].sort(),lo=x<z?x:z,hi=x<z?z:x;
          await serial(null,0,since(lo)+'&updated_at=lte.'+encodeURIComponent(hi))}
        if(top&&max>top){max=top;syncAgain=true}
      }else await serial(first.list,STEP); // o servidor não disse o total
    }
    if(!state.shadow.ls){const g0=got,m0=max;apply(await (await rest('kv?select=store,k,v,deleted,updated_at&store=eq.lists')).json());got=g0;max=m0;state.shadow.ls=1} // 1ª vez com listas neste aparelho
    if(max!==state.shadow.pull)movedAt=Date.now();
    state.shadow.pull=max;await keep();snCh+=rows.length+news;
    if(changed.size){if(Date.now()-cold<19000)await saveLocal(...changed);softRender()}
    lastSync=Date.now();noteOk();sSet('');oldCountries();
  }catch(e){console.error(e);SYNC.forEach(k=>dirty.add(k));const t=sbError(e.message);noteErr(t);sSet('Não sincronizou: '+t,true)}
  syncing=false;updSyncBox();
  if(syncAgain){syncAgain=false;queueSync(300)}
  else if(!sBad){snapSoon();libFill()}
}

// Diário de antes desta regra: as músicas da biblioteca sem play ganham 1. Só depois de receber tudo da nuvem,
// senão um aparelho novo, com a biblioteca já aqui e os plays ainda a caminho, contaria música que já tem play
let lfAll=null,lfOn=false;
async function libFill(){
  if(lfOn||lfAll===ALLX||!lastSync||state.opening||$('#lock')||Date.now()-cold<25000)return;lfAll=ALLX;if(!libPlays(true))return;
  lfOn=true;const uid=sess?.user.id;
  try{await safetyCopy('antes de contar a biblioteca');if(!uid||sess?.user.id!==uid||syncing){lfAll=null;return}
    rebuild();const n=libPlays();if(!n)return;const ok=await save('plays');softRender();lfAll=ALLX;
    told(ok,`${num(n)} ${n===1?'música da sua biblioteca estava sem play e agora conta':'músicas da sua biblioteca estavam sem play e agora contam'} 1.`);
  }finally{lfOn=false}
}

/* ---------- retrato do diário ---------- */
// o diário inteiro, compactado, num arquivo só na nuvem. Um aparelho vazio (ou uma aba anônima) abre dele em segundos,
// em vez de baixar item por item; depois a sincronização normal traz só o que mudou desde o retrato
let snCh=0,snMeta,snT=0,snTm=0,snBusy=false;

export const putKV=(store,list)=>rest('kv?on_conflict=user_id,store,k',{method:'POST',headers:{Prefer:'resolution=merge-duplicates,return=minimal'},body:JSON.stringify(list.map(([k,v])=>({user_id:sess.user.id,store,k,v,deleted:false})))});

export const getKV=async(store,k)=>(await (await rest(`kv?select=v&store=eq.${store}&deleted=eq.false&k=eq.${encodeURIComponent(k)}`)).json())[0]?.v;

function snapSoon(){clearTimeout(snTm);if(!canZip||!ALL.length||snBusy)return;
  snTm=setTimeout(snapSave,Math.max(12000,snT+6e5-Date.now()))}

async function snapSave(){
  if(snBusy||syncing||dirty.size||!sess||!state.shadow?.pull||$('#lock')||document.hidden)return;
  snBusy=true;const uid=sess.user.id;
  try{
    if(snMeta===undefined)snMeta=await getKV('snap','meta')||null;
    // só refaz quando muita coisa mudou, ou quando o retrato ficou velho
    if(snMeta&&snCh<800&&Date.parse(state.shadow.pull)-Date.parse(snMeta.pull)<3*864e5)return;
    const pull=state.shadow.pull,out=['{"data":{'];let a=0;
    for(const st of SYNC){const pl=st==='plays',d=pl?S.plays:state.shadow.data[st];if(!d)continue;out.push(a++?',':'',JSON.stringify(st),':{');let b=0,i=0;
      for(const k in d){if(pl&&++i%5000===0)await sleep(0);const v=pl?cloudText(k):d[k];if(v!==undefined)out.push(b++?',':'',JSON.stringify(k),':',v)}out.push('}')}
    out.push('},"old":',JSON.stringify(state.OLDC),'}');
    const n0=snCh,z=await zip(out.join('')),slot=snMeta?.slot==='a'?'b':'a',parts=[];for(let i=0;i<z.length;i+=6e5)parts.push([slot+parts.length,z.slice(i,i+6e5)]);
    await pool(3,parts,p=>putKV('snap',[p]));if(sess?.user.id!==uid)return;
    const m={slot,n:parts.length,len:z.length,pull};await putKV('snap',[['meta',m]]);snMeta=m;snCh-=n0;snT=Date.now();
  }catch(e){console.warn('retrato',e);snT=Date.now()}finally{snBusy=false}
}

export let cold=0; // hora em que o diário veio da nuvem para um aparelho vazio

export async function snapOpen(mP){
  if(!canZip)return false;
  const m=snMeta=await mP||null;if(!m)return false;
  const P=[];let done=0;
  await pool(6,Array.from({length:m.n},(_,i)=>i),async i=>{P[i]=await getKV('snap',m.slot+i);lockMsg(`Abrindo seu diário… ${Math.round(++done/m.n*100)}%`)});
  const z=P.join('');if(z.length!==m.len)return false;
  // cada pedaço tem tamanho múltiplo de 4, então dá para abrir um por um
  const j=JSON.parse(await unzipT(...P));
  const sh={user:sess.user.id,pull:m.pull,data:{}};
  for(const st of SYNC){const d=j.data[st]||{};if(st==='plays'){setPlays(d,true);continue}const x=sh.data[st]={};for(const k in d)x[k]=JSON.stringify(d[k]);S[st]=d}
  state.OLDC=j.old||{};state.shadow=sh;dirty.clear();
  // guarda no aparelho só depois, com calma: na aba privada isso se perde mesmo, e agora travaria a abertura
  cold=Date.now();const uid=sess.user.id;
  setTimeout(()=>{if(sess?.user.id!==uid)return;Object.keys(S).forEach(k=>unsaved.add(k));keep().then(()=>{putOldC();if(Object.keys(state.OLDC).length)try{localStorage.setItem('mbx-paises',uid)}catch(e){}})},20000);
  return true;
}

// jeito de ver e ordem das listas também ficam na conta
export const savePrefs=()=>{S.cfg.pview=state.view;S.cfg.psort=state.sortBy;S.cfg.prank=state.rankBy;save('cfg')};

export function loadPrefs(){if(VIEWS.includes(S.cfg.pview))state.view=S.cfg.pview;if(SORTS.some(x=>x[0]===S.cfg.psort))state.sortBy=S.cfg.psort;setRank(S.cfg.prank);
  try{localStorage.setItem('htcs-view2',state.view);localStorage.setItem('htcs-sort',state.sortBy)}catch(e){}}

// atualiza a tela com o que chegou, sem apagar o que você está digitando
export function softRender(){
  rebuild();if(state.CP){state.CP.wait=true;return}if(BN){BN.wait=true;return} // escolhendo o banner: atualiza a tela depois
  const a=document.activeElement;
  if(inAdd()||(a&&/^(INPUT|TEXTAREA|SELECT)$/.test(a.tagName)&&true))return;
  const p=scrolls();render();putBack(p); // quem estava no meio da lista continua no mesmo ponto
}

// o desenho mora em syncpanel.js; o nome fica aqui porque outros módulos importam daqui
export const updSyncBox=()=>drawSync();
