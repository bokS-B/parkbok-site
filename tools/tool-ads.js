const fs = require('node:fs');
const path = require('node:path');
const { createHash } = require('node:crypto');

// The page rule and the labels live in the browser script so both sides use the same code.
const { placement, copy } = require('../assets/tool-ads.js');
const script = fs.readFileSync(path.join(__dirname, '../assets/tool-ads.js'), 'utf8').replace(/\r\n/g, '\n');
const revision = createHash('sha256').update(script).digest('hex').slice(0, 10);
const adCss = `
.pb-tool-ad {
  width: 100%;
  margin: 2.5rem auto 0;
  max-width: 970px;
  background: var(--card);
  border-radius: var(--r-big);
  box-shadow: inset 0 0 0 1px var(--line);
}
.pb-tool-ad--top { margin: 0 auto 1.25rem; }
.card .pb-tool-ad--top { margin: 1.5rem auto 1.5rem; }
.pb-tool-ad--mid { margin: 2rem auto 1.5rem; }
.pb-tool-ad--bottom { margin: 3rem auto 0; }
.pb-tool-ad__label {
  margin: 0;
  padding: .35rem .75rem;
  border-bottom: 1px solid var(--line);
  color: var(--muted);
  font-size: var(--fs-caption);
  text-align: center;
}
.pb-tool-ad > .adsbygoogle {
  width: 100%;
  height: 280px;
}
.pb-tool-ad--top > .adsbygoogle,
.pb-tool-ad--mid > .adsbygoogle {
  height: 90px;
}
@media (max-width: 1023px) {
  .pb-tool-ad { width: min(100%, 320px); }
  .pb-tool-ad__label { padding-block: .25rem; }
  .pb-tool-ad > .adsbygoogle { height: 100px; }
  .pb-tool-ad--top > .adsbygoogle { height: 50px; }
}
.pb-tool-ad--rail {
  position: fixed;
  top: 84px;
  width: 160px;
  max-width: 160px;
  margin: 0;
  z-index: 20;
}
.pb-tool-ad--rail-left { left: max(8px, calc(50% - 776px)); }
.pb-tool-ad--rail-right { right: max(8px, calc(50% - 776px)); }
.pb-tool-ad--rail > .adsbygoogle { width: 160px; height: 600px; }
@media (max-width: 1559.98px) {
  .pb-tool-ad--rail { display: none !important; }
}
.pb-tool-ad[hidden],
.pb-tool-ad:has(> ins[data-ad-status="unfilled"]) { display: none; }
`;

function renderUnit(pagePath, slot, label, pos, id) {
  const format = pos === 'bottom' ? 'auto' : 'horizontal';
  return `
  <section class="pb-tool-ad pb-tool-ad--${pos}" id="${id}" data-page-path="${pagePath}" data-ad-pos="${pos}" hidden aria-label="${label}">
    <p class="pb-tool-ad__label">${label}</p>
    <ins class="adsbygoogle" style="display:block" data-ad-client="ca-pub-1415309581345613" data-ad-slot="${slot}" data-ad-format="${format}" data-full-width-responsive="true"></ins>
  </section>`;
}

function toolAds(pagePath, css) {
  const page = placement(pagePath);
  if (!page) return { css, adTop: '', adMid: '', adAfterHelp: '', pageScript: '', railProtection: '' };
  const label = copy[page.lang][0];
  return {
    css: css + adCss,
    adTop: renderUnit(pagePath, page.slot, label, 'top', 'pb-tool-ad-top'),
    adMid: renderUnit(pagePath, page.slot, label, 'mid', 'pb-tool-ad-mid'),
    adAfterHelp: renderUnit(pagePath, page.slot, label, 'bottom', 'pb-tool-ad'),
    pageScript: '\n<script src="/assets/tool-ads.js?v=' + revision + '" defer></script>',
    railProtection: ' google-side-rail-overlap="false"'
  };
}

module.exports = toolAds;
module.exports.placement = placement;
module.exports.copy = copy;
