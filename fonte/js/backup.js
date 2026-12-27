// Backup: criar, conferir e restaurar
import {copiesHTML, fileSaved, safetyCopy} from './copies.js';
import {ask} from './ui.js';
import {Sum, pieces, sumOf} from './checksum.js';
import {rebuild} from './library.js';
import {putOldC} from './places.js';
import {migInfo, oldCopy, putPlay} from './plays.js';
import {render} from './screens.js';
import {S, state} from './state.js';
import {loadPrefs, save} from './sync.js';
import {$, msg, num, okImg, saveFile} from './utils.js';

export async function build(data){
  const parts=['{'],sum=new Sum(),n={};
  for(const st of Object.keys(data)){
    n[st]=Object.keys(data[st]).length;parts.push(JSON.stringify(st),':{');let first=true;
    for await(const t of pieces(data[st])){parts.push(first?'':',',t);first=false;await sum.add(st,t)}
    parts.push('},');
  }
  parts.push('"_backup":',JSON.stringify({v:2,em:new Date().toISOString(),n,sha:await sum.end()}),'}');
  return {blob:new Blob(parts,{type:'application/json'}),n};
}
// abre o arquivo pronto e refaz a conta: só é entregue se der para ler tudo de volta
function check(blob){
  return new Promise(res=>{
    const here=async()=>{try{const j=JSON.parse(await blob.text()),r=await sumOf(j);res(r.sha===j._backup.sha)}catch(e){res(false)}};
    let w;try{w=new Worker(new URL('./backup-worker.js',import.meta.url),{type:'module'})}catch(e){return here()}
    w.onmessage=e=>{w.terminate();if(e.data.err)here();else res(e.data.ok)};w.onerror=()=>{w.terminate();here()};w.postMessage(blob);
  });
}
let busy=false;
async function give(name,data){
  if(busy)return;busy=true;msg('Preparando o backup…');
  try{
    const {blob,n}=await build(data);
    if(!await check(blob))throw new Error('o arquivo criado não passou na conferência');
    const said=`Backup conferido: ${num(n.plays)} ${n.plays===1?'reprodução':'reproduções'}.`;msg(said);
    // o iPhone só abre o menu de salvar logo depois de um toque; se demorou, pede outro
    // a data do backup só vale se o arquivo foi mesmo salvo
    const put=async()=>{const r=await saveFile(name,blob);if(r){if(name.startsWith('backup'))fileSaved();return}
      msg(r===null?'Ainda não salvei o arquivo.':said);$('#msg').insertAdjacentHTML('beforeend','<button type="button" data-savebk>Salvar arquivo</button>');$('[data-savebk]').onclick=put};
    await put();
  }catch(e){console.error(e);msg('Não consegui criar o backup: '+e.message)}finally{busy=false}
}
export const exportBackup=()=>give('backup-diario-musical.json',{...S,countries:state.OLDC});
// o histórico como estava antes da mudança do banco, num arquivo que o app sabe restaurar
export async function exportOld(){const o=await oldCopy();if(!o)return msg('Não há cópia anterior neste aparelho.');return give('historico-antes-da-mudanca.json',{plays:o})}

const isObj=o=>!!o&&typeof o==='object'&&!Array.isArray(o),str=x=>typeof x==='string',num0=x=>Number.isFinite(x);
// prim: texto, número, sim/não ou vazio; flat: um prim, ou uma lista ou objeto só com eles
const prim=x=>x===null||['string','number','boolean'].includes(typeof x),opt=x=>x===undefined||prim(x),optStr=x=>x==null||str(x);
const BADK=new Set(['__proto__','constructor','prototype']),okKeys=o=>Object.keys(o).every(k=>!BADK.has(k));
const flat=x=>prim(x)||(Array.isArray(x)?x.every(prim):isObj(x)&&okKeys(x)&&Object.values(x).every(prim));
const okPlay=p=>Array.isArray(p)&&p.length>=6&&num0(p[0])&&p[0]>0&&p[0]<864e13&&[1,2,3,5].every(i=>str(p[i]))&&!!p[1]&&!!p[2]&&num0(p[4])&&p[4]>=0&&p.slice(6).every(prim);
// capa: endereço que o app aceita, 'none' (tirada à mão) ou vazio
const okCover=x=>x===''||x==='none'||str(x)&&okImg(x);
const okItem=y=>isObj(y)&&okKeys(y)&&['album','song','artist'].includes(y.kind)&&str(y.k)&&opt(y.n);
const okList=x=>isObj(x)&&okKeys(x)&&str(x.name)&&Array.isArray(x.items)&&x.items.every(okItem)&&optStr(x.desc)&&optStr(x.banner)&&opt(x.t)&&(x.bpos==null||isObj(x.bpos)&&flat(x.bpos));
// o que cada parte do arquivo pode conter. Parte sem regra aqui é ignorada
const OK={plays:okPlay,covers:okCover,artists:str,genre:str,tid:x=>str(x)||num0(x),ban:str,len:x=>num0(x)&&x>=0,lest:x=>num0(x)&&x>=0,alt:num0,cvm:num0,agen:x=>Array.isArray(x)&&x.every(str),
  lib:x=>Array.isArray(x)&&str(x[0])&&str(x[1])&&[2,3,5].every(i=>optStr(x[i]))&&x.every(prim),lists:okList,car:x=>isObj(x)&&num0(x.t)&&[x.ms,x.n].every(v=>v==null||num0(v))&&flat(x),
  geo:x=>x===''||x===0||Array.isArray(x)&&num0(x[0])&&num0(x[1])&&x.every(prim),countries:str,
  scm:x=>x===null||isObj(x)&&flat(x)&&optStr(x.a)&&(x.c==null||okCover(x.c)),cfg:(x,k)=>/^(nm|co)\|/.test(k)?str(x):flat(x),cvx:prim,deleted:prim,ratings:flat};
// Lê e confere o arquivo inteiro, sem mexer em nada
export async function readBackup(file){
  let j;try{j=JSON.parse(await file.text())}catch(e){throw new Error('o arquivo está incompleto ou não é um backup. Nada foi alterado.')}
  if(!isObj(j)||!isObj(j.plays))throw new Error('não é um backup deste app. Nada foi alterado.');
  if(j._backup){const r=await sumOf(j);if(r.sha!==j._backup.sha)throw new Error('o arquivo foi danificado ou editado. Nada foi alterado.')}
  const out={};let bad=0;
  for(const st of [...Object.keys(S),'countries']){if(j[st]===undefined||!OK[st])continue;if(!isObj(j[st])){bad++;continue}
    const f=OK[st],o=out[st]={};for(const k of Object.keys(j[st]))if(k!=='__proto__'&&f(j[st][k],k))o[k]=j[st][k];else bad++}
  const n=Object.keys(out.plays).length;if(!n&&Object.keys(j.plays).length)throw new Error('nenhuma reprodução do arquivo pôde ser lida. Nada foi alterado.');
  return {data:out,n,bad,sealed:!!j._backup};
}
// Restaurar JUNTA o arquivo com o diário atual: acrescenta o que falta e, no que existe nos dois, vale o arquivo. Nunca apaga o que já está aqui
export async function importBackup(file){
  try{
    msg('Conferindo o backup…');const {data:j,n,bad,sealed}=await readBackup(file);msg('');
    let add=0,chg=0;for(const k in j.plays){const p=S.plays[k];if(!p)add++;else if(JSON.stringify(p)!==JSON.stringify(j.plays[k]))chg++}
    const total=Object.keys(S.plays).length;
    if(!await ask('Juntar este backup ao diário?',`Reproduções no arquivo: ${num(n)}. Novas: ${num(add)}. A atualizar: ${num(chg)}. Já iguais: ${num(n-add-chg)}. Nada do diário atual é apagado${total?` (${num(total)} reproduções hoje)`:''}. Capas, listas e opções do arquivo valem no lugar das atuais, e o que você excluiu volta se estiver nele.${sealed?'':' É um arquivo antigo, sem selo de conferência: conferi o formato de cada item, mas não dá para saber se falta algum.'}${bad?` Itens com defeito, que ficam de fora: ${num(bad)}.`:''}`,{ok:'Juntar'}))return;
    await safetyCopy('antes de restaurar');
    for(const k in j.plays){const p=S.plays[k];if(!p||JSON.stringify(p)!==JSON.stringify(j.plays[k]))putPlay(k,j.plays[k])}
    for(const st of Object.keys(S))if(st!=='plays'&&st!=='deleted'&&j[st])Object.assign(S[st],j[st]);
    if(j.countries){Object.assign(state.OLDC,j.countries);putOldC();state.geoRev++}
    // o que está no arquivo deixa de contar como excluído; exclusões anotadas nele só valem para o que não existe aqui
    for(const st of ['plays','lib'])for(const k in j[st]||{})delete S.deleted[k];
    for(const k in j.deleted||{})if(!(k in S.plays)&&!(k in S.lib))S.deleted[k]=j.deleted[k];
    let miss=0;for(const k in j.plays)if(!(k in S.plays))miss++;
    rebuild();loadPrefs();const ok=await save(...Object.keys(S));render();
    if(!ok||miss||Object.keys(S.plays).length!==total+add)throw new Error(ok?'a conta final não bateu. Feche e abra o app antes de tentar de novo.':'o navegador não gravou os dados. Libere espaço e tente de novo.');
    msg(`Backup juntado ao diário: ${num(add)} ${add===1?'reprodução nova':'reproduções novas'}, ${num(total+add)} no total.`);
  }catch(e){console.error(e);msg('Erro ao restaurar: '+e.message)}
}

// ---------- tela ----------
const migHTML=()=>{const m=migInfo();return m?.antes?`<p class="mu">Banco novo em uso desde ${new Date(m.em).toLocaleDateString('pt-BR')}: ${num(m.iguais)} de ${num(m.antes)} reproduções conferidas na mudança.</p><p style="margin-bottom:0"><button class="lk mu" data-oldcopy>Baixar a cópia de antes da mudança</button></p>`:''};

export const backupHTML=()=>`<div class="card"><h2 style="margin-top:0">Backup</h2>
  <p class="mu">Com a sua conta, os dados já ficam na nuvem. O backup é uma cópia extra. Restaurar <b>junta</b> o arquivo ao diário atual: não apaga nem substitui tudo.</p>
  <div class="two"><button data-backup><svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 4v11M7 10l5 5 5-5M5 20h14"/></svg>Baixar</button><label class="btn"><svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 20V9M7 14l5-5 5 5M5 4h14"/></svg>Restaurar<input type="file" id="restore" class="vh" accept=".json"></label></div>${copiesHTML()}${migHTML()}</div>
`;
