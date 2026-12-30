import { expect, it } from 'vitest';
import { oneGuide, orientModels, timexModels } from '../scripts/listings';

const row = (calibre: string, model: string, lang: string, html: string, pdf: string, multi: string) =>
  `{Caribre: '${calibre}',ProductCode:'${model}',AbProductCode:'',Destination:'',Lang:'${lang}',Title:'QUARTZ',HTML:'${html}',HTMLEnglish:'',PDF:'${pdf}',PDFEnglish:'',PDFMulti:'${multi}',},`;

it('reads the calibre and guide Orient lists for a model', () => {
  expect(orientModels([
    row('F7X6', 'RK-AM0001S', '日本語', 'F7X6_AM', 'MAM65-01-Ja.pdf', ''),
    row('F7X6', 'RK-AM0001S', '英語', 'F7X6_AM', '', 'EMAM72.pdf'),
    row('RMD0', 'RN-KV0001B', '英語', '', '', 'EMAA20_AP.pdf'),
    row('KUE0', 'RN-KA0001A', '英語', '', 'MAA25_01-en.pdf', ''),
  ].join('\n'))).toEqual([
    { model: 'RK-AM0001S', calibre: 'F7X6', url: 'https://watch-dl1.epson.biz/orient-watch/en/usersguide/HTML/F7X6_AM/index.html' },
    { model: 'RN-KV0001B', calibre: 'RMD0', url: 'https://watch-dl1.epson.biz/orient-watch/PDF/EMAA20_AP.pdf' },
    { model: 'RN-KA0001A', calibre: 'KUE0', url: 'https://watch-dl1.epson.biz/orient-watch/PDF/MAA25_01-en.pdf' },
  ]);
});

it('leaves out straps, and never treats a family code as a calibre', () => {
  expect(orientModels(row('', 'RN-L01P01Y', '英語', '', 'strap1-en.pdf', ''))).toEqual([]);
  expect(orientModels(row('AC', 'FAC00001B0', '英語', '', '', 'EMAM89.pdf'))[0]).not.toHaveProperty('calibre');
});

it('links Timex models to their guide without naming a movement', () => {
  const html = '<div data-legacy-skus="t5f271,tw5m16200,t5f271" data-product-skus="t5e9019j"><a href="//timex.com/cdn/shop/files/170-095004-03.pdf?v=177">User Guide</a></div>';
  const url = 'https://timex.com/cdn/shop/files/170-095004-03.pdf';
  expect(timexModels(html)).toEqual([{ model: 'T5F271', url }, { model: 'TW5M16200', url }]);
  expect(timexModels('<div data-legacy-skus="t5f271"></div>')).toEqual([]);
});

it('keeps a model once, and drops one filed under two guides', () => {
  const a = { model: 'T5F271', url: 'https://timex.com/a.pdf' };
  expect(oneGuide([a, a, { model: 'TW6A52200', url: a.url }, { model: 'TW6A52200', url: 'https://timex.com/b.pdf' }])).toEqual([a]);
});
