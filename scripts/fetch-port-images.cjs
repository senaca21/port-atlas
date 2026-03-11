/**
 * Fetch Wikimedia Commons image metadata for each port and write ports-images.json.
 * Run from project root: node scripts/fetch-port-images.cjs
 * Requires network access.
 */

const fs = require('fs');
const path = require('path');

const PORTS_PATH = path.join(__dirname, '../src/data/ports-world.json');
const OUT_PATH = path.join(__dirname, '../src/data/ports-images.json');
const API = 'https://commons.wikimedia.org/w/api.php';
const DELAY_MS = 180;

function sleep(ms) {
  return new Promise((r) => setTimeout(r, ms));
}

function stripHtml(html) {
  if (!html || typeof html !== 'string') return '';
  return html
    .replace(/<[^>]+>/g, '')
    .replace(/&nbsp;/g, ' ')
    .replace(/&amp;/g, '&')
    .replace(/&quot;/g, '"')
    .trim();
}

/** Build search query from port name_en and id for disambiguation */
function searchQuery(port) {
  const name = port.name_en || '';
  const hasPort = /\bport\b/i.test(name);
  const base = name.replace(/\s*\([^)]*\)\s*/g, ' ').trim();
  if (hasPort) return base;
  const id = port.id || '';
  if (id === 'tyre') return 'Tyre Lebanon ancient';
  if (id === 'ostia') return 'Ostia Antica port Rome';
  if (id === 'rhodes') return 'Rhodes port Greece';
  if (id === 'delos') return 'Delos island Greece';
  if (id === 'gades') return 'Cadiz port Spain';
  if (id === 'constantinople') return 'Istanbul port';
  if (id === 'caffa') return 'Feodosia port Ukraine';
  if (id === 'tana') return 'Tana Azov port';
  if (id === 'panama-viejo') return 'Panama Viejo';
  if (id === 'nome-de-dieu') return 'Nombre de Dios Panama';
  if (id === 'santo-domingo-hist') return 'Santo Domingo port';
  if (id === 'cartagena-indias') return 'Cartagena Colombia port';
  if (id === 'bombay-docks') return 'Mumbai port';
  if (id === 'calcutta-docks') return 'Kolkata port';
  if (id === 'london-docks') return 'London port Thames';
  if (id === 'havana-industrial' || id === 'havana') return 'Havana port Cuba';
  if (id === 'danzig-medieval') return 'Gdansk port Poland';
  if (id === 'rotterdam-industrial') return 'Rotterdam port';
  if (id === 'marseille-industrial') return 'Marseille port France';
  if (id === 'saint-petersburg-port') return 'Saint Petersburg port Russia';
  if (id === 'cape-town-historical') return 'Cape Town port';
  if (id === 'surat-historical') return 'Surat port India';
  if (id === 'amsterdam-historical') return 'Amsterdam port';
  if (id === 'nagasaki-historical') return 'Nagasaki port Japan';
  if (id === 'yokohama-historical') return 'Yokohama port Japan';
  if (id === 'ningbo-treaty') return 'Ningbo port China';
  if (id === 'fuzhou-treaty') return 'Fuzhou port China';
  if (id === 'canton-system') return 'Guangzhou port China';
  return base ? `${base} port` : port.id;
}

async function searchCommons(query) {
  const url = `${API}?action=query&list=search&srsearch=${encodeURIComponent(query)}&srnamespace=6&srlimit=5&format=json&origin=*`;
  const res = await fetch(url);
  const data = await res.json();
  const hits = data?.query?.search || [];
  return hits.map((h) => h.title);
}

async function getImageInfo(fileTitle) {
  const url = `${API}?action=query&titles=${encodeURIComponent(fileTitle)}&prop=imageinfo&iiprop=url|extmetadata&iiurlwidth=800&format=json&origin=*`;
  const res = await fetch(url);
  const data = await res.json();
  const pages = data?.query?.pages || {};
  const page = Object.values(pages)[0];
  if (!page?.imageinfo?.[0]) return null;
  const info = page.imageinfo[0];
  const meta = info.extmetadata || {};
  const thumbUrl = info.thumburl || info.url;
  const author = stripHtml(meta.Artist?.value || meta.Credit?.value || '');
  const license = stripHtml(meta.LicenseShortName?.value || meta.License?.value || '');
  const fileName = fileTitle.replace(/^File:/, '');
  const sourceUrl = `https://commons.wikimedia.org/wiki/File:${encodeURIComponent(fileName)}`;
  return {
    imageUrl: thumbUrl,
    source: 'Wikimedia Commons',
    author: author || undefined,
    license: license || undefined,
    sourceUrl,
  };
}

async function main() {
  const portsJson = fs.readFileSync(PORTS_PATH, 'utf8');
  const ports = JSON.parse(portsJson);
  const out = {};
  let ok = 0;
  let skip = 0;

  for (let i = 0; i < ports.length; i++) {
    const port = ports[i];
    const id = port.id;
    const query = searchQuery(port);
    try {
      const titles = await searchCommons(query);
      await sleep(DELAY_MS);
      const fileTitle = titles.find((t) => /\.(jpg|jpeg|png|webp)$/i.test(t)) || titles[0];
      if (!fileTitle) {
        skip++;
        continue;
      }
      const meta = await getImageInfo(fileTitle);
      await sleep(DELAY_MS);
      if (meta?.imageUrl) {
        out[id] = meta;
        ok++;
      } else {
        skip++;
      }
    } catch (e) {
      console.error(id, e.message);
      skip++;
    }
    if ((i + 1) % 25 === 0) console.log(`Progress: ${i + 1}/${ports.length} (ok: ${ok}, skip: ${skip})`);
  }

  fs.writeFileSync(OUT_PATH, JSON.stringify(out, null, 2), 'utf8');
  console.log(`Done. Written ${Object.keys(out).length} entries to ${OUT_PATH}. Skipped: ${skip}.`);
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
