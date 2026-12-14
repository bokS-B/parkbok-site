const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const test = require('node:test');
const vm = require('node:vm');

const source = fs.readFileSync(path.join(__dirname, '../assets/tool-ads.js'), 'utf8');
const toolAds = require('../tools/tool-ads');
const page = 'https://parkbok.com/pdf/compress/ko/';
const client = 'ca-pub-1415309581345613';
const slot = '5292267734';

function consent(storage, userData, personalization) {
  return {
    adStoragePurposeConsentStatus: storage,
    adUserDataPurposeConsentStatus: userData,
    adPersonalizationPurposeConsentStatus: personalization
  };
}

function element() {
  const listeners = new Map();
  return {
    children: [],
    style: {},
    dataset: {},
    setAttribute(name, value) {
      this[name] = value;
      if (name.startsWith('data-')) {
        const key = name.slice(5).replace(/-([a-z])/g, (_, c) => c.toUpperCase());
        this.dataset[key] = value;
      }
    },
    addEventListener(name, callback) { listeners.set(name, callback); },
    appendChild(child) { this.children.push(child); },
    querySelectorAll(selector) {
      return selector === 'ins.adsbygoogle' ? this.children.filter(c => c.className === 'adsbygoogle') : [];
    },
    fire(name) { listeners.get(name)(); }
  };
}

function setup({ url = page, internal = null, storageBlocked = false, adSlot = slot, pagePath = '/pdf/compress/ko/', embedded = false, sectionCount = 1, unitCount = 1, wide = false } = {}) {
  const head = element();
  const body = element();
  const footer = element();
  const unit = { dataset: { adClient: client, adSlot } };
  const sections = Array.from({ length: sectionCount }, (_, idx) => ({
    id: idx === sectionCount - 1 ? 'pb-tool-ad' : 'pb-tool-ad-' + idx,
    hidden: true,
    dataset: { pagePath },
    style: { cssText: 'margin-block: 2.5rem;' },
    querySelectorAll(selector) { return selector === 'ins.adsbygoogle' ? Array(unitCount).fill(unit) : []; }
  }));
  const section = sections[sections.length - 1] || null;
  const document = {
    head,
    body,
    createElement: element,
    getElementById(id) { return [...sections, ...head.children, ...footer.children].find(node => node.id === id); },
    querySelector(selector) { return selector === '.foot-links' ? footer : null; },
    querySelectorAll(selector) { return selector === 'section.pb-tool-ad' || selector === '#pb-tool-ad' ? sections : []; }
  };
  const localStorage = {
    getItem(key) {
      if (storageBlocked) throw new Error('storage blocked');
      if (key === 'pb_internal') return internal;
      return 'granted';
    }
  };
  let values;
  let reportTcf;
  let revocations = 0;
  const queuedPauses = [];
  const ads = [];
  ads.push = function (entry) {
    queuedPauses.push(this.pauseAdRequests);
    return Array.prototype.push.call(this, entry);
  };
  const window = {
    adsbygoogle: ads,
    frames: {},
    matchMedia(q) { return { matches: wide && q.includes('1560px') }; },
    __tcfapi(command, version, callback) {
      assert.equal(command, 'addEventListener');
      assert.equal(version, 2);
      reportTcf = callback;
    },
    googlefc: {
      callbackQueue: [],
      getGoogleConsentModeValues() { return values; },
      showRevocationMessage() {
        assert.equal(window.adsbygoogle.pauseAdRequests, 1);
        revocations++;
      }
    }
  };
  window.top = embedded ? {} : window;
  const timers = [];
  const context = { window, document, location: new URL(url), URLSearchParams, localStorage,
    setTimeout(callback) { timers.push(callback); } };
  vm.runInNewContext(source, context);
  function signal(key) {
    for (const entry of [...window.googlefc.callbackQueue]) entry[key]?.();
  }
  return {
    context, window, section, sections, scripts: head.children, loader: head.children[0], footer, queuedPauses, body,
    runTimers() { for (const callback of timers.splice(0)) callback(); },
    signal, setConsent(next) { values = next; },
    reportTcf(...args) { reportTcf(...args); },
    get revocations() { return revocations; }
  };
}

function assertPaused(app) {
  for (const s of app.sections) assert.ok(s.hidden || s.style.visibility === 'hidden');
  assert.equal(app.window.adsbygoogle.pauseAdRequests, 1);
  assert.deepEqual(app.queuedPauses, Array(app.sections.length).fill(1));
}

test('uses the official loader only for the exact production page and ad unit', () => {
  for (const url of [page.replace('https:', 'http:'), page.replace('parkbok.com', 'www.parkbok.com'),
    page.replace('/ko/', '/en/'), page.replace('/ko/', '/ko/index.html'), 'http://localhost:8818/pdf/compress/ko/']) {
    assert.equal(setup({ url }).scripts.length, 0);
  }
  assert.equal(setup({ adSlot: 'other-slot' }).scripts.length, 0);
  const app = setup();
  assert.equal(app.loader.src, 'https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=' + client);
  assert.equal(app.loader.async, true);
  assert.equal(app.loader.crossOrigin, 'anonymous');
  vm.runInNewContext(source, app.context);
  assert.equal(app.scripts.length, 1);
  assertPaused(app);
});

const pdfTools = ['compress', 'crop', 'extract-pages', 'jpg-to-pdf', 'merge', 'organize', 'page-numbers', 'pdf-to-jpg',
  'remove-pages', 'rotate', 'scan', 'sign', 'split', 'watermark'];
const imageTools = ['blur', 'detail-image-split', 'exif', 'favicon', 'heic-to-jpg', 'image-compress', 'image-crop', 'image-resize', 'image-rotate',
  'image-watermark', 'jpg-to-png', 'jpg-to-webp', 'meme', 'passport-photo', 'png-to-jpg', 'product-image-size',
  'signature-resize', 'stamp-background', 'svg-to-png', 'webp-to-jpg'];
const colorTools = ['contrast', 'converter', 'gradient', 'palette', 'picker'];
const guides = ['hwp-to-pdf', 'hwp-vs-hwpx', 'hwp-wont-open', 'iphone-heic-to-jpg-batch', 'mask-id-card-personal-info',
  'online-seller-margin-guide', 'open-hwp-on-mac', 'open-hwp-on-phone', 'passport-id-photo-size-limit',
  'pdf-copy-remove-line-breaks', 'phone-photo-to-scan-pdf', 'reduce-attachment-file-size',
  'smartstore-coupang-image-size', 'smartstore-invoice-excel-errors', 'split-tall-detail-image',
  'transparent-stamp-for-pdf'];
const enGuides = ['photo-signature-size-india'];
const sellerTools = ['margin-calculator'];
const textTools = ['char-count', 'dedupe-lines', 'list-to-line', 'photo-ledger-check', 'remove-line-breaks', 'smartstore-invoice', 'sql-in', 'takeout-date-check'];
const pageLanguages = ['en', 'ko', 'zh', 'ja', 'es', 'pt', 'de', 'fr'];
const adLabels = { en: 'Advertisements', ko: '광고', zh: '广告', ja: '広告', es: 'Publicidad', pt: 'Publicidade', de: 'Anzeige', fr: 'Publicité' };
const sharedSlot = '4454662935';
const publicDirs = ['color', 'guide', 'hwp', 'photo-select', 'image', 'pdf', 'seller', 'text', 'en', 'ja', 'zh', 'es', 'pt', 'de', 'fr'];

function html(route) {
  const file = route.endsWith('/') ? route + 'index.html' : route;
  return fs.readFileSync(path.join(__dirname, '..', file.slice(1)), 'utf8');
}

// Every public HTML page as a site route: the tree tools/package-site.py publishes.
function publicRoutes() {
  const routes = [];
  (function walk(dir, prefix) {
    for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
      if (entry.name.startsWith('.') || entry.name === 'src') continue;
      if (entry.isDirectory()) {
        if (prefix || publicDirs.includes(entry.name)) walk(path.join(dir, entry.name), prefix + entry.name + '/');
      } else if (entry.name.endsWith('.html')) {
        routes.push('/' + prefix + (entry.name === 'index.html' ? '' : entry.name));
      }
    }
  })(path.join(__dirname, '..'), '');
  return routes;
}

test('the page rule selects tools, hubs, homes, photo-select and practical guides across 374 pages', () => {
  const expected = new Map();
  for (const [section, tools] of [['pdf', pdfTools], ['image', imageTools], ['color', colorTools]]) {
    for (const lang of pageLanguages) {
      expected.set('/' + section + '/' + (lang === 'en' ? '' : lang + '/'), lang);
    }
    for (const tool of tools) for (const lang of pageLanguages) {
      expected.set('/' + section + '/' + tool + '/' + (lang === 'en' ? '' : lang + '/'), lang);
    }
  }
  expected.set('/', 'ko');
  for (const lang of pageLanguages) if (lang !== 'ko') expected.set('/' + lang + '/', lang);
  expected.set('/guide/', 'ko');
  for (const guide of guides) expected.set('/guide/' + guide + '.html', 'ko');
  for (const guide of enGuides) expected.set('/guide/' + guide + '.html', 'en');
  expected.set('/seller/', 'ko');
  for (const tool of sellerTools) expected.set('/seller/' + tool + '/', 'ko');
  expected.set('/text/', 'ko');
  for (const tool of textTools) expected.set('/text/' + tool + '.html', 'ko');
  expected.set('/photo-select/', 'ko');
  assert.equal(expected.size, 374);

  for (const [route, lang] of expected) {
    const slot = route === '/pdf/compress/ko/' ? '5292267734' : sharedSlot;
    assert.deepEqual(toolAds.placement(route), { lang, slot }, route);
  }
  // No new ad unit: only the two existing slot ids are ever used.
  assert.deepEqual([...new Set([...expected.keys()].map(route => toolAds.placement(route).slot))].sort(), [sharedSlot, '5292267734']);

  for (const route of ['/ko/', '/index.html', '/about.html', '/privacy.html', '/terms.html', '/pdf/index.html',
    '/pdf/split', '/pdf/split/index.html', '/pdf/split/pt/index.html', '/pdf/split/en/', '/pdf/split/xx/', '/pdf/split/pt/extra/',
    '/pdf/tools/', '/image/src/', '/image/assets/', '/PDF/split/', '//pdf/split/', '/pdf//',
    // The lists are closed: a slug that is not a listed tool is never an ad page, whatever it looks like.
    '/pdf/en/', '/image/en/', '/color/en/', '/pdf/hex/', '/image/wheel/', '/pdf/photo-select/', '/pdf/new-tool/', '/image/new-tool/de/',
    '/pdf/picker/', '/image/split/', '/color/compress/ko/',
    '/color/hex/', '/color/hex/ff5733/', '/color/hex/ko/', '/color/random/', '/color/random/ko/',
    '/hwp', '/hwp/', '/hwp/index.html', '/hwp/ko/', '/seller/index.html', '/seller/unknown/',
    '/guide/index.html', '/guide/hwp-to-pdf', '/guide/hwp-to-pdf.html/', '/guide/ko/hwp-to-pdf.html']) {
    assert.equal(toolAds.placement(route), null, route);
  }
});

test('generated pages carry three OP.GG-style units only where the rule allows it', () => {
  const counts = {};
  const tools = { pdf: new Set(), image: new Set(), color: new Set(), guide: new Set(), seller: new Set(), text: new Set(), home: new Set(), 'photo-select': new Set() };
  let other = 0;
  for (const route of publicRoutes()) {
    const markup = html(route);
    const page = toolAds.placement(route);
    const units = markup.match(/data-ad-slot=/g)?.length || 0;
    if (!page) {
      assert.equal(units, 0, route);
      assert.doesNotMatch(markup, /\/assets\/tool-ads\.js|class="pb-tool-ad|adsbygoogle|google-side-rail-overlap/, route);
      other++;
      continue;
    }
    let section, name;
    if (route === '/' || /^\/(?:en|ja|zh|es|pt|de|fr)\/$/.test(route)) {
      section = 'home'; name = page.lang;
    } else if (route === '/photo-select/') {
      section = 'photo-select'; name = 'photo-select';
    } else {
      const m = route.match(/^\/(pdf|image|color|guide|seller|text)\/(?:([a-z0-9-]+))?/);
      section = m[1];
      name = (!m[2] || pageLanguages.includes(m[2])) ? 'hub' : m[2];
    }
    tools[section].add(name);
    counts[section + ':' + page.lang] = (counts[section + ':' + page.lang] || 0) + 1;
    assert.equal(units, 3, route);
    assert.equal(markup.match(/class="pb-tool-ad\b/g).length, 3, route);
    assert.equal(markup.match(/<ins class="adsbygoogle"/g).length, 3, route);
    assert.equal(markup.match(/\/assets\/tool-ads\.js/g).length, 1, route);
    assert.equal(markup.match(new RegExp('data-ad-slot="' + page.slot + '"', 'g')).length, 3, route);
    for (const [pos, id] of [['top', 'pb-tool-ad-top'], ['mid', 'pb-tool-ad-mid'], ['bottom', 'pb-tool-ad']]) {
      assert.ok(markup.includes('<section class="pb-tool-ad pb-tool-ad--' + pos + '" id="' + id + '" data-page-path="' + route +
        '" data-ad-pos="' + pos + '" hidden aria-label="' + adLabels[page.lang] + '">\n    <p class="pb-tool-ad__label">' + adLabels[page.lang] + '</p>'), route + ' ' + pos);
    }
    assert.ok(markup.includes('<html lang="' + page.lang + '"') || (page.lang === 'zh' && markup.includes('<html lang="zh-Hans"')), route);
    assert.match(markup, /<main[^>]+ google-side-rail-overlap="false">/, route);
    assert.match(markup, /<script src="\/assets\/tool-ads\.js\?v=[\da-f]{10}" defer>/, route);
    // Mid unit stays outside input/options/output controls, and bottom unit is last inside <main>.
    assert.doesNotMatch(markup, /<div class="ad"><\/div>/, route);
    if (section === 'guide') {
      assert.match(markup, /<h1[\s\S]*?<!-- page-ad-top -->\s*<section class="pb-tool-ad pb-tool-ad--top"[\s\S]*?<h2[\s\S]*?<!-- page-ad-mid -->\s*<section class="pb-tool-ad pb-tool-ad--mid"[\s\S]*?<h2/, route);
      assert.match(markup, /<!-- guide-ad -->\s*<section class="pb-tool-ad pb-tool-ad--bottom"/, route);
    } else if (section === 'seller' || section === 'text' || section === 'home' || section === 'photo-select') {
      assert.match(markup, /<main[^>]+ google-side-rail-overlap="false">\s*<!-- page-ad-top -->\s*<section class="pb-tool-ad pb-tool-ad--top"/, route);
      assert.match(markup, /<!-- page-ad-mid -->\s*<section class="pb-tool-ad pb-tool-ad--mid"/, route);
      assert.match(markup, /<!-- guide-ad -->\s*<section class="pb-tool-ad pb-tool-ad--bottom"/, route);
    } else if (name === 'palette' || name === 'hub') {
      assert.match(markup, /<main[^>]+ google-side-rail-overlap="false">\s*<section class="pb-tool-ad pb-tool-ad--top"/, route);
      assert.match(markup, /id="pb-tool-ad-mid"/, route);
      assert.match(markup, /<section class="pb-tool-ad pb-tool-ad--bottom"/, route);
    } else {
      assert.match(markup, /<main[^>]+ google-side-rail-overlap="false">\s*<section class="pb-tool-ad pb-tool-ad--top"/, route);
      assert.match(markup, /id="pb-tool-ad-mid"[\s\S]*?<nav class="chips next"/, route);
      assert.match(markup, /<\/details>\s*<section class="pb-tool-ad pb-tool-ad--bottom"/, route);
    }
    assert.match(markup, /<section class="pb-tool-ad pb-tool-ad--bottom"[^>]*>\s*<p[^>]*>[^<]*<\/p>\s*<ins[^>]*><\/ins>\s*<\/section>\s*(?:<script[^>]*><\/script>\s*<!-- \/guide-ad -->\s*)?<\/main>/, route);
    // The browser script makes the same decision as the generator and starts all 3 slots paused.
    assertPaused(setup({ url: 'https://parkbok.com' + route, pagePath: route, adSlot: page.slot, sectionCount: 3 }));
  }

  // These lists repeat the closed lists in assets/tool-ads.js on purpose. Putting a unit on a tool, or taking it off,
  // means changing both and ADSENSE_READINESS_CHECKLIST.md together.
  assert.deepEqual([...tools.pdf].sort(), ['hub', ...pdfTools].sort());
  assert.deepEqual([...tools.image].sort(), ['hub', ...imageTools].sort());
  assert.deepEqual([...tools.color].sort(), ['hub', ...colorTools].sort());
  assert.deepEqual([...tools.guide].sort(), ['hub', ...guides, ...enGuides].sort());
  assert.deepEqual([...tools.seller].sort(), ['hub', ...sellerTools].sort());
  assert.deepEqual([...tools.text].sort(), ['hub', ...textTools].sort());
  const expected = { 'guide:ko': 17, 'guide:en': 1, 'seller:ko': 2, 'text:ko': 9, 'photo-select:ko': 1 };
  for (const lang of pageLanguages) Object.assign(expected, { ['pdf:' + lang]: 15, ['image:' + lang]: 21, ['color:' + lang]: 6, ['home:' + lang]: 1 });
  assert.deepEqual(Object.fromEntries(Object.entries(counts).sort()), Object.fromEntries(Object.entries(expected).sort()));
  assert.ok(other > 4000, 'pages without ads were scanned: ' + other);

  for (const route of ['/color/random/', '/color/hex/000000/', '/hwp/', '/about.html', '/privacy.html', '/terms.html']) {
    assert.doesNotMatch(html(route), /data-ad-slot=|\/assets\/tool-ads\.js/, route);
  }
  assert.doesNotMatch(html('/hwp/'), /google-adsense-account|adsbygoogle|googlesyndication\.com|fundingchoicesmessages\.google\.com/);
});

// On production these pages load Google's ad script and consent tag before any choice is made, so their
// copy may promise that files stay on the device ("nothing is uploaded"), never that nothing at all is
// sent to a server. The patterns cover title, description, body, structured data and embedded strings.
const blanketClaims = [/nothing is (?:ever )?(?:sent|transmitted)/i, /아무것도 (?:보내|전송)/, /发送任何内容/, /何も送信/,
  /no se envía nada|nada se envía/i, /nada (?:é enviado a|vai para) um servidor/i,
  /nichts wird an|alles (?:wird|passiert)[^.<]*server/i, /rien n(?:['’]|&#39;|&#x27;)est envoyé à un serveur/i];

test('ad pages never claim that nothing at all is sent from the browser', () => {
  let scanned = 0;
  for (const route of publicRoutes()) {
    if (!toolAds.placement(route)) continue;
    const markup = html(route);
    for (const claim of blanketClaims) assert.equal(claim.exec(markup)?.[0], undefined, route + ' ' + claim);
    scanned++;
  }
  assert.equal(scanned, 374);
});

test('holding a language back removes only that language from the rule', () => {
  const marker = 'const heldLanguages = [];';
  assert.equal(source.split(marker).length, 2);
  function rule(held) {
    const module = { exports: {} };
    vm.runInNewContext(source.replace(marker, 'const heldLanguages = ' + JSON.stringify(held) + ';'), { module });
    return module.exports.placement;
  }
  const german = rule(['de']);
  for (const route of ['/pdf/split/de/', '/image/image-compress/de/', '/color/picker/de/']) assert.equal(german(route), null, route);
  for (const route of ['/pdf/split/', '/pdf/split/fr/', '/color/picker/ko/', '/guide/hwp-to-pdf.html']) {
    assert.equal(german(route).slot, sharedSlot, route);
  }
  const defaults = rule(['en', 'ko']);
  for (const route of ['/pdf/split/', '/color/picker/', '/pdf/compress/ko/', '/guide/hwp-to-pdf.html']) {
    assert.equal(defaults(route), null, route);
  }
  assert.equal(defaults('/pdf/split/ja/').lang, 'ja');
});

test('cannot load ads on retired routes, the HWP editor or other excluded pages even if a slot is present', () => {
  for (const route of ['/ko/', '/color/hex/', '/color/hex/ff5733/', '/color/random/', '/color/random/ko/',
    '/hwp', '/hwp/', '/hwp/index.html', '/wheel/', '/games/',
    '/about.html', '/privacy.html', '/terms.html', '/pdf/split/pt/index.html', '/pdf/split/en/',
    '/pdf/en/', '/image/en/', '/color/en/', '/pdf/hex/', '/image/wheel/', '/pdf/new-tool/']) {
    const app = setup({ url: 'https://parkbok.com' + route, pagePath: route, adSlot: sharedSlot });
    assert.equal(app.scripts.length, 0, route);
    assert.equal(app.window.adsbygoogle.length, 0, route);
  }
});

test('eligible foreign-language pages still refuse other hosts, frames and internal visits', () => {
  for (const route of ['/pdf/split/pt/', '/image/image-compress/de/', '/color/picker/', '/pdf/watermark/ja/']) {
    const url = 'https://parkbok.com' + route;
    const page = { pagePath: route, adSlot: sharedSlot };
    assert.equal(setup({ url, ...page }).scripts.length, 1, route);
    for (const blocked of [
      { url: 'http://parkbok.com' + route }, { url: 'https://www.parkbok.com' + route },
      { url: 'https://parkbok.pages.dev' + route }, { url: 'http://localhost:8881' + route },
      { url: 'http://127.0.0.1:8881' + route }, { url, embedded: true }, { url: url + '?pb_internal=1' },
      { url, internal: '1' }, { url, storageBlocked: true }, { url: url + '?fc=alwaysshow&fctype=gdpr' },
      { url, pagePath: '/pdf/compress/ko/' }, { url, sectionCount: 4 }, { url, unitCount: 0 }
    ]) {
      const app = setup({ ...page, ...blocked });
      assert.equal(app.scripts.length, 0, route + ' ' + JSON.stringify(blocked));
      assert.equal(app.window.adsbygoogle.length, 0, route + ' ' + JSON.stringify(blocked));
    }
  }
});

test('the footer privacy control uses the language of the page', () => {
  const labels = { en: 'Ad privacy settings', ko: '광고 개인정보 설정', zh: '广告隐私设置', ja: '広告のプライバシー設定',
    es: 'Ajustes de privacidad de anuncios', pt: 'Configurações de privacidade de anúncios',
    de: 'Datenschutzeinstellungen für Werbung', fr: 'Réglages de confidentialité des publicités' };
  assert.deepEqual(Object.keys(toolAds.copy).sort(), Object.keys(labels).sort());
  for (const lang of pageLanguages) {
    assert.deepEqual(toolAds.copy[lang], [adLabels[lang], labels[lang]]);
    const route = '/pdf/split/' + (lang === 'en' ? '' : lang + '/');
    const app = setup({ url: 'https://parkbok.com' + route, pagePath: route, adSlot: sharedSlot });
    app.signal('CONSENT_API_READY');
    assert.equal(app.footer.children.length, 1);
    assert.equal(app.footer.children[0].textContent, labels[lang]);
    assert.equal(app.footer.children[0].hidden, true);
  }
  const guide = setup({ url: 'https://parkbok.com/guide/hwp-to-pdf.html', pagePath: '/guide/hwp-to-pdf.html', adSlot: sharedSlot });
  guide.signal('CONSENT_API_READY');
  assert.equal(guide.footer.children[0].textContent, '광고 개인정보 설정');
});

test('queues one slot while paused and resumes only after the loader and CMP are ready', () => {
  for (const values of [consent(1, 1, 1), consent(3, 3, 3)]) {
    const app = setup();
    assertPaused(app);
    assert.equal(app.section.hidden, false);
    assert.equal(app.section.style.maxHeight, '0');
    app.setConsent(values);
    app.signal('CONSENT_API_READY');
    app.reportTcf({ gdprApplies: values.adStoragePurposeConsentStatus === 1, eventStatus: 'tcloaded' }, true);
    const ready = () => app.signal('CONSENT_MODE_DATA_READY');
    const load = () => app.loader.fire('load');
    const events = values.adStoragePurposeConsentStatus === 1 ? [ready, load] : [load, ready];
    events[0]();
    assertPaused(app);
    events[1]();
    ready();
    assert.equal(app.section.hidden, false);
    assert.equal(app.window.adsbygoogle.pauseAdRequests, 0);
    assert.equal(app.window.adsbygoogle.length, 1);
    assert.deepEqual(app.queuedPauses, [1]);
  }
});

test('blocks advertising for unknown, incomplete, denied or unconfigured purposes', () => {
  for (const values of [undefined, {}, consent(0, 1, 1), consent(1, 2, 1), consent(1, 1, 2),
    consent(1, 1, 4), consent(1, 1, '1'), consent(3, 3, 3)]) {
    const app = setup();
    app.setConsent(values);
    app.signal('CONSENT_API_READY');
    app.reportTcf({ gdprApplies: true, eventStatus: 'tcloaded' }, true);
    app.loader.fire('load');
    app.signal('CONSENT_MODE_DATA_READY');
    assertPaused(app);
  }
});

test('blocks internal visits and external forced CMP URLs, with a paused internal CMP test exception', () => {
  for (const options of [{ url: page + '?pb_internal=1' }, { internal: '1' }, { storageBlocked: true },
    { url: page + '?fc=alwaysshow&fctype=gdpr' }]) {
    assert.equal(setup(options).scripts.length, 0);
  }
  for (const options of [{ url: page + '?fc=alwaysshow&fctype=gdpr&pb_internal=1' },
    { url: page + '?pb_ad_probe=1', internal: '1' },
    { url: page + '?fc=alwaysshow&fctype=gdpr', internal: '1' }]) {
    const app = setup(options);
    app.setConsent(consent(1, 1, 1));
    app.loader.fire('load');
    app.signal('CONSENT_MODE_DATA_READY');
    assert.equal(app.section.dataset.pbAdCheck, 'blocked');
    app.signal('CONSENT_API_READY');
    app.reportTcf({ gdprApplies: true, eventStatus: 'tcloaded' }, true);
    assert.equal(app.section.dataset.pbAdCheck, 'eligible');
    assertPaused(app);
  }
});

test('keeps ads paused when the loader fails', () => {
  const app = setup();
  app.setConsent(consent(1, 1, 1));
  app.loader.fire('error');
  app.signal('CONSENT_MODE_DATA_READY');
  assertPaused(app);
});

test('starts the account CMP while keeping the single slot paused if AdSense did not start it', () => {
  const native = setup();
  native.signal('CONSENT_API_READY');
  native.loader.fire('load');
  native.runTimers();
  assert.equal(native.scripts.length, 1);

  for (const [url, suffix] of [[page, ''], [page + '?fc=alwaysshow&fctype=gdpr', '&fc=alwaysshow&fctype=gdpr']]) {
    const app = setup({ url, internal: suffix ? '1' : null });
    const tcfApi = app.window.__tcfapi;
    if (suffix) delete app.window.__tcfapi;
    else app.window.__tcfapi = () => {}; // AdSense installed a stub, but the CMP did not load.
    app.loader.fire('load');
    assert.equal(app.scripts.length, 1);
    app.runTimers();
    assert.equal(app.scripts.length, 2);
    assert.equal(app.scripts[1].src, 'https://fundingchoicesmessages.google.com/i/pub-1415309581345613?ers=1' + suffix);
    assert.equal(app.body.children.length, 1);
    assert.equal(app.body.children[0].name, 'googlefcPresent');
    assert.equal(app.body.children[0].hidden, true);
    assertPaused(app);

    app.window.__tcfapi = tcfApi;
    app.signal('CONSENT_API_READY');
    app.reportTcf({ gdprApplies: false, eventStatus: 'tcloaded' }, true);
    app.setConsent(consent(3, 3, 3));
    app.signal('CONSENT_MODE_DATA_READY');
    assert.equal(app.window.adsbygoogle.pauseAdRequests, suffix ? 1 : 0);
    assert.deepEqual(app.queuedPauses, [1]);
  }
});

test('offers a GDPR privacy control and pauses ads before reopening the CMP', () => {
  const app = setup();
  app.signal('CONSENT_API_READY');
  app.signal('CONSENT_API_READY');
  assert.equal(app.footer.children.length, 1);
  const [button] = app.footer.children;
  assert.equal(button.hidden, true);
  assert.equal(button.style.display, 'none');
  app.reportTcf({ gdprApplies: false }, true);
  assert.equal(button.hidden, true);
  assert.equal(button.style.display, 'none');
  app.reportTcf({ gdprApplies: true, eventStatus: 'tcloaded' }, true);
  assert.equal(button.hidden, false);
  assert.equal(button.style.display, '');

  app.setConsent(consent(1, 1, 1));
  app.loader.fire('load');
  app.signal('CONSENT_MODE_DATA_READY');
  button.fire('click');
  assert.equal(app.window.adsbygoogle.pauseAdRequests, 1);
  assert.equal(app.section.hidden, true);
  app.signal('CONSENT_API_READY');
  assert.equal(app.revocations, 1);
  app.signal('CONSENT_MODE_DATA_READY');
  assert.equal(app.window.adsbygoogle.length, 1);
  assert.equal(app.window.adsbygoogle.pauseAdRequests, 1);
});

test('stops an existing request state on consent denial or CMP reopening', () => {
  for (const change of [
    app => {
      app.setConsent(consent(1, 2, 1));
      app.signal('CONSENT_MODE_DATA_READY');
    },
    app => {
      app.setConsent(consent(1, 2, 1));
      app.reportTcf({ gdprApplies: true, eventStatus: 'useractioncomplete' }, true);
    },
    app => app.reportTcf({ gdprApplies: true, eventStatus: 'cmpuishown' }, true)
  ]) {
    const app = setup();
    app.signal('CONSENT_API_READY');
    app.reportTcf({ gdprApplies: true, eventStatus: 'tcloaded' }, true);
    app.setConsent(consent(1, 1, 1));
    app.loader.fire('load');
    app.signal('CONSENT_MODE_DATA_READY');
    assert.equal(app.window.adsbygoogle.pauseAdRequests, 0);
    change(app);
    app.setConsent(consent(1, 1, 1));
    app.signal('CONSENT_MODE_DATA_READY');
    assert.equal(app.window.adsbygoogle.length, 1);
    assert.equal(app.window.adsbygoogle.pauseAdRequests, 1);
    assert.equal(app.section.hidden, true);
  }
});


test('only matching approved paths, a top-level window and 1 to 3 valid units can load', () => {
  const imageUrl = 'https://parkbok.com/image/image-compress/ko/';
  assert.equal(setup({ url:imageUrl, pagePath:'/image/image-compress/ko/', adSlot:'1234567890' }).scripts.length, 1);
  const three = setup({ url:imageUrl, pagePath:'/image/image-compress/ko/', adSlot:'1234567890', sectionCount: 3 });
  assert.equal(three.scripts.length, 1);
  assert.equal(three.window.adsbygoogle.length, 3);
  assertPaused(three);
  three.signal('CONSENT_API_READY');
  three.reportTcf({ gdprApplies: false, eventStatus: 'tcloaded' }, true);
  three.setConsent(consent(3, 3, 3));
  three.loader.fire('load');
  three.signal('CONSENT_MODE_DATA_READY');
  assert.equal(three.window.adsbygoogle.pauseAdRequests, 0);
  for (const s of three.sections) assert.equal(s.hidden, false);
  for (const cfg of [
    {url:imageUrl}, {url:'https://parkbok.com/other/', pagePath:'/other/'},
    {pagePath:'/image/image-compress/ko/'}, {embedded:true}, {sectionCount:0}, {sectionCount:4},
    {unitCount:0}, {unitCount:2}, {adSlot:'123456789'}, {adSlot:'12345678901'}, {adSlot:'123456789x'}
  ]) assert.equal(setup(cfg).scripts.length, 0, JSON.stringify(cfg));
});

test('wide desktop viewports mount left and right 160x600 sticky side rails alongside the 3 in-page slots', () => {
  const desktop = setup({ url: 'https://parkbok.com/color/palette/ko/', pagePath: '/color/palette/ko/', adSlot: sharedSlot, sectionCount: 3, wide: true });
  assert.equal(desktop.scripts.length, 1);
  assert.equal(desktop.body.children.length, 2);
  assert.deepEqual(desktop.body.children.map(n => n.id), ['pb-tool-ad-rail-left', 'pb-tool-ad-rail-right']);
  assert.equal(desktop.sections.length + desktop.body.children.length, 5);
  assert.equal(desktop.window.adsbygoogle.length, 5);
  assert.deepEqual(desktop.queuedPauses, [1, 1, 1, 1, 1]);
  desktop.signal('CONSENT_API_READY');
  desktop.reportTcf({ gdprApplies: false, eventStatus: 'tcloaded' }, true);
  desktop.setConsent(consent(3, 3, 3));
  desktop.loader.fire('load');
  desktop.signal('CONSENT_MODE_DATA_READY');
  assert.equal(desktop.window.adsbygoogle.pauseAdRequests, 0);
  for (const s of [...desktop.sections, ...desktop.body.children]) assert.equal(s.hidden, false);
});
