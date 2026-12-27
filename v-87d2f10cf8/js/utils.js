// Utilidades sem dependência das telas: textos, datas, números, avisos

export const $=s=>document.querySelector(s);

export const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));

export const norm=s=>String(s||'').toLowerCase().trim();

let msgTimer;
// ícone do aviso (style.css): 'ok' deu certo, 'er' deu errado, '' em andamento ou só um lembrete
const msgKind=t=>/ (entrou em|saiu de) “/.test(t)?'ok':/^(erro|problema|não|sem |falta|este navegador|duração inv|dê um|ess[ae] )/i.test(t)?'er'
  :/^(\p{L}+ndo[ …].*…|nova versão|segure|seu último|você ainda|ainda não)/iu.test(t)?'':'ok';
export const msg=t=>{const m=$('#msg');clearTimeout(msgTimer);m.className=t?msgKind(String(t)):'';m.textContent=t;
  if(t)msgTimer=setTimeout(()=>{m.classList.add('out');msgTimer=setTimeout(()=>{m.textContent='';m.className=''},calm.matches?0:160)},9000)};

// devolve true se salvou, false se não deu (o iPhone exige um novo toque) e null se a pessoa fechou sem salvar
// salvar arquivo: no iPhone/iPad abre o menu de compartilhar (Salvar em Arquivos, AirDrop…),
// porque o download comum trava quando o app está aberto pela tela de início
export function saveFile(name,blob){
  const touch=navigator.maxTouchPoints>0;
  try{const f=new File([blob],name,{type:blob.type});
    if(touch&&navigator.canShare?.({files:[f]}))return navigator.share({files:[f],title:name}).then(()=>true,e=>e?.name==='AbortError'?null:false)}catch(e){}
  const a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download=name;
  document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(a.href),10000);return Promise.resolve(true);
}

export const canZip=typeof CompressionStream!=='undefined'&&typeof DecompressionStream!=='undefined';

export const toB64=b=>new Promise((ok,no)=>{const f=new FileReader();f.onload=()=>ok(String(f.result).split(',')[1]||'');f.onerror=no;f.readAsDataURL(b)});

export const unB64=t=>{const b=atob(t),u=new Uint8Array(b.length);for(let i=0;i<b.length;i++)u[i]=b.charCodeAt(i);return u};

export const zip=async t=>toB64(await new Response(new Blob([t]).stream().pipeThrough(new CompressionStream('gzip'))).blob());

export const unzipT=async(...p)=>new Response(new Blob(p.map(unB64)).stream().pipeThrough(new DecompressionStream('gzip'))).text();

export async function pool(n,list,fn){let i=0;await Promise.all(Array.from({length:Math.min(n,list.length)},async()=>{while(i<list.length)await fn(list[i++])}))}

// tempo em texto curto (3M 24D 5H), no mesmo tamanho dos outros números
export function durTxt(min){
  min=Math.round(min);const days=Math.floor(min/1440);
  const parts=[[Math.floor(days/365),'A'],[Math.floor(days%365/30),'M'],[days%365%30,'D'],[Math.floor(min%1440/60),'H']].filter(x=>x[0]);
  return parts.length?parts.map(([n,u])=>num(n)+u).join(' '):'&lt;1H';
}

export const hue=s=>[...s].reduce((a,c)=>(a*31+c.charCodeAt(0))%360,7);

export const okImg=u=>/^https:\/\/[^'"()\s<>]+$/.test(u||'');

export const coll=new Intl.Collator('pt-BR',{sensitivity:'base',numeric:true});

export const lzName=s=>String(s||'').normalize('NFKD').replace(/[̀-ͯ]/g,'').toLowerCase().replace(/\s+(&|e|and|y)\s+/g,' and ').replace(/[^\p{L}\p{N}]+/gu,'');

// SoundCloud: só por link (a busca deles exige assinatura Artist Pro)
export const fmtTime=ms=>{const s=Math.round(ms/1000),h=Math.floor(s/3600),m=Math.floor(s%3600/60),r=String(s%60).padStart(2,'0');return h?`${h}:${String(m).padStart(2,'0')}:${r}`:`${m}:${r}`};

/* ---------- Wikidata (estilos dos artistas) ---------- */
export const sleep=ms=>new Promise(r=>setTimeout(r,ms));

export const titleCase=n=>n.toLowerCase().replace(/(^|[\s\-\/(])(\p{L})/gu,(m,a,b)=>a+b.toUpperCase());

// palavras pequenas em minúsculo no meio do nome: "Tyler, the Creator", "Florence and the Machine"
const smallWords=n=>n.replace(/(?!^)\b(The|Of|And|A|An|In|On|At|To|For|De|Da|Do|Das|Dos|E|La|Los|Las|El|Y)\b/g,w=>w.toLowerCase());

export const cleanName=n=>String(n||'').replace(/[\\"\n\r]/g,' ').replace(/\s+/g,' ').trim();

export const caseVariants=c=>c?[...new Set([c,titleCase(c),smallWords(titleCase(c)),smallWords(c),c.toLowerCase(),c.toUpperCase()])]:[];

export const WDL=['domingo','segunda','terça','quarta','quinta','sexta','sábado'];

export const MO=['jan','fev','mar','abr','mai','jun','jul','ago','set','out','nov','dez'];

export const MOL=['janeiro','fevereiro','março','abril','maio','junho','julho','agosto','setembro','outubro','novembro','dezembro'];

export const dkey=d=>`${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`;

export const pday=s=>{const [y,m,d]=String(s).split('-').map(Number);return new Date(y,m-1,d)};

export const dshort=d=>`${d.getDate()} ${MO[d.getMonth()]} ${d.getFullYear()}`;

export const pct=(v,t)=>num(t?Math.round(v/t*1000)/10:0),pct1=(v,t)=>(t?v/t*100:0).toLocaleString('pt-BR',{minimumFractionDigits:1,maximumFractionDigits:1});

// minutos em texto: 45 min · 3 h 20 min · 1.234 h
export function hm(min){min=Math.round(min);if(min<60)return num(min)+' min';const h=Math.floor(min/60),m=min%60;return h>=100?num(h)+' h':`${h} h${m?' '+m+' min':''}`}

// período curto: "28 abr – 14 jul 2017" (mesmo ano) ou "dez 2017 – jan 2018" (anos diferentes)
const drange=(a,b)=>a.getFullYear()===b.getFullYear()?`${a.getDate()} ${MO[a.getMonth()]} – ${dshort(b)}`:`${MO[a.getMonth()]} ${a.getFullYear()} – ${MO[b.getMonth()]} ${b.getFullYear()}`;

// período do relatório: "1 – 31 dez 2026", "1 jan – 31 dez 2026" ou "20 dez 2025 – 5 jan 2026"
export const rspan=(a,b)=>{const y=a.getFullYear()===b.getFullYear(),m=y&&a.getMonth()===b.getMonth();
  return m&&a.getDate()===b.getDate()?dshort(a):`${a.getDate()}${m?'':' '+MO[a.getMonth()]}${y?'':' '+a.getFullYear()} – ${dshort(b)}`};

// sempre número: um texto vindo do arquivo ou da nuvem passaria inteiro para a tela
export const num=n=>Number(n).toLocaleString('pt-BR');

// tempo em formato curto: 1a 4m 6d 12h (só as partes que não forem zero)
function durHTML(min){
  min=Math.round(min);const days=Math.floor(min/1440);
  // só anos, meses, dias e horas (sem minutos); menos de 1 hora aparece como <1h
  const parts=[[Math.floor(days/365),'a'],[Math.floor(days%365/30),'m'],[days%365%30,'d'],[Math.floor(min%1440/60),'h']].filter(x=>x[0]);
  if(!parts.length)return '<div class="dur"><span><b>&lt;1</b><i class="un">h</i></span></div>';
  return '<div class="dur">'+parts.map(([n,u])=>`<span><b>${num(n)}</b><i class="un">${u}</i></span>`).join('')+'</div>';
}

// o teclado de números do iPhone não tem ":", então 345 é 3:45 e 1230 é 12:30
export const parseTime=s=>{if(/^\s*\d{1,2}\s*$/.test(s||'')&&+s<=20)s=s+':00';if(/^\s*\d{3,4}\s*$/.test(s||''))s=String(s).trim().replace(/(\d\d)$/,(m,x)=>+x<60?':'+x:':?');const a=String(s||'').trim().replace(/[,.]/g,':').split(':').map(Number);return a.some(n=>!(n>=0))?0:a.reduce((t,n)=>t*60+n,0)*1000};

export const nOf=(n,um,mais)=>`${num(n)} ${n===1?um:mais}`;

export const calm=matchMedia('(prefers-reduced-motion:reduce)');
