/**
 * Builds data/catalog.json from makers' own sites. Resumable: run it again and it
 * carries on. One polite queue per site, robots.txt obeyed, and a site that
 * refuses three times running is left alone.
 *
 *   npx tsx scripts/catalog.ts            every source
 *   npx tsx scripts/catalog.ts casio      just one (casio, seiko, citizen, miyota, tmi, boat, shops, commons)
 *   npx tsx scripts/catalog.ts seikomodels citizenmodels orient timexguides    model numbers, and the movement each one uses
 *   npx tsx scripts/catalog.ts collect    only rebuild the file from what was already fetched
 */
import { appendFile, mkdir, readFile, readdir, writeFile } from 'node:fs/promises';
import { blocks } from '../lib/manuals/layout';
import { crownLessons } from '../lib/manuals/crown';
import { manualFor } from '../lib/calibres';
import { features, lessons } from '../lib/manuals/parse';
import { sheets } from '../lib/manuals/pdf';
import { MISFILED, oneGuide, orientModels, timexModels } from './listings';

const DIR = '.cache/catalog';
const UA = 'Mozilla/5.0 (compatible; Caseback)';
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

class Blocked extends Error {}
const refusals = new Map<string, number>();
const rules = new Map<string, Promise<RegExp[]>>();

/** The "User-agent: *" Disallow lines, as patterns over the path. */
function robots(origin: string) {
  let found = rules.get(origin);
  if (!found) {
    found = fetch(`${origin}/robots.txt`, { headers: { 'User-Agent': UA }, signal: AbortSignal.timeout(20_000) })
      .then((r) => (r.ok ? r.text() : ''), () => '')
      .then((text) => {
        const out: RegExp[] = [];
        let ours = false, agents = false;
        for (const line of text.split(/\r?\n/)) {
          const [key = '', ...rest] = line.split('#')[0]!.split(':');
          const value = rest.join(':').trim();
          if (/^user-agent$/i.test(key.trim())) { ours = (agents && ours) || value === '*'; agents = true; continue; }
          agents = false;
          if (ours && value && /^disallow$/i.test(key.trim())) {
            out.push(new RegExp(`^${value.replace(/[.+?^{}()|[\]\\]/g, '\\$&').replace(/\*/g, '.*')}`));
          }
        }
        return out;
      });
    rules.set(origin, found);
  }
  return found;
}

/** null when the thing is not there. Waits and retries when the site asks us to slow down. */
async function get(address: string, pause: number): Promise<Response | null> {
  const url = new URL(address);
  if ((await robots(url.origin)).some((r) => r.test(url.pathname + url.search))) throw new Blocked(`${url.host}: robots.txt says no`);
  for (let attempt = 0; attempt < 3; attempt++) {
    await sleep(pause);
    const res = await fetch(url, { headers: { 'User-Agent': UA }, signal: AbortSignal.timeout(60_000) }).catch(() => null);
    if (res && res.status !== 429 && res.status !== 403 && res.status < 500) { refusals.set(url.host, 0); return res.ok ? res : null; }
    const count = (refusals.get(url.host) ?? 0) + 1;
    refusals.set(url.host, count);
    if (count >= 3) throw new Blocked(`${url.host}: refused ${count} times running (${res?.status ?? 'no answer'})`);
    await sleep(15_000 * count);
  }
  return null;
}

type Row = Record<string, unknown> & { key: string };

/** Each source writes one line per thing tried, so nothing is asked for twice. */
async function source(name: string) {
  const path = `${DIR}/${name}.jsonl`;
  const lines = (await readFile(path, 'utf8').catch(() => '')).split('\n').filter(Boolean);
  const done = new Set(lines.map((l) => (JSON.parse(l) as Row).key));
  return { done, save: async (row: Row) => { done.add(row.key); await appendFile(path, `${JSON.stringify(row)}\n`); } };
}

/** Shares a list between a few visitors, because most of the wait is the site's own answer. */
async function share<T>(items: T[], visitors: number, visit: (item: T) => Promise<void>) {
  const queue = items.values();
  await Promise.all(Array.from({ length: visitors }, async () => { for (const item of queue) await visit(item); }));
}

/** Reads a manual, keeps its text and the few facts we list, and lets the PDF go. */
async function manual(res: Response, textName: string) {
  const bytes = new Uint8Array(await res.arrayBuffer());
  if (Buffer.from(bytes.subarray(0, 5)).toString() !== '%PDF-') return null;
  const raw = await sheets(bytes);
  const layout = blocks(raw);
  const text = layout.flatMap((b) => b.lines).join('\n');
  await writeFile(`${DIR}/text/${textName}.txt`, text);
  return { features: features(text), text: text.length > 300, lessons: lessons(layout).length };
}

async function casio() {
  const { done, save } = await source('casio');
  let next = 100;
  const worker = async () => {
    for (let m = next++; m <= 5999; m = next++) {
      if (done.has(String(m))) continue;
      const url = `https://www.casio.com/content/dam/casio/global/support/manuals/watches/pdf/${Math.floor(m / 100)}/${m}/qw${m}_EN.pdf`;
      const res = await get(url, 250);
      let found: object | null = null;
      try { found = res && await manual(res, `casio-${m}`); } catch (e) { console.warn('casio', m, (e as Error).message); continue; }
      await save({ key: String(m), ...(found && { brand: 'Casio', name: `Module ${m}`, module: String(m), kind: 'manual', url, ...found }) });
      if (m % 250 === 0) console.log('casio at', m);
    }
  };
  // Two at a time: most of the wait is the download itself.
  await Promise.all([worker(), worker(), worker()]);
}

async function seiko() {
  const { done, save } = await source('seiko');
  const links = new Map<string, string>();
  for (let index = 0; index <= 9; index++) {
    const res = await get(`https://www.seikowatches.com/us-en/customerservice/instruction?idx=${index}&language=en`, 1000);
    for (const [, href, label] of (await res?.text() ?? '').matchAll(/href="([^"]+\.pdf)"[^>]*>\s*([^<]*)/g)) {
      const calibre = /Instruction of ([0-9A-Z]{4})\b/.exec(label!)?.[1];
      if (calibre && !links.has(calibre)) links.set(calibre, new URL(href!, 'https://www.seikowatches.com').href);
    }
  }
  console.log('seiko calibres', links.size);
  for (const [calibre, url] of links) {
    if (done.has(calibre)) continue;
    const res = await get(url, 600);
    let found: object | null = null;
    try { found = res && await manual(res, `seiko-${calibre}`); } catch (e) { console.warn('seiko', calibre, (e as Error).message); continue; }
    await save({ key: calibre, ...(found && { brand: 'Seiko', name: `Calibre ${calibre}`, module: calibre, kind: 'manual', url, ...found }) });
  }
}

/** Movement makers. The PDF is kept, so a better parser needs no second visit. */
async function movement(brand: string, name: string, id: string, address: string, save: (row: Row) => Promise<void>) {
  const url = new URL(address).href;
  const file = `${name}-${id}`.toLowerCase();
  const res = await get(url, 800);
  const bytes = res && new Uint8Array(await res.arrayBuffer());
  if (!bytes || Buffer.from(bytes.subarray(0, 5)).toString() !== '%PDF-') return save({ key: id });
  await writeFile(`${DIR}/pdf/${file}.pdf`, bytes);
  await save({ key: id, brand, name: `Calibre ${id}`, module: id, kind: 'manual', url, features: [], text: true, pdf: `${file}.pdf` });
}

async function miyota() {
  const { done, save } = await source('miyota');
  const site = 'https://miyotamovement.com';
  const ids = new Set<string>();
  for (let type = 1; type <= 9; type++) {
    for (let page = 1; page <= 5; page++) {
      const html = await (await get(`${site}/product/?page=${page}&ct${type}=1`, 800))?.text() ?? '';
      const before = ids.size;
      for (const [, id] of html.matchAll(/href="\/product\/([0-9A-Z]{4})\/"/g)) ids.add(id!);
      if (ids.size === before || !html.includes(`page=${page + 1}`)) break;
    }
  }
  console.log('miyota movements', ids.size);
  for (const id of ids) {
    if (done.has(id)) continue;
    const html = await (await get(`${site}/product/${id}/`, 800))?.text() ?? '';
    const href = /href="([^"]+\.pdf)"[^>]*>\s*Instruction Manual/.exec(html)?.[1];
    if (href) await movement('Miyota', 'miyota', id, new URL(href, site).href, save); else await save({ key: id });
  }
}

async function tmi() {
  const { done, save } = await source('tmi');
  const site = 'https://www.timemodule.com';
  const pages = ['/en/product_line_up/'];
  const found = new Map<string, string>();
  for (const page of pages) {
    const html = await (await get(site + page, 800))?.text() ?? '';
    for (const [, href] of html.matchAll(/href="(?:https:\/\/www\.timemodule\.com)?(\/en\/product_line_up\/[a-zA-Z0-9_\-/]+\/)"/g)) if (!pages.includes(href!)) pages.push(href!);
    for (const [, href, id] of html.matchAll(/href="([^"]+\/operation_manual\/([0-9A-Z]{4})_OM\.pdf)"/g)) found.set(id!, new URL(href!, site).href);
  }
  console.log('tmi movements', found.size);
  for (const [id, url] of found) if (!done.has(id)) await movement('Seiko TMI', 'tmi', id, url, save);
}

/** Citizen's terms reserve its text, so only names and links are listed. A manual is read when an owner opens it. */
async function citizen() {
  const { done, save } = await source('citizen');
  const site = 'https://www.citizenwatch-global.com';
  for (const letter of '0123456789ABCDEFGHJPUWY') {
    const html = await (await get(`${site}/ajax/support/manual_en?article_data_field_field01=caliber_${letter}`, 800))?.text() ?? '';
    for (const [, href, label] of html.matchAll(/<a href="([^"]+)"[^>]*><span>([^<]+)<\/span>/g)) {
      const name = label!.trim();
      if (done.has(name)) continue;
      const page = new URL(href!, site).href;
      const pdf = page.endsWith('.pdf') ? page
        : /href="([^"]+\/support\/pdf[^"]*\/e\.pdf)"/.exec(await (await get(page, 800))?.text() ?? '')?.[1];
      await save({ key: name, brand: 'Citizen', name: `Calibre ${name}`, module: name, kind: pdf ? 'manual' : 'card', url: pdf ? new URL(pdf, site).href : page, features: [], text: !!pdf });
    }
  }
  console.log('citizen', done.size);
}

const SEIKO = 'https://www.seikowatches.com';
/** English pages first, so a model sold in many countries is linked in English. */
const COUNTRIES = ['in-en', 'uk-en', 'us-en', 'au-en', 'th-th', 'de-de', 'tw-zh', 'jp-ja'];

/** Seiko names the calibre on each model's page. Only the reference, the calibre and the link are kept. */
async function seikomodels() {
  const { done, save } = await source('models-seiko');
  const pages = new Map<string, string>();
  for (const country of COUNTRIES) {
    const map = await (await get(`${SEIKO}/vendor/sitemap?xml=${country}SeikoSitemap1.xml`, 1000))?.text() ?? '';
    for (const [, url, family, ref] of map.matchAll(/<loc>([^<]+\/products\/([^/<]+)\/([^/<]+))<\/loc>/g)) {
      // SPB211J1 and SPB211 are one model, made for different countries.
      const key = ref!.toUpperCase().replace(/[A-Z]\d$/, '');
      if (family !== 'stopwatch' && /^[A-Z]{2,5}\d{2,4}[A-Z]?$/.test(key) && !pages.has(key)) pages.set(key, url!);
    }
  }
  console.log('seiko models listed', pages.size);
  await share([...pages].filter(([key]) => !done.has(key)), 3, async ([key, url]) => {
    const html = await (await get(url, 1000))?.text() ?? '';
    const calibre = /CaliberNumber=([0-9A-Z]{4})\b/.exec(html)?.[1];
    await save({ key, ...(calibre && { model: url.split('/').at(-1)!.toUpperCase(), maker: 'Seiko', calibre, url }) });
    if (done.size % 100 === 0) console.log('seiko models at', done.size);
  });
  await seikoguides();
}

/** The manual Seiko itself offers for each calibre in the models list. One often covers several. */
async function seikoguides() {
  const read = async (file: string) => (await readFile(`${DIR}/${file}.jsonl`, 'utf8').catch(() => '')).split('\n').filter(Boolean).map((l) => JSON.parse(l) as Row);
  const have = new Set((await read('seiko')).filter((r) => r.brand).map((r) => r.module as string));
  const wanted = [...new Set((await read('models-seiko')).flatMap((r) => (r.calibre ? [r.calibre as string] : [])))].filter((c) => !have.has(c)).sort();
  console.log('seiko calibres without a manual', wanted.length);
  const { done, save } = await source('seikoguides');
  const basic = { url: '', calibres: [] as string[] };
  for (const calibre of wanted) {
    if (done.has(calibre)) continue;
    const html = await (await get(`${SEIKO}/global-en/customerservice/instruction?CaliberNumber=${calibre}&Language=en`, 1000))?.text() ?? '';
    const links = [...html.matchAll(/href="([^"]+)"/g)].map((m) => m[1]!);
    // Pages marked D add a diver's section; the plain one suits more watches.
    const guides = links.filter((l) => /^\/instructions\/html\/SEIKO_/.test(l) && l.includes(`_${calibre}_`)).sort((a, b) => Number(a.includes('_D_')) - Number(b.includes('_D_')));
    let covered = [calibre], pdf = links.find((l) => l.includes(`/${calibre}/`) && /\.pdf$/.test(l) && l.split('/').at(-1)!.startsWith(calibre));
    if (guides[0]) {
      covered = guides[0].match(/(?<=_)[0-9A-Z]{4}(?=_)/g) ?? covered;
      const page = `${SEIKO}${guides[0]}`;
      const found = /["'(]([^"'()\s]+\.pdf)/.exec(await (await get(page, 1000))?.text() ?? '')?.[1];
      if (found) pdf = new URL(found, page).href;
    }
    if (!pdf) {
      const sheet = links.find((l) => /Analogue--quartz--and--mechanical--watch_EN\.pdf$/.test(l));
      if (sheet) { basic.url = new URL(sheet, SEIKO).href; basic.calibres.push(calibre); } else await save({ key: calibre });
      continue;
    }
    const url = new URL(pdf, SEIKO).href;
    const res = await get(url, 1000);
    let found: object | null = null;
    try { found = res && await manual(res, `seiko-${covered[0]}`); } catch (e) { console.warn('seiko', calibre, (e as Error).message); continue; }
    const name = covered.length > 3 ? `${covered[0]} to ${covered.at(-1)}` : covered.join('/');
    for (const c of covered.slice(1)) await save({ key: c });
    await save({ key: covered[0]!, ...(found && { brand: 'Seiko', name: `Calibre ${name}`, module: covered.join('/'), kind: 'manual', url, ...found }) });
  }
  const res = basic.url ? await get(basic.url, 1000) : null;
  const found = res && await manual(res, 'seiko-basic');
  if (found) await save({ key: 'basic', brand: 'Seiko', name: 'Basic analogue watches', module: basic.calibres.join('/'), kind: 'manual', url: basic.url, ...found });
}

/** Citizen Europe files its wrist measuring sheet under the same heading as its manuals. */
const WRIST_SIZE = /Arm_circumference/;

/** Only Citizen Europe: the American and Australian shops forbid collecting, and Japan's search is closed to robots. */
async function citizenmodels() {
  const { done, save } = await source('models-citizen');
  const map = await (await get('https://citizenwatch.eu/media/sitemap/sitemap-products-citizenwatch.eu.xml', 1000))?.text() ?? '';
  const pages = [...new Set([...map.matchAll(/<loc>([^<]+\/p\/[a-z]{2}\d{4}-\d{2}[a-z]\/)<\/loc>/g)].map((m) => m[1]!))];
  console.log('citizen models listed', pages.length);
  await share(pages.filter((url) => !done.has(url.split('/').at(-2)!.toUpperCase())), 3, async (url) => {
    const model = url.split('/').at(-2)!.toUpperCase();
    const html = await (await get(url, 800))?.text() ?? '';
    const calibre = /Caliber:\s*([0-9A-Z]{4})\b/.exec(html.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' '))?.[1];
    const pdf = [...html.matchAll(/operation-manual" href="([^"]+\.pdf)"/g)].map((m) => m[1]!).find((l) => !WRIST_SIZE.test(l));
    await save({ key: model, model, maker: 'Citizen', url, ...(calibre && { calibre }), ...(pdf && { offered: new URL(pdf, url).href }) });
    if (done.size % 100 === 0) console.log('citizen models at', done.size);
  });
}

/** Orient's terms allow links to its guides but not copies, so its host stays out of MAKERS. */
async function orient() {
  const { done, save } = await source('models-orient');
  const list = await get('https://watch-dl1.epson.biz/orient-watch/jp/usersguide/data/manual_data.js', 1000);
  const models = orientModels(await list?.text() ?? '');
  for (const m of models) if (!done.has(m.model)) await save({ key: m.model, maker: 'Orient', ...m });
  console.log('orient models', models.length);
}

/** Timex files its guides by type of watch and lists the models each one covers. Linked, never read. */
async function timexguides() {
  const { done, save } = await source('models-timex');
  const site = 'https://timex.com';
  const groups: string[] = [];
  for (let page = 1; page <= 20; page++) {
    const { collections = [] } = (await (await get(`${site}/collections.json?limit=250&page=${page}`, 1000))?.json() ?? {}) as { collections?: { handle: string }[] };
    groups.push(...collections.map((c) => c.handle).filter((h) => h.startsWith('product-manual-')));
    if (collections.length < 250) break;
  }
  console.log('timex guides listed', groups.length);
  for (const group of groups) {
    if (done.has(group)) continue;
    const html = await (await get(`${site}/collections/${group}?view=manual-item`, 1000))?.text() ?? '';
    for (const m of timexModels(html)) await save({ key: `${group}:${m.model}`, maker: 'Timex', ...m });
    await save({ key: group });
  }
}

async function boat() {
  const { done, save } = await source('boat');
  const map = await get('https://support.boat-lifestyle.com/sitemap_posts.xml', 500);
  const pages = [...(await map?.text() ?? '').matchAll(/<loc>([^<]+\/articles\/(?:smart-watches|wearables)\/[^<]+)<\/loc>/g)].map((m) => m[1]!);
  console.log('boat watch articles', pages.length);
  for (const page of pages) {
    const slug = page.split('/').at(-2)!;
    if (done.has(slug)) continue;
    const html = await (await get(page, 2000))?.text() ?? '';
    const url = /https:\/\/prod4-sprcdn-assets\.sprinklr\.com\/200052\/[^"\s]+\.pdf/.exec(html)?.[0];
    const res = url ? await get(url, 1000) : null;
    let found: object | null = null;
    try { found = res && await manual(res, `boat-${slug}`); } catch (e) { console.warn('boat', slug, (e as Error).message); continue; }
    const name = slug.replace(/-/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase());
    await save({ key: slug, ...(found && { brand: 'boAt', name, module: slug, kind: 'manual', url, india: true, ...found }) });
  }
}

const SHOPS = [
  { brand: 'Noise', host: 'www.gonoise.com', currency: 'INR', india: true, only: /smart ?watch/i },
  { brand: 'Fire-Boltt', host: 'www.fireboltt.com', currency: 'INR', india: true, only: /watch/i },
  { brand: 'boAt', host: 'www.boat-lifestyle.com', currency: 'INR', india: true, only: /smart ?watch/i },
  { brand: 'Argos', host: 'argoswatch.com', currency: 'INR', india: true, only: /watch|leather|bracelet/i },
  { brand: 'Delhi Watch Company', host: 'delhiwatchcompany.com', currency: 'INR', india: true, only: /./ },
  { brand: 'Bangalore Watch Company', host: 'bangalorewatchco.in', currency: 'INR', india: true, only: /./ },
  { brand: 'Timex', host: 'timex.com', currency: 'USD', india: false, only: /^watch$/i },
];
const NOT_WATCHES = /strap|band\b|earbuds|buds\b|headphone|speaker|charger|cable|warranty|gift ?card|apparel|ring\b/i;

interface Product { title: string; handle: string; product_type: string; images: { src: string }[]; variants: { price: string }[] }

async function shops() {
  await Promise.all(SHOPS.map(async (shop) => {
    const { done, save } = await source(`shop-${shop.host}`);
    try {
      for (let page = 1; page <= 8; page++) {
        const res = await get(`https://${shop.host}/products.json?limit=250&page=${page}`, 6000);
        const { products = [] } = (await res?.json().catch(() => ({}))) as { products?: Product[] };
        if (!products.length) break;
        for (const p of products) {
          const kind = `${p.product_type} ${p.title}`;
          if (done.has(p.handle) || NOT_WATCHES.test(kind) || !(shop.only.test(p.product_type) || shop.only.test(p.title))) continue;
          const price = Number(p.variants[0]?.price);
          await save({
            key: p.handle, brand: shop.brand, name: p.title.slice(0, 90), module: '', kind: 'card', features: [], text: false,
            url: `https://${shop.host}/products/${p.handle}`, image: p.images[0]?.src, india: shop.india,
            ...(price > 0 && { price, currency: shop.currency }),
          });
        }
      }
      console.log(shop.brand, done.size, 'cards');
    } catch (e) { console.warn(shop.brand, (e as Error).message); }
  }));
}

/** HMT and Titan publish no feed, so their cards are photographs from Wikimedia Commons. */
async function commons() {
  const { done, save } = await source('commons');
  for (const brand of ['HMT', 'Titan']) {
    const query = new URLSearchParams({ action: 'query', format: 'json', generator: 'search', gsrnamespace: '6', gsrlimit: '30', gsrsearch: `${brand} wristwatch`, prop: 'imageinfo', iiprop: 'url', iiurlwidth: '480' });
    const res = await get(`https://commons.wikimedia.org/w/api.php?${query}`, 3000);
    const body = (await res?.json()) as { query?: { pages: Record<string, { title: string; imageinfo?: { thumburl: string; descriptionurl: string }[] }> } } | undefined;
    for (const p of Object.values(body?.query?.pages ?? {})) {
      const info = p.imageinfo?.[0];
      const name = p.title.replace(/^File:|\.\w+$/g, '');
      if (!info || done.has(name) || !new RegExp(`\\b${brand}\\b`, 'i').test(name) || !/\.jpe?g$|\.png$/i.test(p.title)) continue;
      await save({ key: name, brand, name, module: '', kind: 'card', features: [], text: false, url: info.descriptionurl, image: info.thumburl, india: true });
    }
  }
}

/** Every row that found something, newest wins. */
async function collect() {
  const all = new Map<string, Row>();
  for (const file of (await readdir(DIR)).filter((f) => f.endsWith('.jsonl'))) {
    for (const line of (await readFile(`${DIR}/${file}`, 'utf8')).split('\n').filter(Boolean)) {
      const row = JSON.parse(line) as Row;
      if (row.brand) all.set(`${file}:${row.key}`, row);
    }
  }
  for (const row of all.values()) {
    if (typeof row.pdf === 'string') row.lessons = crownLessons(blocks(await sheets(new Uint8Array(await readFile(`${DIR}/pdf/${row.pdf}`))))).length;
    // The Casio parser misreads Seiko's tables, so what it counted there is not a guide.
    else if (row.brand === 'Seiko') row.lessons = 0;
  }
  const entries = [...all.values()].map(({ key: _, pdf: __, ...entry }) => entry) as { brand: string; module: string; kind: string; url: string }[];

  const rows = await Promise.all(['models-seiko', 'models-citizen', 'models-orient', 'models-timex'].map((f) => readFile(`${DIR}/${f}.jsonl`, 'utf8').catch(() => '')));
  const listed = rows.flatMap((text) => text.split('\n').filter(Boolean)).map((l) => JSON.parse(l) as Row).filter((r) => r.model);
  const timex = oneGuide(listed.filter((r) => r.maker === 'Timex' && !MISFILED.has(r.key.split(':')[0]!)) as (Row & { model: string; url: string })[]);
  const models: Row[] = [...listed.filter((r) => r.maker !== 'Timex'), ...timex];
  // A Timex shop address ends in the model number, so its card can open the guide instead.
  const guides = new Map(timex.map((r) => [r.model, r.url]));
  for (const e of entries) if (e.brand === 'Timex') e.url = guides.get(e.url.split('-').at(-1)!.toUpperCase()) ?? e.url;
  // Citizen Europe offers a manual for some calibres that its worldwide list leaves out.
  for (const { maker, calibre, offered } of models) {
    if (typeof calibre !== 'string' || typeof offered !== 'string' || WRIST_SIZE.test(offered) || manualFor(entries, maker as string, calibre)) continue;
    entries.push({ brand: maker, name: `Calibre ${calibre}`, module: calibre, kind: 'manual', url: offered, features: [], text: true } as (typeof entries)[number]);
  }
  await writeFile('data/models.json', `[\n${models.map(({ maker, model, calibre, url }) => JSON.stringify({ brand: maker, model, calibre, url })).join(',\n')}\n]\n`);
  const linked = models.filter((m) => m.calibre && manualFor(entries, m.maker as string, m.calibre as string)).length;
  console.log(models.length, 'models,', linked, 'with a manual');
  await writeFile('data/catalog.json', `[\n${entries.map((e) => JSON.stringify(e)).join(',\n')}\n]\n`);
  const tally: Record<string, { manuals: number; withLessons: number; cards: number }> = {};
  for (const row of all.values()) {
    const t = (tally[row.brand as string] ??= { manuals: 0, withLessons: 0, cards: 0 });
    if (row.kind === 'card') t.cards++; else { t.manuals++; if ((row.lessons as number) > 0) t.withLessons++; }
  }
  console.table(tally);
  console.log(entries.length, 'watches in data/catalog.json');
}

const SOURCES: Record<string, () => Promise<void>> = { casio, seiko, seikomodels, citizen, citizenmodels, orient, timexguides, miyota, tmi, boat, shops, commons };

await mkdir(`${DIR}/text`, { recursive: true });
await mkdir(`${DIR}/pdf`, { recursive: true });
const chosen = process.argv.slice(2);
if (chosen[0] !== 'collect') {
  await Promise.all(Object.entries(SOURCES).filter(([name]) => !chosen.length || chosen.includes(name)).map(([name, run]) =>
    run().catch((e) => console.warn(`${name} stopped: ${(e as Error).message}`))));
}
await collect();
