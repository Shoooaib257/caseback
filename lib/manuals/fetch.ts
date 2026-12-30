import 'server-only';

/** Makers whose documents we are willing to download. Subdomains included. */
export const MAKERS = [
  'casio.com', 'seikowatches.com', 'citizenwatch.com', 'citizenwatch-global.com', 'citizenwatch.eu', 'citizen.jp', 'timex.com',
  'orient-watch.com', 'garmin.com', 'fossil.com', 'tissotwatches.com', 'hamiltonwatch.com', 'suunto.com',
  'polar.com', 'amazfit.com', 'swatch.com', 'bulova.com', 'miyotamovement.com', 'timemodule.com', 'apple.com', 'samsung.com', 'boat-lifestyle.com',
];
// boAt's support site serves its manuals from a shared host, so only its own folder there counts.
const FILES = ['https://prod4-sprcdn-assets.sprinklr.com/200052/'];
const MAX_BYTES = 25 * 1024 * 1024;

export function allowedUrl(value: string): URL | null {
  let url: URL;
  try { url = new URL(value); } catch { return null; }
  if (url.protocol !== 'https:' || url.username || url.password || url.port) return null;
  return FILES.some((f) => url.href.startsWith(f)) || MAKERS.some((d) => url.hostname === d || url.hostname.endsWith(`.${d}`)) ? url : null;
}

/** Downloads a PDF from an allowed maker, re-checking every redirect. */
export async function fetchPdf(value: string): Promise<Uint8Array | null> {
  let url = allowedUrl(value);
  const signal = AbortSignal.timeout(30_000);
  for (let hop = 0; url && hop < 4; hop++) {
    const res = await fetch(url, { redirect: 'manual', signal, headers: { 'User-Agent': 'Mozilla/5.0 (compatible; Caseback)' } });
    const next = res.headers.get('location');
    if (res.status >= 300 && res.status < 400 && next) { url = allowedUrl(new URL(next, url).href); continue; }
    if (!res.ok || !res.body) return null;
    const chunks: Uint8Array[] = [];
    let size = 0;
    for await (const chunk of res.body as unknown as AsyncIterable<Uint8Array>) {
      if ((size += chunk.length) > MAX_BYTES) return null;
      chunks.push(chunk);
    }
    const bytes = new Uint8Array(Buffer.concat(chunks));
    return Buffer.from(bytes.subarray(0, 5)).toString() === '%PDF-' ? bytes : null;
  }
  return null;
}

/** Casio files its operation guides by module number. */
export function casioManualUrl(module: string) {
  const m = /^\d{3,4}$/.exec(module.trim())?.[0];
  return m ? `https://www.casio.com/content/dam/casio/global/support/manuals/watches/pdf/${Math.floor(Number(m) / 100)}/${m}/qw${m}_EN.pdf` : null;
}
