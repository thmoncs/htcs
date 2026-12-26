// Service Worker do htcs. VERSAO, ARQUIVOS e EXTRAS são preenchidos por publicar.mjs; não edite à mão no site.
// Regra única: uma página usa só arquivos da mesma versão. Cada versão tem o próprio cache, que só passa a valer completo e conferido.
const VERSAO="v-602537a650",ARQUIVOS={
 "v-602537a650/js/add.js": "9f32b257927d8848cc58cedd33aa593963ab1e792b186bb9420ef5db02c687b9",
 "v-602537a650/js/app.js": "ce4f52f9b4b9d388b86a9be9d966383f11fba7188d86c61c8e9592bc647354e5",
 "v-602537a650/js/auth.js": "a40396abe3602a4350591893340508a4dead930097a97f08ee85bbcc3a327961",
 "v-602537a650/js/backup-worker.js": "6a5712c1eb17edce2b7e04c5a5476f04191f12e6cb9e1684c4557b57e7a842bf",
 "v-602537a650/js/backup.js": "a3b8d9aa25f6a07090f28c52f56b733f347831f1b993b4d52c3086f8c9c78aec",
 "v-602537a650/js/catalog.js": "9fc4911fb09cce170c7a7bb122585a9d4573333e33dda39d772f9bac6550f004",
 "v-602537a650/js/charts.js": "9fcc3094f590eab5ae4bd2884dffbe9002ab2bb9876968b40c7ba2c271450c8e",
 "v-602537a650/js/checksum.js": "a87455dad48933452c3e172f1d3c1bacb4cd6a431ecf7f2887bffb7b76d1076a",
 "v-602537a650/js/config.js": "f6cba7e5d3d37c83254bcd1764d84d1192ba01e529a3c185d4b879104fd310b8",
 "v-602537a650/js/copies.js": "1a0b09724a245f3244e37a550134633645fedf3d87af70aafddd66d3a4f7f903",
 "v-602537a650/js/cover-editor.js": "1cc9f8f4aa7f2ce636c1f89b2e094d21a8600c4adf412e087b597fb25354538d",
 "v-602537a650/js/covers.js": "3653c83bcd702c0825036474ca47601d6b0e4330debf38c54f80ce46a7e0813e",
 "v-602537a650/js/data/countries.js": "9d08d325ca3744bdfd8e08f3c22ad7fcac6ab66ec4fd85eb6b617743bf0518d5",
 "v-602537a650/js/data/genres.js": "8ead9162a1cf7a78bb6f06d052580b020d41b461a056a049f14163be05ad4b3e",
 "v-602537a650/js/data/globe-map.js": "611b62c1c5e1beecbb12a17dbb4dafe12bd43e274520e473c7d729b1d8ce8c3a",
 "v-602537a650/js/data/library-seal.js": "a562023a9a5942cc9e7ab5bafd51f24808e07cdb8037dd538a60fe508a17a691",
 "v-602537a650/js/database.js": "8af09a2f0bf0c4ba2f61c4399311ca885cda466d34a0fcb6d30ef9126d1f06a7",
 "v-602537a650/js/diag.js": "fb4c3d473370b49510eb1c6d85865783fbac8df644afd07d42d22d334bd27283",
 "v-602537a650/js/durations.js": "55d0970bf06d1776b759bb7e62ea676511892a550de68490416ed58d3498a2f2",
 "v-602537a650/js/genres.js": "2ae622f7b3750ae612fcf68c45ed4c21d4a8bdd8495e1d6df6e56c2f3d312102",
 "v-602537a650/js/gestures.js": "1a164f2f1bc716f7439143e25697dede9a632719233980690deaaa4a4aa3dc6e",
 "v-602537a650/js/globe-data.js": "6a8c1658a0d428c07a600defd9a48dfc9802cf81b367383f165dfa8f58fa667a",
 "v-602537a650/js/globe.js": "4934d4a74a935c1157292bacc982c1590aacfbfc68e6617cfc7155e1a6f049b0",
 "v-602537a650/js/import.js": "1fbb3336ef44d03c9082a9668de575249983fa5e9683d6bd7be4a5c9540721d5",
 "v-602537a650/js/layout.js": "a5f773f38350ecf7b9631d5da87333e858c11a90aace277a508c778e0e87e7ba",
 "v-602537a650/js/library.js": "cea8bfa7d8ada7ae143cec501935d1974148d2348d8758211ec90218a180c759",
 "v-602537a650/js/lists.js": "2ed5232717660d6a842f79d10aaf93a7ad889b85ed686791d0875511053ac777",
 "v-602537a650/js/menu.js": "db8a283ac1aeb9f795a464a9c7f8f710d83a4633aa1190dd0b0d0fd88ecad48c",
 "v-602537a650/js/navigation.js": "7a366ead484ebcb91ddaab6ba63039cbeedec990a9b5543dc32a2f31e37b6605",
 "v-602537a650/js/places.js": "4d591f2a13f6f4cece2a346c28434ca4b29370e1732b9789cfc4cd292adc1e0c",
 "v-602537a650/js/plays.js": "932d7f8c88ac347164c7ec15fff583cd3031e7797f7b0981f8abb8ddf476224c",
 "v-602537a650/js/screens.js": "8abaea6fbe112a750b77b7475c4935281d1778549d1c6c7afc5b2f25de9077c7",
 "v-602537a650/js/search.js": "877db2c5babb2964b199979ed5518fbf4a19b2dbc54f579ba6fb5ec33d66c191",
 "v-602537a650/js/state.js": "7e2a3af5142f9ce2745b63f5a56aa70ac504d81e681fe7de1012385677144ec8",
 "v-602537a650/js/stats.js": "8b11c87be922662f548b8ef3da7af9b1ee8cbbfc5858742e8644a8dbdbda3b9f",
 "v-602537a650/js/sync.js": "efb021024c7d9ea92582c3988059562934d83bd0f407b31526adb41106643860",
 "v-602537a650/js/syncpanel.js": "f28e98209c952a6af80c0d6472a345e27a4a7c146e9cfc87bf8d48c538a6e787",
 "v-602537a650/js/ui.js": "455058279d88d6ab34e30bd7c3e9cd44a01af56c423c3bec5caf53114a736e53",
 "v-602537a650/js/utils.js": "134e23f19b5c5488d3e851d3944227fdba9c8e812698bc7241ab1678eec5bbdc",
 "v-602537a650/js/virtual.js": "f3194371733094d0a9cb0b330549fa59f6614f7e8be0beff6468e47ae2458e1c",
 "v-602537a650/style.css": "13f9aea731602378c77981f5ef9327d1f3b83464e2fbdf2aea498156961b0c0a",
 "index.html": "be8f14e44236b993a307ee0a861303e1b176d21001263e8f561b8e965558d191"
},CACHE='htcs-'+VERSAO,EXTRAS=["manifest.webmanifest","icon-180.png?v=3","icon-192.png?v=3","icon-192.png","icon-512.png"];
const url=p=>new URL(p,registration.scope).href;
const hex=b=>[...new Uint8Array(b)].map(x=>x.toString(16).padStart(2,'0')).join('');

// Baixa tudo e confere o SHA-256 de cada arquivo. Um só que falte ou não bata (site publicado pela metade) cancela a instalação e a versão atual continua
self.addEventListener('install',e=>e.waitUntil((async()=>{
  try{
    const got=await Promise.all(Object.entries(ARQUIVOS).map(async([p,sum])=>{
      const r=await fetch(url(p),{cache:'no-store'});if(!r.ok)throw new Error(p+' '+r.status);
      const b=await r.arrayBuffer();if(hex(await crypto.subtle.digest('SHA-256',b))!==sum)throw new Error(p+' é de outra versão');
      return [p,new Response(b,{headers:{'Content-Type':r.headers.get('Content-Type')||'text/plain'}})]}));
    const c=await caches.open(CACHE);await Promise.all(got.map(([p,r])=>c.put(url(p),r)));
    await Promise.all(EXTRAS.map(p=>c.add(url(p)).catch(()=>{}))); // ícones: se faltarem, o app abre igual
  }catch(x){await caches.delete(CACHE);throw x}
})()));
// uma aba ainda aberta pode pedir depois um arquivo da versão dela: ficam os caches das 2 anteriores mais recentes, os outros deste app saem (musicboxd-v3 é o de antes dos módulos)
self.addEventListener('activate',e=>e.waitUntil((async()=>{
  const ks=await caches.keys(),old=ks.filter(k=>k.startsWith('htcs-v-')&&k!==CACHE).slice(0,-2); // keys() vem na ordem de criação
  for(const k of [...old,'musicboxd-v3'])await caches.delete(k);await clients.claim()})()));
self.addEventListener('message',e=>{if(e.data==='assumir')skipWaiting()});
self.addEventListener('fetch',e=>{
  const q=e.request,u=new URL(q.url);if(q.method!=='GET'||!q.url.startsWith(registration.scope))return; // nuvem, capas e buscas vão direto à rede
  const home=q.mode==='navigate'&&[url(''),url('index.html')].includes(u.origin+u.pathname);
  const v=u.pathname.match(/\/(v-[0-9a-f]{10})\//)?.[1]||VERSAO; // arquivo de versão só sai do cache dela; o resto, do atual
  e.respondWith((async()=>await caches.match(home?url('index.html'):q,{cacheName:'htcs-'+(home?VERSAO:v)})||fetch(q))());
});
