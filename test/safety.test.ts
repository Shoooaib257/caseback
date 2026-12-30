import { describe, expect, it, vi } from 'vitest';
vi.mock('server-only', () => ({}));
const { allowedUrl, casioManualUrl } = await import('../lib/manuals/fetch');
const { confidence } = await import('../lib/confidence');

describe('manual downloads', () => {
  it('builds Casio addresses the way the four known manuals are filed', () => {
    expect(casioManualUrl('593')).toContain('/pdf/5/593/qw593_EN.pdf');
    expect(casioManualUrl('5611')).toContain('/pdf/56/5611/qw5611_EN.pdf');
    expect(casioManualUrl('../etc')).toBeNull();
  });
  it('only reaches makers over https', () => {
    expect(allowedUrl('https://support.casio.com/a.pdf')).not.toBeNull();
    for (const bad of ['http://casio.com/a.pdf', 'https://casio.com.evil.example/a.pdf', 'https://evilcasio.com/a.pdf',
      'https://127.0.0.1/a.pdf', 'https://casio.com:8443/a.pdf', 'https://user@casio.com/a.pdf', 'file:///etc/passwd']) {
      expect(allowedUrl(bad), bad).toBeNull();
    }
  });
  it('never downloads from Orient, whose terms allow links only', () => {
    expect(allowedUrl('https://watch-dl1.epson.biz/orient-watch/PDF/EMAM72.pdf')).toBeNull();
  });
});

it('never downloads from makers left out over their terms', () => {
  for (const host of ['bulova.com', 'garmin.com', 'swatch.com', 'tissotwatches.com', 'hamiltonwatch.com']) {
    expect(allowedUrl(`https://www.${host}/a.pdf`), host).toBeNull();
  }
});

describe('confidence', () => {
  const c = { model: 'F-91W', module: '593', match: 'strong' as const };
  it('is exact only when a number was read or typed', () => {
    expect(confidence(c, 'CASIO 593 STAINLESS')).toBe('exact');
    expect(confidence(c, 'my f91w watch')).toBe('exact');
    expect(confidence(c, 'CASIO WATER RESIST')).toBe('likely');
    expect(confidence({ ...c, match: 'weak' }, '')).toBe('unsure');
  });
});
