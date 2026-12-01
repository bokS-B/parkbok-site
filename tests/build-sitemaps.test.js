const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const root = path.resolve(__dirname, '..');
const source = fs.readFileSync(path.join(root, 'tools/build-sitemaps.js'), 'utf8');

// Run the complete generator against one virtual page; never write public files or use Git.
function generate(meta, main = '<main><h1>Fixture</h1></main>') {
  const files = new Map([
    [path.join(root, 'index.html'), '<!doctype html><html><head><title>Fixture</title><meta name="description" content="Fixture"><link rel="canonical" href="https://parkbok.com/">' + meta + '</head><body>' + main + '</body></html>'],
    [path.join(root, 'src', 'sitemap-lastmod.json'), '{}'],
  ]);
  const writes = new Map();
  const fakeFs = {
    readdirSync: dir => { assert.equal(dir, root); return ['index.html']; },
    existsSync: file => files.has(file),
    readFileSync: file => { assert.ok(files.has(file), 'Unexpected read: ' + file); return files.get(file); },
    writeFileSync: (file, value) => writes.set(path.relative(root, file), String(value)),
  };
  let exitCode;
  vm.runInNewContext(source, {
    URL,
    __dirname: path.join(root, 'tools'),
    require: name => name === 'fs' ? fakeFs : name === 'child_process' ? {
      execFileSync: () => { throw new Error('Git is unavailable in this fixture'); },
    } : require(name),
    console: { log() {}, warn() {} },
    process: { exit: code => { exitCode = code; } },
  });
  assert.equal(exitCode, 0);
  return writes;
}
const includesHome = meta => generate(meta).get('sitemap-core.xml').includes('<loc>https://parkbok.com/</loc>');

for (const [name, meta, included] of [
  ['no robots restriction', '', true],
  ['ordinary noindex', '<meta name="robots" content="noindex,follow">', false],
  ['later googlebot noindex', '<meta name="robots" content="index,follow"><meta name="googlebot" content="noindex">', false],
  ['later robots noindex', '<meta name="robots" content="nofollow"><meta name="robots" content="noindex">', false],
  ['none directive', '<meta name="robots" content="none">', false],
  ['reordered attributes', '<meta content="noindex" name="robots">', false],
  ['single quoted attributes', "<meta name='robots' content='noindex'>", false],
  ['unquoted attributes', '<meta name=robots content=noindex>', false],
  ['case insensitive tags attributes and rules', '<META NAME="ROBOTS" CONTENT="NOINDEX,FOLLOW">', false],
  ['Googlebot News only', '<meta name="googlebot-news" content="noindex">', true],
  ['all directive', '<meta name="robots" content="all">', true],
  ['image preview none is not noindex', '<meta name="robots" content="max-image-preview:none">', true],
  ['unknown rule containing noindex', '<meta name="robots" content="noindexish">', true],
  ['inert comment', '<!-- <meta name="robots" content="noindex"> -->', true],
  ['inert script string', '<script>const example = \'<meta name="robots" content="noindex">\';</script>', true],
  ['inert style string', '<style>.example::after { content: \'<meta name="robots" content="noindex">\'; }</style>', true],
  ['quoted greater-than attribute', '<meta data-note="a > b" content="noindex" name="robots">', false],
]) {
  test('sitemap inclusion respects ' + name, () => assert.equal(includesHome(meta), included));
}

test('an ad slot is not page content, so adding or removing one keeps lastmod', () => {
  const recorded = main => JSON.parse(generate('', main).get(path.join('src', 'sitemap-lastmod.json')))['/'].hash;
  const plain = recorded('<main class="wrap">\n  <h1>Fixture</h1>\n  <details class="about"><p>Help</p></details>\n</main>');
  const withAd = recorded('<main class="wrap" google-side-rail-overlap="false">\n  <h1>Fixture</h1>\n  <details class="about"><p>Help</p></details>\n' +
    '  <section class="pb-tool-ad" id="pb-tool-ad" data-page-path="/" hidden aria-label="Advertisements">\n    <p class="pb-tool-ad__label">Advertisements</p>\n' +
    '    <ins class="adsbygoogle" style="display:block" data-ad-client="ca-pub-1415309581345613" data-ad-slot="4454662935"></ins>\n  </section>\n</main>');
  assert.equal(withAd, plain);
  assert.notEqual(recorded('<main class="wrap">\n  <h1>Fixture</h1>\n  <details class="about"><p>Changed help</p></details>\n</main>'), plain);
});
