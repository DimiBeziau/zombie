/**
 * Récupère les logos des jeux et des maps depuis l'API MediaWiki du Call of Duty Wiki,
 * les convertit en WebP et les stocke en local (aucun hotlink). Si rien n'est trouvé,
 * génère un SVG de secours. Écrit public/logos/logos-manifest.json (source de chaque image).
 *
 *   npm run logos            # ne retélécharge pas ce qui existe déjà
 *   npm run logos -- --force # tout retélécharger
 */
import fs from "node:fs";
import path from "node:path";
import sharp from "sharp";
import { CATALOG, slugify } from "../lib/catalog";

const API = "https://callofduty.fandom.com/api.php";
const UA = "ZombieLogoFetcher/1.0 (personal stats app)";
const FORCE = process.argv.includes("--force");
const ROOT = path.join(process.cwd(), "public", "logos");
const MANIFEST = path.join(ROOT, "logos-manifest.json");

type Entry = { source: "wiki" | "fallback"; file?: string; page?: string; image?: string; fetchedAt: string };
const manifest: Record<string, Entry> = fs.existsSync(MANIFEST) ? JSON.parse(fs.readFileSync(MANIFEST, "utf8")) : {};

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

async function api(params: Record<string, string>) {
  const url = `${API}?${new URLSearchParams({ format: "json", origin: "*", ...params })}`;
  for (let i = 0; i < 3; i++) {
    try {
      const r = await fetch(url, { headers: { "User-Agent": UA } });
      if (r.ok) return (await r.json()) as any;
    } catch {}
    await sleep(800 * (i + 1));
  }
  return null;
}

type Cand = { title: string; url: string; page?: string };

/** Image principale de la page du wiki (infobox). */
async function pageImage(title: string): Promise<Cand | null> {
  const j = await api({ action: "query", titles: title, prop: "pageimages", piprop: "original", redirects: "1" });
  const p = j && Object.values<any>(j.query?.pages ?? {})[0];
  const url = p?.original?.source;
  return url ? { title: p.title, url, page: `https://callofduty.fandom.com/wiki/${encodeURIComponent(p.title.replace(/ /g, "_"))}` } : null;
}

/** Recherche de fichiers (namespace 6) dont le nom ressemble à "<terme>". */
async function fileSearch(term: string, must: RegExp): Promise<Cand | null> {
  const j = await api({
    action: "query", generator: "search", gsrsearch: term, gsrnamespace: "6", gsrlimit: "8",
    prop: "imageinfo", iiprop: "url|size|mime",
  });
  const pages = Object.values<any>(j?.query?.pages ?? {}).sort((a, b) => (a.index ?? 0) - (b.index ?? 0));
  for (const p of pages) {
    const ii = p.imageinfo?.[0];
    if (!ii || !/^image\/(png|jpeg|webp)/.test(ii.mime) || ii.width < 200) continue;
    if (must.test(p.title)) return { title: p.title, url: ii.url };
  }
  return null;
}

async function download(url: string): Promise<Buffer | null> {
  try {
    // Le CDN du wiki refuse les requêtes sans Referer (anti-hotlink) ; autorisé par le propriétaire du projet.
    const r = await fetch(url, { headers: { "User-Agent": UA, Referer: "https://callofduty.fandom.com/" } });
    return r.ok ? Buffer.from(await r.arrayBuffer()) : null;
  } catch {
    return null;
  }
}

const esc = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;");
const PALETTES = [["#3a0509", "#c1121f"], ["#0d2b0a", "#4cc417"], ["#1a1a1a", "#7a0b13"], ["#102b2b", "#2e9e7a"], ["#2b1a0d", "#c1701f"], ["#1e0d2b", "#7a2ec1"]];

function fallbackSvg(name: string, w: number, h: number) {
  let hsh = 0;
  for (const c of name) hsh = (hsh * 31 + c.charCodeAt(0)) | 0;
  const [a, b] = PALETTES[Math.abs(hsh) % PALETTES.length];
  const words = name.toUpperCase().split(" ");
  const lines: string[] = [];
  for (const wd of words) (lines.at(-1) && (lines.at(-1) + " " + wd).length <= 16 ? (lines[lines.length - 1] += " " + wd) : lines.push(wd));
  const fs_ = Math.round(h / (lines.length + 2.2));
  const tspans = lines.map((l, i) => `<tspan x="50%" dy="${i === 0 ? 0 : "1.1em"}">${esc(l)}</tspan>`).join("");
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}">
<defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${a}"/><stop offset="1" stop-color="${b}"/></linearGradient></defs>
<rect width="100%" height="100%" fill="url(#g)"/><rect width="100%" height="100%" fill="#000" opacity=".25"/>
<text x="50%" y="${h / 2 - ((lines.length - 1) * fs_ * 0.55)}" text-anchor="middle" dominant-baseline="middle" font-family="Impact, Arial Black, sans-serif" font-size="${fs_}" fill="#fff" letter-spacing="2">${tspans}</text></svg>`;
}

async function process_(key: string, dir: "games" | "maps", file: string, name: string, find: () => Promise<Cand | null>, size: [number, number]) {
  const webp = path.join(ROOT, dir, `${file}.webp`);
  const svg = path.join(ROOT, dir, `${file}.svg`);
  if (!FORCE && (fs.existsSync(webp) || (manifest[key]?.source === "fallback" && fs.existsSync(svg) && false))) return "cache";
  const cand = await find();
  const buf = cand ? await download(cand.url) : null;
  if (cand && buf) {
    try {
      await sharp(buf).resize(size[0], size[1], { fit: "cover", position: "attention" }).webp({ quality: 78, effort: 5 }).toFile(webp);
      fs.rmSync(svg, { force: true });
      manifest[key] = { source: "wiki", file: `/logos/${dir}/${file}.webp`, page: cand.page, image: cand.url, fetchedAt: new Date().toISOString() };
      return "wiki";
    } catch {}
  }
  fs.writeFileSync(svg, fallbackSvg(name, size[0], size[1]));
  manifest[key] = { source: "fallback", file: `/logos/${dir}/${file}.svg`, fetchedAt: new Date().toISOString() };
  return "fallback";
}

async function main() {
  fs.mkdirSync(path.join(ROOT, "games"), { recursive: true });
  fs.mkdirSync(path.join(ROOT, "maps"), { recursive: true });
  const stats = { wiki: 0, fallback: 0, cache: 0 };
  const tally = (r: keyof typeof stats) => { stats[r]++; };

  for (const g of CATALOG) {
    const gameTitle = `Call of Duty: ${g.name}`;
    const r = await process_(`games/${g.slug}`, "games", g.slug, g.name,
      async () => (await fileSearch(`${g.name} logo`, new RegExp(slugify(g.name).split("-").join(".*"), "i").source ? /logo/i : /./)) ?? (await pageImage(gameTitle)),
      [640, 360]);
    tally(r);
    console.log(`[jeu] ${g.name}: ${r}`);

    for (const m of g.maps) {
      const base = m.replace(/\s*\(.*\)\s*$/, "");
      const chronicles = /Chronicles/.test(m);
      const file = `${g.slug}--${slugify(m)}`;
      const key = `maps/${file}`;
      const keyword = slugify(base).split("-")[0];
      const res = await process_(key, "maps", file, base,
        async () =>
          (await pageImage(chronicles ? `${base} (Zombies Chronicles)` : base)) ??
          (await fileSearch(`${base} menu`, new RegExp(keyword, "i"))) ??
          (await fileSearch(`${base} loading screen`, new RegExp(keyword, "i"))) ??
          (await fileSearch(`${base} logo`, new RegExp(keyword, "i"))),
        [640, 360]);
      tally(res);
      console.log(`  [map] ${m}: ${res}`);
      if (res !== "cache") await sleep(250);
    }
  }
  fs.writeFileSync(MANIFEST, JSON.stringify(Object.fromEntries(Object.entries(manifest).sort()), null, 2) + "\n");
  console.log(`\nTerminé : ${stats.wiki} depuis le wiki, ${stats.fallback} visuels de secours, ${stats.cache} déjà en cache.`);
  console.log("Relancer `npm run db:migrate` (ou redémarrer l'appli) pour rattacher les logos au catalogue.");
}

main();
