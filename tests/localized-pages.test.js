import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
const read = path => readFileSync(new URL(`../${path}`, import.meta.url), 'utf8');
const origin = 'https://oralo.fun';
const routes = ['zh', 'en'].flatMap(lang => [`/${lang}/`, `/${lang}/voice-following/`, `/${lang}/floating-prompt/`]);
const escape = value => value.replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));

test('all six pages contain localized content and reciprocal SEO metadata without JavaScript', () => {
  for (const route of routes) {
    const [, lang, slug] = route.split('/');
    const html = read(`public${route}index.html`);
    const copy = JSON.parse(read(`src/content/${lang}.json`));
    const guide = slug && JSON.parse(read('src/content/guides.json'))[slug][lang];
    const suffix = slug ? `${slug}/` : '';
    assert.match(html, new RegExp(`<html lang="${lang === 'zh' ? 'zh-Hans' : 'en'}">`));
    assert.ok(html.includes(`<title>${escape(guide ? guide.fields.title : copy.pageTitle)}</title>`));
    assert.ok(html.includes(`name="description" content="${escape(guide ? guide.fields.description : copy.pageDescription)}"`));
    assert.ok(html.includes(`<link rel="canonical" href="${origin}${route}">`));
    for (const [code, target] of [['zh-Hans','zh'],['en','en'],['x-default','en']]) {
      assert.ok(html.includes(`hreflang="${code}" href="${origin}/${target}/${suffix}"`), `${route} ${code}`);
    }
    assert.ok(html.includes(`property="og:locale" content="${lang === 'zh' ? 'zh_CN' : 'en_US'}"`));
    assert.equal((html.match(/<h1\b/g) || []).length, 1);
    assert.ok(html.includes(guide ? escape(guide.fields.H1) : copy.heroTitle));
    assert.ok(html.includes(escape(guide ? guide.paragraphs[0] : copy.heroDesc)));
    if (route === '/en/voice-following/') {
      assert.ok(html.includes(`<title>${escape(guide.fields.title)}</title>`));
      assert.ok(html.includes(`property="og:title" content="${escape(guide.fields.title)}"`));
      assert.ok(html.includes(`property="og:description" content="${escape(guide.fields.description)}"`));
      assert.ok(html.includes(`name="twitter:title" content="${escape(guide.fields.title)}"`));
      assert.ok(html.includes(`name="twitter:description" content="${escape(guide.fields.description)}"`));
      assert.ok(html.includes('VOICE-ACTIVATED TELEPROMPTER'));
      assert.ok(html.includes('See the 3-sentence setup walkthrough ↓'));
      assert.ok(html.includes('href="https://apps.apple.com/app/oralo-ai-teleprompter/id6835449605?platform=mac"'));
      assert.ok(html.includes(escape(guide.specBar)));
      assert.ok(html.includes(escape(guide.decision.title)));
      assert.ok(html.includes(escape(guide.sampleTransition)));
      assert.ok(html.includes('href="/en/teleprompter-for-mac/"'));
      assert.ok(html.includes('href="/en/floating-prompt/"'));
      assert.ok(html.includes('href="/en/tools/teleprompter/"'));
      assert.ok(html.includes('href="/en/"'));
      assert.ok(html.includes('Download Oralo on the Mac App Store'));
      assert.ok(html.includes('The app is not currently available on the App Store in mainland China, because the required filing has not been completed.'));
      assert.ok(html.includes('Availability and pricing are those shown in your local store.'));
    }
    if (route === '/en/floating-prompt/') {
      assert.ok(html.includes(`<title>${escape(guide.fields.title)}</title>`));
      assert.ok(html.includes(`property="og:title" content="${escape(guide.fields.title)}"`));
      assert.ok(html.includes(`property="og:description" content="${escape(guide.fields.description)}"`));
      assert.ok(html.includes(`name="twitter:title" content="${escape(guide.fields.title)}"`));
      assert.ok(html.includes(`name="twitter:description" content="${escape(guide.fields.description)}"`));
      assert.ok(html.includes('FLOATING TELEPROMPTER · IPHONE &amp; IPAD'));
      assert.ok(html.includes('Download on the App Store'));
      assert.ok(html.includes('Jump to setup steps ↓'));
      assert.ok(html.includes('href="#sample"'));
      assert.ok(html.includes('<a href="/en/teleprompter-for-mac/">Teleprompter for Mac &amp; MacBook</a>'));
      assert.ok(html.includes(escape(guide.comparison.title)));
      assert.ok(html.includes('<a href="#compatibility">What has actually been checked</a>'));
      assert.ok(html.includes('id="compatibility"'));
      assert.ok(html.includes('<a href="/en/teleprompter-for-mac/">Teleprompter for Mac &amp; MacBook guide</a>'));
      assert.ok(html.includes('Oralo 1.0 (13)'));
      assert.ok(html.includes('iPhone 15 Pro'));
      assert.ok(html.includes('iOS 18.1'));
      assert.ok(html.includes('20 Nov 2026'));
      assert.ok(html.includes('Oralo 1.0 (14)'));
      assert.ok(html.includes('21 Nov 2026'));
      assert.doesNotMatch(html, /\[Teleprompter for Mac/);
      const graph = JSON.parse(html.match(/id="site-structured-data" type="application\/ld\+json">([\s\S]*?)<\/script>/)[1])['@graph'];
      const page = graph.find(node => node['@type'] === 'WebPage');
      const crumbs = graph.find(node => node['@type'] === 'BreadcrumbList');
      assert.equal(page.name, guide.fields.title);
      assert.equal(page.description, guide.fields.description);
      assert.equal(crumbs.itemListElement.at(-1).name, guide.fields.H1);
      assert.equal(graph.some(node => node['@type'] === 'SoftwareApplication'), false);
    }
    assert.equal((html.match(/<details>/g) || []).length, route === '/en/floating-prompt/' ? 4 : guide ? 3 : route === '/en/' ? 9 : 8);
    assert.doesNotMatch(html, /\{\{|googletagmanager|google-analytics|来源：|不要写成|You have confirmed/);
    for (const [, reference] of html.matchAll(/(?:href|src|poster)="([^"]+)"/g)) {
      const url = new URL(reference.replaceAll('&amp;', '&'), origin + route);
      if (url.origin !== origin) continue;
      const file = `public${url.pathname}${url.pathname.endsWith('/') ? 'index.html' : ''}`;
      assert.ok(existsSync(new URL(`../${file}`, import.meta.url)), `${route}: missing ${reference}`);
      if (url.hash && file.endsWith('.html')) {
        assert.ok(read(file).includes(`id="${url.hash.slice(1)}"`), `${route}: broken anchor ${reference}`);
      }
    }
  }
});

test('homepages describe optional sync, language models and read-aloud in the current release', () => {
  for (const lang of ['zh', 'en']) {
    const html = read(`public/${lang}/index.html`);
    const field = key => html.match(new RegExp(`<p[^>]*data-i18n="${key}">([^<]+)</p>`))[1];
    const zh = lang === 'zh';
    assert.match(field('a8'), zh ? /默认关闭.*同一 Apple 账户.*iCloud.*开启同步.*讲稿和注音.*排练记录只留在/ : /off by default.*iCloud.*same Apple Account.*turn on sync.*scripts and pronunciation hints.*Rehearsal records stay/);
    assert.match(field('a4'), zh ? /普通话.*英语.*日语和韩语.*本机语音模型/ : /US English, Mandarin, Japanese and Korean.*speech model/);
    assert.match(field('pronSmall'), zh ? /全文试听.*高亮.*无需打开麦克风/ : /entire script aloud.*highlighting.*no microphone/);
    assert.match(field('pronDesc'), zh ? /日语假名.*韩语罗马字/ : /Japanese kana.*Korean romanization/);
    assert.doesNotMatch(html, /不会自动(?:在设备之间)?同步|do not sync automatically/);
  }
});

test('published pages link to the App Store and contain no registration forms or prerelease copy', () => {
  const store='https://apps.apple.com/app/oralo-ai-teleprompter/id6835449605';
  const allRoutes=[...routes,...['zh','en'].flatMap(lang=>[`/${lang}/tools/speech-length/`,`/${lang}/tools/speech-preview/`]),'/privacy/','/support/'];
  for(const route of allRoutes){
    const html=read(`public${route}index.html`);
    assert.doesNotMatch(html,/waitlist|候补|开发版|开发测试|尚未公开|in development|development app|testing opens|not publicly released|type="email"/i);
    if(route!=='/privacy/')assert.ok(html.includes(`href="${store}"`),route);
    if(route==='/en/'||route==='/zh/'){
      assert.equal((html.match(/<form\b/g)||[]).length,0);
      assert.ok(html.includes('id="download"'));assert.ok(html.includes('id="mirror-video"'));
      assert.equal((html.match(/class="button download-link"/g)||[]).length,1);
      assert.ok(html.includes('class="app-store-badge download-link"'));
      assert.ok(html.includes('class="source-link" href="https://github.com/CH563/oralo"'));
      assert.ok(html.includes('src="/assets/github-mark.svg"'));
      assert.equal((html.match(/src="\/assets\/app-store-badge.svg"/g)||[]).length,1);
    }
  }
  const runtime=read('public/app.js');
  assert.doesNotMatch(runtime,/fetch\(|XMLHttpRequest|sendBeacon|sessionStorage\.setItem/);
});

test('the app text sitemap contains localized canonical pages with live App Store links', () => {
  const full = read('public/sitemap.xml');
  const app = read('public/sitemap-app.txt').trimEnd().split('\n');
  assert.equal(app.length, 35);
  assert.equal(new Set(app).size, app.length);
  assert.ok(read('public/robots.txt').includes(`Sitemap: ${origin}/sitemap-app.txt`));
  for (const url of app) {
    assert.ok(full.includes(`<loc>${url}</loc>`), url);
    const path = new URL(url).pathname;
    const counterpart = path.startsWith('/en/') ? '/zh/' : '/en/';
    assert.ok(app.includes(origin + counterpart + path.split('/').slice(2).join('/')), url);
    const html = read(`public${path}index.html`);
    assert.ok(html.includes(`rel="canonical" href="${url}"`), url);
    assert.match(html, /href="https:\/\/apps\.apple\.com\/[^"]*\/id6835449605[?"]/, url);
    assert.doesNotMatch(html, /name="robots"[^>]+noindex/i, url);
  }
});

test('sitemap, robots and root redirects agree with the published language routes', () => {
  const sitemap = read('public/sitemap.xml');
  const slugs = Object.keys(JSON.parse(read('src/content/i18n/titles.json')));
  assert.equal(slugs.length,31);
  const expected = ['zh','en','zh-hant','ja','ko'].flatMap(lang=>slugs.map(slug=>origin+'/'+lang+'/'+slug));
  assert.deepEqual([...sitemap.matchAll(/<loc>(.*?)<\/loc>/g)].map(m=>m[1]).sort(), expected.sort());
  const robots = read('public/robots.txt');
  assert.match(robots, /Allow: \/\s/);
  assert.ok(robots.includes(`Sitemap: ${origin}/sitemap.xml`));
  const { redirects } = JSON.parse(read('vercel.json'));
  assert.deepEqual(redirects, [
    { source: '/', has: [{type:'query', key:'lang', value:'en'}], destination:'/en/', statusCode:301 },
    ...['ja','ko','zh-hant'].map(lang => ({
      source:'/', has:[{type:'query', key:'lang', value:lang==='zh-hant' ? 'zh-(?:Hant|hant)' : lang}],
      destination:'/'+lang+'/', statusCode:301
    })),
    { source: '/', destination:'/zh/', statusCode:301 }
  ]);
  assert.doesNotMatch(read('public/index.html'), /<h1\b|waitlist-form/);
});

test('English native screenshots and video use separate English assets on every page', () => {
  const manifest=JSON.parse(read('src/content/english-screenshots.json'));
  const english=routes.filter(route=>route.startsWith('/en/')).map(route=>read(`public${route}index.html`)).join('\n');
  const chinese=routes.filter(route=>route.startsWith('/zh/')).map(route=>read(`public${route}index.html`)).join('\n');
  const imageRefs=html=>[...html.matchAll(/\/assets\/app-(?:library|prepare|review|reader-controls|reader|pick-up|pronunciation|readiness|floating-controls|ipad|floating)(?:-(?:en|zh))?-\d+\.webp/g)].map(match=>match[0]);
  assert.ok(imageRefs(english).length>0);
  assert.ok(imageRefs(english).every(ref=>/-en-\d+\.webp$/.test(ref)));
  assert.ok(imageRefs(chinese).every(ref=>!/-en-\d+\.webp$/.test(ref)));
  for(const [name,{widths}] of Object.entries(manifest.screenshots)){
    for(const width of widths){
      const asset=`/assets/app-${name}-en-${width}.webp`;
      assert.ok(english.includes(asset),`unused English capture: ${asset}`);
      assert.ok(existsSync(new URL(`../public${asset}`,import.meta.url)),asset);
    }
  }
  assert.ok(english.includes('poster="/assets/mirror-poster-en.webp"'));
  assert.ok(english.includes('data-source="/assets/oralo-mirror-demo-en.mp4"'));
  assert.ok(chinese.includes('data-source="/assets/oralo-mirror-demo.mp4"'));
  assert.doesNotMatch(english,/134 words|checks in Chinese/);
});

test('Chinese guides use current native captures of the shared sample and show recovery controls', () => {
  const manifest=JSON.parse(read('src/content/chinese-screenshots.json'));
  const guides=JSON.parse(read('src/content/guides.json'));
  const samples=JSON.parse(read('src/content/guide-samples.json'));
  const html=['voice-following','floating-prompt'].map(slug=>read(`public/zh/${slug}/index.html`)).join('\n');
  assert.equal(read(`public${manifest.sample}`),samples.zh.paragraphs.join('\n\n')+'\n');
  const imageRefs=[...html.matchAll(/\/assets\/app-[\w-]+-\d+\.webp/g)].map(m=>m[0]);
  assert.ok(imageRefs.length>0&&imageRefs.every(ref=>/-zh-\d+\.webp$/.test(ref)));
  for(const [asset,{widths}] of Object.entries(manifest.screenshots)){
    for(const width of widths){
      const reference=`/assets/app-${asset}-zh-${width}.webp`;
      assert.ok(html.includes(reference),reference);
      assert.ok(existsSync(new URL(`../public${reference}`,import.meta.url)),reference);
    }
  }
  for(const slug of ['voice-following','floating-prompt']){
    for(const section of guides[slug].zh.guide.sections.filter(s=>s.image)){
      assert.ok(section.image.source.includes(manifest.appVersion.replace(' (','（').replace(')','）')));
      assert.ok(manifest.screenshots[section.image.asset]);
    }
  }
  assert.ok(html.includes('app-reader-controls-zh-640.webp'));
  assert.ok(html.includes('app-pick-up-zh-640.webp'));
  assert.ok(html.includes('id="pick-up"'));
  assert.doesNotMatch(html,/与这份练习稿不同|New script（新建讲稿）|图中从排练入口进入/);
});

test('Mac download pages are discoverable, reciprocal and point to the Mac App Store', () => {
  const store = JSON.parse(read('src/content/product.json')).macStoreUrl;
  for (const lang of ['en','zh']) {
    const route = '/' + lang + '/teleprompter-for-mac/';
    const html = read('public' + route + 'index.html');
    for (const slug of ['', 'tools/teleprompter/', 'blog/teleprompter-for-zoom/']) {
      const from = read('public/' + lang + '/' + slug + 'index.html');
      assert.ok(from.includes('href="' + route + '"') || from.includes('href="' + origin + route + '"'), slug);
    }
    assert.ok(html.includes('rel="canonical" href="' + origin + route + '"'));
    assert.equal((html.match(/<h1\b/g)||[]).length,1);
    for (const [code,locale] of [['en','en'],['zh-Hans','zh'],['x-default','en']]){
      assert.ok(html.includes('hreflang="' + code + '" href="' + origin + '/' + locale + '/teleprompter-for-mac/"'));
    }
    const graph=JSON.parse(html.match(/id="site-structured-data" type="application\/ld\+json">([\s\S]*?)<\/script>/)[1])['@graph'];
    assert.equal(graph.find(x=>x['@type']==='SoftwareApplication').installUrl,store);
    const links=[...html.matchAll(/href="(https:\/\/apps\.apple\.com\/app\/[^"]+)"/g)].map(m=>m[1]);
    assert.deepEqual(links,[store,store,store]);
    assert.ok(html.includes('href="/' + lang + '/blog/teleprompter-for-zoom/"'));
    for (const [,img] of html.matchAll(/src="(\/assets\/mac-[^"]+)"/g)) {
      assert.ok(img.endsWith('-'+lang+'.webp'));
      assert.ok(existsSync(new URL('../public' + img, import.meta.url)));
    }
    assert.doesNotMatch(html,/noindex|\{\{/);
  }
  const copy = JSON.parse(read('src/content/mac.json')).en;
  const html = read('public/en/teleprompter-for-mac/index.html');
  const text = html
    .replace(/<script\b[^>]*>[\s\S]*?<\/script>/g, '')
    .replace(/<[^>]+>/g, '')
    .replaceAll('&amp;', '&').replaceAll('&lt;', '<').replaceAll('&gt;', '>').replaceAll('&quot;', '"').replaceAll('&#39;', "'");
  assert.ok(html.includes(`<title>${escape(copy.pageTitle)}</title>`));
  assert.ok(html.includes(`name="description" content="${escape(copy.pageDescription)}"`));
  assert.ok(html.includes(`property="og:title" content="${escape(copy.pageTitle)}"`));
  assert.ok(html.includes(`property="og:description" content="${escape(copy.pageDescription)}"`));
  assert.ok(html.includes(`name="twitter:title" content="${escape(copy.pageTitle)}"`));
  assert.ok(html.includes(`name="twitter:description" content="${escape(copy.pageDescription)}"`));
  const page = JSON.parse(html.match(/id="site-structured-data" type="application\/ld\+json">([\s\S]*?)<\/script>/)[1])['@graph'].find(node => node['@type'] === 'WebPage');
  assert.equal(page.name, copy.pageTitle);
  assert.equal(page.description, copy.pageDescription);
  assert.ok(html.includes(`<h1 id="mac-heading">${escape(copy.lead)}<mark>${escape(copy.accent)}</mark></h1>`));
  assert.ok(text.includes(copy.intro));
  assert.ok(text.includes(copy.system));
  assert.ok(html.indexOf('id="meeting"') < html.indexOf('id="what-you-get"'));
  assert.ok(html.indexOf('id="what-you-get"') < html.indexOf('id="faq"'));
  assert.ok(html.indexOf('id="faq"') < html.indexOf('id="download"'));
  assert.ok(html.includes(`<h2 id="what-you-get-title">${escape(copy.benefitsTitle)}</h2>`));
  assert.equal((html.match(/<section class="mac-offer"[\s\S]*?<\/section>/)[0].match(/<li>/g) || []).length, 5);
  for (const item of copy.benefits) {
    assert.ok(html.includes(`<strong>${escape(item.title)}</strong>`));
    assert.ok(text.includes(item.text.replaceAll('`', '')));
  }
  assert.ok(html.includes(`<h2 id="mac-faq-title">${escape(copy.faqTitle)}</h2>`));
  assert.equal((html.match(/<details>/g) || []).length, 5);
  for (const item of copy.faqs) {
    assert.ok(html.includes(`<summary>${escape(item.question)}</summary>`));
    assert.ok(text.includes(item.answer.replace(/\[[^\]]+\]\([^)]+\)/g, match => match.slice(1, match.indexOf(']')))));
  }
  assert.ok(html.includes('<a href="/en/voice-following/">how voice following works</a>'));
  assert.ok(html.includes('<a href="/en/blog/teleprompter-for-youtube/">YouTube teleprompter guide</a>'));
  assert.ok(html.includes('<a href="/en/blog/teleprompter-for-zoom/">Zoom teleprompter guide</a>'));
  assert.ok(html.includes('href="/en/blog/teleprompter-for-zoom/">Set up a teleprompter for Zoom meetings'));
  assert.ok(html.includes('href="/en/tools/teleprompter/"'));
  assert.equal((html.match(/src="\/assets\/mac-[^"]+\.webp"/g) || []).length, 3);
  assert.doesNotMatch(html, /talk-slower|speak-loud-enough-to-be-heard/);
  const zh = read('public/zh/teleprompter-for-mac/index.html');
  assert.equal((zh.match(/<details>/g) || []).length, 0);
  assert.equal(zh.includes(copy.benefitsTitle), false);
  assert.equal(zh.includes(copy.faqTitle), false);
});
