// Durações preenchidas pela pessoa: digitando na lista ou por uma tabela. Ficam em S.len, como as que a busca automática acha
import {lateReport, reRenderReport} from './charts.js';
import {safetyCopy} from './copies.js';
import {durBusy} from './durations.js';
import {ALL, baseTitle, group, rebuild, skn, songKey} from './library.js';
import {S} from './state.js';
import {durMap} from './stats.js';
import {save, told} from './sync.js';
import {duration, heading, sheetsOf} from './table.js';
import {tabelaDur} from './table-model.js';
import {ask, det} from './ui.js';
import {$, esc, fmtTime, lzName, msg, nOf, norm, num, parseTime, saveFile} from './utils.js';

const STEP=60,MAXD=864e5;
export let ndMax=STEP; // quantas músicas a lista mostra antes de "Ver mais"

// só tem a média (não foi achada em catálogo nenhum): conta como sem duração, porque é a que mais precisa de alguém para preencher
const guess=(k,dm)=>!S.len[k]&&!!S.lest[k]&&dm.get(k)===+S.lest[k];
// as sem nada primeiro, depois as que usam a média; em cada grupo, da mais ouvida para a menos
function missing(plays,dm){
  const l=group(plays.filter(p=>{const k=skn(p);return !dm.get(k)||guess(k,dm)}),songKey).sort((a,b)=>b.n-a.n);
  return [...l.filter(o=>!dm.get(o.k)),...l.filter(o=>dm.get(o.k))];
}

export function noDurHTML(plays,dm){
  const list=missing(plays,dm);if(!list.length)return '';
  return det('nodur',`Músicas sem duração (${num(list.length)})`,
    `<p class="mu">${durBusy?'Buscando as durações sozinho, pode continuar usando o app…':'O app busca sozinho. Se preferir, digite aqui (3:45 ou 345) ou baixe a tabela, preencha e envie de volta.'}</p>
    <div class="chips" style="margin-bottom:12px" data-nd="${list.length}"><button type="button" data-autodur>${durBusy?'Buscando…':'Buscar agora'}</button><button type="button" data-durdown>Baixar tabela</button><button type="button" data-durup>Enviar tabela</button></div>
    <input type="file" id="durfile" class="vh" tabindex="-1" aria-hidden="true" accept=".xlsx,.xls,.csv,.tsv">`+
    list.slice(0,ndMax).map(o=>{const m=dm.get(o.k),t=baseTitle(o.p[2]);return `<div class="row" style="align-items:center"><span class="st" style="flex:1;min-width:0">${esc(t)}<div class="mu">${esc(o.p[1])} · ${num(o.n)}×${m?` · usando a média (${fmtTime(m)})`:''}</div></span><input type="text" inputmode="numeric" autocomplete="off" maxlength="8" placeholder="3:45" aria-label="Duração de ${esc(t)}" data-dur="${esc(o.k)}" style="width:84px;flex:none;padding:0 8px;text-align:center"></div>`}).join('')
    +(list.length>ndMax?`<p><button type="button" data-durmais>Ver mais ${num(Math.min(STEP,list.length-ndMax))} de ${num(list.length-ndMax)}</button></p>`:''),false);
}

// digitou: grava na hora. A linha continua na tela até a lista ser refeita, para dar tempo de corrigir
async function typed(i){
  const k=i.dataset.dur,v=i.value.trim();if(v===(i.dataset.ok||''))return;
  const ms=v?parseTime(v):0;
  if(v&&!(ms>0&&ms<=MAXD)){msg('Duração inválida. Use minutos e segundos, como 3:45.');return}
  if(ms){S.len[k]=ms;i.value=fmtTime(ms);i.dataset.ok=i.value}else{delete S.len[k];delete i.dataset.ok} // apagou o que tinha acabado de digitar
  const d=i.closest('details'),n=+d?.querySelector('[data-nd]')?.dataset.nd,h=d?.querySelector('summary h2');
  if(h&&n)h.textContent=`Músicas sem duração (${num(n-d.querySelectorAll('[data-dur][data-ok]').length)})`;
  rebuild();told(await save('len'),ms?`Duração salva: ${fmtTime(ms)}.`:'Duração apagada.');
}

function download(){
  const l=missing(ALL,durMap()); // de todo o diário, não só do período aberto
  return saveFile('duracoes-htcs.xlsx',tabelaDur(l.map(o=>[o.p[2],o.p[1],o.p[3]||''])));
}

async function upload(f){
  try{
    msg('Lendo a tabela…');
    const h=(await sheetsOf(f)).map(heading).find(Boolean);
    if(!h)throw new Error('não achei as colunas. A primeira linha precisa ter Música, Artista e Duração');
    if(!['du','sg','ms'].some(k=>k in h.m))throw new Error('não achei a coluna Duração');
    // acha a música pelo nome exato; senão, sem contar acento, maiúscula e pontuação (se só uma do diário combinar)
    const dm=durMap(),have=new Set(),loose=new Map(),lz=(ar,tr)=>lzName(ar)+'|'+lzName(baseTitle(tr));
    for(const o of group(ALL,songKey)){have.add(o.k);const q=lz(o.p[1],o.p[2]);loose.set(q,loose.has(q)?'':o.k)}
    const got=new Map();let empty=0,bad=0,lost=0,had=0;
    for(const r of h.body){
      const g=k=>String(r[h.m[k]]??''),ar=g('ar'),tr=g('tr');if(!ar.trim()||!tr.trim())continue;
      if(!['du','sg','ms'].some(k=>k in h.m&&g(k).trim())){empty++;continue}
      const ms=duration(r,h.m);if(!(ms>0&&ms<=MAXD)){bad++;continue}
      const k0=norm(songKey([0,ar,tr])),k=have.has(k0)?k0:loose.get(lz(ar,tr));if(!k){lost++;continue}
      if(dm.get(k)&&!S.len[k]&&!guess(k,dm)){had++;continue} // a duração veio do seu histórico: não muda
      if(+S.len[k]!==ms)got.set(k,ms);
    }
    msg('');
    const obs=[empty&&nOf(empty,'linha está sem duração','linhas estão sem duração'),bad&&nOf(bad,'duração não foi entendida','durações não foram entendidas'),lost&&nOf(lost,'música não está no seu diário','músicas não estão no seu diário'),had&&nOf(had,'já tem a duração do seu histórico','já têm a duração do seu histórico')].filter(Boolean).join('; ');
    if(!got.size)return msg(`Não há nada novo para preencher${obs?`: ${obs}`:''}.`);
    if(!await ask(`Preencher ${nOf(got.size,'duração','durações')}?`,obs?`Ficam de fora: ${obs}.`:'Todas as linhas da tabela foram reconhecidas.',{ok:'Preencher'}))return;
    await safetyCopy('antes de importar durações');
    for(const [k,ms] of got)S.len[k]=ms;
    rebuild();const ok=await save('len');document.activeElement?.blur?.();reRenderReport();told(ok,`${nOf(got.size,'duração preenchida','durações preenchidas')}.`);
  }catch(e){console.error(e);msg('Erro na tabela: '+e.message+'.')}
}

export function initDurManual(){
  // ao sair do campo, e não no 'change': ele não dispara quando se apaga um valor que o app reescreveu
  document.addEventListener('focusout',e=>{if(e.target.matches?.('[data-dur]')){typed(e.target);setTimeout(lateReport,300)}});
  document.addEventListener('change',e=>{const t=e.target;if(t.id==='durfile'){const f=t.files[0];t.value='';if(f)upload(f)}});
  // Enter grava e passa para a próxima
  document.addEventListener('keydown',e=>{if(e.key!=='Enter'||!e.target.matches?.('[data-dur]'))return;e.preventDefault();
    const l=[...document.querySelectorAll('[data-dur]')],n=l[l.indexOf(e.target)+1];n?n.focus():e.target.blur()});
  document.addEventListener('click',e=>{
    if(e.target.closest('[data-durdown]'))download();
    if(e.target.closest('[data-durup]'))$('#durfile')?.click();
    if(e.target.closest('[data-durmais]')){document.activeElement?.blur?.();ndMax+=STEP;reRenderReport()} // no iPhone, tocar num botão não tira o foco do campo
  });
}
