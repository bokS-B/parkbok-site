// 쇼핑몰 상세페이지 긴 이미지 분할기: 세로로 긴 상세 이미지를 오픈마켓 권장 가로 폭(860px·780px·원본 유지)에 맞추고 지정한 세로 높이마다 순서대로 잘라 저장한다.
// 전체 결과 높이가 16384px 를 넘더라도 조각별로 따로 렌더링하므로 브라우저 캔버스 크기 한도에 걸리지 않는다.
(function(){
  var SIDE_LIMIT = 16384, MAX_SLICES = 200, MIN_SLICE = 200, MIN_QUALITY = 0.3;
  var PRESETS = {
    naver_860: { w: 860 },
    coupang_780: { w: 780 },
    keep_width: { w: 0 },
    custom: null
  };
  var ORDER = ['naver_860', 'coupang_780', 'keep_width', 'custom'];

  function baseName(n){ return String(n || 'detail').replace(/\.[^.]+$/, ''); }
  function cleanPrefix(s){
    return String(s == null ? '' : s).replace(/[\\/:*?"<>|\u0000-\u001f]+/g, '-').trim().slice(0, 40);
  }
  function padNum(n, len){
    var s = String(n);
    while (s.length < len) s = '0' + s;
    return s;
  }
  function num(v){ var n = parseFloat(v); return isFinite(n) && n > 0 ? Math.round(n) : 0; }
  function fail(key){ var e = new Error(key); e.key = key; return e; }

  function parseOpts(opts){
    opts = opts || {};
    var id = PRESETS.hasOwnProperty(opts.preset) ? opts.preset : 'naver_860', p = PRESETS[id];
    var w = p ? p.w : num(opts.width);
    var validWidth = id === 'keep_width' ? true : (w >= 1 && w <= SIDE_LIMIT);
    var rawSlice = opts.sliceHeight == null || String(opts.sliceHeight).trim() === '' ? 2500 : Number(opts.sliceHeight);
    var sliceHeight = isFinite(rawSlice) ? Math.round(rawSlice) : 0;
    var validSlice = sliceHeight >= MIN_SLICE && sliceHeight <= SIDE_LIMIT;
    var format = opts.format === 'png' ? 'png' : 'jpg';
    var q = parseFloat(opts.quality); q = isFinite(q) ? Math.max(50, Math.min(100, q)) / 100 : 0.9;
    var rawKb = opts.maxKb, kb = rawKb == null || String(rawKb).trim() === '' ? 0 : Number(rawKb);
    var validKb = isFinite(kb) && kb >= 0 && kb <= 51200;
    return {
      preset: id,
      w: w,
      sliceHeight: sliceHeight,
      prefix: cleanPrefix(opts.prefix),
      format: format,
      quality: q,
      maxKb: kb,
      maxBytes: validKb && kb > 0 ? Math.floor(kb * 1024) : null,
      validWidth: validWidth,
      validSlice: validSlice,
      validKb: validKb
    };
  }

  // 원본(srcW×srcH)을 출력 가로(outW)로 맞춘 뒤 sliceHeight 단위로 나눈 조각 계획 배열을 돌려준다.
  function planSlices(srcW, srcH, o){
    var outW = o.w > 0 ? o.w : srcW;
    if (outW > SIDE_LIMIT) throw fail('errorNoSize');
    var scale = outW / srcW;
    var outH = o.w > 0 ? Math.max(1, Math.round(srcH * scale)) : srcH;
    var count = Math.max(1, Math.ceil(outH / o.sliceHeight));
    if (count > MAX_SLICES) throw fail('errorTooManySlices');
    var slices = [];
    for (var i = 0; i < count; i++) {
      var outY = i * o.sliceHeight;
      var oh = Math.min(o.sliceHeight, outH - outY);
      var sy = o.w > 0 ? outY / scale : outY;
      var syEnd = i === count - 1 ? srcH : (o.w > 0 ? (outY + oh) / scale : outY + oh);
      sy = Math.max(0, Math.min(srcH - 1, sy));
      var sh = Math.max(1, Math.min(srcH - sy, syEnd - sy));
      slices.push({ index: i + 1, ow: outW, oh: oh, sx: 0, sy: sy, sw: srcW, sh: sh });
    }
    return { outW: outW, outH: outH, slices: slices };
  }

  function drawSlice(img, sl, ctx, fill){
    var cur = img, cx = sl.sx, cy = sl.sy, cw = sl.sw, ch = sl.sh;
    while (cw >= sl.ow * 2 && ch >= sl.oh * 2) {
      var nw = Math.max(sl.ow, Math.floor(cw / 2)), nh = Math.max(sl.oh, Math.floor(ch / 2));
      var c = ctx.canvas(nw, nh); c.getContext('2d').drawImage(cur, cx, cy, cw, ch, 0, 0, nw, nh);
      if (cur !== img) cur.width = cur.height = 1;
      cur = c; cx = 0; cy = 0; cw = nw; ch = nh;
    }
    var out = ctx.canvas(sl.ow, sl.oh), g = out.getContext('2d');
    if (fill) { g.fillStyle = fill; g.fillRect(0, 0, out.width, out.height); }
    g.drawImage(cur, cx, cy, cw, ch, 0, 0, sl.ow, sl.oh);
    if (cur !== img) cur.width = cur.height = 1;
    return out;
  }

  async function fitTarget(ctx, c, initial, quality, budget){
    if (budget === null || initial.size <= budget) return initial;
    var lo = MIN_QUALITY, hi = quality, low = await ctx.toBlob(c, 'image/jpeg', lo);
    if (low.size > budget) return low.size < initial.size ? low : initial;
    var fit = low;
    for (var i = 0; i < 7 && hi - lo > 0.01; i++) {
      var q = (lo + hi) / 2, blob = await ctx.toBlob(c, 'image/jpeg', q);
      if (blob.size <= budget) { fit = blob; lo = q; } else hi = q;
    }
    return fit;
  }

  var tool = {
    id: 'detail-image-split',
    accept: 'image/*',
    multiple: true,
    minFiles: 1,
    needsPages: false,
    invalidateOnEdit: true,
    options: [
      { id: 'preset', type: 'select', choices: ORDER, default: 'naver_860' },
      { id: 'width', type: 'number', min: 1, max: SIDE_LIMIT, step: 10, default: 860, unit: 'px', showIf: { preset: 'custom' } },
      { id: 'sliceHeight', type: 'number', min: MIN_SLICE, max: SIDE_LIMIT, step: 100, default: 2500, unit: 'px' },
      { id: 'prefix', type: 'text', default: '', maxlength: 40 },
      { id: 'format', type: 'select', choices: ['jpg', 'png'], default: 'jpg' },
      { id: 'quality', type: 'range', min: 50, max: 100, step: 1, default: 90, unit: '%', showIf: { format: 'jpg' } },
      { id: 'maxKb', type: 'number', min: 0, step: 10, default: 0, unit: 'KB', showIf: { format: 'jpg' } }
    ],
    run: async function(files, opts, ctx){
      var o = parseOpts(opts);
      if (!o.validWidth) throw fail('errorNoSize');
      if (!o.validSlice) throw fail('errorBadSlice');
      if (!o.validKb) throw fail('errorTarget');
      var outputs = [], oversized = 0, fill = o.format === 'jpg' ? '#ffffff' : null;
      var filePad = files.length > 1 ? Math.max(2, String(files.length).length) : 0;
      for (var fi = 0; fi < files.length; fi++) {
        var f = files[fi];
        var img = await ctx.loadImage(f), w = img.naturalWidth || img.width, h = img.naturalHeight || img.height;
        if (!(w > 0 && h > 0)) { ctx.release(img); throw fail('errorBroken'); }
        var planned;
        try { planned = planSlices(w, h, o); }
        catch (err) { ctx.release(img); throw err; }
        var slices = planned.slices, pad = Math.max(2, String(slices.length).length);
        var stem = o.prefix || baseName(f.name);
        for (var si = 0; si < slices.length; si++) {
          var sl = slices[si];
          ctx.progress((fi + si / slices.length) / files.length);
          var c = drawSlice(img, sl, ctx, fill);
          var blob;
          if (o.format === 'png') blob = await ctx.toBlob(c, 'image/png');
          else { blob = await ctx.toBlob(c, 'image/jpeg', o.quality); blob = await fitTarget(ctx, c, blob, o.quality, o.maxBytes); }
          if (o.maxBytes !== null && o.format === 'jpg' && blob.size > o.maxBytes) oversized++;
          c.width = c.height = 1;
          var prefixNum = (filePad ? padNum(fi + 1, filePad) + '-' : '') + padNum(sl.index, pad);
          outputs.push({
            name: prefixNum + '-' + stem + '.' + o.format,
            blob: blob,
            srcSize: slices.length === 1 ? f.size : Math.round(f.size * (sl.sh / h))
          });
        }
        ctx.release(img);
        ctx.progress((fi + 1) / files.length);
      }
      var note = ctx.t('noteSplit', { slices: outputs.length, files: files.length });
      if (o.maxBytes !== null && o.format === 'jpg') note += ' ' + ctx.t('targetLimit', { kb: o.maxKb });
      return {
        outputs: outputs,
        note: note,
        warning: oversized ? { message: ctx.t('targetExceeded', { n: oversized, total: outputs.length }), downloadText: ctx.t('downloadTargetOver') } : null
      };
    }
  };
  tool.PRESETS = PRESETS;
  tool.parseOpts = parseOpts;
  tool.planSlices = planSlices;
  if (typeof window !== 'undefined' && window.IMGT) window.IMGT.register(tool);
  if (typeof module !== 'undefined') module.exports = tool;
})();
