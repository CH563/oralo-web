import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync, readdirSync} from 'node:fs';
import {createHash} from 'node:crypto';

const read = file => readFileSync(new URL(`../${file}`, import.meta.url), 'utf8');
const xPath = 'M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.714-7.19L6.48 21.75H3.17l7.73-8.835L1.254 2.25H8.08l5.167 6.567L18.244 2.25zm-1.161 17.52h1.833L7.084 4.126H5.117z';
const localized = ['zh', 'en'].flatMap(lang => [
  ['home', `/${lang}/`],
  ['feature', `/${lang}/voice-following/`],
  ['feature', `/${lang}/floating-prompt/`],
  ['tool', `/${lang}/tools/speech-length/`],
  ['tool', `/${lang}/tools/speech-preview/`],
  ['tool', `/${lang}/tools/text-to-speech/`],
  ['tool', `/${lang}/tools/phonetics/`],
  ['tool', `/${lang}/tools/microphone-test/`],
  ['tool', `/${lang}/tools/camera-test/`],
  ['blog', `/${lang}/blog/`],
  ['blog', `/${lang}/blog/five-minute-work-update/`],
  ['blog', `/${lang}/blog/get-back-on-script/`],
  ['blog', `/${lang}/blog/from-slides-to-script/`],
  ['blog', `/${lang}/blog/on-camera-update/`],
  ['blog', `/${lang}/blog/one-minute-standup/`],
  ['blog', `/${lang}/blog/start-a-short-presentation/`],
  ['blog', `/${lang}/blog/end-a-short-presentation/`],
  ['blog', `/${lang}/blog/cut-a-speech-to-time/`],
  ['blog', `/${lang}/blog/speak-from-notes/`],
  ['blog', `/${lang}/blog/replace-um-with-a-pause/`],
  ['blog', `/${lang}/blog/remember-a-speech-without-memorizing/`],
  ['blog', `/${lang}/blog/pronunciation-notes-for-your-script/`]
]);

function chrome(html, lang) {
  const headers = [...html.matchAll(/<header class="header[\s\S]*?<\/header>/g)].map(match => match[0]);
  const footers = [...html.matchAll(/<footer class="footer[\s\S]*?<\/footer>/g)].map(match => match[0]);
  const header = headers.find(item => item.includes(`href="/${lang}/blog/"`));
  const footer = footers.find(item => item.includes(`href="/${lang}/blog/"`));
  assert.ok(header, `missing shared header for ${lang}`);
  assert.ok(footer, `missing shared footer for ${lang}`);
  return {header, footer};
}

function hrefs(fragment) {
  return [...fragment.matchAll(/href="([^"]+)"/g)].map(match => match[1]);
}

test('shared navigation and footer use the current language, include Blog, and link to X', () => {
  assert.match(read('src/templates/home.html'), /\{\{\{siteHeader\}\}\}/);
  assert.match(read('src/templates/home.html'), /\{\{\{siteFooter\}\}\}/);
  assert.doesNotMatch(read('src/templates/home.html'), /<nav |<footer /);
  const css = read('public/styles.css');
  assert.match(css, /@media\(max-width:700px\)\{[\s\S]*\.header\.wrap nav\{display:flex/);
  assert.match(css, /\.footer>div\{[^}]*align-items:center/);
  assert.match(css, /\.footer>div>\*\{[^}]*align-items:center[^}]*line-height:1/);
  assert.match(css, /\.footer-icon\{[^}]*width:24px[^}]*height:24px/);
  assert.match(css, /\.footer-icons\{[^}]*display:inline-flex[^}]*align-items:center[^}]*gap:20px/);
  assert.match(css, /@media\(max-width:1000px\)\{[^}]*\.footer-icons\{gap:14px\}/);
  assert.doesNotMatch(css, /\.footer>div a\{padding:8px 0\}/);
  assert.match(css, /@media\(max-width:700px\)\{[^}]*\.footer>div\{[^}]*justify-content:flex-start/);
  assert.match(css, /a:focus-visible[^{]*\{outline:3px solid var\(--blue\)/);

  for (const [kind, route] of localized) {
    const lang = route.split('/')[1];
    const html = read(`public${route}index.html`);
    const {header, footer} = chrome(html, lang);
    const other = lang === 'zh' ? 'en' : 'zh';
    const suffix = route.slice(3);
    assert.deepEqual(hrefs(header.match(/<nav[\s\S]*?<\/nav>/)[0]), [
      ...(kind === 'home' ? ['#inside', '#floating', '#mirror', '#faq'] : [`/${lang}/#inside`, `/${lang}/#floating`, `/${lang}/#mirror`, `/${lang}/#faq`]),
      `/${lang}/blog/`
    ], route);
    assert.match(header, new RegExp(`href="/${lang}/blog/"[^>]*>${lang === 'zh' ? '博客' : 'Blog'}</a>`));
    assert.match(header, new RegExp(`data-language-link="${lang}" aria-current="page"`));
    assert.match(header, new RegExp(`href="/${lang}${suffix}"`));
    assert.match(header, new RegExp(`href="/${other}${suffix}"`));
    assert.match(footer, new RegExp(`href="/${lang}/blog/"[^>]*>${lang === 'zh' ? '博客' : 'Blog'}</a>`));
    assert.match(footer, new RegExp(`href="/${lang}/tools/speech-length/"`));
    assert.match(footer, new RegExp(`href="/${lang}/tools/speech-preview/"`));
    assert.match(footer, new RegExp(`href="/support/\\?lang=${lang}"`));
    assert.match(footer, new RegExp(`href="/privacy/\\?lang=${lang}"`));
    assert.match(footer, /<span class="footer-icons"><a class="footer-icon" href="https:\/\/github\.com\/CH563\/oralo"[\s\S]*?<\/a><a class="footer-icon" href="https:\/\/x\.com\/LiWen563"[\s\S]*?<\/a><\/span>/);
    const github = footer.match(/<a class="footer-icon" href="https:\/\/github\.com\/CH563\/oralo" target="_blank" rel="noopener" aria-label="GitHub ↗">[\s\S]*?<\/a>/);
    assert.ok(github, route);
    assert.match(github[0], /<svg[^>]*width="14" height="14"[^>]*aria-hidden="true"/);
    assert.match(github[0], /fill="currentColor"/);
    assert.match(github[0], /M41\.4395 69\.3848/);
    assert.doesNotMatch(github[0], />GitHub/);
    const x = footer.match(/<a class="footer-icon" href="https:\/\/x\.com\/LiWen563"[^>]*>[\s\S]*?<\/a>/);
    assert.ok(x, route);
    assert.match(x[0], /<svg[^>]*width="14" height="14"/);
    assert.match(x[0], /href="https:\/\/x\.com\/LiWen563"/);
    assert.match(x[0], /target="_blank"/);
    assert.match(x[0], /rel="noopener noreferrer"/);
    assert.match(x[0], /aria-label="LiWen563 on X"/);
    assert.ok(x[0].includes(xPath), route);
    assert.doesNotMatch(x[0], /M23\.643|twitter\.com|twimg/);
    assert.doesNotMatch(html, /platform\.twitter|twttr|widgets\.js|googletagmanager|gtag\(|google-analytics/);
  }

  for (const slug of ['privacy', 'support']) {
    const html = read(`public/${slug}/index.html`);
    assert.equal(createHash('sha256').update(html.match(/<main[\s\S]*<\/main>/)[0]).digest('hex'), slug === 'privacy'
      ? '6ae7b1dcfaac2c9958b7ce2a9032a6ccb29b787916e4c2712abb6f578bb57b8a'
      : 'f442b3a5625adcb8484875793de87cb03264d60fc482cb69bc0a7e90374b87e4');
    assert.doesNotMatch(html, /info-header|info-footer|data-page-language/);
    assert.doesNotMatch(html, /navigation\.js/);
    for (const lang of ['zh', 'en']) {
      const {header, footer} = chrome(html, lang);
      assert.deepEqual(hrefs(header.match(/<nav[\s\S]*?<\/nav>/)[0]), [
        `/${lang}/#inside`, `/${lang}/#floating`, `/${lang}/#mirror`, `/${lang}/#faq`, `/${lang}/blog/`
      ]);
      assert.match(header, new RegExp(`href="/${slug}/\\?lang=${lang}" lang="${lang === 'zh' ? 'zh-Hans' : 'en'}"[^>]*aria-current="page"`));
      assert.match(header, new RegExp(`href="/${slug}/\\?lang=${lang === 'zh' ? 'en' : 'zh'}"`));
      assert.match(footer, /href="https:\/\/x\.com\/LiWen563" target="_blank" rel="noopener noreferrer"/);
      assert.match(footer, new RegExp(`href="/${lang}/blog/"`));
      assert.match(footer, new RegExp(`href="/support/\\?lang=${lang}"`));
      assert.match(footer, new RegExp(`href="/privacy/\\?lang=${lang}"`));
      assert.doesNotMatch(footer, /maczone\.app|Featured on MacZone/);
    }
  }
});

const maczoneBadge = '<a href="https://maczone.app/apps/oralo?ref=badge" target="_blank" rel="noopener"><img src="https://maczone.app/badge.svg?theme=light" alt="Featured on MacZone" width="200" height="54" /></a>';

test('MacZone badge is only in the Chinese and English homepage footers', () => {
  const homes = new Set(['public/zh/index.html', 'public/en/index.html']);
  const files = readdirSync(new URL('../public', import.meta.url), {recursive: true})
    .map(name => `public/${String(name).split(/[\\/]/).join('/')}`)
    .filter(file => file.endsWith('.html'));
  assert.ok(files.includes('public/zh/index.html'));
  assert.ok(files.includes('public/en/index.html'));
  assert.ok(files.includes('public/index.html'));
  assert.ok(files.some(file => file.includes('/blog/')));
  assert.ok(files.includes('public/support/index.html'));
  assert.ok(files.includes('public/privacy/index.html'));
  for (const file of files) {
    const html = read(file);
    const footers = [...html.matchAll(/<footer class="footer[\s\S]*?<\/footer>/g)].map(match => match[0]);
    const outside = footers.reduce((page, footer) => page.replace(footer, ''), html);
    if (homes.has(file)) {
      assert.equal(footers.length, 1, file);
      assert.equal(footers[0].includes(maczoneBadge), true, file);
      assert.equal(footers[0].split(maczoneBadge).length - 1, 1, file);
      assert.equal(outside.includes('maczone.app'), false, file);
    } else {
      assert.equal(html.includes('maczone.app'), false, file);
      assert.equal(html.includes('Featured on MacZone'), false, file);
    }
  }

  const policies = JSON.parse(read('vercel.json')).headers.filter(entry => entry.headers.some(header => header.key === 'Content-Security-Policy'));
  const homepage = policies.find(entry => entry.source === '/:lang(zh|en)(/)?');
  assert.ok(homepage);
  const homepagePolicy = homepage.headers.find(header => header.key === 'Content-Security-Policy').value;
  assert.match(homepagePolicy, /img-src 'self' data: https:\/\/www\.googletagmanager\.com https:\/\/\*\.google-analytics\.com https:\/\/maczone\.app;/);
  for (const entry of policies) {
    if (entry === homepage) continue;
    assert.equal(entry.headers.find(header => header.key === 'Content-Security-Policy').value.includes('maczone.app'), false, entry.source);
  }
});

test('both languages explain sync, deletion and microphone-free previews for 1.1', () => {
  const main = slug => read('public/' + slug + '/index.html').split('<main ')[1].split('</main>')[0];
  for (const lang of ['en', 'zh']) {
    const localizedMain = slug => main(slug).split('data-content-language="' + lang + '"')[1].split('data-content-language=')[0];
    const privacy = localizedMain('privacy');
    const support = localizedMain('support');
    for (const copy of [privacy, support]) {
      assert.match(copy, /1\.0/);
      assert.match(copy, /1\.1/);
      assert.match(copy, /iCloud/);
      assert.match(copy, lang === 'en' ? /Unsynced/ : /未同步/);
      assert.match(copy, lang === 'en' ? /microphone or speech recognition/ : /麦克风或语音识别/);
    }
    assert.match(support, lang === 'en' ? /1\.1 is coming soon/ : /1\.1 即将推出/);
    assert.match(privacy, lang === 'en' ? /coming soon in Oralo 1\.1/ : /1\.1 推出，目前尚未开放/);
    assert.match(privacy, /CloudKit/);
    assert.match(privacy, lang === 'en' ? /off by default/ : /默认关闭/);
    assert.ok(support.includes('/privacy/?lang=' + lang + '#' + lang + '-04'));
    const links = hrefs(privacy).filter(link => link.startsWith('#')).map(link => link.slice(1));
    assert.ok(links.includes(lang + '-icloud'));
    for (const anchor of links) assert.ok(privacy.includes('id="' + anchor + '"'));
  }
});
