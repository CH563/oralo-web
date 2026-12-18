import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync,existsSync} from 'node:fs';

const read = file => readFileSync(new URL('../public/' + file, import.meta.url),'utf8');
const origin = 'https://oralo.fun';
const locales = {zh:'zh-Hans','zh-hant':'zh-Hant',en:'en',ja:'ja',ko:'ko'};
const headings = {ja:'プロンプターアプリ',ko:'프롬프터 앱','zh-hant':'提詞機 App'};
const preview = {ja:/日本語.*1\.1.*予定/,ko:/한국어.*1\.1.*예정/,'zh-hant':/現已支援繁體中文.*預計.*1\.1/};
const product = JSON.parse(readFileSync(new URL('../src/content/product.json',import.meta.url),'utf8'));

test('all product editions link back to one another in the head and the language menu', () => {
  for (const [slug,tag] of Object.entries(locales)) {
    const html = read(slug+'/index.html');
    const url = origin+'/'+slug+'/';
    const head = html.split('</head>')[0];
    const menu = html.match(/<details class="home-picker">([\s\S]*?)<\/details>/)[1];
    assert.equal((menu.match(/aria-current="page"/g)||[]).length,1);
    assert.ok(menu.includes('data-language-link="'+slug+'" aria-current="page"'));
    assert.ok(head.includes('<html lang="'+tag+'">'));
    assert.ok(head.includes('rel="canonical" href="'+url+'"'));
    assert.ok(head.includes('property="og:url" content="'+url+'"'));
    assert.equal((head.match(/rel="alternate"/g)||[]).length,6);
    assert.equal((head.match(/og:locale:alternate/g)||[]).length,4);
    assert.ok(head.includes('hreflang="x-default" href="'+origin+'/en/"'));
    assert.doesNotMatch(html, /noindex|undefined|\{\{/);
    for (const [other,lang] of Object.entries(locales)) {
      assert.ok(head.includes('hreflang="'+lang+'" href="'+origin+'/'+other+'/"'));
      assert.ok(menu.includes('href="/'+other+'/" lang="'+lang+'"'));
    }
    const graph = JSON.parse(head.match(/id="site-structured-data"[^>]*>(.*?)<\/script>/s)[1])['@graph'];
    assert.equal(graph.find(node=>node['@type']==='WebPage').inLanguage,tag);
    assert.deepEqual(new Set(graph.find(node=>node['@type']==='WebSite').inLanguage),new Set(Object.values(locales)));
    const app = graph.find(node=>node['@type']==='SoftwareApplication');
    assert.equal(app.installUrl,product.appStoreUrl);
    const content = html.split('<body>')[1];
    assert.ok(content.includes(app.description));
    assert.ok(content.includes(app.softwareRequirements));
    assert.ok(content.includes('href="'+product.appStoreUrl+'"'));
    assert.ok(content.includes('href="'+product.macStoreUrl+'"'));
    assert.equal((content.match(/<h1\b/g)||[]).length,1);
    for (const id of ['inside','floating','mirror','macos','languages','faq','download']) {
      assert.ok(content.includes('id="'+id+'"'),slug+'/'+id);
    }
    const notice = {zh:'即将推出','zh-hant':'即將推出',ja:'近日公開',ko:'곧 출시',en:'is coming soon'}[slug];
    const hero = content.match(/<a class="version-link" href="#languages">(.*?)<\/a>/)[1];
    assert.ok(hero.includes('Oralo 1.1 '+notice));
    const upcoming = content.match(/<div class="version-preview">([\s\S]*?)<\/div>/)[1];
    assert.ok(upcoming.includes(notice) && upcoming.includes('iCloud'));
    if (!headings[slug]) continue;
    assert.ok(head.match(/<title>(.*)<\/title>/)[1].includes(headings[slug]));
    assert.match(content.match(/class="locale-release">(.*?)<\/p>/)[1],preview[slug]);
    assert.doesNotMatch(content,/href="\/(?:ja|ko|zh-hant)\/[^"#?]+/);
    assert.doesNotMatch(head,/src="\/(?:app|translations)\.js"/);
    for (const [,ref] of content.matchAll(/(?:href|src)="([^"]+)"/g)){
      const target = new URL(ref, url);
      if(target.origin!==origin)continue;
      const relative = target.pathname.slice(1)+(target.pathname.endsWith('/')?'index.html':'');
      assert.ok(existsSync(new URL('../public/'+relative,import.meta.url)), ref);
      if(target.hash)assert.ok(read(relative).includes('id="'+target.hash.slice(1)+'"'),ref);
    }
  }
});

test('only translated equivalents have a language annotation', () => {
  const sitemap = read('sitemap.xml');
  for (const [,route] of sitemap.matchAll(/<loc>https:\/\/oralo\.fun\/([^<]*)<\/loc>/g)) {
    if (Object.keys(locales).some(slug=>route===slug+'/')) continue;
    assert.doesNotMatch(read(route+'index.html'), /hreflang="(?:ja|ko|zh-Hant)"/);
  }
});
