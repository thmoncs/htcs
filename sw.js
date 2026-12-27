// Service Worker do htcs. VERSAO, ARQUIVOS e EXTRAS são preenchidos por publicar.mjs; não edite à mão no site.
// Regra única: uma página usa só arquivos da mesma versão. Cada versão tem o próprio cache, que só passa a valer completo e conferido.
const VERSAO="v-bba6a3eb84",ARQUIVOS={
 "v-bba6a3eb84/js/add.js": "a72304e6d6c1859012df96612b7be16dc6f48c5ebbcc13685f28153716b97172",
 "v-bba6a3eb84/js/app.js": "ce4f52f9b4b9d388b86a9be9d966383f11fba7188d86c61c8e9592bc647354e5",
 "v-bba6a3eb84/js/auth.js": "425280120fd7f08d32b9118cebdc472b5f986a21cd0b29a168e79204f46c2d88",
 "v-bba6a3eb84/js/backup-worker.js": "6a5712c1eb17edce2b7e04c5a5476f04191f12e6cb9e1684c4557b57e7a842bf",
 "v-bba6a3eb84/js/backup.js": "065b757443c02a6b7afe813f0e831bd5d5d0865216afe58aba4879b1d17efb9d",
 "v-bba6a3eb84/js/catalog.js": "9fc4911fb09cce170c7a7bb122585a9d4573333e33dda39d772f9bac6550f004",
 "v-bba6a3eb84/js/charts.js": "d3eca930cc332dff21b777ff5de7f003e42bb75b10c4c5c330552e3d064baf50",
 "v-bba6a3eb84/js/checksum.js": "a87455dad48933452c3e172f1d3c1bacb4cd6a431ecf7f2887bffb7b76d1076a",
 "v-bba6a3eb84/js/config.js": "f6cba7e5d3d37c83254bcd1764d84d1192ba01e529a3c185d4b879104fd310b8",
 "v-bba6a3eb84/js/copies.js": "1a0b09724a245f3244e37a550134633645fedf3d87af70aafddd66d3a4f7f903",
 "v-bba6a3eb84/js/cover-editor.js": "f2391c584e09004b2b617db7670a00bc0a8dd013ae0487d79cf5995d96a8705a",
 "v-bba6a3eb84/js/covers.js": "3653c83bcd702c0825036474ca47601d6b0e4330debf38c54f80ce46a7e0813e",
 "v-bba6a3eb84/js/data/countries.js": "9d08d325ca3744bdfd8e08f3c22ad7fcac6ab66ec4fd85eb6b617743bf0518d5",
 "v-bba6a3eb84/js/data/genres.js": "8ead9162a1cf7a78bb6f06d052580b020d41b461a056a049f14163be05ad4b3e",
 "v-bba6a3eb84/js/data/globe-map.js": "611b62c1c5e1beecbb12a17dbb4dafe12bd43e274520e473c7d729b1d8ce8c3a",
 "v-bba6a3eb84/js/data/library-seal.js": "a562023a9a5942cc9e7ab5bafd51f24808e07cdb8037dd538a60fe508a17a691",
 "v-bba6a3eb84/js/database.js": "8af09a2f0bf0c4ba2f61c4399311ca885cda466d34a0fcb6d30ef9126d1f06a7",
 "v-bba6a3eb84/js/diag.js": "fb4c3d473370b49510eb1c6d85865783fbac8df644afd07d42d22d334bd27283",
 "v-bba6a3eb84/js/durations.js": "ed692f594821a142abb80f5cc12c5e0cda5c1176579f9bc7d545ff1e46061502",
 "v-bba6a3eb84/js/genres.js": "2ae622f7b3750ae612fcf68c45ed4c21d4a8bdd8495e1d6df6e56c2f3d312102",
 "v-bba6a3eb84/js/gestures.js": "1a164f2f1bc716f7439143e25697dede9a632719233980690deaaa4a4aa3dc6e",
 "v-bba6a3eb84/js/globe-data.js": "6a8c1658a0d428c07a600defd9a48dfc9802cf81b367383f165dfa8f58fa667a",
 "v-bba6a3eb84/js/globe.js": "f3a230f516029d8039378ba40d66cd0412512b59e5c8746d1cc29f6241e23f9d",
 "v-bba6a3eb84/js/import.js": "131a97b3fc0d34a681f73722b45f2d8a24038e81569604a6b9ac501d1167c03c",
 "v-bba6a3eb84/js/layout.js": "85e6cf3d8835acf986f6325e91aa063ddf278237835e4bde46af359297138971",
 "v-bba6a3eb84/js/library.js": "cea8bfa7d8ada7ae143cec501935d1974148d2348d8758211ec90218a180c759",
 "v-bba6a3eb84/js/lists.js": "70c7ed4b753623d30f4cd285c3790aacecebc42faba38f47da1424724f30593f",
 "v-bba6a3eb84/js/menu.js": "aceca9f7fb686b10b734d69c8087f50d2c6292b97a88b2452df5642bc5630b5f",
 "v-bba6a3eb84/js/navigation.js": "7a366ead484ebcb91ddaab6ba63039cbeedec990a9b5543dc32a2f31e37b6605",
 "v-bba6a3eb84/js/places.js": "4d591f2a13f6f4cece2a346c28434ca4b29370e1732b9789cfc4cd292adc1e0c",
 "v-bba6a3eb84/js/plays.js": "b9c62ffb949bd1b768c175ac7f23c56519d60a0d35c9eab5e39d223684091f13",
 "v-bba6a3eb84/js/screens.js": "94cb0cd466fdbf7c833c5cf6418939db21240e06b61a18518ac31034830f21b5",
 "v-bba6a3eb84/js/search.js": "877db2c5babb2964b199979ed5518fbf4a19b2dbc54f579ba6fb5ec33d66c191",
 "v-bba6a3eb84/js/state.js": "7e2a3af5142f9ce2745b63f5a56aa70ac504d81e681fe7de1012385677144ec8",
 "v-bba6a3eb84/js/stats.js": "f349528f6394549f19753a70908d594c4672f5e532ca8ad9c8a9e19c91e3e5df",
 "v-bba6a3eb84/js/sync.js": "a7bb9ed5e618f61cc7029dae98a80cb738b63cf1fa02afe68a4e679f0ee65e84",
 "v-bba6a3eb84/js/syncpanel.js": "4e3ff9ace7c61a8f7f9351e4e01c5318ba4b4eca8c775292f1e60ff69f71566e",
 "v-bba6a3eb84/js/ui.js": "455058279d88d6ab34e30bd7c3e9cd44a01af56c423c3bec5caf53114a736e53",
 "v-bba6a3eb84/js/utils.js": "5f420ee09dd0c2e6c5158d2428613023b92a0178c3162ed608e72fa562563961",
 "v-bba6a3eb84/js/virtual.js": "f3194371733094d0a9cb0b330549fa59f6614f7e8be0beff6468e47ae2458e1c",
 "v-bba6a3eb84/style.css": "6a02986cf81c6fa361cabe8938c5606a16c782fb18d63a158b6db3db43d1c962",
 "index.html": "d6eabab7e501599940fd961a18cfc751d46834505953898578468baf6312142f"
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
