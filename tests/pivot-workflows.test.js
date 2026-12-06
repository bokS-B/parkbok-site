'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const splitter = require('../image/tools/detail-image-split.js');
const product = require('../image/tools/product-image-size.js');
const stamp = require('../image/tools/stamp-background.js');
const margin = require('../seller/margin-calc.js');

function mockCanvas(w, h) {
  return {
    width: w,
    height: h,
    getContext() {
      return { fillStyle: '', fillRect() {}, drawImage() {} };
    }
  };
}

test('detail-image-split plans scaled slices seamlessly even for tall 24000px sources', () => {
  const opts = splitter.parseOpts({ preset: 'naver_860', sliceHeight: 2500, prefix: '여름/신상*셔츠' });
  assert.equal(opts.w, 860);
  assert.equal(opts.prefix, '여름-신상-셔츠');
  assert.equal(opts.validWidth && opts.validSlice && opts.validKb, true);

  // 1720x12000 -> 860x6000 -> 2500 + 2500 + 1000
  const plan = splitter.planSlices(1720, 12000, opts);
  assert.equal(plan.outW, 860);
  assert.equal(plan.outH, 6000);
  assert.deepEqual(plan.slices.map(s => [s.index, s.ow, s.oh]), [
    [1, 860, 2500],
    [2, 860, 2500],
    [3, 860, 1000]
  ]);
  const last = plan.slices[2];
  assert.equal(Math.round(last.sy + last.sh), 12000);

  // 24000px tall image in keep_width mode still works because each slice canvas <= 2500px
  const tallPlan = splitter.planSlices(860, 24000, splitter.parseOpts({ preset: 'keep_width', sliceHeight: 2500 }));
  assert.equal(tallPlan.slices.length, 10);
  assert.equal(tallPlan.slices[9].oh, 1500);

  // Guard against > 200 slices
  assert.throws(
    () => splitter.planSlices(860, 60000, splitter.parseOpts({ preset: 'keep_width', sliceHeight: 200 })),
    err => err && err.key === 'errorTooManySlices'
  );
});

test('detail-image-split run produces zero-padded numbered slices', async () => {
  const res = await splitter.run(
    [{ name: 'detail_page.png', size: 900000 }],
    { preset: 'coupang_780', sliceHeight: 2000, prefix: '티셔츠상세', format: 'jpg', quality: 90, maxKb: 0 },
    {
      lang: 'ko',
      progress() {},
      loadImage: async () => ({ naturalWidth: 780, naturalHeight: 4500 }),
      release() {},
      canvas: mockCanvas,
      toBlob: async () => new Blob([new Uint8Array(1024)], { type: 'image/jpeg' }),
      t: (k, vars) => k === 'noteSplit' ? `${vars.files}->${vars.slices}` : k
    }
  );
  assert.deepEqual(res.outputs.map(o => o.name), [
    '01-티셔츠상세.jpg',
    '02-티셔츠상세.jpg',
    '03-티셔츠상세.jpg'
  ]);
  assert.equal(res.note, '1->3');
  assert.equal(res.warning, null);
});

test('product-image-size numbering prefixes order numbers only when enabled and exposes detail-split action', async () => {
  const makeCtx = () => ({
    lang: 'ko',
    progress() {},
    loadImage: async () => ({ naturalWidth: 1200, naturalHeight: 800 }),
    release() {},
    canvas: mockCanvas,
    toBlob: async () => new Blob([new Uint8Array(512)], { type: 'image/jpeg' }),
    t: k => k
  });
  const files = [{ name: 'a.jpg', size: 1000 }, { name: 'b.jpg', size: 1000 }];
  const plain = await product.run(files, { preset: 'naver_main', numbering: false }, makeCtx());
  assert.deepEqual(plain.outputs.map(o => o.name), ['a-1000x1000.jpg', 'b-1000x1000.jpg']);

  const numbered = await product.run(files, { preset: 'naver_main', numbering: true }, makeCtx());
  assert.deepEqual(numbered.outputs.map(o => o.name), ['01-a-1000x1000.jpg', '02-b-1000x1000.jpg']);
  assert.equal(numbered.nextActions[0].href, '/image/detail-image-split/ko/');
});

test('stamp-background handoff stores valid PNG dataURL in sessionStorage and routes by language', () => {
  const store = new Map();
  const storage = { setItem: (k, v) => store.set(k, v) };
  assert.equal(stamp.prepareStampHandoff('javascript:alert(1)', 'ko', storage), null);
  assert.equal(store.size, 0);

  const validPng = 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==';
  assert.equal(stamp.prepareStampHandoff(validPng, 'ko', storage), '/pdf/sign/ko/?stamp=1');
  assert.equal(store.get(stamp.STAMP_STORAGE_KEY), validPng);
  assert.equal(stamp.prepareStampHandoff(validPng, 'en', storage), '/pdf/sign/?stamp=1');
});

test('marketplace margin calculator computes fees, VAT, net profit, break-even price and ROAS', () => {
  const r = margin.calculateMargin({
    salePrice: 29000,
    customerShipping: 3000,
    costPrice: 12000,
    sellerShipping: 3000,
    packagingCost: 500,
    adCost: 1500,
    feeRate: 5.63,
    shippingFeeRate: 3.63,
    taxMode: 'general'
  });
  assert.equal(r.totalRevenue, 32000);
  assert.equal(r.productFee, Math.round(29000 * 0.0563));
  assert.equal(r.shippingFee, Math.round(3000 * 0.0363));
  assert.equal(r.settlement, 32000 - r.marketFee);
  assert.ok(r.netProfit > 0);
  assert.ok(r.marginRate > 30 && r.marginRate < 45);
  assert.ok(r.breakEvenPrice > 12000 && r.breakEvenPrice < 29000);
  assert.ok(r.breakEvenRoas >= 200 && r.breakEvenRoas <= 300);

  const loss = margin.calculateMargin({
    salePrice: 10000,
    customerShipping: 0,
    costPrice: 9000,
    sellerShipping: 3000,
    packagingCost: 500,
    adCost: 1000,
    feeRate: 11.88,
    shippingFeeRate: 3.3,
    taxMode: 'none'
  });
  assert.ok(loss.netProfit < 0);
  assert.equal(loss.breakEvenRoas, null);
  assert.equal(margin.formatWon(-3688), '-3,688원');
});

test('blur and merge return localized chaining actions for next-step tools', async () => {
  const blur = require('../image/tools/blur.js');
  const merge = require('../pdf/tools/merge.js');
  const makeBlurCtx = (lang) => ({
    lang,
    progress() {},
    loadImage: async () => ({ naturalWidth: 200, naturalHeight: 120 }),
    release() {},
    canvas: mockCanvas,
    toBlob: async () => new Blob([new Uint8Array(64)], { type: 'image/png' }),
    t: k => k
  });
  const blurKo = await blur.run([{ name: 'id-card.png', size: 100 }], { style: 'black', regions: [{ x: 10, y: 10, w: 50, h: 20 }] }, makeBlurCtx('ko'));
  assert.deepEqual(blurKo.nextActions.map(a => a.href), ['/image/image-compress/ko/?maxKb=200', '/pdf/jpg-to-pdf/ko/']);
  const blurEn = await blur.run([{ name: 'id-card.png', size: 100 }], { style: 'black', regions: [{ x: 10, y: 10, w: 50, h: 20 }] }, makeBlurCtx('en'));
  assert.deepEqual(blurEn.nextActions.map(a => a.href), ['/image/image-compress/?maxKb=200', '/pdf/jpg-to-pdf/']);

  const mockPdfLib = {
    PDFDocument: {
      async create() { return { addPage() {}, async copyPages(src, idx) { return idx; }, async save() { return new Uint8Array([1, 2, 3]); } }; },
      async load() { return { getPageIndices() { return [0]; } }; }
    }
  };
  const mergeKo = await merge.run([{ bytes: new Uint8Array(4) }, { bytes: new Uint8Array(4) }], {}, { lang: 'ko', pdfLib: mockPdfLib, t: k => k });
  assert.deepEqual(mergeKo.nextActions.map(a => a.href), ['/pdf/compress/ko/', '/pdf/sign/ko/']);
  const mergeEn = await merge.run([{ bytes: new Uint8Array(4) }, { bytes: new Uint8Array(4) }], {}, { lang: 'en', pdfLib: mockPdfLib, t: k => k });
  assert.deepEqual(mergeEn.nextActions.map(a => a.href), ['/pdf/compress/', '/pdf/sign/']);
});
