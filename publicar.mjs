// Monta o que vai para o site:  node publicar.mjs fonte .
// js/ e style.css vão para uma pasta com o nome da versão (v-xxxxxxxx). index.html e sw.js apontam só para ela,
// então uma página nunca carrega metade de uma versão e metade de outra, nem sem Service Worker.
// O manifesto e os ícones são copiados sozinhos. Se faltar algum, ou se um caminho estiver errado, para antes de mexer no site.
// Tudo é montado e conferido em .publicando e só depois trocado de lugar; se a troca falhar no meio, o site volta a ser como estava.
// As duas versões anteriores ficam no site (versoes.json, da mais nova para a mais velha), para as abas que ainda estão abertas nelas.
import fs from 'fs';import path from 'path';import vm from 'vm';import {createHash} from 'crypto';
const [src='fonte',out='.']=process.argv.slice(2),sha=b=>createHash('sha256').update(b).digest('hex'),die=t=>{console.error('ERRO: '+t+'. Nada foi publicado.');process.exit(1)};
const at=f=>path.join(src,f),read=f=>{if(!fs.existsSync(at(f)))die('falta '+f+' em '+src);return fs.readFileSync(at(f))};
const walk=d=>fs.readdirSync(d,{withFileTypes:true}).flatMap(e=>e.isDirectory()?walk(path.join(d,e.name)):[path.join(d,e.name)]);
if(path.resolve(src)===path.resolve(out))die('a pasta de origem e a do site são a mesma');
const html0=read('index.html')+'',sw0=read('sw.js')+'';
for(const m of ["'__VERSAO__'","{/*__ARQUIVOS__*/}","[/*__EXTRAS__*/]"])if(sw0.split(m).length!==2)die('o sw.js de '+src+' precisa ter o marcador '+m+' uma única vez (não use o sw.js já publicado)');
const files=['style.css',...walk(at('js')).map(f=>path.relative(src,f).split(path.sep).join('/'))].sort(),body=new Map(files.map(f=>[f,read(f)]));
for(const f of files)if(/[#?%\\]/.test(f))die('o nome '+f+' não funciona em endereço de site');
// tudo que o index.html e o manifesto citam fora de js/ e style.css
const links=[...html0.matchAll(/<(?:link|script)[^>]+(?:href|src)="(?!https?:)([^"]+)"/g)].map(m=>m[1]),own=links.filter(l=>/^(js\/|style\.css)/.test(l)),pub=new Set(links.filter(l=>!own.includes(l)));
for(const l of own)if(!body.has(l))die('index.html cita '+l+', que não existe');
const man=[...pub].find(l=>/\.webmanifest/.test(l));if(!man)die('index.html não cita o manifesto');
let mj;try{mj=JSON.parse(read(man.split('?')[0]))}catch(e){die('o manifesto não é um JSON válido')}
if(!mj.icons?.length)die('o manifesto não tem ícones');for(const i of mj.icons)pub.add(i.src);
const loose=[...new Set([...pub].map(l=>l.split('?')[0]))].sort();for(const f of loose){if(/^(\/|\.\.(\/|$))/.test(path.posix.normalize(f)))die(f+' fica fora do site');body.set(f,read(f))}
// ícones PNG: o tamanho de verdade (cabeçalho IHDR) tem de ser um dos declarados no manifesto
for(const {src:s,type:t,sizes:z} of mj.icons){const f=s.split('?')[0],b=body.get(f);if(t!=='image/png'&&!/\.png$/i.test(f))continue;
 if(b.length<33||b.toString('latin1',0,8)!=='\x89PNG\r\n\x1a\n'||b.toString('latin1',12,16)!=='IHDR')die('o ícone '+f+' não é um PNG');
 const real=b.readUInt32BE(16)+'x'+b.readUInt32BE(20),decl=(z||'any').toLowerCase().trim().split(/\s+/);if(!decl.includes('any')&&!decl.includes(real))die('o ícone '+f+' tem '+real+', mas o manifesto diz '+z)}
const ver='v-'+sha(html0+sw0+[...body].map(([f,b])=>f+sha(b)).join()).slice(0,10),list={};
const html=html0.replace(/(href|src)="(js\/|style\.css)/g,`$1="${ver}/$2`);
const sw=sw0.replace("'__VERSAO__'",JSON.stringify(ver)).replace("{/*__ARQUIVOS__*/}",()=>{for(const f of files)list[ver+'/'+f]=sha(body.get(f));list['index.html']=sha(html);return JSON.stringify(list,null,1)}).replace("[/*__EXTRAS__*/]",()=>JSON.stringify([...pub]));
if(/__(VERSAO|ARQUIVOS|EXTRAS)__/.test(sw))die('o sw.js mudou e não foi preenchido');
try{new vm.Script(sw)}catch(e){die('o sw.js gerado tem erro de sintaxe ('+e.message+')')}
// versões que ficam: a nova, a que está no ar e as da lista, até três
const V=/^v-[0-9a-f]{10}$/,to=f=>path.join(out,f),dir=d=>fs.existsSync(to(d))&&fs.statSync(to(d)).isDirectory(),tenta=(f,d)=>{try{return f()}catch(e){return d}};
const noAr=tenta(()=>fs.readFileSync(to('sw.js'),'utf8').match(/VERSAO\s*=\s*"([^"]*)"/)[1]),ant=tenta(()=>JSON.parse(fs.readFileSync(to('versoes.json'),'utf8')));
const keep=[...new Set([ver,...[noAr,...(Array.isArray(ant)?ant:[])].filter(d=>typeof d==='string'&&V.test(d)&&dir(d))])].slice(0,3);
// 1. monta em .publicando/novo
const tmp=to('.publicando'),nv=f=>path.join(tmp,'novo',f),old=f=>path.join(tmp,'volta',f),apaga=d=>fs.rmSync(d,{recursive:true,force:true});
process.on('exit',()=>tenta(()=>apaga(tmp)));
const put=(f,b)=>{fs.mkdirSync(path.dirname(nv(f)),{recursive:true});fs.writeFileSync(nv(f),b)};
try{apaga(tmp);for(const f of files)put(ver+'/'+f,body.get(f));for(const f of loose)put(f,body.get(f));put('versoes.json',JSON.stringify(keep)+'\n');put('index.html',html);put('sw.js',sw)}catch(e){die('não deu para montar a publicação ('+e.message+')')}
// 2. confere o que foi gravado, pela lista que está dentro do sw.js gerado
const falha=tenta(()=>{const w=fs.readFileSync(nv('sw.js'),'utf8'),h=fs.readFileSync(nv('index.html'),'utf8'),l=JSON.parse(w.match(/ARQUIVOS\s*=\s*(\{[^}]*\})/)[1]),v=w.match(/VERSAO\s*=\s*"([^"]*)"/)[1];
 if(v!==ver||!l['index.html'])return 'o sw.js gerado não aponta para '+ver;
 for(const [f,x] of Object.entries(l))if(!fs.existsSync(nv(f))||sha(fs.readFileSync(nv(f)))!==x)return f+' não confere com o sw.js gerado';
 for(const f of walk(nv(ver)).map(f=>path.relative(nv(''),f).split(path.sep).join('/')))if(!l[f])return f+' não está na lista do sw.js gerado';
 if((h.match(/v-[0-9a-f]{10}/g)||[]).some(x=>x!==ver)||/(href|src)="(\.\/)?(js\/|style\.css)/.test(h))return 'o index.html gerado cita arquivos fora de '+ver;
 for(const f of loose)if(!fs.readFileSync(nv(f)).equals(fs.readFileSync(at(f))))return f+' não ficou igual ao original'},'não deu para conferir a publicação');
if(falha)die(falha);
// 3. troca de lugar, com o sw.js por último. desfaz guarda como voltar cada passo
const igual=(a,b)=>{const l=d=>walk(d).map(f=>path.relative(d,f)).sort(),x=l(a);return x.join('\n')===l(b).join('\n')&&x.every(f=>fs.readFileSync(path.join(a,f)).equals(fs.readFileSync(path.join(b,f))))};
const desfaz=[],troca=[...loose,'versoes.json','index.html','sw.js'],arq=f=>fs.existsSync(to(f))&&fs.statSync(to(f)).isFile();
try{
 fs.mkdirSync(old(''),{recursive:true});for(const f of troca)if(arq(f)){fs.mkdirSync(path.dirname(old(f)),{recursive:true});fs.copyFileSync(to(f),old(f))}
 if(!dir(ver)||!igual(nv(ver),to(ver))){ // pasta que já existe e está certa não é tocada
  if(fs.existsSync(to(ver))){fs.renameSync(to(ver),old(ver));desfaz.push(()=>fs.renameSync(old(ver),to(ver)))}
  fs.renameSync(nv(ver),to(ver));desfaz.push(()=>apaga(to(ver)))}
 for(const f of troca){const feita=fs.mkdirSync(path.dirname(to(f)),{recursive:true});if(feita)desfaz.push(()=>apaga(feita));
  const havia=arq(f);fs.renameSync(nv(f),to(f));desfaz.push(()=>havia?fs.renameSync(old(f),to(f)):apaga(to(f)))}
}catch(e){
 let ruins=0;for(const f of desfaz.reverse())if(ruins||tenta(()=>{f()},1))ruins++; // um passo não voltou: para ali, para o index.html não ficar apontando para uma pasta apagada
 console.error('ERRO: a publicação falhou no meio ('+e.message+'). '+(ruins?'ATENÇÃO: não deu para desfazer '+ruins+' passo(s); recupere o site pelo git.':'O site voltou a ser como estava.'));process.exit(1)}
// 4. apaga as versões que saíram da lista (se não der, o site já está certo: só avisa)
for(const d of fs.readdirSync(out))if(V.test(d)&&!keep.includes(d))try{apaga(to(d))}catch(e){console.error('aviso: não deu para apagar '+d)}
console.log('versão',ver,Object.keys(list).length,'arquivos;',loose.length,'soltos:',loose.join(', ')+'; no site:',keep.join(', '));
