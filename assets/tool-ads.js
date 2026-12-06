// Manual AdSense placement: up to three units per page (top, mid-page and bottom) on selected tool pages and practical guides.
(function () {
  'use strict';

  // Ad pages are chosen by this one rule. tools/tool-ads.js requires this file, so the
  // page generator and the browser cannot disagree about which paths carry the unit.
  const languages = ['ko', 'zh', 'ja', 'es', 'pt', 'de', 'fr']; // English pages have no language segment.
  // Closed lists: a tool page carries the unit only when its id is named here.
  // A new tool gets no ad until it is added; removing an id takes the unit off that tool.
  const sectionTools = {
    pdf: ['compress', 'crop', 'extract-pages', 'jpg-to-pdf', 'merge', 'organize', 'page-numbers', 'pdf-to-jpg',
      'remove-pages', 'rotate', 'scan', 'sign', 'split', 'watermark'],
    image: ['blur', 'detail-image-split', 'exif', 'favicon', 'heic-to-jpg', 'image-compress', 'image-crop', 'image-resize', 'image-rotate',
      'image-watermark', 'jpg-to-png', 'jpg-to-webp', 'meme', 'passport-photo', 'png-to-jpg', 'product-image-size',
      'signature-resize', 'stamp-background', 'svg-to-png', 'webp-to-jpg'],
    color: ['picker', 'palette', 'converter']
  };
  // Page languages held back from ads, e.g. ['de', 'fr']; 'en' names the pages without a language segment.
  const heldLanguages = [];
  const guides = [
    'hwp-to-pdf', 'hwp-vs-hwpx', 'hwp-wont-open', 'open-hwp-on-mac', 'open-hwp-on-phone',
    'iphone-heic-to-jpg-batch', 'mask-id-card-personal-info', 'online-seller-margin-guide',
    'passport-id-photo-size-limit', 'pdf-copy-remove-line-breaks', 'phone-photo-to-scan-pdf',
    'reduce-attachment-file-size', 'smartstore-coupang-image-size', 'smartstore-invoice-excel-errors',
    'split-tall-detail-image', 'transparent-stamp-for-pdf'
  ];
  const sellerTools = ['margin-calculator'];
  const textTools = ['char-count', 'photo-ledger-check', 'remove-line-breaks', 'smartstore-invoice', 'takeout-date-check'];
  const sharedSlot = '4454662935';
  const ownSlots = { '/pdf/compress/ko/': '5292267734' };
  // [ad label, footer control for reviewing the advertising choice]
  const copy = {
    en: ['Advertisements', 'Ad privacy settings'],
    ko: ['광고', '광고 개인정보 설정'],
    zh: ['广告', '广告隐私设置'],
    ja: ['広告', '広告のプライバシー設定'],
    es: ['Publicidad', 'Ajustes de privacidad de anuncios'],
    pt: ['Publicidade', 'Configurações de privacidade de anúncios'],
    de: ['Anzeige', 'Datenschutzeinstellungen für Werbung'],
    fr: ['Publicité', 'Réglages de confidentialité des publicités']
  };

  // Returns { lang, slot } for an ad page, or null. Hubs (/pdf/, /pdf/ko/, /seller/, /text/), /hwp/,
  // /color/hex/, the home pages and every path outside the rule return null.
  function placement(pathname) {
    const guide = /^\/guide\/([a-z0-9-]+)\.html$/.exec(pathname);
    if (guide) {
      return guides.includes(guide[1]) && !heldLanguages.includes('ko') ? { lang: 'ko', slot: ownSlots[pathname] || sharedSlot } : null;
    }
    const seller = /^\/seller\/([a-z0-9-]+)\/$/.exec(pathname);
    if (seller) {
      return sellerTools.includes(seller[1]) && !heldLanguages.includes('ko') ? { lang: 'ko', slot: ownSlots[pathname] || sharedSlot } : null;
    }
    const text = /^\/text\/([a-z0-9-]+)\.html$/.exec(pathname);
    if (text) {
      return textTools.includes(text[1]) && !heldLanguages.includes('ko') ? { lang: 'ko', slot: ownSlots[pathname] || sharedSlot } : null;
    }
    const page = /^\/(pdf|image|color)\/([a-z0-9]+(?:-[a-z0-9]+)*)\/(?:([a-z]{2})\/)?$/.exec(String(pathname));
    if (!page) return null;
    const section = page[1], tool = page[2], lang = page[3] || 'en';
    if (page[3] && !languages.includes(lang)) return null;
    if (!sectionTools[section].includes(tool) || heldLanguages.includes(lang)) return null;
    return { lang, slot: ownSlots[pathname] || sharedSlot };
  }

  if (typeof module === 'object' && module.exports) {
    module.exports = { placement, copy };
    return;
  }

  const page = placement(location.pathname);
  if (location.origin !== 'https://parkbok.com' || window.top !== window || !page) return;

  const client = 'ca-pub-1415309581345613';
  const loaderId = 'pb-tool-ads-loader';
  const rawSections = document.querySelectorAll('section.pb-tool-ad');
  const sections = Array.prototype.slice.call(rawSections.length ? rawSections : document.querySelectorAll('#pb-tool-ad'));
  if (sections.length < 1 || sections.length > 3 || document.getElementById(loaderId)) return;
  for (let i = 0; i < sections.length; i++) {
    const units = sections[i].querySelectorAll('ins.adsbygoogle');
    if (sections[i].dataset.pagePath !== location.pathname || units.length !== 1 ||
        units[0].dataset.adClient !== client || !/^\d{10}$/.test(units[0].dataset.adSlot || '')) return;
  }
  const section = sections[sections.length - 1];
  const sectionStyles = sections.map(s => s.style.cssText);

  const query = new URLSearchParams(location.search);
  function internalVisit() {
    if (query.get('pb_internal') === '1') return true;
    try {
      return localStorage.getItem('pb_internal') === '1';
    } catch (_) {
      return null;
    }
  }

  const internal = internalVisit();
  const forcedMessage = query.has('fc') || query.has('fctype');
  const forcedPreview = query.get('fc') === 'alwaysshow' && query.get('fctype') === 'gdpr';
  const probe = internal === true && (query.get('pb_ad_probe') === '1' || forcedPreview);
  if (!probe && (internal !== false || forcedMessage)) return;

  let loaderReady = false;
  let consentApiReady = false;
  let consentReady = false;
  let tcData;
  let stopped = false;
  let requested = false;

  function pauseAds() {
    (window.adsbygoogle = window.adsbygoogle || []).pauseAdRequests = 1;
    for (let i = 0; i < sections.length; i++) sections[i].hidden = true;
  }

  function queueConsent(key, callback) {
    const cmp = window.googlefc = window.googlefc || {};
    const queue = cmp.callbackQueue = cmp.callbackQueue || [];
    queue.push({ [key]: callback });
  }

  function adConsentAllowsRequest() {
    if (!tcData || typeof tcData.gdprApplies !== 'boolean') return false;
    if (tcData.gdprApplies && !['tcloaded', 'useractioncomplete'].includes(tcData.eventStatus)) return false;
    try {
      const values = window.googlefc.getGoogleConsentModeValues();
      // ConsentModePurposeStatusEnum: GRANTED = 1, NOT_APPLICABLE = 3.
      // UNKNOWN, DENIED, NOT_CONFIGURED and missing values all keep ads paused.
      const adPurposes = [values.adStoragePurposeConsentStatus, values.adUserDataPurposeConsentStatus,
        values.adPersonalizationPurposeConsentStatus];
      return adPurposes.every(value => value === 1 || (!tcData.gdprApplies && value === 3));
    } catch (_) {
      return false;
    }
  }

  function requestAd() {
    if (stopped || !loaderReady || !consentReady) return;
    const allowed = adConsentAllowsRequest();
    if (probe) {
      section.dataset.pbAdCheck = allowed ? 'eligible' : 'blocked';
      return;
    }
    if (internalVisit() !== false || !allowed) {
      if (requested) {
        stopped = true;
        pauseAds();
      }
      return;
    }
    if (requested) return;
    try {
      requested = true;
      for (let i = 0; i < sections.length; i++) {
        sections[i].style.cssText = sectionStyles[i];
        sections[i].hidden = false;
      }
      window.adsbygoogle.pauseAdRequests = 0;
    } catch (_) {
      pauseAds();
    }
  }

  function addPrivacyControl() {
    const footer = document.querySelector('.foot-links');
    const controlId = 'pb-ad-privacy-settings';
    if (!footer || document.getElementById(controlId) || typeof window.__tcfapi !== 'function') return;

    const control = document.createElement('button');
    control.type = 'button';
    control.className = 'pb-statistics-settings';
    control.id = controlId;
    control.textContent = copy[page.lang][1];
    control.hidden = true;
    control.style.display = 'none';
    control.addEventListener('click', function () {
      // A stale consent callback must not restart advertising after the message is reopened.
      // The next page load reads the new decision from Google's CMP.
      stopped = true;
      pauseAds();
      try {
        queueConsent('CONSENT_API_READY', function () {
          try {
            window.googlefc.showRevocationMessage();
          } catch (_) { /* Keep advertising paused when the CMP is unavailable. */ }
        });
      } catch (_) { /* Keep advertising paused when the CMP is unavailable. */ }
    });
    footer.appendChild(control);

    try {
      window.__tcfapi('addEventListener', 2, function (data, success) {
        tcData = success ? data : null;
        control.hidden = !success || !data || data.gdprApplies !== true ||
          typeof window.googlefc.showRevocationMessage !== 'function';
        control.style.display = control.hidden ? 'none' : '';
        if (requested && (!success || !data || data.eventStatus === 'cmpuishown' ||
          (data.eventStatus === 'useractioncomplete' && !adConsentAllowsRequest()))) {
          stopped = true;
          pauseAds();
        }
        requestAd();
      });
    } catch (_) { /* Leave the control hidden if the TCF API is unavailable. */ }
  }

  function loadConsentTag() {
    if (stopped || window.top !== window || window.frames.googlefcPresent ||
      consentApiReady || consentReady) return;

    // The account's Google Privacy & messaging tag also starts the certified CMP
    // when the standard AdSense loader has not started it. A TCF stub can exist
    // without a CMP, so wait for Google's own markers. Ads stay paused here.
    const marker = document.createElement('iframe');
    marker.name = 'googlefcPresent';
    marker.hidden = true;
    marker.tabIndex = -1;
    marker.setAttribute('aria-hidden', 'true');
    document.body.appendChild(marker);

    const tag = document.createElement('script');
    tag.async = true;
    tag.src = 'https://fundingchoicesmessages.google.com/i/' + client.slice(3) + '?ers=1';
    if (probe && forcedPreview) tag.src += '&fc=alwaysshow&fctype=gdpr';
    document.head.appendChild(tag);
  }

  pauseAds();
  try {
    queueConsent('CONSENT_MODE_DATA_READY', function () {
      consentReady = true;
      requestAd();
    });
    queueConsent('CONSENT_API_READY', function () {
      consentApiReady = true;
      if (probe) section.dataset.pbAdApi = 'ready';
      addPrivacyControl();
    });
    // Google's async tag supports registering slots while ad requests are paused.
    // Keep their widths measurable for responsive sizing without showing empty boxes.
    for (let i = 0; i < sections.length; i++) {
      sections[i].style.maxHeight = '0';
      sections[i].style.overflow = 'hidden';
      sections[i].style.visibility = 'hidden';
      sections[i].style.marginBlock = '0';
      sections[i].hidden = false;
      window.adsbygoogle.push({});
    }
    if (probe) section.dataset.pbAdCheck = 'queued-paused';
  } catch (_) {
    pauseAds();
    return;
  }

  const loader = document.createElement('script');
  loader.id = loaderId;
  loader.async = true;
  loader.crossOrigin = 'anonymous';
  loader.src = 'https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=' + client;
  loader.addEventListener('load', function () {
    loaderReady = true;
    requestAd();
    setTimeout(loadConsentTag, 300);
  });
  loader.addEventListener('error', function () {
    stopped = true;
    pauseAds();
    if (probe) section.dataset.pbAdCheck = 'loader-error';
  });
  document.head.appendChild(loader);
})();
