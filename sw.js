// Service Worker do htcs. VERSAO, ARQUIVOS e EXTRAS são preenchidos por publicar.mjs; não edite à mão no site.
// Regra única: uma página usa só arquivos da mesma versão. Cada versão tem o próprio cache, que só passa a valer completo e conferido.
const VERSAO="v-2cb5451937",ARQUIVOS={
 "v-2cb5451937/js/add.js": "9f32b257927d8848cc58cedd33aa593963ab1e792b186bb9420ef5db02c687b9",
 "v-2cb5451937/js/app.js": "ce4f52f9b4b9d388b86a9be9d966383f11fba7188d86c61c8e9592bc647354e5",
 "v-2cb5451937/js/auth.js": "a40396abe3602a4350591893340508a4dead930097a97f08ee85bbcc3a327961",
 "v-2cb5451937/js/backup-worker.js": "6a5712c1eb17edce2b7e04c5a5476f04191f12e6cb9e1684c4557b57e7a842bf",
 "v-2cb5451937/js/backup.js": "1c22297192a67360c224c9b266b4e3f48e35ae256ee5de2014e09318766ac8d8",
 "v-2cb5451937/js/catalog.js": "9fc4911fb09cce170c7a7bb122585a9d4573333e33dda39d772f9bac6550f004",
 "v-2cb5451937/js/charts.js": "9fcc3094f590eab5ae4bd2884dffbe9002ab2bb9876968b40c7ba2c271450c8e",
 "v-2cb5451937/js/checksum.js": "a87455dad48933452c3e172f1d3c1bacb4cd6a431ecf7f2887bffb7b76d1076a",
 "v-2cb5451937/js/config.js": "f6cba7e5d3d37c83254bcd1764d84d1192ba01e529a3c185d4b879104fd310b8",
 "v-2cb5451937/js/copies.js": "1a0b09724a245f3244e37a550134633645fedf3d87af70aafddd66d3a4f7f903",
 "v-2cb5451937/js/cover-editor.js": "1cc9f8f4aa7f2ce636c1f89b2e094d21a8600c4adf412e087b597fb25354538d",
 "v-2cb5451937/js/covers.js": "3653c83bcd702c0825036474ca47601d6b0e4330debf38c54f80ce46a7e0813e",
 "v-2cb5451937/js/data/countries.js": "9d08d325ca3744bdfd8e08f3c22ad7fcac6ab66ec4fd85eb6b617743bf0518d5",
 "v-2cb5451937/js/data/genres.js": "8ead9162a1cf7a78bb6f06d052580b020d41b461a056a049f14163be05ad4b3e",
 "v-2cb5451937/js/data/globe-map.js": "611b62c1c5e1beecbb12a17dbb4dafe12bd43e274520e473c7d729b1d8ce8c3a",
 "v-2cb5451937/js/data/library-seal.js": "a562023a9a5942cc9e7ab5bafd51f24808e07cdb8037dd538a60fe508a17a691",
 "v-2cb5451937/js/database.js": "8af09a2f0bf0c4ba2f61c4399311ca885cda466d34a0fcb6d30ef9126d1f06a7",
 "v-2cb5451937/js/diag.js": "fb4c3d473370b49510eb1c6d85865783fbac8df644afd07d42d22d334bd27283",
 "v-2cb5451937/js/durations.js": "ed692f594821a142abb80f5cc12c5e0cda5c1176579f9bc7d545ff1e46061502",
 "v-2cb5451937/js/genres.js": "2ae622f7b3750ae612fcf68c45ed4c21d4a8bdd8495e1d6df6e56c2f3d312102",
 "v-2cb5451937/js/gestures.js": "1a164f2f1bc716f7439143e25697dede9a632719233980690deaaa4a4aa3dc6e",
 "v-2cb5451937/js/globe-data.js": "6a8c1658a0d428c07a600defd9a48dfc9802cf81b367383f165dfa8f58fa667a",
 "v-2cb5451937/js/globe.js": "f3a230f516029d8039378ba40d66cd0412512b59e5c8746d1cc29f6241e23f9d",
 "v-2cb5451937/js/import.js": "599d9d9198ec2be26cbde8f7ebc98cfb450ca8abf4bc67198092ba0f5559313f",
 "v-2cb5451937/js/layout.js": "a5f773f38350ecf7b9631d5da87333e858c11a90aace277a508c778e0e87e7ba",
 "v-2cb5451937/js/library.js": "cea8bfa7d8ada7ae143cec501935d1974148d2348d8758211ec90218a180c759",
 "v-2cb5451937/js/lists.js": "2ed5232717660d6a842f79d10aaf93a7ad889b85ed686791d0875511053ac777",
 "v-2cb5451937/js/menu.js": "db8a283ac1aeb9f795a464a9c7f8f710d83a4633aa1190dd0b0d0fd88ecad48c",
 "v-2cb5451937/js/navigation.js": "7a366ead484ebcb91ddaab6ba63039cbeedec990a9b5543dc32a2f31e37b6605",
 "v-2cb5451937/js/places.js": "4d591f2a13f6f4cece2a346c28434ca4b29370e1732b9789cfc4cd292adc1e0c",
 "v-2cb5451937/js/plays.js": "bee737e4224ac7a4a0b71e855ebca98efdf740f6be3574d8b725d8e625df1608",
 "v-2cb5451937/js/screens.js": "8abaea6fbe112a750b77b7475c4935281d1778549d1c6c7afc5b2f25de9077c7",
 "v-2cb5451937/js/search.js": "877db2c5babb2964b199979ed5518fbf4a19b2dbc54f579ba6fb5ec33d66c191",
 "v-2cb5451937/js/state.js": "7e2a3af5142f9ce2745b63f5a56aa70ac504d81e681fe7de1012385677144ec8",
 "v-2cb5451937/js/stats.js": "8b11c87be922662f548b8ef3da7af9b1ee8cbbfc5858742e8644a8dbdbda3b9f",
 "v-2cb5451937/js/sync.js": "391d730cde9d5d5146c1ddd61f76f64dc245826bbe05c4bfd6aba8e46986317f",
 "v-2cb5451937/js/syncpanel.js": "f28e98209c952a6af80c0d6472a345e27a4a7c146e9cfc87bf8d48c538a6e787",
 "v-2cb5451937/js/ui.js": "455058279d88d6ab34e30bd7c3e9cd44a01af56c423c3bec5caf53114a736e53",
 "v-2cb5451937/js/utils.js": "57f554b0d3553bf7c9d6a2b6661ff195cb597861466a8414e9c3cacb735949db",
 "v-2cb5451937/js/virtual.js": "f3194371733094d0a9cb0b330549fa59f6614f7e8be0beff6468e47ae2458e1c",
 "v-2cb5451937/style.css": "13f9aea731602378c77981f5ef9327d1f3b83464e2fbdf2aea498156961b0c0a",
 "index.html": "a9f4e4e0df1393c5e94417434154db7e83dfea0d21e8682d582871f349f38780"
},CACHE='htcs-'+VERSAO,EXTRAS=["manifest.webmanifest","icon-180.png?v=3","icon-192.png?v=3","icon-192.png","icon-512.png"];
const url=p=>new URL(p,registration.scope).href;
const hex=b=>[...new Uint8Array(b)].map(x=>x.toString(16).padStart(2,'0')).join('');

// Baixa tudo e confere o SHA-256 de cada arquivo. Um só que falte ou não bata (site publicado pela metade) cancela a instalação e a versão atual continua
self.addEventListener('install',e=>e.waitUntil((async()=>{
  const tinha=await caches.has(CACHE); // a mesma versão pode estar em uso: se esta instalação falhar, o cache dela fica
  try{
    const got=await Promise.all(Object.entries(ARQUIVOS).map(async([p,sum])=>{
      const r=await fetch(url(p),{cache:'no-store'});if(!r.ok)throw new Error(p+' '+r.status);
      const b=await r.arrayBuffer();if(hex(await crypto.subtle.digest('SHA-256',b))!==sum)throw new Error(p+' é de outra versão');
      return [p,new Response(b,{headers:{'Content-Type':r.headers.get('Content-Type')||'text/plain'}})]}));
    const c=await caches.open(CACHE);await Promise.all(got.map(([p,r])=>c.put(url(p),r)));
    await Promise.all(EXTRAS.map(p=>c.add(url(p)).catch(()=>{}))); // ícones: se faltarem, o app abre igual
  }catch(x){if(!tinha)await caches.delete(CACHE);throw x}
})()));
// uma aba ainda aberta pode pedir depois um arquivo da versão dela: ficam os caches da que estava em uso (anotada em htcs-ativa) e das mais recentes, 2 ao todo; os outros deste app saem (musicboxd-v3 é o de antes dos módulos)
self.addEventListener('activate',e=>e.waitUntil((async()=>{
  const nota=await caches.open('htcs-ativa'),em='htcs-'+(await (await nota.match(url('ativa')))?.text()||''),ks=(await caches.keys()).filter(k=>k.startsWith('htcs-v-')&&k!==CACHE), // na ordem de criação
    fica=[...ks.filter(k=>k!==em),...ks.filter(k=>k===em)].slice(-2),old=ks.filter(k=>!fica.includes(k));
  await nota.put(url('ativa'),new Response(VERSAO));
  for(const k of [...old,'musicboxd-v3'])await caches.delete(k);await clients.claim()})()));
self.addEventListener('message',e=>{if(e.data==='assumir')skipWaiting()});
self.addEventListener('fetch',e=>{
  const q=e.request,u=new URL(q.url);if(q.method!=='GET'||!q.url.startsWith(registration.scope))return; // nuvem, capas e buscas vão direto à rede
  const home=q.mode==='navigate'&&[url(''),url('index.html')].includes(u.origin+u.pathname);
  const v=u.pathname.match(/\/(v-[0-9a-f]{10})\//)?.[1]||VERSAO; // arquivo de versão só sai do cache dela; o resto, do atual
  e.respondWith((async()=>await caches.match(home?url('index.html'):q,{cacheName:'htcs-'+(home?VERSAO:v)})||fetch(q))());
});
