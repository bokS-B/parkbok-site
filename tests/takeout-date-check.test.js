const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const JSZip = require('../assets/vendor/jszip.min.js');
const piexif = require('../assets/vendor/piexif.js');
const {Blob} = require('node:buffer');

const source = fs.readFileSync(require.resolve('../assets/takeout-date-check.js'),'utf8');
const captureMs = Date.UTC(2024,1,3,3,4,5);
const captureSeconds = String(captureMs / 1000);
const captureExif = '2024:02:03 12:04:05';

function addOffsetTags(px) {
  for (const [id,name] of [[36880,'OffsetTimeOriginal'],[36881,'OffsetTime'],[36882,'OffsetTimeDigitized']]) {
    if (!px.TAGS.Exif[id]) px.TAGS.Exif[id] = {name,type:'Ascii'};
  }
}

function jpegBytes(date='') {
  const rawHead = String.fromCharCode(0xff,0xd8,0xff,0xda);
  let head = rawHead;
  if (date) {
    addOffsetTags(piexif);
    const dict = piexif.load(rawHead);
    dict['0th'][306] = date;
    dict.Exif[36867] = date;
    dict.Exif[36868] = date;
    dict.Exif[36880] = '+09:00';
    dict.Exif[36881] = '+09:00';
    dict.Exif[36882] = '+09:00';
    head = piexif.insert(piexif.dump(dict),rawHead);
  }
  return Buffer.from(head + '\x11\x22\xff\xd9','binary');
}

async function makeZip({image=jpegBytes(), sidecars=[{name:'Takeout/Photos/photo.jpg.json',date:captureSeconds}]}) {
  const zip = new JSZip();
  zip.file('Takeout/Photos/photo.jpg',image);
  for (const sidecar of sidecars) {
    zip.file(sidecar.name,JSON.stringify({title:'photo.jpg',photoTakenTime:{timestamp:sidecar.date},creationTime:{timestamp:captureSeconds}}));
  }
  const buffer = await zip.generateAsync({type:'nodebuffer'});
  buffer.name = 'takeout.zip';
  buffer.size = buffer.length;
  return buffer;
}

async function runPage(zipFile) {
  const elements = new Map();
  class Element {
    constructor(tag='div') { this.tag=tag; this.children=[]; this.listeners={}; this.textContent=''; this.disabled=false; this.hidden=false; this.value=''; this.className=''; }
    replaceChildren(...items) { this.children = items; }
    append(...items) { this.children.push(...items); }
    addEventListener(name,callback) { this.listeners[name]=callback; }
    click() { return this.listeners.click?.() ?? this.onclick?.(); }
  }
  for (const id of ['takeout-files','takeout-status','takeout-summary','takeout-issues','takeout-repairable','takeout-timezone','takeout-download']) elements.set(id,new Element(id));
  elements.get('takeout-timezone').value = '+09:00';
  const blobs = new Map();
  const downloads = [];
  const document = {
    getElementById(id) { return elements.get(id); },
    createElement(tag) {
      const element = new Element(tag);
      if (tag === 'a') element.click = () => downloads.push({href:element.href,name:element.download});
      return element;
    },
    head:{appendChild() { throw new Error('Unexpected EXIF loader request'); }}
  };
  const URLApi = {
    createObjectURL(blob) { const url='blob:test-'+(blobs.size+1); blobs.set(url,blob); return url; },
    revokeObjectURL() {}
  };
  const context = vm.createContext({
    document,window:{piexif},JSZip,Blob,URL:URLApi,TextDecoder,Intl,Uint8Array,Map,Set,Object,Array,Math,Number,String,RegExp,Promise,Error,JSON,
    setTimeout(callback) { callback(); return 0; },console
  });
  vm.runInContext(source,context,{filename:'takeout-date-check.js'});
  const input = elements.get('takeout-files');
  input.files=[zipFile];
  await input.onchange();
  return {elements,blobs,downloads};
}

test('offers a safe date-only JPEG copy when an exact Takeout sidecar matches and EXIF date is missing',async () => {
  const page = await runPage(await makeZip({}));
  const rows = page.elements.get('takeout-repairable').children;
  assert.equal(rows.length,1,page.elements.get('takeout-status').textContent + ' / ' + page.elements.get('takeout-issues').children.map(x=>x.textContent).join(' | '));
  assert.match(page.elements.get('takeout-status').textContent,/JPEG 사본 복구 1개/);
  const button = rows[0].children[1];
  await button.click();
  assert.equal(page.downloads.length,1,page.elements.get('takeout-status').textContent);
  assert.equal(page.downloads[0].name,'photo-박복-날짜복구.jpg');
  const output = page.blobs.get(page.downloads[0].href);
  const bytes = new Uint8Array(await output.arrayBuffer());
  const sos = bytes.findIndex((value,index) => value===0xff && bytes[index+1]===0xda);
  const head = Array.from(bytes.subarray(0,sos+2),value => String.fromCharCode(value)).join('');
  const verified = piexif.load(head);
  assert.equal(verified['0th'][306],captureExif);
  assert.equal(verified.Exif[36867],captureExif);
  assert.equal(verified.Exif[36880],'+09:00');
  assert.deepEqual(Array.from(bytes.subarray(sos)),Array.from(jpegBytes().subarray(2)));
  assert.equal(button.textContent,'사본 저장됨');
});

test('does not offer to overwrite an existing JPEG capture date',async () => {
  const page = await runPage(await makeZip({image:jpegBytes(captureExif)}));
  assert.equal(page.elements.get('takeout-repairable').children.length,0);
  assert.match(page.elements.get('takeout-status').textContent,/JPEG 사본 복구 0개/);
  assert.equal(page.downloads.length,0);
});

test('does not create a repair copy when matching JSON sidecars disagree',async () => {
  const page = await runPage(await makeZip({sidecars:[
    {name:'Takeout/Photos/photo.jpg.json',date:captureSeconds},
    {name:'Takeout/Photos/photo.jpg.supplemental-metadata.json',date:String(Number(captureSeconds)+86400)}
  ]}));
  assert.equal(page.elements.get('takeout-repairable').children.length,0);
  assert.match(page.elements.get('takeout-status').textContent,/JPEG 사본 복구 0개/);
});

test('does not repair when more than one exact JSON sidecar matches, even if dates agree',async () => {
  const page = await runPage(await makeZip({sidecars:[
    {name:'Takeout/Photos/photo.jpg.json',date:captureSeconds},
    {name:'Takeout/Photos/photo.jpg.supplemental-metadata.json',date:captureSeconds}
  ]}));
  assert.equal(page.elements.get('takeout-repairable').children.length,0);
  assert.match(page.elements.get('takeout-status').textContent,/JPEG 사본 복구 0개/);
});
