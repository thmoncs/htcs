// Service Worker do htcs. VERSAO, ARQUIVOS e EXTRAS são preenchidos por publicar.mjs; não edite à mão no site.
// Regra única: uma página usa só arquivos da mesma versão. Cada versão tem o próprio cache, que só passa a valer completo e conferido.
const VERSAO="v-581578ebf1",ARQUIVOS={
 "v-581578ebf1/js/add.js": "144422a2ced5b1ce845ab204ccc109a3508b304e8a28581ced3b5b5566c725e0",
 "v-581578ebf1/js/app.js": "f31882b58c997b51270e8060817083c8a05d2bcc9c0abb3ce343b8138c0eb165",
 "v-581578ebf1/js/auth.js": "dd4e575f52535d1c0838452a483bb3ae85246c4c75b476e006b7f63366d42320",
 "v-581578ebf1/js/backup-worker.js": "6a5712c1eb17edce2b7e04c5a5476f04191f12e6cb9e1684c4557b57e7a842bf",
 "v-581578ebf1/js/backup.js": "065b757443c02a6b7afe813f0e831bd5d5d0865216afe58aba4879b1d17efb9d",
 "v-581578ebf1/js/catalog.js": "39b197fbc4b5a7ca03dfb2bdf4ddf5fda507837d86623ebe50c77e74cb355e9b",
 "v-581578ebf1/js/charts.js": "d3eca930cc332dff21b777ff5de7f003e42bb75b10c4c5c330552e3d064baf50",
 "v-581578ebf1/js/checksum.js": "a87455dad48933452c3e172f1d3c1bacb4cd6a431ecf7f2887bffb7b76d1076a",
 "v-581578ebf1/js/config.js": "f6cba7e5d3d37c83254bcd1764d84d1192ba01e529a3c185d4b879104fd310b8",
 "v-581578ebf1/js/copies.js": "1a0b09724a245f3244e37a550134633645fedf3d87af70aafddd66d3a4f7f903",
 "v-581578ebf1/js/cover-editor.js": "f2391c584e09004b2b617db7670a00bc0a8dd013ae0487d79cf5995d96a8705a",
 "v-581578ebf1/js/covers.js": "3653c83bcd702c0825036474ca47601d6b0e4330debf38c54f80ce46a7e0813e",
 "v-581578ebf1/js/data/countries.js": "9d08d325ca3744bdfd8e08f3c22ad7fcac6ab66ec4fd85eb6b617743bf0518d5",
 "v-581578ebf1/js/data/genres.js": "8ead9162a1cf7a78bb6f06d052580b020d41b461a056a049f14163be05ad4b3e",
 "v-581578ebf1/js/data/globe-map.js": "611b62c1c5e1beecbb12a17dbb4dafe12bd43e274520e473c7d729b1d8ce8c3a",
 "v-581578ebf1/js/database.js": "8af09a2f0bf0c4ba2f61c4399311ca885cda466d34a0fcb6d30ef9126d1f06a7",
 "v-581578ebf1/js/diag.js": "fb4c3d473370b49510eb1c6d85865783fbac8df644afd07d42d22d334bd27283",
 "v-581578ebf1/js/durations.js": "ed692f594821a142abb80f5cc12c5e0cda5c1176579f9bc7d545ff1e46061502",
 "v-581578ebf1/js/genres.js": "2ae622f7b3750ae612fcf68c45ed4c21d4a8bdd8495e1d6df6e56c2f3d312102",
 "v-581578ebf1/js/gestures.js": "1a164f2f1bc716f7439143e25697dede9a632719233980690deaaa4a4aa3dc6e",
 "v-581578ebf1/js/globe-data.js": "4bb7aca28b9cfa00139dcb9cf52fca1148f0d295434ef904e8b8f4edbc6db530",
 "v-581578ebf1/js/globe.js": "f3a230f516029d8039378ba40d66cd0412512b59e5c8746d1cc29f6241e23f9d",
 "v-581578ebf1/js/import.js": "31d31c9eb9763f4d2bc2d6ac7562cfb4e83f6fc68e66c263574ba1eed6efc655",
 "v-581578ebf1/js/layout.js": "85e6cf3d8835acf986f6325e91aa063ddf278237835e4bde46af359297138971",
 "v-581578ebf1/js/library.js": "f466a8bfc2835bc1e3468524f663f8b0582c3bfdd93357870a9cd1acbc96cf9f",
 "v-581578ebf1/js/lists.js": "a2443b6cd483631fb6e3773ea30d3eb840a6fa49fa9d48f1e8c89c5ea565d514",
 "v-581578ebf1/js/menu.js": "dbf20bac0e5efa2e435ba91fa67fd916d687b5fe7e58f0ae6dec204baaf6efce",
 "v-581578ebf1/js/navigation.js": "7a366ead484ebcb91ddaab6ba63039cbeedec990a9b5543dc32a2f31e37b6605",
 "v-581578ebf1/js/places.js": "0e81d4ff0af13bd5176b76fe12b88b4760d90fbc447a646994c22aafa9999c63",
 "v-581578ebf1/js/plays.js": "b9c62ffb949bd1b768c175ac7f23c56519d60a0d35c9eab5e39d223684091f13",
 "v-581578ebf1/js/screens.js": "47427fc3e962b698e7500f039ef7d6ca0e36c051af50b73223cecfc2cd9a5182",
 "v-581578ebf1/js/search.js": "877db2c5babb2964b199979ed5518fbf4a19b2dbc54f579ba6fb5ec33d66c191",
 "v-581578ebf1/js/state.js": "7e2a3af5142f9ce2745b63f5a56aa70ac504d81e681fe7de1012385677144ec8",
 "v-581578ebf1/js/stats.js": "f349528f6394549f19753a70908d594c4672f5e532ca8ad9c8a9e19c91e3e5df",
 "v-581578ebf1/js/sync.js": "c0e6d5d51cc2941d8180eff7eee43400d9babfee14a2ef75d2c90cc343cb55a7",
 "v-581578ebf1/js/syncpanel.js": "4e3ff9ace7c61a8f7f9351e4e01c5318ba4b4eca8c775292f1e60ff69f71566e",
 "v-581578ebf1/js/table-model.js": "106eb3c940cae2b1755fc22452a82faf2ba42468f4669f4c8046525db3e9659d",
 "v-581578ebf1/js/table.js": "9d5b924f45f45af2d6ef0278d26abe7efbecf9446982115eb7260f578c297a72",
 "v-581578ebf1/js/ui.js": "455058279d88d6ab34e30bd7c3e9cd44a01af56c423c3bec5caf53114a736e53",
 "v-581578ebf1/js/utils.js": "d1bfbc469b5c4efb73399a7a4a5d6a638c0c5a930b410d2bf3b36edf27493180",
 "v-581578ebf1/js/virtual.js": "f3194371733094d0a9cb0b330549fa59f6614f7e8be0beff6468e47ae2458e1c",
 "v-581578ebf1/style.css": "6a02986cf81c6fa361cabe8938c5606a16c782fb18d63a158b6db3db43d1c962",
 "index.html": "a221487aa3fbc4712619b26763b0607afa35d8298021af3cbabb0d894d733542"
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
