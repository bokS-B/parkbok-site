(() => {
  'use strict';
  const input = document.getElementById('takeout-files');
  const status = document.getElementById('takeout-status');
  const summary = document.getElementById('takeout-summary');
  const issues = document.getElementById('takeout-issues');
  const repairList = document.getElementById('takeout-repairable');
  const timezone = document.getElementById('takeout-timezone');
  const download = document.getElementById('takeout-download');
  const MiB = 1024 * 1024;
  const MAX_ENTRIES = 24000;
  const MAX_JSON_TOTAL = 32 * MiB;
  const MAX_JSON_FILE = 256 * 1024;
  const MAX_JPEG = 25 * MiB;
  const MAX_JPEG_HEADER = 8 * MiB;
  const photo = /\.(?:jpe?g|png|heic|heif|gif|webp|avif|tiff?|bmp|dng|cr[23]|nef|arw|raf|mp4|mov|m4v|3gp|avi|mkv|wmv|mpg|webm)$/i;
  const jpeg = /\.jpe?g$/i;
  const formatter = new Intl.DateTimeFormat('ko-KR',{timeZone:'Asia/Seoul',dateStyle:'medium',timeStyle:'medium'});
  let report = [];
  let piexifPromise = null;

  const add = (map,key,value) => {
    if (!map.has(key)) map.set(key,[]);
    map.get(key).push(value);
  };
  const folder = path => path.slice(0,path.lastIndexOf('/') + 1);
  function seconds(field) {
    const value = field?.timestamp;
    if (typeof value !== 'string' && typeof value !== 'number') return null;
    if (!/^-?\d+$/.test(String(value))) return null;
    const ms = Number(value) * 1000;
    return Number.isSafeInteger(ms) && Math.abs(ms) < 8.64e15 ? ms : null;
  }
  function jsonText(entry, maximum) {
    return new Promise((resolve,reject) => {
      let size = 0;
      const chunks = [];
      const decoder = new TextDecoder();
      const stream = entry.internalStream('uint8array');
      stream.on('data',chunk => {
        size += chunk.length;
        if (size > maximum) { stream.pause(); reject(new Error('JSON_SIZE')); return; }
        chunks.push(decoder.decode(chunk,{stream:true}));
      }).on('end',() => resolve({size,text:chunks.join('') + decoder.decode()})).on('error',reject).resume();
    });
  }
  function sidecarKey(path) {
    const stem = path.slice(0,-5);
    if (photo.test(stem)) return stem;
    const suffix = stem.match(/^(.*)\.(supp[a-z-]*)(\(\d+\))?$/i);
    const isSupplemental = suffix && 'supplemental-metadata'.startsWith(suffix[2].toLowerCase());
    const moved = stem.match(/^(.*)(\.[^./]+)(\(\d+\))$/);
    if (!isSupplemental) {
      if (moved && photo.test(moved[1] + moved[2])) return moved[1] + moved[3] + moved[2];
      return null;
    }
    const media = suffix[1];
    if (!photo.test(media)) return null;
    return suffix[3] ? media.replace(photo, ext => suffix[3] + ext) : media;
  }
  function ensureOffsetTags(px) {
    const tags = px?.TAGS?.Exif;
    if (!tags) throw new Error('EXIF 날짜 저장 기능을 불러오지 못했어요.');
    for (const [id,name] of [[36880,'OffsetTimeOriginal'],[36881,'OffsetTime'],[36882,'OffsetTimeDigitized']]) {
      if (!tags[id]) tags[id] = {name,type:'Ascii'};
    }
    return px;
  }
  function ensurePiexif() {
    if (window.piexif) return Promise.resolve(ensureOffsetTags(window.piexif));
    if (piexifPromise) return piexifPromise;
    piexifPromise = new Promise((resolve,reject) => {
      const script = document.createElement('script');
      script.src = '/assets/vendor/piexif.js';
      script.async = true;
      script.onload = () => {
        try { resolve(ensureOffsetTags(window.piexif)); }
        catch (error) { piexifPromise = null; reject(error); }
      };
      script.onerror = () => { piexifPromise = null; reject(new Error('EXIF 날짜 저장 기능을 불러오지 못했어요.')); };
      document.head.appendChild(script);
    });
    return piexifPromise;
  }
  function bin(bytes, from, to) {
    let value = '';
    const chunkSize = 8192;
    for (let i=from; i<to; i+=chunkSize) value += String.fromCharCode.apply(null,bytes.subarray(i,Math.min(i+chunkSize,to)));
    return value;
  }
  function bytes(value) {
    const result = new Uint8Array(value.length);
    for (let i=0; i<value.length; i++) result[i] = value.charCodeAt(i) & 255;
    return result;
  }
  function findSOS(data) {
    if (!data || data.length < 4 || data[0] !== 0xff || data[1] !== 0xd8) return -1;
    let index = 2;
    while (index + 1 < data.length) {
      if (data[index] !== 0xff) { index++; continue; }
      while (data[index] === 0xff) index++;
      const marker = data[index++];
      if (marker === 0xda) return index - 2;
      if (marker === 0xd9 || marker === 0x00) return -1;
      if (marker === 0xd8 || marker === 0x01 || (marker >= 0xd0 && marker <= 0xd7)) continue;
      if (index + 1 >= data.length) return -1;
      const length = (data[index] << 8) | data[index+1];
      if (length < 2) return -1;
      index += length;
    }
    return -1;
  }
  function jpegHead(entry, maxBytes=MAX_JPEG_HEADER) {
    return new Promise((resolve,reject) => {
      let size = 0, previous = -1, done = false;
      const chunks = [];
      const stream = entry.internalStream('uint8array');
      const finish = result => { if (done) return; done = true; resolve(result); };
      stream.on('data',chunk => {
        if (done) return;
        let end = chunk.length;
        let markerAt = -1;
        if (previous === 0xff && chunk[0] === 0xda) markerAt = 0;
        if (markerAt < 0) {
          for (let i=0; i+1<chunk.length; i++) {
            if (chunk[i] === 0xff && chunk[i+1] === 0xda) { markerAt = i; break; }
          }
        }
        if (markerAt >= 0) end = markerAt + 2;
        if (size + end > maxBytes) { stream.pause(); finish(null); return; }
        if (end) chunks.push(chunk.subarray(0,end));
        size += end;
        previous = end ? chunk[end-1] : previous;
        if (markerAt >= 0) {
          stream.pause();
          const head = new Uint8Array(size);
          let offset = 0;
          for (const part of chunks) { head.set(part,offset); offset += part.length; }
          finish(head);
        }
      }).on('end',() => finish(null)).on('error',reject).resume();
    });
  }
  function exifDate(dict) {
    const value = dict?.Exif?.[36867] || dict?.['0th']?.[306] || dict?.Exif?.[36868];
    return typeof value === 'string' && /^\d{4}:\d{2}:\d{2} \d{2}:\d{2}:\d{2}$/.test(value) ? value : '';
  }
  async function inspectExif(entry, px) {
    const headBytes = await jpegHead(entry);
    if (!headBytes || headBytes[0] !== 0xff || headBytes[1] !== 0xd8) return {ok:false,date:''};
    const sos = findSOS(headBytes);
    if (sos < 0) return {ok:false,date:''};
    try {
      const dict = px.load(bin(headBytes,0,sos) + '\xff\xda');
      return {ok:true,date:exifDate(dict)};
    } catch { return {ok:false,date:''}; }
  }
  function formatExif(ms, offset) {
    const match = /^([+-])(\d{2}):(\d{2})$/.exec(offset || '');
    if (!match || Number(match[2]) > 14 || Number(match[3]) > 59) throw new Error('시간대를 다시 선택해 주세요.');
    const minutes = (Number(match[2]) * 60 + Number(match[3])) * (match[1] === '-' ? -1 : 1);
    const date = new Date(ms + minutes * 60000);
    const pad = number => String(number).padStart(2,'0');
    return [date.getUTCFullYear(),pad(date.getUTCMonth()+1),pad(date.getUTCDate())].join(':') + ' ' +
      [pad(date.getUTCHours()),pad(date.getUTCMinutes()),pad(date.getUTCSeconds())].join(':');
  }
  function clearDateTags(dict) {
    const copy = JSON.parse(JSON.stringify(dict));
    if (copy['0th']) delete copy['0th'][306];
    if (copy.Exif) for (const id of [36867,36868,36880,36881,36882]) delete copy.Exif[id];
    return copy;
  }
  function stable(value) {
    if (Array.isArray(value)) return value.map(stable);
    if (value && typeof value === 'object') return Object.fromEntries(Object.keys(value).sort().map(key => [key,stable(value[key])]));
    return value;
  }
  function preservedExif(dict) {
    const copy = removeDateTags(JSON.parse(JSON.stringify(dict)));
    if (copy['0th']) for (const id of [34665,34853]) delete copy['0th'][id];
    if (copy['1st']) for (const id of [513,514]) delete copy['1st'][id];
    return JSON.stringify(stable(copy));
  }
  function dateFieldsMatch(dict, date, offset) {
    return dict?.['0th']?.[306] === date && dict?.Exif?.[36867] === date && dict?.Exif?.[36868] === date &&
      dict?.Exif?.[36880] === offset && dict?.Exif?.[36881] === offset && dict?.Exif?.[36882] === offset;
  }
  async function scan(files) {
    const media = new Map(), sidecars = new Map(), json = [];
    let entries = 0, budget = MAX_JSON_TOTAL;
    for (let fileIndex=0; fileIndex<files.length; fileIndex++) {
      const file = files[fileIndex];
      let zip;
      try { zip = await JSZip.loadAsync(file); }
      catch { throw new Error('열 수 없는 ZIP이 있어요. 암호가 없는 테이크아웃 ZIP인지 확인하세요.'); }
      for (const entry of Object.values(zip.files)) {
        if (entry.dir) continue;
        if (++entries > MAX_ENTRIES) throw new Error('파일이 24,000개를 넘어요. ZIP을 나눠 검사해 주세요.');
        const path = entry.name.normalize('NFC');
        if (photo.test(path)) add(media,path,{fileIndex,entryName:entry.name,size:entry._data?.uncompressedSize || 0});
        else if (/\.json$/i.test(path)) json.push({path,entry});
      }
    }
    for (const {path,entry} of json) {
      let key = sidecarKey(path);
      const exact = media.has(key);
      const partial = path.slice(folder(path).length,-5);
      if (!exact && partial.length < 40) continue;
      if (budget <= 0) throw new Error('JSON 데이터가 너무 커요. ZIP을 나눠 검사해 주세요.');
      try {
        const value = await jsonText(entry,Math.min(budget,MAX_JSON_FILE));
        budget -= value.size;
        const data = JSON.parse(value.text);
        if (!exact) {
          const title = typeof data?.title === 'string' ? data.title.normalize('NFC') : '';
          if (!title.startsWith(partial) || !media.has(folder(path) + title)) continue;
          key = folder(path) + title;
        }
        add(sidecars,key,{path,partial:!exact,taken:seconds(data?.photoTakenTime),created:seconds(data?.creationTime)});
      } catch {
        budget -= MAX_JSON_FILE;
        if (exact) add(sidecars,key,{path,invalid:true});
      }
    }
    const rows = [];
    for (const [path,placements] of media) {
      const candidates = sidecars.get(path) || [];
      const dates = [...new Set(candidates.map(c => c.taken).filter(x => x != null))];
      const uploads = [...new Set(candidates.map(c => c.created).filter(x => x != null))];
      const validUniqueDate = dates.length === 1 && candidates.length === 1 && !candidates[0].invalid;
      const exactMatch = candidates.length === 1 && !candidates[0].partial && !candidates[0].invalid;
      let state = 'JSON 촬영일 확인';
      if (placements.length > 1) state = '같은 경로의 파일이 여러 개';
      else if (!candidates.length) state = '연결된 JSON 없음 · JPEG EXIF 미확인';
      else if (dates.length > 1) state = 'JSON 촬영일 충돌';
      else if (candidates.some(c => c.invalid)) state = '읽을 수 없는 JSON';
      else if (!dates.length) state = uploads.length ? 'JSON에 업로드 날짜만 있음 · 원본 날짜 미확인' : 'JSON에 촬영일 없음 · 원본 날짜 미확인';
      else if (candidates.some(c => c.partial)) state = '잘린 파일명 대조 필요';
      rows.push({
        path,state,
        jsonMs:validUniqueDate ? dates[0] : null,
        date:dates.map(d => formatter.format(d)).join(' / '),
        upload:uploads.map(d => formatter.format(d)).join(' / '),
        refs:candidates.map(c => c.path).join(' / '),
        mediaRef:placements.length === 1 ? {...placements[0],file:files[placements[0].fileIndex]} : null,
        exactMatch,
        exifDate:'',exifState:'미확인',repairable:false
      });
    }
    const checkRows = rows.filter(row => row.mediaRef && jpeg.test(row.path) && row.jsonMs !== null && row.exactMatch);
    if (checkRows.length) {
      let px;
      try { px = await ensurePiexif(); }
      catch {
        for (const row of checkRows) row.exifState = 'EXIF 기능을 불러오지 못함';
        return rows;
      }
      const byFile = new Map();
      for (const row of checkRows) {
        if (!byFile.has(row.mediaRef.fileIndex)) byFile.set(row.mediaRef.fileIndex,[]);
        byFile.get(row.mediaRef.fileIndex).push(row);
      }
      let checked = 0;
      for (const [fileIndex,items] of byFile) {
        let zip;
        try { zip = await JSZip.loadAsync(files[fileIndex]); }
        catch { for (const row of items) row.exifState = 'JPEG를 다시 열지 못함'; continue; }
        for (const row of items) {
          checked++;
          status.textContent = 'JPEG 날짜 확인 중 ' + checked + ' / ' + checkRows.length + '…';
          const entry = zip.files[row.mediaRef.entryName];
          if (!entry || row.mediaRef.size > MAX_JPEG) { row.exifState = row.mediaRef.size > MAX_JPEG ? '25MB 초과로 EXIF 미확인' : 'JPEG를 찾지 못함'; continue; }
          const result = await inspectExif(entry,px);
          if (!result.ok) { row.exifState = 'JPEG EXIF를 읽지 못함'; continue; }
          row.exifDate = result.date;
          if (!result.date) {
            row.exifState = '촬영일 없음';
            row.repairable = true;
            row.state = 'JPEG EXIF 촬영일 없음 · 사본 복구 가능';
          } else {
            const jsonDate = formatExif(row.jsonMs,'+09:00').slice(0,10);
            const embeddedDate = result.date.slice(0,10);
            row.exifState = jsonDate === embeddedDate ? 'JSON·JPEG 날짜 같음' : 'JSON·JPEG 날짜 다름 · 시간대 차이 가능';
            row.state = row.exifState;
          }
        }
      }
    }
    return rows;
  }
  function csvCell(value) {
    const safe = /^[\s\uFEFF]*[=+@-]|^[\t\r\n]/.test(value) ? "'" + value : value;
    return '"' + safe.replace(/"/g,'""') + '"';
  }
  function downloadCsv() {
    const cells = [['파일 경로','검사 결과','JSON 촬영일 (한국 시간)','JPEG EXIF 촬영일 (기기 기록 시간)','EXIF 대조','업로드 날짜 (한국 시간)','연결된 JSON'],
      ...report.map(({path,state,date,exifDate,exifState,upload,refs}) => [path,state,date,exifDate,exifState,upload,refs])];
    const url = URL.createObjectURL(new Blob(['\uFEFF',cells.map(row => row.map(csvCell).join(',')).join('\r\n')],{type:'text/csv;charset=utf-8'}));
    const link = document.createElement('a');
    link.href = url;
    link.download = '박복-테이크아웃-촬영일-검사.csv';
    link.click();
    setTimeout(() => URL.revokeObjectURL(url),30000);
  }
  function removeDateTags(dict) {
    if (dict['0th']) delete dict['0th'][306];
    if (dict.Exif) for (const id of [36867,36868,36880,36881,36882]) delete dict.Exif[id];
    return dict;
  }
  async function createRepairedJpeg(row) {
    if (!row.mediaRef || !row.exactMatch || row.jsonMs === null || !jpeg.test(row.path)) throw new Error('안전하게 대조된 JPEG만 복구할 수 있어요.');
    if (row.mediaRef.size > MAX_JPEG) throw new Error('25MB 이하의 JPEG만 사본으로 복구할 수 있어요. 원본은 그대로예요.');
    const px = await ensurePiexif();
    const zip = await JSZip.loadAsync(row.mediaRef.file);
    const entry = zip.files[row.mediaRef.entryName];
    if (!entry) throw new Error('ZIP에서 JPEG를 찾지 못했어요.');
    const raw = await entry.async('uint8array');
    if (raw.length > MAX_JPEG) throw new Error('25MB 이하의 JPEG만 사본으로 복구할 수 있어요. 원본은 그대로예요.');
    const sos = findSOS(raw);
    if (sos < 0) throw new Error('JPEG 구조를 읽지 못했어요. 원본은 바뀌지 않았어요.');
    const head = bin(raw,0,sos) + '\xff\xda';
    let original;
    try { original = px.load(head); }
    catch { throw new Error('이 JPEG의 EXIF를 안전하게 읽지 못했어요. 원본은 바뀌지 않았어요.'); }
    if (exifDate(original)) throw new Error('JPEG에 이미 촬영일이 있어 덮어쓰지 않았어요.');
    const keep = preservedExif(original);
    const offset = timezone.value;
    const date = formatExif(row.jsonMs,offset);
    original['0th'] = original['0th'] || {};
    original.Exif = original.Exif || {};
    original['0th'][306] = date;
    original.Exif[36867] = date;
    original.Exif[36868] = date;
    original.Exif[36880] = offset;
    original.Exif[36881] = offset;
    original.Exif[36882] = offset;
    let encoded;
    try { encoded = px.insert(px.dump(original),head); }
    catch { throw new Error('EXIF가 복잡해 사본을 안전하게 만들지 못했어요. 원본은 바뀌지 않았어요.'); }
    let verified;
    try { verified = px.load(encoded); }
    catch { throw new Error('저장본을 다시 확인하지 못해 다운로드를 멈췄어요.'); }
    if (!dateFieldsMatch(verified,date,offset) || preservedExif(verified) !== keep) {
      throw new Error('기존 EXIF 보존을 확인하지 못해 다운로드를 멈췄어요. 원본은 바뀌지 않았어요.');
    }
    const newHead = bytes(encoded.slice(0,-2));
    const blob = new Blob([newHead,raw.subarray(sos)],{type:'image/jpeg'});
    return {blob,date,offset};
  }
  function safeFileName(path) {
    const base = (path.split('/').pop() || 'photo.jpg').replace(/[\u0000-\u001f<>:"/\\|?*]/g,'_').slice(0,160);
    return base.replace(/\.jpe?g$/i,'') + '-박복-날짜복구.jpg';
  }
  async function downloadRepaired(row,button) {
    button.disabled = true;
    status.textContent = 'JPEG EXIF 사본을 만들고 기존 날짜가 보존됐는지 확인하고 있어요…';
    try {
      const result = await createRepairedJpeg(row);
      const url = URL.createObjectURL(result.blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = safeFileName(row.path);
      link.click();
      setTimeout(() => URL.revokeObjectURL(url),30000);
      row.repairable = false;
      row.exifDate = result.date;
      row.exifState = '복구 사본 저장';
      row.state = '촬영일을 기록한 JPEG 사본 저장';
      button.textContent = '사본 저장됨';
      status.textContent = '촬영일을 기록한 사본을 저장했어요. 원본 사진은 바뀌지 않았어요.';
    } catch (error) {
      status.textContent = error instanceof Error ? error.message : '사본을 만들지 못했어요. 원본은 바뀌지 않았어요.';
      button.disabled = false;
    }
  }
  function isProblem(row) {
    return /충돌|여러 개|읽을 수 없는|잘린 파일명|촬영일 없음|날짜 다름|읽지 못함|미확인|업로드 날짜만/.test(row.state);
  }
  download.onclick = downloadCsv;
  input.onchange = async () => {
    const files = [...input.files];
    input.value = '';
    download.hidden = true;
    status.textContent = '';
    summary.textContent = '';
    issues.replaceChildren();
    repairList.replaceChildren();
    report = [];
    if (!files.length) { status.textContent = '검사할 ZIP을 선택하세요.'; return; }
    if (files.length > 10 || files.some(file => !/\.zip$/i.test(file.name)) || files.reduce((n,file) => n + file.size,0) > 250 * MiB) {
      status.textContent = '총 250MB 이하의 ZIP을 최대 10개까지 선택하세요.';
      return;
    }
    input.disabled = true;
    timezone.disabled = true;
    status.textContent = 'ZIP의 JSON과 사진 경로를 대조하고 있어요…';
    try {
      const rows = await scan(files);
      const problems = rows.filter(isProblem);
      const repairable = rows.filter(row => row.repairable);
      report = rows;
      status.textContent = rows.length
        ? rows.length + '개 검사 · 확인할 항목 ' + problems.length + '개 · JPEG 사본 복구 ' + repairable.length + '개'
        : 'ZIP에서 지원하는 사진이나 영상을 찾지 못했어요.';
      if (problems.length > 50 || repairable.length > 50) summary.textContent = '각 목록은 50개까지 표시해요. 전체 결과는 CSV에서 확인할 수 있어요.';
      for (const row of problems.slice(0,50)) {
        const item = document.createElement('li');
        item.textContent = row.state + ' · ' + row.path + (row.date || row.exifDate || row.upload ? ' · JSON ' + (row.date || '없음') + (row.exifDate ? ' · JPEG EXIF ' + row.exifDate : '') : '');
        issues.append(item);
      }
      for (const row of repairable.slice(0,50)) {
        const item = document.createElement('li');
        const label = document.createElement('span');
        label.textContent = row.path + ' · ' + row.date;
        const button = document.createElement('button');
        button.type = 'button';
        button.className = 'btn';
        button.textContent = '날짜 복구 사본';
        button.addEventListener('click',() => downloadRepaired(row,button));
        item.append(label,button);
        repairList.append(item);
      }
      download.hidden = !rows.length;
    } catch (error) {
      status.textContent = /^열 수 없는 ZIP|^파일이 24|^JSON 데이터/.test(error.message) ? error.message : 'ZIP을 읽지 못했어요. 다시 내려받은 파일로 시도해 주세요.';
    } finally {
      input.disabled = false;
      timezone.disabled = false;
    }
  };
})();
