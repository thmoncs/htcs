// Lê uma playlist pública do Apple Music ou do Spotify e devolve as faixas.
// Uso: GET .../functions/v1/playlist?url=<link da playlist>
// Resposta: { name, owner, art, total, tracks: [{ title, artist, album, duration, art }], cut, via }
// cut: true quando só deu para ler o começo da playlist; via: por onde leu e, se algo falhou, onde (para achar defeito)
// Só aceita links de music.apple.com e open.spotify.com (não serve de proxy para outros sites).

const CORS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, apikey, content-type, x-client-info",
  "Access-Control-Allow-Methods": "GET, OPTIONS",
};
const UA =
  "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Safari/537.36";

type Track = { title: string; artist: string; album: string; duration: number; art: string };
type Result = { name: string; owner: string; art: string; total: number; tracks: Track[]; cut?: boolean; via?: string };
const CAP = 100; // as páginas públicas trazem só as primeiras 100

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { ...CORS, "Content-Type": "application/json" } });

async function get(url: string, headers: Record<string, string> = {}) {
  const r = await fetch(url, { headers: { "User-Agent": UA, "Accept-Language": "pt-BR,pt;q=0.9,en;q=0.8", ...headers } });
  return r;
}

const appleArt = (a: any, size = 600) =>
  a?.url ? String(a.url).replace("{w}", String(size)).replace("{h}", String(size)).replace("{f}", "jpg").replace("{c}", "bb") : "";

/* ---------------- Apple Music ---------------- */

// o site do Apple Music usa um token público que vem no próprio JavaScript dele
let appleToken = "";
async function getAppleToken(html: string): Promise<string> {
  if (appleToken) return appleToken;
  const jwt = /eyJ[\w-]{10,}\.eyJ[\w-]{10,}\.[\w-]{20,}/;
  let m = html.match(jwt);
  if (!m) {
    const srcs = [...new Set([...html.matchAll(/(?:src|href)="([^"]+\.js)"/g)].map((x) => x[1]))]
      .sort((x, y) => +/index/.test(y) - +/index/.test(x)).slice(0, 12);
    for (const s of srcs) {
      const u = new URL(s, "https://music.apple.com");
      if (!/(^|\.)apple\.com$/.test(u.hostname)) continue;
      m = (await (await get(u.href)).text()).match(jwt);
      if (m) break;
    }
    if (!m) throw new Error("token não encontrado em " + srcs.length + " arquivos");
  }
  return (appleToken = m[0]);
}

async function apple(url: URL): Promise<Result> {
  const p = url.pathname.split("/").filter(Boolean);
  const sf = /^[a-z]{2}$/i.test(p[0]) ? p[0].toLowerCase() : "us";
  const id = p.find((x) => /^pl\./.test(x));
  if (!id) throw new Error("link de playlist do Apple Music sem o código pl.…");
  const page = await get(url.href, { Accept: "text/html" });
  if (page.status === 404) throw new Error("playlist não encontrada. Ela precisa estar pública (Compartilhar playlist).");
  const html = await page.text();

  // 1º jeito: a mesma API que o site usa (traz a playlist inteira, de 100 em 100)
  let why = "";
  for (let go = 0; go < 2; go++) {
    try {
      const tk = await getAppleToken(html);
      const h = { Authorization: "Bearer " + tk, Origin: "https://music.apple.com", Referer: "https://music.apple.com/", Accept: "application/json" };
      const base = `https://amp-api.music.apple.com/v1/catalog/${sf}/playlists/${encodeURIComponent(id)}`;
      const r = await get(base + "?l=pt-BR", h);
      if (r.status === 401) appleToken = ""; // venceu: pega outro e tenta mais uma vez
      if (!r.ok) throw new Error("amp " + r.status);
      const a = (await r.json()).data?.[0]?.attributes || {};
      const items: any[] = [];
      let more = true, bad = "";
      for (let i = 0; more && i < 100; i++) {
        const n = await get(`${base}/tracks?limit=100&offset=${i * 100}&l=pt-BR`, h);
        if (n.status === 404 && i) break; // passou do fim
        if (!n.ok) { bad = "tracks " + n.status; break; }
        const nj = await n.json();
        items.push(...(nj.data || []));
        more = !!nj.next;
      }
      const tracks = items
        .map((t) => t.attributes)
        .filter((a) => a?.name && a?.artistName)
        .map((a) => ({ title: a.name, artist: a.artistName, album: a.albumName || "", duration: a.durationInMillis || 0, art: appleArt(a.artwork) }));
      if (!tracks.length) throw new Error(bad || "sem faixas");
      return { name: a.name || "Playlist", owner: a.curatorName || "", art: appleArt(a.artwork), total: Math.max(a.trackCount || 0, tracks.length), tracks, cut: !!bad, via: "api" + (bad && " " + bad) };
    } catch (e) {
      why = (e as Error).message;
      if (why !== "amp 401") break;
    }
  }

  // 2º jeito: os dados que já vêm dentro da página (pode trazer só as primeiras 100)
  const tracks: Track[] = [];
  const seen = new Set<string>();
  let name = "", owner = "", art = "";
  for (const m of html.matchAll(/<script[^>]*type="application\/(?:ld\+)?json"[^>]*>([\s\S]*?)<\/script>/g)) {
    let data: any;
    try { data = JSON.parse(m[1]); } catch { continue; }
    walk(data, (o) => {
      if (!name && o.contentType === "playlist" && o.title) { name = o.title; owner = o.subtitleLinks?.[0]?.title || ""; art = appleArt(o.artwork?.dictionary); }
      const title = o.title, artist = o.artistName ?? o.subtitleLinks?.[0]?.title;
      if (typeof title === "string" && typeof artist === "string" && typeof o.duration === "number") {
        const k = title + "|" + artist + "|" + (o.id ?? tracks.length);
        if (!seen.has(k)) {
          seen.add(k);
          tracks.push({ title, artist, album: o.tertiaryLinks?.[0]?.title || "", duration: o.duration, art: appleArt(o.artwork?.dictionary) });
        }
      }
    });
  }
  if (!name) name = html.match(/<meta property="og:title" content="([^"]*)"/)?.[1] || "Playlist";
  if (!tracks.length) throw new Error("não consegui ler as faixas dessa playlist do Apple Music. Confira se ela está pública.");
  return { name: decode(name), owner, art, total: tracks.length, tracks, cut: tracks.length >= CAP, via: "página; " + why };
}

/* ---------------- Spotify ---------------- */

async function spotify(url: URL): Promise<Result> {
  const id = url.pathname.match(/playlist\/([A-Za-z0-9]+)/)?.[1];
  if (!id) throw new Error("link de playlist do Spotify sem o código");
  const r = await get(`https://open.spotify.com/embed/playlist/${id}`, { Accept: "text/html" });
  if (!r.ok) throw new Error(r.status === 404 ? "playlist não encontrada. Ela precisa estar pública." : "o Spotify respondeu " + r.status);
  const html = await r.text();
  const raw = html.match(/<script id="__NEXT_DATA__" type="application\/json">([\s\S]*?)<\/script>/)?.[1];
  if (!raw) throw new Error("o Spotify mudou a página da playlist");
  const nd = JSON.parse(raw);
  const ent = nd?.props?.pageProps?.state?.data?.entity || {};
  const token: string = nd?.props?.pageProps?.state?.settings?.session?.accessToken || "";
  const imgs: any[] = ent.coverArt?.sources || ent.images || [];
  const art = imgs.sort((a, b) => (b.width || 0) - (a.width || 0))[0]?.url || "";
  let tracks: Track[] = (ent.trackList || [])
    .filter((t: any) => t.title && t.subtitle && (t.entityType ? t.entityType === "track" : true))
    .map((t: any) => ({ title: t.title, artist: String(t.subtitle).replace(/\u00a0/g, " "), album: "", duration: t.duration || 0, art: "" }));

  // a página de incorporar mostra só as primeiras 100: tenta pegar o resto (e os álbuns) pela API com o token dela
  let cut = tracks.length >= CAP, via = "página", total = 0;
  if (token) {
    try {
      const all: Track[] = [];
      let waited = false;
      let next: string | null = `https://api.spotify.com/v1/playlists/${id}/items?limit=50&additional_types=track`;
      for (let i = 0; next && i < 200; i++) {
        const h = { Authorization: "Bearer " + token, Accept: "application/json" };
        let a: Response = await get(next, h);
        const wait = +(a.headers.get("retry-after") || 0);
        if (a.status === 429 && wait > 0 && wait <= 10 && !waited) { // pediu para esperar pouco: espera e tenta uma vez só
          waited = true;
          await new Promise((ok) => setTimeout(ok, wait * 1000));
          a = await get(next, h);
        }
        if (!a.ok) throw new Error("api " + a.status + (wait ? " (esperar " + wait + " s)" : ""));
        const j: any = await a.json();
        total = j.total || total;
        for (const it of j.items || []) {
          const t = it?.item || it?.track; // desde fevereiro de 2026 o campo se chama item
          if (!t?.name || t.type !== "track" || !t.artists?.length) continue;
          all.push({ title: t.name, artist: t.artists.map((x: any) => x.name).join(", "), album: t.album?.name || "", duration: t.duration_ms || 0, art: t.album?.images?.[0]?.url || "" });
        }
        next = j.next;
      }
      if (!all.length) throw new Error("api vazia");
      tracks = all; cut = false; via = "api";
    } catch (e) { via += "; " + (e as Error).message; }
  } else via += "; sem token";
  if (!tracks.length) throw new Error("não consegui ler as faixas dessa playlist do Spotify. Confira se ela está pública.");
  return { name: ent.name || ent.title || "Playlist", owner: ent.subtitle || "", art, total: cut ? Math.max(total, tracks.length) : tracks.length, tracks, cut, via };
}

/* ---------------- utilidades ---------------- */

function walk(o: any, fn: (o: any) => void, depth = 0) {
  if (!o || typeof o !== "object" || depth > 40) return;
  if (Array.isArray(o)) { for (const x of o) walk(x, fn, depth + 1); return; }
  fn(o);
  for (const k in o) walk(o[k], fn, depth + 1);
}
const decode = (s: string) => s.replace(/&amp;/g, "&").replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&lt;/g, "<").replace(/&gt;/g, ">");

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: CORS });
  try {
    const link = new URL(req.url).searchParams.get("url") || "";
    let url: URL;
    try { url = new URL(link); } catch { return json({ error: "link inválido" }, 400); }
    // link curto do Spotify (spotify.link / spotify.app.link): segue o redirecionamento
    if (/^(spotify\.link|spotify\.app\.link)$/.test(url.hostname)) {
      const r = await fetch(url.href, { redirect: "follow", headers: { "User-Agent": UA } });
      const m = (r.url + " " + (await r.text())).match(/https:\/\/open\.spotify\.com\/(?:intl-[a-z-]+\/)?playlist\/[A-Za-z0-9]+/i);
      if (!m) return json({ error: "não consegui abrir esse link curto do Spotify" }, 400);
      url = new URL(m[0]);
    }
    let res: Result;
    if (url.hostname === "music.apple.com" || url.hostname === "embed.music.apple.com") res = await apple(url);
    else if (url.hostname === "open.spotify.com") res = await spotify(url);
    else return json({ error: "só links de playlist do Apple Music ou do Spotify" }, 400);
    // &resumo=1: só a contagem, para conferir playlists grandes
    if (new URL(req.url).searchParams.has("resumo")) {
      const t = res.tracks;
      return json({ name: res.name, total: res.total, lidas: t.length, comAlbum: t.filter((x) => x.album).length, primeira: t[0]?.title, ultima: t.at(-1)?.title, cut: res.cut, via: res.via });
    }
    return json(res);
  } catch (e) {
    return json({ error: (e as Error).message || String(e) }, 502);
  }
});