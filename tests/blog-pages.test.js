import test from 'node:test';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {existsSync, readFileSync, readdirSync} from 'node:fs';
import {publicationLabel} from '../scripts/blog-byline.mjs';

const read = path => readFileSync(new URL(`../${path}`, import.meta.url), 'utf8');
const origin = 'https://oralo.fun';

const publishedAt = '2026-11-23T18:06:07+08:00';
const secondPublishedAt = '2026-11-24T12:43:08+08:00';
const thirdPublishedAt = '2026-11-24T19:22:47+08:00';
const publishedPattern = publishedAt.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const secondPublishedPattern = secondPublishedAt.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const thirdPublishedPattern = thirdPublishedAt.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const slidesPublishedAt = '2026-11-25T10:42:42+08:00';
const slidesPublishedPattern = slidesPublishedAt.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const cameraPublishedAt = '2026-11-26T10:36:00+08:00';
const cameraPublishedPattern = cameraPublishedAt.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const standupPublishedAt = '2026-11-27T10:19:31+08:00';
const standupPublishedPattern = standupPublishedAt.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const openingPublishedAt = '2026-11-30T11:08:45+08:00';
const openingPublishedPattern = openingPublishedAt.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const closingPublishedAt = '2026-12-02T10:30:56+08:00';
const closingPublishedPattern = closingPublishedAt.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const cuttingPublishedAt = '2026-12-03T10:25:56+08:00';
const cuttingPublishedPattern = cuttingPublishedAt.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const notesPublishedAt = '2026-12-07T10:35:42+08:00';
const notesPublishedPattern = notesPublishedAt.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const pausePublishedAt = '2026-12-08T11:38:09+08:00';
const pausePublishedPattern = pausePublishedAt.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const recallPublishedAt = '2026-12-09T10:39:08+08:00';
const recallPublishedPattern = recallPublishedAt.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const pronunciationPublishedAt = '2026-12-10T11:18:38+08:00';
const pronunciationPublishedPattern = pronunciationPublishedAt.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const releaseModifiedAt = '2026-12-19T16:12:03+08:00';
const releaseModifiedPattern = releaseModifiedAt.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const publishedSlugs = ['five-minute-work-update', 'get-back-on-script', 'dingtalk-window-casting-teleprompter', 'from-slides-to-script', 'on-camera-update', 'one-minute-standup', 'start-a-short-presentation', 'teleprompter-for-podcasts', 'teleprompter-for-presentations', 'teleprompter-for-youtube', 'teleprompter-for-zoom', 'end-a-short-presentation', 'cut-a-speech-to-time', 'speak-from-notes', 'replace-um-with-a-pause', 'remember-a-speech-without-memorizing', 'pronunciation-notes-for-your-script'];
const draftSlugHeader = '/:lang(zh|en)/blog/:slug((?!(?:five-minute-work-update|get-back-on-script|dingtalk-window-casting-teleprompter|from-slides-to-script|on-camera-update|one-minute-standup|start-a-short-presentation|teleprompter-for-youtube|teleprompter-for-presentations|teleprompter-for-podcasts|teleprompter-for-zoom|end-a-short-presentation|cut-a-speech-to-time|speak-from-notes|replace-um-with-a-pause|remember-a-speech-without-memorizing|pronunciation-notes-for-your-script)(?:/|$))[a-z0-9-]+)';

const visibleTime = {
  zh: {
    [publishedAt]: '2026年11月23日 18:06',
    [secondPublishedAt]: '2026年11月24日 12:43',
    [thirdPublishedAt]: '2026年11月24日 19:22',
    [slidesPublishedAt]: '2026年11月25日 10:42',
    [cameraPublishedAt]: '2026年11月26日 10:36',
    [standupPublishedAt]: '2026年11月27日 10:19'
  },
  en: {
    [publishedAt]: 'Nov 23, 2026, 18:06',
    [secondPublishedAt]: 'Nov 24, 2026, 12:43',
    [thirdPublishedAt]: 'Nov 24, 2026, 19:22',
    [slidesPublishedAt]: 'Nov 25, 2026, 10:42',
    [cameraPublishedAt]: 'Nov 26, 2026, 10:36',
    [standupPublishedAt]: 'Nov 27, 2026, 10:19'
  }
};
const publisher = {
  '@type': 'Person',
  name: 'LiWen Chen',
  url: 'https://x.com/LiWen563',
  image: 'https://oralo.fun/assets/liwen-chen.jpg',
  sameAs: ['https://x.com/LiWen563', 'https://github.com/CH563']
};
const timeTag = (iso, lang) => `<time datetime="${iso}">${visibleTime[lang][iso]}</time>`;

test('the reviewed first article keeps its Shanghai publication instant', () => {
  for (const file of ['src/content/blog/five-minute-work-update.zh.md', 'src/content/blog/five-minute-work-update.en.md']) {
    const source = read(file);
    assert.match(source, /^status: published$/m);
    assert.match(source, /^reviewStatus: approved$/m);
    assert.match(source, new RegExp(`^datePublished: ${publishedPattern}$`, 'm'));
    assert.match(source, /^dateModified: null$/m);
    assert.match(source, /^author: null$/m);
    assert.match(source, /^draftedAt: 2026-11-23$/m);
    assert.notEqual(publishedAt, '2026-11-23');
    assert.doesNotMatch(source, /^author: (?!null$)/m);
  }
});

test('the reviewed blog indexes and first article are public, and other blog URLs stay noindex', () => {
  const sitemap = read('public/sitemap.xml');
  const config = JSON.parse(read('vercel.json'));
  const robotHeaders = config.headers.filter(entry => entry.headers.some(item => item.key === 'X-Robots-Tag'));
  assert.deepEqual(robotHeaders.map(entry => entry.source), [
    draftSlugHeader,
    '/:lang(zh|en)/blog/index.html',
    '/:lang(zh|en)/blog/:slug/:rest+'
  ]);
  assert.ok(robotHeaders.every(entry => entry.headers.find(item => item.key === 'X-Robots-Tag').value === 'noindex, nofollow'));
  const noindex = pathname => {
    if (/^\/(?:zh|en)\/blog\/index\.html$/.test(pathname)) return true;
    if (/^\/(?:zh|en)\/blog\/[^/]+\/.+/.test(pathname)) return true;
    const slug = pathname.match(/^\/(?:zh|en)\/blog\/([a-z0-9-]+)\/?$/);
    return Boolean(slug && !publishedSlugs.includes(slug[1]));
  };
  for (const pathname of ['/zh/blog/', '/en/blog/', ...publishedSlugs.flatMap(slug => [`/zh/blog/${slug}/`, `/en/blog/${slug}/`])]) assert.equal(noindex(pathname), false, pathname);
  for (const pathname of ['/zh/blog/future-draft/', '/en/blog/another-update/', '/zh/blog/index.html', '/en/blog/five-minute-work-update/index.html', '/zh/blog/get-back-on-script/index.html', '/zh/blog/five-minute-work-update/extra', '/en/blog/get-back-on-script/notes']) assert.equal(noindex(pathname), true, pathname);
  const publicPages = [
    'public/zh/index.html', 'public/en/index.html',
    'public/zh/voice-following/index.html', 'public/en/voice-following/index.html',
    'public/zh/floating-prompt/index.html', 'public/en/floating-prompt/index.html',
    'public/zh/tools/speech-length/index.html', 'public/en/tools/speech-length/index.html',
    'public/zh/tools/speech-preview/index.html', 'public/en/tools/speech-preview/index.html',
    'public/zh/tools/microphone-test/index.html', 'public/en/tools/microphone-test/index.html',
    'public/zh/tools/camera-test/index.html', 'public/en/tools/camera-test/index.html'
  ];
  for (const page of publicPages) {
    const lang = page.includes('/en/') ? 'en' : 'zh';
    assert.match(read(page), new RegExp(`href="/${lang}/blog/"`), page);
    assert.doesNotMatch(read(page), /BlogPosting|datePublished/, page);
  }
  for (const lang of ['zh', 'en']) {
    for (const route of [`/${lang}/blog/five-minute-work-update/`]) {
      const html = read(`public${route}index.html`);
      assert.doesNotMatch(html, /<meta name="robots" content="noindex, nofollow">/);
      assert.match(sitemap, new RegExp(`<loc>${origin}${route}</loc><lastmod>${publishedPattern}</lastmod>`));
      assert.equal((html.match(/<h1\b/g) || []).length, 1);
      assert.match(html, new RegExp(`<link rel="canonical" href="${origin}${route}">`));
      assert.match(html, new RegExp(`hreflang="zh-Hans" href="${origin}/zh${route.slice(3)}"`));
      assert.match(html, new RegExp(`hreflang="en" href="${origin}/en${route.slice(3)}"`));
      assert.match(html, new RegExp(`hreflang="x-default" href="${origin}/en${route.slice(3)}"`));
      assert.doesNotMatch(html, /编辑预览，尚未发布|Editorial preview\. Not published/);
      assert.ok(html.includes(timeTag(publishedAt, lang)));
    }
    for (const route of [`/${lang}/blog/`, `/${lang}/blog/get-back-on-script/`]) {
      const html = read(`public${route}index.html`);
      assert.doesNotMatch(html, /<meta name="robots" content="noindex, nofollow">/);
      const lastmod = route.endsWith('/blog/') ? read(`src/content/blog/pronunciation-notes-for-your-script.${lang}.md`).match(/^datePublished: (.+)$/m)[1].replaceAll('+', '\\+') : secondPublishedPattern;
      assert.match(sitemap, new RegExp(`<loc>${origin}${route}</loc><lastmod>${lastmod}</lastmod>`));
      assert.equal((html.match(/<h1\b/g) || []).length, 1);
      assert.match(html, new RegExp(`<link rel="canonical" href="${origin}${route}">`));
      assert.match(html, new RegExp(`hreflang="zh-Hans" href="${origin}/zh${route.slice(3)}"`));
      assert.match(html, new RegExp(`hreflang="en" href="${origin}/en${route.slice(3)}"`));
      assert.match(html, new RegExp(`hreflang="x-default" href="${origin}/en${route.slice(3)}"`));
      assert.doesNotMatch(html, /编辑预览，尚未发布|Editorial preview\. Not published/);
      if (route.endsWith('/blog/')) assert.doesNotMatch(html, /"author"|Person|blog-byline/);
    }
    const index = read(`public/${lang}/blog/index.html`);
    assert.match(index, /data-editorial-index="public"/);
    assert.ok(index.includes(timeTag(publishedAt, lang)));
    const article = read(`public/${lang}/blog/five-minute-work-update/index.html`);
    assert.match(article, /data-content-status="published"/);
    assert.match(article, /data-review-status="approved"/);
    assert.match(article, /data-drafted-at="2026-11-23"/);
    assert.ok(article.includes(timeTag(publishedAt, lang)));
    assert.doesNotMatch(article, /<time datetime="2026-11-23">/);
    assert.match(article, /900/);
    assert.match(article, /630/);
    assert.match(article, /140/);
    assert.match(article, lang === 'zh' ? /200 个汉字/ : /200 Chinese characters/);
    const visible = article.replace(/<script\b[^>]*>[\s\S]*?<\/script>/g, '');
    assert.equal((visible.match(/<h1\b/g) || []).length, 1);
    const graph = JSON.parse(article.match(/<script id="site-structured-data" type="application\/ld\+json">([\s\S]*?)<\/script>/)[1]);
    const posting = graph['@graph'].find(node => node['@type'] === 'BlogPosting');
    assert.ok(posting, lang);
    assert.equal(posting.datePublished, publishedAt);
    assert.equal(posting.dateModified, undefined);
    assert.deepEqual(posting.author, publisher);
    assert.equal(posting.headline, lang === 'zh' ? '5 分钟工作汇报，怎样备稿和排练' : 'How to prepare and rehearse a five-minute work update');
    assert.ok(graph['@graph'].every(node => node['@type'] !== 'Person'));
    assert.ok(graph['@graph'].filter(node => node !== posting).every(node => node.author == null));
    const indexGraph = JSON.parse(index.match(/<script id="site-structured-data" type="application\/ld\+json">([\s\S]*?)<\/script>/)[1]);
    assert.ok(indexGraph['@graph'].every(node => node['@type'] !== 'BlogPosting'));
  }
  const names = readdirSync(new URL('../src/content/blog', import.meta.url));
  assert.deepEqual(names.filter(name => name.endsWith('.md')).sort(), [
    'cut-a-speech-to-time.en.md', 'cut-a-speech-to-time.zh.md',
    'dingtalk-window-casting-teleprompter.zh.md',
    'end-a-short-presentation.en.md', 'end-a-short-presentation.zh.md',
    'five-minute-work-update.en.md', 'five-minute-work-update.zh.md',
    'from-slides-to-script.en.md', 'from-slides-to-script.zh.md',
    'get-back-on-script.en.md', 'get-back-on-script.zh.md',
    'on-camera-update.en.md', 'on-camera-update.zh.md',
    'one-minute-standup.en.md', 'one-minute-standup.zh.md',
    'pronunciation-notes-for-your-script.en.md', 'pronunciation-notes-for-your-script.zh.md',
    'remember-a-speech-without-memorizing.en.md', 'remember-a-speech-without-memorizing.zh.md',
    'replace-um-with-a-pause.en.md', 'replace-um-with-a-pause.zh.md',
    'speak-from-notes.en.md', 'speak-from-notes.zh.md',
    'start-a-short-presentation.en.md', 'start-a-short-presentation.zh.md',
    'teleprompter-for-podcasts.en.md', 'teleprompter-for-podcasts.zh.md',
    'teleprompter-for-presentations.en.md', 'teleprompter-for-presentations.zh.md',
    'teleprompter-for-youtube.en.md', 'teleprompter-for-youtube.zh.md',
    'teleprompter-for-zoom.en.md', 'teleprompter-for-zoom.zh.md'
  ]);
  for (const file of ['src/content/blog/five-minute-work-update.zh.md', 'src/content/blog/five-minute-work-update.en.md']) {
    assert.doesNotMatch(read(file), /get-back-on-script/);
  }
});

test('the reviewed second article is published in both languages without draft metadata or internal notes', () => {
  const sitemap = read('public/sitemap.xml');
  const blogLocs = [...sitemap.matchAll(/<loc>(.*?)<\/loc>/g)].map(match => match[1]).filter(url => url.includes('/blog/'));
  assert.deepEqual(blogLocs.sort(), [
    `${origin}/en/blog/`,
    `${origin}/en/blog/cut-a-speech-to-time/`,
    `${origin}/en/blog/end-a-short-presentation/`,
    `${origin}/en/blog/five-minute-work-update/`,
    `${origin}/en/blog/from-slides-to-script/`,
    `${origin}/en/blog/get-back-on-script/`,
    `${origin}/en/blog/on-camera-update/`,
    `${origin}/en/blog/one-minute-standup/`,
    `${origin}/en/blog/pronunciation-notes-for-your-script/`,
    `${origin}/en/blog/remember-a-speech-without-memorizing/`,
    `${origin}/en/blog/replace-um-with-a-pause/`,
    `${origin}/en/blog/speak-from-notes/`,
    `${origin}/en/blog/start-a-short-presentation/`,
    `${origin}/en/blog/teleprompter-for-podcasts/`,
    `${origin}/en/blog/teleprompter-for-presentations/`,
    `${origin}/en/blog/teleprompter-for-youtube/`,
    `${origin}/en/blog/teleprompter-for-zoom/`,
    `${origin}/zh/blog/`,
    `${origin}/zh/blog/cut-a-speech-to-time/`,
    `${origin}/zh/blog/dingtalk-window-casting-teleprompter/`,
    `${origin}/zh/blog/end-a-short-presentation/`,
    `${origin}/zh/blog/five-minute-work-update/`,
    `${origin}/zh/blog/from-slides-to-script/`,
    `${origin}/zh/blog/get-back-on-script/`,
    `${origin}/zh/blog/on-camera-update/`,
    `${origin}/zh/blog/one-minute-standup/`,
    `${origin}/zh/blog/pronunciation-notes-for-your-script/`,
    `${origin}/zh/blog/remember-a-speech-without-memorizing/`,
    `${origin}/zh/blog/replace-um-with-a-pause/`,
    `${origin}/zh/blog/speak-from-notes/`,
    `${origin}/zh/blog/start-a-short-presentation/`,
    `${origin}/zh/blog/teleprompter-for-podcasts/`,
    `${origin}/zh/blog/teleprompter-for-presentations/`,
    `${origin}/zh/blog/teleprompter-for-youtube/`,
    `${origin}/zh/blog/teleprompter-for-zoom/`
  ]);
  assert.doesNotMatch(sitemap, /future-draft|another-update|get-back-on-script\/[^<]/);
  const articles = {
    zh: {
      title: '离稿发挥之后，怎样接回下一句',
      seoTitle: '离稿发挥或忘词后，怎样接回下一句 · Oralo',
      excerpt: '离稿不一定是失误。先分清是有意补充还是位置丢失，再用入口句从下一件要说的事继续，而不是从头再念一遍。',
      opening: '现场汇报里，离开讲稿不一定是失误。',
      closing: '正式使用前，仍要在实际 App 里做一次短的排练。',
      fictional: '虚构的内部分享教学示例',
      limit: '它不保证能跳到任意较远的段落。',
      otherTitle: 'How to find your next line after you go off script',
      links: [
        'https://oralo.fun/zh/tools/speech-length/',
        'https://oralo.fun/zh/blog/five-minute-work-update/',
        'https://oralo.fun/zh/tools/speech-preview/',
        'https://oralo.fun/zh/voice-following/',
        'https://oralo.fun/zh/tools/microphone-test/',
        'https://apps.apple.com/app/oralo-ai-teleprompter/id6835449605'
      ]
    },
    en: {
      title: 'How to find your next line after you go off script',
      seoTitle: 'How to Get Back on Script After You Go Off Track · Oralo',
      excerpt: 'Going off script is often useful. The skill is returning to the next point without restarting from the beginning.',
      opening: 'Leaving your script mid-update is often the useful part.',
      closing: 'Rehearse once in the app you will actually use.',
      fictional: 'fictional teaching example',
      limit: 'A jump to a distant paragraph is not guaranteed.',
      otherTitle: '离稿发挥之后，怎样接回下一句',
      links: [
        'https://oralo.fun/en/tools/speech-length/',
        'https://oralo.fun/en/blog/five-minute-work-update/',
        'https://oralo.fun/en/tools/speech-preview/',
        'https://oralo.fun/en/voice-following/',
        'https://oralo.fun/en/tools/microphone-test/',
        'https://apps.apple.com/app/oralo-ai-teleprompter/id6835449605'
      ]
    }
  };
  for (const file of ['src/content/blog/get-back-on-script.zh.md', 'src/content/blog/get-back-on-script.en.md']) {
    const source = read(file);
    assert.match(source, /^status: published$/m);
    assert.match(source, /^reviewStatus: approved$/m);
    assert.match(source, new RegExp(`^datePublished: ${secondPublishedPattern}$`, 'm'));
    assert.match(source, /^dateModified: null$/m);
    assert.match(source, /^author: null$/m);
    assert.match(source, /^draftedAt: 2026-11-24$/m);
    assert.doesNotMatch(source, /^author: (?!null$)/m);
    assert.doesNotMatch(source, /内部交付说明|内部编辑说明|Toastmasters|pending-editorial-review|已测试成功/);
  }
  for (const lang of ['zh', 'en']) {
    const copy = articles[lang];
    const route = `/${lang}/blog/get-back-on-script/`;
    const html = read(`public${route}index.html`);
    const visible = html.replace(/<script\b[^>]*>[\s\S]*?<\/script>/g, '');
    const article = visible.match(/<article class="blog-article">([\s\S]*?)<\/article>/)[1];
    assert.equal((visible.match(/<h1\b/g) || []).length, 1);
    assert.match(visible, new RegExp(`<title>${copy.seoTitle}</title>`));
    assert.match(visible, new RegExp(`<h1>${copy.title}</h1>`));
    assert.match(article, new RegExp(copy.excerpt.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')));
    assert.ok(article.includes(copy.opening));
    assert.ok(article.includes(copy.closing));
    assert.ok(article.includes(copy.fictional));
    assert.ok(article.includes(copy.limit));
    assert.doesNotMatch(article, new RegExp(copy.otherTitle));
    assert.doesNotMatch(article, /macOS|Mac 测试|Not verified|guaranteed device/);
    assert.match(article, lang === 'zh' ? /iPhone 与 iPad/ : /iPhone and iPad/);
    for (const link of copy.links) assert.match(article, new RegExp(`href="${link.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}"`));
    assert.doesNotMatch(visible, /内部交付说明|内部编辑说明|Toastmasters|contentId|reviewStatus|datePublished:|dateModified|heroImage|pending-editorial|已测试成功|status: draft|author:|seoTitle:|excerpt:|```|:\s*null\b|\bnull\b/);
    assert.doesNotMatch(html, /<meta name="robots" content="noindex, nofollow">/);
    assert.match(html, /data-content-status="published"/);
    assert.match(html, /data-review-status="approved"/);
    assert.match(html, /data-drafted-at="2026-11-24"/);
    assert.ok(html.includes(timeTag(secondPublishedAt, lang)));
    assert.doesNotMatch(html, /<time datetime="2026-11-24">/);
    assert.match(html, new RegExp(`<link rel="canonical" href="${origin}${route}">`));
    assert.match(html, new RegExp(`hreflang="zh-Hans" href="${origin}/zh/blog/get-back-on-script/"`));
    assert.match(html, new RegExp(`hreflang="en" href="${origin}/en/blog/get-back-on-script/"`));
    assert.match(html, new RegExp(`hreflang="x-default" href="${origin}/en/blog/get-back-on-script/"`));
    assert.match(html, new RegExp(`href="/zh/blog/get-back-on-script/"[^>]*data-language-link="zh"`));
    assert.match(html, new RegExp(`href="/en/blog/get-back-on-script/"[^>]*data-language-link="en"`));
    const graph = JSON.parse(html.match(/<script id="site-structured-data" type="application\/ld\+json">([\s\S]*?)<\/script>/)[1]);
    const posting = graph['@graph'].find(node => node['@type'] === 'BlogPosting');
    assert.equal(posting.headline, copy.title);
    assert.equal(posting.datePublished, secondPublishedAt);
    assert.equal(posting.dateModified, undefined);
    assert.deepEqual(posting.author, publisher);
    assert.equal(posting.url, `${origin}${route}`);
    assert.ok(graph['@graph'].every(node => node['@type'] !== 'Person'));
    const index = read(`public/${lang}/blog/index.html`);
    const cards = [...index.matchAll(/<article class="blog-card">([\s\S]*?)<\/article>/g)].map(match => match[1]);
    assert.equal(cards.length, lang === 'zh' ? 17 : 16);
    assert.match(cards[0], new RegExp(`href="/${lang}/blog/five-minute-work-update/"`));
    assert.match(cards[0], new RegExp(`<time datetime="${publishedPattern}">`));
    assert.match(cards[1], new RegExp(`href="/${lang}/blog/get-back-on-script/"`));
    assert.ok(cards[1].includes(copy.title));
    assert.match(cards[1], new RegExp(copy.excerpt.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')));
    assert.ok(cards[1].includes(timeTag(secondPublishedAt, lang)));
    assert.doesNotMatch(index, new RegExp(copy.otherTitle));
    assert.doesNotMatch(index, /blog-draft-banner|noindex, nofollow|内部交付|:\s*null\b/);
    assert.match(index, new RegExp(`<link rel="canonical" href="${origin}/${lang}/blog/">`));
    assert.match(index, new RegExp(`hreflang="zh-Hans" href="${origin}/zh/blog/"`));
    assert.match(index, new RegExp(`hreflang="en" href="${origin}/en/blog/"`));
    assert.match(index, new RegExp(`hreflang="x-default" href="${origin}/en/blog/"`));
  }
});

test('the approved DingTalk article is Chinese only, published, and keeps both safe images', () => {
  const slug = 'dingtalk-window-casting-teleprompter';
  const route = `/zh/blog/${slug}/`;
  const source = read(`src/content/blog/${slug}.zh.md`);
  const body = source.replace(/^---\n[\s\S]*?\n---\n/, '');
  assert.equal(createHash('sha256').update(body).digest('hex'), 'f41e09cff085e98c8e646fdeae51bcdeba5090ee4a1513734d5f2a31030100e4');
  assert.match(source, /^status: published$/m);
  assert.match(source, /^reviewStatus: approved$/m);
  assert.match(source, new RegExp(`^datePublished: ${thirdPublishedPattern}$`, 'm'));
  assert.match(source, /^dateModified: null$/m);
  assert.match(source, /^draftedAt: null$/m);
  assert.match(source, /^author: null$/m);
  assert.doesNotMatch(source, /^author: (?!null$)/m);
  assert.doesNotMatch(source, /translationUrl|\/en\/blog\/dingtalk|hreflang: en/);
  assert.equal(existsSync(new URL(`../src/content/blog/${slug}.en.md`, import.meta.url)), false);
  assert.equal(existsSync(new URL(`../public/en/blog/${slug}/index.html`, import.meta.url)), false);
  for (const sentence of [
    '如果共享的是整个桌面，或做了屏幕镜像，提词窗可能一起出现在对方画面里。',
    '把背景调透明，只改变自己阅读时的观感，并不会自动把提词从共享画面中藏掉。',
    '这一点不能推广成「所有投屏、录屏或会议软件都会自动排除提词窗」。',
    '换了一种投屏方法，或改用系统镜像、整屏录制时，都要重新看预览，不能只靠上次的经验。',
    '应选「应用窗口」，然后选择要分享的 PPT 或浏览器，再开始投屏。',
    'https://oralo.fun/zh/#macos'
  ]) assert.ok(body.includes(sentence), sentence);
  const images = {
    'dingtalk-window-casting-redacted.jpg': ['29427a331b750b5a01b23bf057d677706dc35d422f517d56ff52dc3e350a5723', '外接大屏只显示汇报演示，Mac 上保留 Oralo 提词窗口。照片中的投屏连接信息已遮盖。', 1280, 1707],
    'dingtalk-window-guide.png': ['fbb94101f89b8d197d2f748b82542ab236d21c93c131cf5c70b484a4fcf24901', 'Oralo 使用指南「视频会议与投屏」中的钉钉投屏示例，应选择「应用窗口」。', 685, 1039]
  };
  const html = read(`public${route}index.html`);
  const visible = html.replace(/<script\b[^>]*>[\s\S]*?<\/script>/g, '');
  assert.equal((visible.match(/<h1\b/g) || []).length, 1);
  assert.match(visible, /<title>钉钉投屏时，怎样让观众看汇报、自己看提词 · Oralo<\/title>/);
  assert.match(visible, /<h1>钉钉投屏时，怎样让观众看汇报、自己看提词<\/h1>/);
  assert.match(html, /data-content-status="published"/);
  assert.match(html, /data-review-status="approved"/);
  assert.doesNotMatch(html, /<meta name="robots" content="noindex, nofollow">|blog-draft-banner|编辑预览，尚未发布/);
  assert.match(html, new RegExp(`<link rel="canonical" href="${origin}${route}">`));
  assert.deepEqual([...html.matchAll(/<link rel="alternate" hreflang="([^"]+)" href="([^"]+)">/g)].map(match => [match[1], match[2]]), [
    ['zh-Hans', `${origin}${route}`],
    ['x-default', `${origin}${route}`]
  ]);
  assert.doesNotMatch(html, /hreflang="en"|og:locale:alternate|\/en\/blog\/dingtalk-window-casting-teleprompter/);
  assert.match(html, /property="og:locale" content="zh_CN"/);
  assert.match(html, /href="\/en\/blog\/" lang="en" data-language-fallback="blog-index" title="这篇只有中文" aria-label="这篇只有中文，前往英文指南列表" data-language-link="en"/);
  assert.ok(html.includes(timeTag(thirdPublishedAt, 'zh')));
  assert.doesNotMatch(html, /<time datetime="2026-11-24">/);
  for (const [name, [checksum, alt, width, height]] of Object.entries(images)) {
    const file = `public${route}${name}`;
    const bytes = readFileSync(new URL(`../${file}`, import.meta.url));
    assert.equal(createHash('sha256').update(bytes).digest('hex'), checksum, name);
    assert.match(html, new RegExp(`<img src="${route}${name}" alt="${alt.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}" width="${width}" height="${height}" loading="lazy" decoding="async">`));
  }
  assert.match(html, /class="blog-figure"/);
  const graph = JSON.parse(html.match(/<script id="site-structured-data" type="application\/ld\+json">([\s\S]*?)<\/script>/)[1]);
  const posting = graph['@graph'].find(node => node['@type'] === 'BlogPosting');
  assert.equal(posting.headline, '钉钉投屏时，怎样让观众看汇报、自己看提词');
  assert.equal(posting.datePublished, thirdPublishedAt);
  assert.equal(posting.inLanguage, 'zh-Hans');
  assert.deepEqual(posting.author, publisher);
  assert.equal(posting.url, `${origin}${route}`);
  const zhIndex = read('public/zh/blog/index.html');
  const enIndex = read('public/en/blog/index.html');
  const zhCards = [...zhIndex.matchAll(/<article class="blog-card">([\s\S]*?)<\/article>/g)].map(match => match[1]);
  assert.equal(zhCards.length, 17);
  assert.match(zhCards[2], new RegExp(`href="${route}"`));
  assert.match(zhCards[2], /钉钉投屏时，怎样让观众看汇报、自己看提词/);
  assert.match(zhCards[2], new RegExp(`<time datetime="${thirdPublishedPattern}">`));
  assert.doesNotMatch(enIndex, /dingtalk-window-casting-teleprompter|钉钉投屏时/);
  assert.match(read('public/sitemap.xml'), new RegExp(`<loc>${origin}${route}</loc><lastmod>${thirdPublishedPattern}</lastmod>`));
  assert.doesNotMatch(read('public/sitemap.xml'), /\/en\/blog\/dingtalk-window-casting-teleprompter/);
  assert.match(read('src/content/product.json'), /https:\/\/github\.com\/CH563\/oralo\/releases\/tag\/macos-v0\.1\.0-beta\.12/);
  assert.match(read('public/zh/index.html'), /https:\/\/github\.com\/CH563\/oralo\/releases\/tag\/macos-v0\.1\.0-beta\.12/);
  assert.match(read('public/en/index.html'), /https:\/\/github\.com\/CH563\/oralo\/releases\/tag\/macos-v0\.1\.0-beta\.12/);
});

test('the approved slides-to-script article is published in both languages with the checked photos', () => {
  const slug = 'from-slides-to-script';
  const images = {
    'from-slides-to-script-demo-audience-display-and-mac-prompter.jpg': '41ff8d52295a34a2d8476fb22766cbe0b228b958be962a180dbe65342f79a303',
    'from-slides-to-script-demo-chart-slide-and-prompter.jpg': '481423dc6e4bd995b2fd704603e600ad1bdc8185416ae128125edc8c5d59bf74'
  };
  const copy = {
    zh: {
      hash: 'ee9c6e56de1ae508bb86d72b33d53aac079dace77577bc762486cea7494822d8',
      title: '把幻灯片改成能开口讲的稿',
      seoTitle: '把幻灯片改成演讲稿：不要照着PPT念 · Oralo',
      limits: [
        '不能当作语音跟随、自动同步幻灯片，或真实人声识别已经实测通过的证据',
        '暂未在中国大陆 App Store 提供，原因是尚未完成备案。',
        '不保证能跳到任意较远的段落',
        '图中文案属于演示内容，不代表真实业务结果',
        '图中“+18%”“12 天”等为示例数据，不是真实业绩',
        '那篇文章以当时的预览条件为准，不代表所有会议软件或正式 Mac 版已经同样验收',
        '“两个流程”和“周三”只属于这个虚构示例',
        '这是文献里的设计提醒，不是我们做过的实验'
      ],
      links: [
        'https://oralo.fun/zh/blog/five-minute-work-update/',
        'https://oralo.fun/zh/blog/get-back-on-script/',
        'https://oralo.fun/zh/blog/dingtalk-window-casting-teleprompter/',
        'https://oralo.fun/zh/tools/speech-length/',
        'https://oralo.fun/zh/tools/speech-preview/',
        'https://oralo.fun/zh/voice-following/',
        'https://oralo.fun/zh/#macos',
        'https://apps.apple.com/app/oralo-ai-teleprompter/id6835449605',
        'https://apps.apple.com/app/oralo-ai-teleprompter/id6835449605?platform=mac'
      ],
      alts: [
        '用户提供的示例演示实拍：后方显示器播放《季度业务进展汇报》幻灯片，前方 Mac 屏幕上方有粉色悬浮提词窗，键盘右侧有一只手。',
        '同一组示例演示中的图表页：显示器和 Mac 上都显示“+18%”和“12天”等示例数据，Mac 上仍有给讲者看的悬浮提词。'
      ]
    },
    en: {
      hash: 'e87531707e4eee9a6f3c97577e7257ae13ea9c5dbf0e8e4e871f66c472547b61',
      title: 'How to turn your slides into a script you can actually say',
      seoTitle: 'From Slides to a Speakable Script · Oralo',
      limits: [
        'it is not evidence that voice following, automatic slide sync, or live speech recognition has been tested successfully',
        'It is not currently available on the App Store in mainland China.',
        'A jump to a distant paragraph is not guaranteed',
        'The wording and figures on the slides are demonstration content, not a real team’s results',
        'The on-screen wording is demonstration content, not a real business result',
        'Figures such as “+18%” and “12 days” are sample data, not actual performance',
        '“Two workflows” and “Wednesday” belong to this made-up example',
        'That is a design warning from the literature, not a test we ran'
      ],
      links: [
        'https://oralo.fun/en/blog/five-minute-work-update/',
        'https://oralo.fun/en/blog/get-back-on-script/',
        'https://oralo.fun/en/tools/speech-length/',
        'https://oralo.fun/en/tools/speech-preview/',
        'https://oralo.fun/en/voice-following/',
        'https://oralo.fun/en/#macos',
        'https://apps.apple.com/app/oralo-ai-teleprompter/id6835449605',
        'https://apps.apple.com/app/oralo-ai-teleprompter/id6835449605?platform=mac'
      ],
      alts: [
        'User-provided example demonstration: a large display shows a quarterly update slide, while a Mac in the foreground has a pink floating teleprompter window and a hand near the keyboard.',
        'The same example demonstration on a chart slide: both the display and the Mac show sample figures such as +18% and 12 days, with the speaker’s floating prompt still visible on the Mac.'
      ]
    }
  };
  for (const lang of ['zh', 'en']) {
    const source = read(`src/content/blog/${slug}.${lang}.md`);
    const body = source.replace(/^---\n[\s\S]*?\n---\n/, '');
    assert.equal(createHash('sha256').update(body).digest('hex'), copy[lang].hash);
    assert.match(source, /^status: published$/m);
    assert.match(source, /^reviewStatus: approved$/m);
    assert.match(source, /^draftedAt: 2026-11-25$/m);
    assert.match(source, new RegExp(`^datePublished: ${slidesPublishedPattern}$`, 'm'));
    assert.notEqual(slidesPublishedAt, '2026-11-25');
    assert.match(source, /^dateModified: null$/m);
    assert.match(source, /^author: null$/m);
    assert.doesNotMatch(source, /^author: (?!null$)/m);
    assert.doesNotMatch(source, /<!--|zh-article-|en-article-|内部交付说明|内部编辑说明|editorial-notes|candidates-unchecked|ready-for-publication|status: draft/);
    const route = `/${lang}/blog/${slug}/`;
    const html = read(`public${route}index.html`);
    const visible = html.replace(/<script\b[^>]*>[\s\S]*?<\/script>/g, '');
    const article = visible.match(/<article class="blog-article">([\s\S]*?)<\/article>/)[1];
    assert.equal((visible.match(/<h1\b/g) || []).length, 1);
    assert.match(visible, new RegExp(`<title>${copy[lang].seoTitle.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}</title>`));
    assert.match(visible, new RegExp(`<h1>${copy[lang].title.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}</h1>`));
    assert.equal((article.match(/<h2\b/g) || []).length, 7);
    assert.equal((article.match(/<figure class="blog-figure">/g) || []).length, 2);
    assert.doesNotMatch(article, /<video\b|\.mp4|candidates-unchecked|自动提取|一键生成讲稿|自动翻页同步|\*用户提供|\*The same|\*A user|\*PLOS/);
    for (const sentence of copy[lang].limits) assert.ok(article.includes(sentence), sentence);
    for (const link of copy[lang].links) assert.match(article, new RegExp(`href="${link.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}"`));
    if (lang === 'en') assert.doesNotMatch(html, /dingtalk-window-casting-teleprompter/);
    assert.doesNotMatch(visible, /内部交付说明|内部编辑说明|editorial-notes|candidates-unchecked|contentId|reviewStatus|ready-for-publication|datePublished:|heroImage|status: draft|author:|seoTitle:|```|:\s*null\b|\bnull\b|zh-article-|en-article-|已测试成功/);
    assert.doesNotMatch(html, /<meta name="robots" content="noindex, nofollow">|blog-draft-banner|编辑预览，尚未发布|Editorial preview\. Not published/);
    assert.match(html, /data-content-status="published"/);
    assert.match(html, /data-review-status="approved"/);
    assert.match(html, /data-drafted-at="2026-11-25"/);
    assert.ok(html.includes(timeTag(slidesPublishedAt, lang)));
    assert.doesNotMatch(html, /<time datetime="2026-11-25">/);
    assert.match(html, new RegExp(`<link rel="canonical" href="${origin}${route}">`));
    assert.match(html, new RegExp(`hreflang="zh-Hans" href="${origin}/zh/blog/${slug}/"`));
    assert.match(html, new RegExp(`hreflang="en" href="${origin}/en/blog/${slug}/"`));
    assert.match(html, new RegExp(`hreflang="x-default" href="${origin}/en/blog/${slug}/"`));
    assert.match(html, new RegExp(`href="/zh/blog/${slug}/"[^>]*data-language-link="zh"`));
    assert.match(html, new RegExp(`href="/en/blog/${slug}/"[^>]*data-language-link="en"`));
    const names = Object.keys(images);
    for (const [index, name] of names.entries()) {
      const bytes = readFileSync(new URL(`../public${route}${name}`, import.meta.url));
      assert.equal(createHash('sha256').update(bytes).digest('hex'), images[name], `${lang} ${name}`);
      const alt = copy[lang].alts[index].replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      assert.match(html, new RegExp(`<img src="${route}${name}" alt="${alt}" width="1080" height="1920" loading="lazy" decoding="async">`));
    }
    const graph = JSON.parse(html.match(/<script id="site-structured-data" type="application\/ld\+json">([\s\S]*?)<\/script>/)[1]);
    const posting = graph['@graph'].find(node => node['@type'] === 'BlogPosting');
    assert.equal(posting.headline, copy[lang].title);
    assert.equal(posting.datePublished, slidesPublishedAt);
    assert.equal(posting.dateModified, undefined);
    assert.deepEqual(posting.author, publisher);
    assert.equal(posting.url, `${origin}${route}`);
    assert.ok(graph['@graph'].every(node => node['@type'] !== 'Person'));
    const index = read(`public/${lang}/blog/index.html`);
    const cards = [...index.matchAll(/<article class="blog-card">([\s\S]*?)<\/article>/g)].map(match => match[1]);
    const card = cards.find(item => item.includes(`href="${route}"`));
    assert.ok(card, route);
    assert.match(card, new RegExp(copy[lang].title.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')));
    assert.ok(card.includes(timeTag(slidesPublishedAt, lang)));
    assert.doesNotMatch(card, /blog-draft-banner|编辑预览|Editorial preview/);
    assert.match(read('public/sitemap.xml'), new RegExp(`<loc>${origin}${route}</loc><lastmod>${slidesPublishedPattern}</lastmod>`));
    assert.doesNotMatch(read('public/sitemap.xml'), /from-slides-to-script\/[^<]|status: draft|noindex/);
  }
});

test('the approved on-camera article is published in both languages without photos, drafts, or internal notes', () => {
  const slug = 'on-camera-update';
  const copy = {
    zh: {
      hash: '8cd2ff7adc3c4c5c05df22f5baa183ab956eee8b57c82c2765ec009222cd3598',
      title: '对着镜头讲，怎样备稿和看向镜头',
      seoTitle: '对着镜头口播或视频汇报：备稿、取景与看向镜头 · Oralo',
      limits: [
        '下面是虚构的教学示例，不代表真实团队、项目或通知',
        '“两个流程”和“周三”只属于这个示例',
        '这是该组织给线上比赛的准备说明，不是对所有会议软件的实测',
        '这是作者的准备方法，不是我们验证过的实验',
        '这些是准备提醒，不是我们做过的评测',
        '该页点击开始后才请求摄像头权限，不请求麦克风权限，也不在本页录制或保存画面',
        '活动条不是音质评分',
        '估算结果不是你实际开口的时间',
        '不要把保密内容粘贴进网页工具',
        '不保证能跳到任意较远的段落',
        '系统相机拍照预览已在 iPhone 15 Pro／iOS 18.1 验证',
        '本次没有另行录屏或真机验收，不把上述记录写成“已在所有口播场景测试成功”',
        '本稿没有实际操作演示',
        '这是作者的表达建议，不是已证实的完播率数据'
      ],
      links: [
        'https://oralo.fun/zh/blog/five-minute-work-update/',
        'https://oralo.fun/zh/blog/from-slides-to-script/',
        'https://oralo.fun/zh/blog/dingtalk-window-casting-teleprompter/',
        'https://oralo.fun/zh/tools/camera-test/',
        'https://oralo.fun/zh/tools/microphone-test/',
        'https://oralo.fun/zh/tools/speech-length/',
        'https://oralo.fun/zh/tools/speech-preview/',
        'https://oralo.fun/zh/blog/get-back-on-script/',
        'https://oralo.fun/zh/voice-following/',
        'https://oralo.fun/zh/floating-prompt/',
        'https://apps.apple.com/app/oralo-ai-teleprompter/id6835449605'
      ]
    },
    en: {
      hash: 'ae6c5126c9bb7bb3810606f8f797171343492a704639dda4e76b1f35a024552e',
      title: 'How to prepare a script you can deliver to the camera',
      seoTitle: 'On-Camera Updates: Script, Framing, and Eyeline · Oralo',
      limits: [
        'The following is a fictional teaching example.',
        '“Two workflows” and “Wednesday” belong only to this example.',
        'That is contest preparation guidance, not a test of every meeting app',
        'That is her preparation method, not an experiment we have run.',
        'These are preparation reminders, not tests we performed.',
        'It does not request the microphone, and it does not record or save the picture.',
        'The meter is not a quality score',
        'The estimate is not your actual speaking time.',
        'Do not paste confidential material into a website tool.',
        'A jump to a distant paragraph is not guaranteed.',
        'a system Camera photo preview has been checked on iPhone 15 Pro with iOS 18.1',
        'This article does not add a new device test, and it does not treat those records as proof that every talking-head setup works.',
        'This article does not include a hands-on demonstration.',
        'That is delivery advice, not a measured completion-rate result.'
      ],
      links: [
        'https://oralo.fun/en/blog/five-minute-work-update/',
        'https://oralo.fun/en/blog/from-slides-to-script/',
        'https://oralo.fun/en/tools/camera-test/',
        'https://oralo.fun/en/tools/microphone-test/',
        'https://oralo.fun/en/tools/speech-length/',
        'https://oralo.fun/en/tools/speech-preview/',
        'https://oralo.fun/en/blog/get-back-on-script/',
        'https://oralo.fun/en/voice-following/',
        'https://oralo.fun/en/floating-prompt/',
        'https://apps.apple.com/app/oralo-ai-teleprompter/id6835449605'
      ]
    }
  };
  for (const lang of ['zh', 'en']) {
    const source = read(`src/content/blog/${slug}.${lang}.md`);
    const body = source.replace(/^---\n[\s\S]*?\n---\n/, '');
    assert.equal(createHash('sha256').update(body).digest('hex'), copy[lang].hash);
    assert.match(source, /^status: published$/m);
    assert.match(source, /^reviewStatus: approved$/m);
    assert.match(source, /^draftedAt: 2026-11-26$/m);
    assert.match(source, new RegExp(`^datePublished: ${cameraPublishedPattern}$`, 'm'));
    assert.notEqual(cameraPublishedAt, '2026-11-26');
    assert.match(source, /^dateModified: null$/m);
    assert.match(source, /^author: null$/m);
    assert.match(source, /^heroImage: null$/m);
    assert.doesNotMatch(source, /^author: (?!null$)/m);
    assert.doesNotMatch(source, /<!--|zh-article-|en-article-|内部交付说明|内部编辑说明|editorial-notes|pending-editorial|status: draft/);
    const route = `/${lang}/blog/${slug}/`;
    const html = read(`public${route}index.html`);
    const visible = html.replace(/<script\b[^>]*>[\s\S]*?<\/script>/g, '');
    const article = visible.match(/<article class="blog-article">([\s\S]*?)<\/article>/)[1];
    assert.equal((visible.match(/<h1\b/g) || []).length, 1);
    assert.match(visible, new RegExp(`<title>${copy[lang].seoTitle.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}</title>`));
    assert.match(visible, new RegExp(`<h1>${copy[lang].title.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}</h1>`));
    assert.equal((article.match(/<h2\b/g) || []).length, 6);
    assert.equal((article.match(/<figure\b/g) || []).length, 0);
    assert.equal((article.match(/<img\b/g) || []).length, 1);
    assert.match(article, /src="\/assets\/liwen-chen.jpg"/);
    assert.doesNotMatch(article, /<video\b|\.mp4|blog-figure/);
    for (const sentence of copy[lang].limits) assert.ok(article.includes(sentence), sentence);
    for (const link of copy[lang].links) assert.match(article, new RegExp(`href="${link.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}"`));
    if (lang === 'en') assert.doesNotMatch(html, /dingtalk-window-casting-teleprompter/);
    if (lang === 'zh') assert.doesNotMatch(html, /\/en\/blog\/dingtalk-window-casting-teleprompter/);
    assert.doesNotMatch(visible, /内部交付说明|内部编辑说明|editorial-notes|contentId|reviewStatus|pending-editorial|datePublished:|heroImage|status: draft|author:|seoTitle:|```|:\s*null\b|\bnull\b|zh-article-|en-article-|已测试成功|限免|正式 Mac|Mac App Store|通用购买/);
    assert.doesNotMatch(html, /<meta name="robots" content="noindex, nofollow">|blog-draft-banner|编辑预览，尚未发布|Editorial preview\. Not published/);
    assert.match(html, /data-content-status="published"/);
    assert.match(html, /data-review-status="approved"/);
    assert.match(html, /data-drafted-at="2026-11-26"/);
    assert.ok(html.includes(timeTag(cameraPublishedAt, lang)));
    assert.doesNotMatch(html, /<time datetime="2026-11-26">|\+08:00<|CST|UTC|时区/);
    assert.match(html, new RegExp(`<link rel="canonical" href="${origin}${route}">`));
    assert.match(html, new RegExp(`hreflang="zh-Hans" href="${origin}/zh/blog/${slug}/"`));
    assert.match(html, new RegExp(`hreflang="en" href="${origin}/en/blog/${slug}/"`));
    assert.match(html, new RegExp(`hreflang="x-default" href="${origin}/en/blog/${slug}/"`));
    assert.match(html, new RegExp(`href="/zh/blog/${slug}/"[^>]*data-language-link="zh"`));
    assert.match(html, new RegExp(`href="/en/blog/${slug}/"[^>]*data-language-link="en"`));
    const graph = JSON.parse(html.match(/<script id="site-structured-data" type="application\/ld\+json">([\s\S]*?)<\/script>/)[1]);
    const posting = graph['@graph'].find(node => node['@type'] === 'BlogPosting');
    assert.equal(posting.headline, copy[lang].title);
    assert.equal(posting.datePublished, cameraPublishedAt);
    assert.equal(posting.dateModified, undefined);
    assert.deepEqual(posting.author, publisher);
    assert.equal(posting.url, `${origin}${route}`);
    assert.equal(posting.image, undefined);
    assert.ok(graph['@graph'].every(node => node['@type'] !== 'Person'));
    const index = read(`public/${lang}/blog/index.html`);
    const cards = [...index.matchAll(/<article class="blog-card">([\s\S]*?)<\/article>/g)].map(match => match[1]);
    const card = cards.find(item => item.includes(`href="${route}"`));
    assert.ok(card, route);
    assert.match(card, new RegExp(copy[lang].title.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')));
    assert.ok(card.includes(timeTag(cameraPublishedAt, lang)));
    assert.doesNotMatch(card, /blog-draft-banner|编辑预览|Editorial preview/);
    assert.match(read('public/sitemap.xml'), new RegExp(`<loc>${origin}${route}</loc><lastmod>${cameraPublishedPattern}</lastmod>`));
    assert.doesNotMatch(read('public/sitemap.xml'), /on-camera-update\/[^<]|status: draft|noindex/);
  }
});

test('the approved one-minute standup article is published in both languages without photos, drafts, or internal notes', () => {
  const slug = 'one-minute-standup';
  const copy = {
    zh: {
      hash: 'af9b132b8dc899894bcb83816f454572eedbaa092da0d1d29f7916a7478e4a88',
      title: '一分钟站会，怎样把进展和阻塞讲清楚',
      seoTitle: '一分钟站会怎么说：把进展、下一步和阻塞讲清楚 · Oralo',
      limits: [
        '站会通常整场只有大约 15 分钟。',
        '并不规定必须用哪三个问题。',
        '这是该指南中的实践说明，不是所有团队的强制规则，也不等于 2020 版 Scrum Guide 的规定。',
        '下面是虚构的教学示例，不代表真实团队、项目或权限流程',
        '「支付确认页」「退款权限」只属于这个示例',
        '估算结果不是你开口后的真实时长。',
        '不要默认加上该工具示例里为幻灯片预留的 30 秒。',
        '只是可调整的算例，不是标准语速',
        '合成声音读完用了多久，不等于你会讲多久。',
        '不要把保密内容粘贴进网页工具。',
        '而不是规定每个人必须说满一分钟。本稿的「一分钟」是个人备稿时的起点',
        '那篇文章以当时的预览条件为准。',
        'Oralo 已支持 iPhone 与 iPad。',
        '不保证能跳到任意较远的段落',
        '系统相机拍照预览已在 iPhone 15 Pro／iOS 18.1 验证',
        '不把上述记录写成「已在所有会议软件中测试成功」',
        '这是普通下载链接，不会把文章或工具里的稿件传给 App。',
        '简短说「目前没有卡住的事」即可。'
      ],
      links: [
        'https://oralo.fun/zh/blog/five-minute-work-update/',
        'https://oralo.fun/zh/blog/from-slides-to-script/',
        'https://oralo.fun/zh/tools/speech-length/',
        'https://oralo.fun/zh/tools/speech-preview/',
        'https://oralo.fun/zh/blog/get-back-on-script/',
        'https://oralo.fun/zh/blog/dingtalk-window-casting-teleprompter/',
        'https://oralo.fun/zh/voice-following/',
        'https://oralo.fun/zh/floating-prompt/',
        'https://oralo.fun/zh/blog/on-camera-update/',
        'https://oralo.fun/zh/tools/camera-test/',
        'https://oralo.fun/zh/tools/microphone-test/',
        'https://apps.apple.com/app/oralo-ai-teleprompter/id6835449605'
      ]
    },
    en: {
      hash: '95e4d1e96724f763a9c9360c419e138a00e60c2cebc89c30a53f70b37d7a58bc',
      title: 'How to give a one-minute standup update without rambling',
      seoTitle: 'How to give a one-minute standup update without rambling · Oralo',
      limits: [
        'A daily standup is usually about 15 minutes for the whole team.',
        'Developers may choose any structure or technique',
        'That is their practice guidance, not a rule for every team, and it is not a requirement in the 2020 Scrum Guide.',
        'The following is a fictional teaching example. It does not describe a real team, project, or access process.',
        '“Payment confirmation page” and “refund access” belong only to this example.',
        'The estimate is not your actual speaking time.',
        'do not add the 30-second slide allowance',
        'adjustable examples, not a standard pace',
        'How long the synthetic voice takes is not how long you will take.',
        'Do not paste confidential material into a website tool.',
        'not a rule that every person must fill a minute. The “one minute” in this article is a starting point for your own preparation.',
        'Oralo is available for iPhone and iPad.',
        'A jump to a distant paragraph is not guaranteed.',
        'System Camera photo preview was checked on iPhone 15 Pro / iOS 18.1.',
        'This article does not include a new screen recording or device test, and it does not treat the published scope as proof that every meeting app works.',
        'This is an ordinary download link.',
        'A brief “nothing is blocking me” is enough.',
        'Hear your script before you speak'
      ],
      links: [
        'https://oralo.fun/en/blog/five-minute-work-update/',
        'https://oralo.fun/en/blog/from-slides-to-script/',
        'https://oralo.fun/en/tools/speech-length/',
        'https://oralo.fun/en/tools/speech-preview/',
        'https://oralo.fun/en/blog/get-back-on-script/',
        'https://oralo.fun/en/voice-following/',
        'https://oralo.fun/en/floating-prompt/',
        'https://oralo.fun/en/blog/on-camera-update/',
        'https://oralo.fun/en/tools/camera-test/',
        'https://oralo.fun/en/tools/microphone-test/',
        'https://apps.apple.com/app/oralo-ai-teleprompter/id6835449605'
      ]
    }
  };
  for (const lang of ['zh', 'en']) {
    const source = read(`src/content/blog/${slug}.${lang}.md`);
    const body = source.replace(/^---\n[\s\S]*?\n---\n/, '');
    assert.equal(createHash('sha256').update(body).digest('hex'), copy[lang].hash);
    assert.match(source, /^status: published$/m);
    assert.match(source, /^reviewStatus: approved$/m);
    assert.match(source, /^draftedAt: 2026-11-27$/m);
    assert.match(source, new RegExp(`^datePublished: ${standupPublishedPattern}$`, 'm'));
    assert.notEqual(standupPublishedAt, '2026-11-27');
    assert.match(source, /^dateModified: null$/m);
    assert.match(source, /^author: null$/m);
    assert.match(source, /^heroImage: null$/m);
    assert.doesNotMatch(source, /^author: (?!null$)/m);
    assert.doesNotMatch(source, /<!--|zh-article-|en-article-|内部交付说明|内部编辑说明|editorial-notes|pending-editorial|status: draft|!\[/);
    const route = `/${lang}/blog/${slug}/`;
    const html = read(`public${route}index.html`);
    const visible = html.replace(/<script\b[^>]*>[\s\S]*?<\/script>/g, '');
    const article = visible.match(/<article class="blog-article">([\s\S]*?)<\/article>/)[1];
    assert.equal((visible.match(/<h1\b/g) || []).length, 1);
    assert.match(visible, new RegExp(`<title>${copy[lang].seoTitle.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}</title>`));
    assert.match(visible, new RegExp(`<h1>${copy[lang].title.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}</h1>`));
    assert.equal((article.match(/<h2\b/g) || []).length, 6);
    assert.equal((article.match(/<figure\b/g) || []).length, 0);
    assert.equal((article.match(/<img\b/g) || []).length, 1);
    assert.match(article, /src="\/assets\/liwen-chen.jpg"/);
    assert.doesNotMatch(article, /<video\b|\.mp4|blog-figure|Mac|限免|价格|测试预览版|通用购买|正式上架|macos-v0/);
    for (const sentence of copy[lang].limits) assert.ok(article.includes(sentence), sentence);
    for (const link of copy[lang].links) assert.match(article, new RegExp(`href="${link.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}"`));
    if (lang === 'en') assert.doesNotMatch(html, /dingtalk-window-casting-teleprompter|钉钉/);
    if (lang === 'zh') {
      assert.match(article, /href="https:\/\/oralo\.fun\/zh\/blog\/dingtalk-window-casting-teleprompter\/"/);
      assert.doesNotMatch(html, /\/en\/blog\/dingtalk-window-casting-teleprompter/);
    }
    assert.doesNotMatch(visible, /内部交付说明|内部编辑说明|editorial-notes|contentId|reviewStatus|pending-editorial|datePublished:|heroImage|status: draft|author:|seoTitle:|```|:\s*null\b|\bnull\b|zh-article-|en-article-|已测试成功|Search Console|free_credit/);
    assert.doesNotMatch(html, /<meta name="robots" content="noindex, nofollow">|blog-draft-banner|编辑预览，尚未发布|Editorial preview\. Not published/);
    assert.match(html, /data-content-status="published"/);
    assert.match(html, /data-review-status="approved"/);
    assert.match(html, /data-drafted-at="2026-11-27"/);
    assert.ok(html.includes(timeTag(standupPublishedAt, lang)));
    assert.doesNotMatch(html, /<time datetime="2026-11-27">|\+08:00<|CST|UTC|时区/);
    assert.match(html, new RegExp(`<link rel="canonical" href="${origin}${route}">`));
    assert.match(html, new RegExp(`hreflang="zh-Hans" href="${origin}/zh/blog/${slug}/"`));
    assert.match(html, new RegExp(`hreflang="en" href="${origin}/en/blog/${slug}/"`));
    assert.match(html, new RegExp(`hreflang="x-default" href="${origin}/en/blog/${slug}/"`));
    assert.match(html, new RegExp(`href="/zh/blog/${slug}/"[^>]*data-language-link="zh"`));
    assert.match(html, new RegExp(`href="/en/blog/${slug}/"[^>]*data-language-link="en"`));
    const graph = JSON.parse(html.match(/<script id="site-structured-data" type="application\/ld\+json">([\s\S]*?)<\/script>/)[1]);
    const posting = graph['@graph'].find(node => node['@type'] === 'BlogPosting');
    assert.equal(posting.headline, copy[lang].title);
    assert.equal(posting.datePublished, standupPublishedAt);
    assert.equal(posting.dateModified, undefined);
    assert.deepEqual(posting.author, publisher);
    assert.equal(posting.url, `${origin}${route}`);
    assert.equal(posting.image, undefined);
    assert.ok(graph['@graph'].every(node => node['@type'] !== 'Person'));
    const index = read(`public/${lang}/blog/index.html`);
    const cards = [...index.matchAll(/<article class="blog-card">([\s\S]*?)<\/article>/g)].map(match => match[1]);
    assert.equal(cards.length, lang === 'zh' ? 17 : 16);
    const card = cards.find(item => item.includes(`href="${route}"`));
    assert.ok(card, lang);
    assert.match(card, new RegExp(copy[lang].title.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')));
    assert.ok(card.includes(timeTag(standupPublishedAt, lang)));
    assert.doesNotMatch(card, /blog-draft-banner|编辑预览|Editorial preview/);
    assert.match(read('public/sitemap.xml'), new RegExp(`<loc>${origin}${route}</loc><lastmod>${standupPublishedPattern}</lastmod>`));
    assert.doesNotMatch(read('public/sitemap.xml'), /one-minute-standup\/[^<]|status: draft|noindex/);
  }
  assert.ok(read('public/sitemap.xml').includes(`<loc>${origin}/zh/blog/</loc><lastmod>${read('src/content/blog/pronunciation-notes-for-your-script.zh.md').match(/^datePublished: (.+)$/m)[1]}</lastmod>`));
  assert.ok(read('public/sitemap.xml').includes(`<loc>${origin}/en/blog/</loc><lastmod>${read('src/content/blog/pronunciation-notes-for-your-script.en.md').match(/^datePublished: (.+)$/m)[1]}</lastmod>`));
  assert.doesNotMatch(read('public/en/blog/one-minute-standup/index.html'), /dingtalk/);
  assert.equal(existsSync(new URL('../public/en/blog/dingtalk-window-casting-teleprompter/index.html', import.meta.url)), false);
});

test('the short-presentation article is published with its Shanghai time and the site publisher', () => {
  const slug = 'start-a-short-presentation';
  const store = 'https://apps.apple.com/app/oralo-ai-teleprompter/id6835449605';
  const copy = {
    zh: {
      hash: '0d42ab7e464a3e26dd88b5ef502bbf008607db8dde9012ece70d9f406762466b',
      title: '短分享怎样开场，让人马上听出这次要解决什么',
      seoTitle: '短分享怎样开场：先说出判断和请求 · Oralo',
      excerpt: '开场不是一段更热闹的开场白。先让人听见这次要解决什么、你的判断是什么、需要大家做什么，再展开理由和方案。',
      limits: [
        '开场要准备的，不是一段更热闹的开场白，而是能在大约二三十秒里说完的几句话',
        '婚礼致辞、毕业发言、典礼司仪这类场合，开场的任务不同，本稿不覆盖。',
        '下面是虚构的教学示例，不代表真实团队、客户或上线安排',
        '「开通步骤」和「邀请同事」只属于这个示例',
        '估算结果不是你开口后的真实时长。',
        '如果只估开场，不要默认加上该工具示例里为整场换页预留的 30 秒。',
        '只是可调整的算例，不是标准语速',
        '若按上述中文算例、额外预留为 0，三十秒的字数预算是 100 个汉字。',
        '合成声音读完用了多久，不等于你会讲多久。',
        '不要把保密内容粘贴进网页工具。',
        '那篇文章以当时的预览条件为准。',
        'Oralo 已在 App Store 可用地区提供 iPhone、iPad 与 Mac 版。暂未在中国大陆 App Store 提供，原因是尚未完成备案。',
        '不保证能跳到任意较远的段落',
        '系统相机拍照预览已在 iPhone 15 Pro／iOS 18.1 验证',
        '本稿没有新的录屏或真机测试，不把已公布范围写成所有会议软件都可用。',
        '这是普通的下载链接，不会把文章或网页工具里的讲稿传到 App。',
        '同一 Apple 账户下的一次获取可用于这三种设备（以商店「通用购买」说明为准）'
      ],
      links: [
        'https://oralo.fun/zh/blog/five-minute-work-update/',
        'https://oralo.fun/zh/blog/from-slides-to-script/',
        'https://oralo.fun/zh/blog/one-minute-standup/',
        'https://oralo.fun/zh/blog/get-back-on-script/',
        'https://oralo.fun/zh/tools/speech-length/',
        'https://oralo.fun/zh/tools/speech-preview/',
        'https://oralo.fun/zh/blog/dingtalk-window-casting-teleprompter/',
        'https://oralo.fun/zh/voice-following/',
        'https://oralo.fun/zh/floating-prompt/',
        'https://oralo.fun/zh/blog/on-camera-update/',
        'https://oralo.fun/zh/tools/camera-test/',
        'https://oralo.fun/zh/tools/microphone-test/',
        store
      ]
    },
    en: {
      hash: '7431cbae88ef85d504f54e27b7bec9dd38d8e175b88b31e34a9ab265eda31553',
      title: 'How to start a short presentation without a long warm-up',
      seoTitle: 'How to start a short presentation so the room gets the point · Oralo',
      excerpt: 'An opening is not a warmer introduction. Let people hear what this talk is for, what you have concluded, and what you need, before you expand on the reasoning.',
      limits: [
        'The opening is not a warmer introduction.',
        'Wedding speeches, graduation remarks, and ceremonial introductions have a different job. This article does not cover them.',
        'The following is a fictional teaching example. It does not describe a real team, customer, or release plan.',
        '“Setup steps” and “invite a teammate” belong only to this example.',
        'The estimate is not your actual speaking time.',
        'do not add the 30-second slide allowance used in that tool’s examples for a full talk.',
        'adjustable examples, not a standard pace',
        'a thirty-second budget is 65 words.',
        'How long the synthetic voice takes is not how long you will take.',
        'Do not paste confidential material into a website tool.',
        'Oralo is on the App Store for iPhone, iPad, and Mac where available. It is not currently available on the App Store in mainland China, because the required filing has not been completed.',
        'A jump to a distant paragraph is not guaranteed.',
        'System Camera photo preview was checked on iPhone 15 Pro / iOS 18.1.',
        'This article does not include a new screen recording or device test, and it does not treat the published scope as proof that every meeting app works.',
        'This is an ordinary download link. It does not send the script from the article or the tools to the app.',
        'on iPhone, iPad, and Mac where the App Store offers universal purchase',
        'Hear your script before you speak'
      ],
      links: [
        'https://oralo.fun/en/blog/five-minute-work-update/',
        'https://oralo.fun/en/blog/from-slides-to-script/',
        'https://oralo.fun/en/blog/one-minute-standup/',
        'https://oralo.fun/en/tools/speech-length/',
        'https://oralo.fun/en/tools/speech-preview/',
        'https://oralo.fun/en/blog/get-back-on-script/',
        'https://oralo.fun/en/voice-following/',
        'https://oralo.fun/en/floating-prompt/',
        'https://oralo.fun/en/blog/on-camera-update/',
        'https://oralo.fun/en/tools/camera-test/',
        'https://oralo.fun/en/tools/microphone-test/',
        store
      ]
    }
  };
  for (const lang of ['zh', 'en']) {
    const source = read(`src/content/blog/${slug}.${lang}.md`);
    const body = source.replace(/^---\n[\s\S]*?\n---\n/, '');
    assert.equal(createHash('sha256').update(body).digest('hex'), copy[lang].hash);
    assert.match(source, /^status: published$/m);
    assert.match(source, /^reviewStatus: approved$/m);
    assert.match(source, /^draftedAt: 2026-11-30$/m);
    assert.match(source, new RegExp(`^datePublished: ${openingPublishedPattern}$`, 'm'));
    assert.match(source, new RegExp(`^dateModified: ${releaseModifiedPattern}$`, 'm'));
    assert.notEqual(openingPublishedAt, '2026-11-30');
    assert.match(source, /^author: null$/m);
    assert.match(source, /^heroImage: null$/m);
    assert.doesNotMatch(source, /^author: (?!null$)/m);
    assert.doesNotMatch(source, /^datePublished: null$/m);
    assert.doesNotMatch(source, /^dateModified: null$/m);
    assert.doesNotMatch(source, /<!--|zh-article-|en-article-|内部交付说明|内部编辑说明|!\[/);
    const route = `/${lang}/blog/${slug}/`;
    const html = read(`public${route}index.html`);
    const visible = html.replace(/<script\b[^>]*>[\s\S]*?<\/script>/g, '');
    const article = visible.match(/<article class="blog-article">([\s\S]*?)<\/article>/)[1];
    assert.equal((visible.match(/<h1\b/g) || []).length, 1);
    assert.match(visible, new RegExp(`<title>${copy[lang].seoTitle.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}</title>`));
    assert.match(visible, new RegExp(`<h1>${copy[lang].title.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}</h1>`));
    assert.match(article, new RegExp(copy[lang].excerpt.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')));
    assert.equal((article.match(/<h2\b/g) || []).length, 6);
    assert.equal((article.match(/<h3\b/g) || []).length, 3);
    assert.equal((article.match(/<figure\b/g) || []).length, 0);
    assert.equal((article.match(/<img\b/g) || []).length, 1);
    assert.match(article, /src="\/assets\/liwen-chen.jpg"/);
    assert.match(article, /LiWen Chen/);
    assert.match(article, /https:\/\/x\.com\/LiWen563/);
    assert.match(article, /https:\/\/github\.com\/CH563"/);
    const expectedLabel = publicationLabel(openingPublishedAt, lang);
    const times = [...article.matchAll(/<time datetime="([^"]+)">([^<]+)<\/time>/g)];
    assert.deepEqual(times.map(match => match[1]), [openingPublishedAt, releaseModifiedAt], lang);
    assert.deepEqual(times.map(match => match[2]), [expectedLabel, publicationLabel(releaseModifiedAt, lang)], lang);
    for (const label of times.map(match => match[2])) assert.doesNotMatch(label, /\+08:00|CST|UTC|GMT|时区/);
    assert.match(article, lang === 'zh' ? /发布于/ : /Published/);
    assert.match(article, lang === 'zh' ? /更新于/ : /Updated/);
    for (const sentence of copy[lang].limits) assert.ok(article.includes(sentence), sentence);
    for (const link of copy[lang].links) assert.match(article, new RegExp(`href="${link.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}"`));
    assert.deepEqual([...article.matchAll(/href="(https:\/\/apps\.apple\.com[^"]*)"/g)].map(match => match[1]), [store]);
    assert.doesNotMatch(article, /\?platform=|\?mt=12|platform=macos|visionOS|Apple Vision|badge-download|macos-v0|mac-store-badge|限免|价格|已测试成功|github\.com\/CH563\/oralo\/releases/);
    if (lang === 'en') assert.doesNotMatch(html, /dingtalk-window-casting-teleprompter|钉钉/);
    if (lang === 'zh') {
      assert.match(article, /href="https:\/\/oralo\.fun\/zh\/blog\/dingtalk-window-casting-teleprompter\/"/);
      assert.doesNotMatch(html, /\/en\/blog\/dingtalk-window-casting-teleprompter/);
    }
    assert.doesNotMatch(article, /内部交付说明|内部编辑说明|editorial-notes|contentId|reviewStatus|pending-editorial|datePublished:|heroImage|status: draft|author:|seoTitle:|```|:\s*null\b|\bnull\b|zh-article-|en-article-|Search Console|free_credit/);
    assert.doesNotMatch(html, /<meta name="robots" content="noindex, nofollow">|blog-draft-banner|编辑预览，尚未发布|Editorial preview\. Not published/);
    assert.match(html, /data-content-status="published"/);
    assert.match(html, /data-review-status="approved"/);
    assert.match(html, /data-drafted-at="2026-11-30"/);
    assert.doesNotMatch(html, /<time datetime="2026-11-30">/);
    assert.match(html, new RegExp(`<link rel="canonical" href="${origin}${route}">`));
    assert.match(html, new RegExp(`hreflang="zh-Hans" href="${origin}/zh/blog/${slug}/"`));
    assert.match(html, new RegExp(`hreflang="en" href="${origin}/en/blog/${slug}/"`));
    assert.match(html, new RegExp(`hreflang="x-default" href="${origin}/en/blog/${slug}/"`));
    assert.match(html, new RegExp(`href="/zh/blog/${slug}/"[^>]*data-language-link="zh"`));
    assert.match(html, new RegExp(`href="/en/blog/${slug}/"[^>]*data-language-link="en"`));
    const graph = JSON.parse(html.match(/<script id="site-structured-data" type="application\/ld\+json">([\s\S]*?)<\/script>/)[1]);
    const posting = graph['@graph'].find(node => node['@type'] === 'BlogPosting');
    assert.equal(posting.headline, copy[lang].title);
    assert.equal(posting.description, html.match(/<meta name="description" content="([^"]+)"/)[1]);
    assert.equal(posting.datePublished, openingPublishedAt);
    assert.equal(posting.dateModified, releaseModifiedAt);
    assert.deepEqual(posting.author, publisher);
    assert.equal(posting.url, `${origin}${route}`);
    assert.equal(posting.image, undefined);
    assert.equal(posting.publisher.name, 'Oralo');
    assert.ok(graph['@graph'].every(node => node['@type'] !== 'Person'));
    const index = read(`public/${lang}/blog/index.html`);
    const cards = [...index.matchAll(/<article class="blog-card">([\s\S]*?)<\/article>/g)].map(match => match[1]);
    assert.equal(cards.length, lang === 'zh' ? 17 : 16);
    const card = cards.find(item => item.includes(`href="${route}"`));
    assert.match(card, new RegExp(`href="${route}"`));
    assert.match(card, new RegExp(copy[lang].title.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')));
    assert.match(card, new RegExp(copy[lang].excerpt.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')));
    assert.ok(card.includes(`<time datetime="${openingPublishedAt}">${publicationLabel(openingPublishedAt, lang)}</time>`));
    assert.doesNotMatch(card, /blog-draft-banner|blog-byline|<time datetime="2026-11-30">/);
    assert.ok(cards.findIndex(item => item.includes("one-minute-standup")) < cards.findIndex(item => item.includes(`href="${route}"`)));
    assert.match(read('public/sitemap.xml'), new RegExp(`<loc>${origin}${route}</loc><lastmod>${releaseModifiedPattern}</lastmod>`));
    assert.doesNotMatch(read('public/sitemap.xml'), /<lastmod>2026-11-30<\/lastmod>|status: draft|noindex/);
  }
  assert.ok(read('public/sitemap.xml').includes(`<loc>${origin}/zh/blog/</loc><lastmod>${read('src/content/blog/pronunciation-notes-for-your-script.zh.md').match(/^datePublished: (.+)$/m)[1]}</lastmod>`));
  assert.ok(read('public/sitemap.xml').includes(`<loc>${origin}/en/blog/</loc><lastmod>${read('src/content/blog/pronunciation-notes-for-your-script.en.md').match(/^datePublished: (.+)$/m)[1]}</lastmod>`));
  assert.equal(existsSync(new URL('../public/en/blog/dingtalk-window-casting-teleprompter/index.html', import.meta.url)), false);
});

test('the closing article is published with its Shanghai time and the site publisher', () => {
  const slug = 'end-a-short-presentation';
  const store = 'https://apps.apple.com/app/oralo-ai-teleprompter/id6835449605';
  const copy = {
    zh: {
      hash: '850b87222cba5977506d3874b6e6fcf5e46d390b2ae1622b89113d694685c443',
      title: '短分享怎样收尾，让人听清结论和下一步',
      seoTitle: '短分享怎样收尾：先说出结论和请求 · Oralo',
      excerpt: '收尾不是再补一段感谢。先让人再听见你的判断、今天要决定什么，以及接下来谁在什么时候跟进，再用自己的声音把这几句计时说完。',
      limits: [
        '收尾要准备的，不是一段更完整的感谢，而是能在大约二三十秒里说完的几句话：再点明判断、说出今天的请求，并交代下一步。',
        '婚礼致辞、毕业发言、典礼司仪这类场合，收尾的任务不同，本稿不覆盖。',
        '下面是虚构的教学示例，不代表真实团队、客户或排期',
        '「首次响应」和「周五下午」只属于这个示例',
        '估算结果不是你开口后的真实时长。',
        '如果只估收尾，不要默认加上该工具示例里为整场换页预留的 30 秒。',
        '只是可调整的算例，不是标准语速',
        '若按上述中文算例、额外预留为 0，三十秒的字数预算是 100 个汉字。',
        '合成声音读完用了多久，不等于你会讲多久。',
        '不要把保密内容粘贴进网页工具。',
        '文章里的操作以当时的预览条件为准，不等同于已经完成某个版本的兼容性实测。',
        'Oralo 已在 App Store 可用地区提供 iPhone、iPad 与 Mac 版。暂未在中国大陆 App Store 提供，原因是尚未完成备案。',
        '不保证能跳到任意较远的段落',
        '系统相机拍照预览已在 iPhone 15 Pro／iOS 18.1 验证',
        '本稿没有新的录屏或真机测试，不把已公布范围写成所有会议软件都可用。',
        '这是普通的下载链接，不会把文章或网页工具里的讲稿传到 App。',
        '同一 Apple 账户下的一次获取可用于这三种设备（以商店「通用购买」说明为准）'
      ],
      links: [
        'https://oralo.fun/zh/blog/five-minute-work-update/',
        'https://oralo.fun/zh/blog/start-a-short-presentation/',
        'https://oralo.fun/zh/blog/from-slides-to-script/',
        'https://oralo.fun/zh/blog/teleprompter-for-presentations/',
        'https://oralo.fun/zh/blog/one-minute-standup/',
        'https://oralo.fun/zh/blog/get-back-on-script/',
        'https://oralo.fun/zh/tools/speech-length/',
        'https://oralo.fun/zh/tools/speech-preview/',
        'https://oralo.fun/zh/blog/dingtalk-window-casting-teleprompter/',
        'https://oralo.fun/zh/blog/teleprompter-for-zoom/',
        'https://oralo.fun/zh/voice-following/',
        'https://oralo.fun/zh/floating-prompt/',
        'https://oralo.fun/zh/blog/on-camera-update/',
        'https://oralo.fun/zh/tools/camera-test/',
        'https://oralo.fun/zh/tools/microphone-test/',
        store
      ]
    },
    en: {
      hash: 'f18ad34b36458344cf8ba593968d949e6a223db2d2cd733b9c7e426075fb85af',
      title: 'How to end a short presentation without just saying thank you',
      seoTitle: 'How to end a short presentation: close with the decision · Oralo',
      excerpt: 'A close is not a longer thank-you. Let people hear your judgment again, what you need today, and who will follow up, then time those lines in your own voice.',
      limits: [
        'What you should prepare for the close is not a fuller expression of thanks.',
        'Wedding remarks, graduation speeches, and ceremonial toasts have a different job at the end, and are outside the scope of this article.',
        'The example below is a fictional teaching sample. It does not describe a real team, customer, or schedule.',
        '“First response” and “Friday afternoon” belong only to this example.',
        'The estimate is not your actual speaking time.',
        'do not add the 30-second slide allowance used in that tool’s examples for a full talk.',
        'adjustable examples, not a standard pace',
        'a thirty-second budget is 65 words.',
        'How long the synthetic voice takes is not how long you will take.',
        'Do not paste confidential material into a website tool.',
        'The steps in that article follow the product’s preview at the time it was written; they are not a compatibility test of a particular Zoom version.',
        'Oralo is on the App Store for iPhone, iPad, and Mac where available. It is not currently available on the App Store in mainland China, because the required filing has not been completed.',
        'A jump to a distant paragraph is not guaranteed.',
        'System Camera photo preview was checked on iPhone 15 Pro / iOS 18.1.',
        'This article does not include a new screen recording or device test, and it does not treat the published scope as proof that every meeting app works.',
        'This is an ordinary download link; it does not carry the article or a script from a web tool into the app.',
        'on iPhone, iPad, and Mac where the App Store offers universal purchase'
      ],
      links: [
        'https://oralo.fun/en/blog/five-minute-work-update/',
        'https://oralo.fun/en/blog/start-a-short-presentation/',
        'https://oralo.fun/en/blog/from-slides-to-script/',
        'https://oralo.fun/en/blog/teleprompter-for-presentations/',
        'https://oralo.fun/en/blog/one-minute-standup/',
        'https://oralo.fun/en/tools/speech-length/',
        'https://oralo.fun/en/tools/speech-preview/',
        'https://oralo.fun/en/blog/get-back-on-script/',
        'https://oralo.fun/en/blog/teleprompter-for-zoom/',
        'https://oralo.fun/en/voice-following/',
        'https://oralo.fun/en/floating-prompt/',
        'https://oralo.fun/en/blog/on-camera-update/',
        'https://oralo.fun/en/tools/camera-test/',
        'https://oralo.fun/en/tools/microphone-test/',
        store
      ]
    }
  };
  for (const lang of ['zh', 'en']) {
    const source = read(`src/content/blog/${slug}.${lang}.md`);
    const body = source.replace(/^---\n[\s\S]*?\n---\n/, '').replace(/^\n/, '');
    assert.equal(createHash('sha256').update(body).digest('hex'), copy[lang].hash);
    assert.match(source, /^status: published$/m);
    assert.match(source, /^reviewStatus: approved$/m);
    assert.match(source, /^draftedAt: 2026-12-02$/m);
    assert.match(source, new RegExp(`^datePublished: ${closingPublishedPattern}$`, 'm'));
    assert.match(source, new RegExp(`^dateModified: ${releaseModifiedPattern}$`, 'm'));
    assert.notEqual(closingPublishedAt, '2026-12-02');
    assert.match(source, /^author: null$/m);
    assert.match(source, /^heroImage: null$/m);
    assert.doesNotMatch(source, /^author: (?!null$)/m);
    assert.doesNotMatch(source, /^datePublished: null$/m);
    assert.doesNotMatch(source, /^dateModified: null$/m);
    assert.doesNotMatch(source, /<!--|zh-article-|en-article-|内部交付说明|内部编辑说明|!\[/);
    const route = `/${lang}/blog/${slug}/`;
    const html = read(`public${route}index.html`);
    const visible = html.replace(/<script\b[^>]*>[\s\S]*?<\/script>/g, '');
    const article = visible.match(/<article class="blog-article">([\s\S]*?)<\/article>/)[1];
    assert.equal((visible.match(/<h1\b/g) || []).length, 1);
    assert.match(visible, new RegExp(`<title>${copy[lang].seoTitle.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}</title>`));
    assert.match(visible, new RegExp(`<h1>${copy[lang].title.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}</h1>`));
    assert.match(article, new RegExp(copy[lang].excerpt.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')));
    assert.equal((article.match(/<h2\b/g) || []).length, 6);
    assert.equal((article.match(/<h3\b/g) || []).length, 4);
    assert.equal((article.match(/<figure\b/g) || []).length, 0);
    assert.equal((article.match(/<img\b/g) || []).length, 1);
    assert.match(article, /src="\/assets\/liwen-chen.jpg"/);
    assert.match(article, /LiWen Chen/);
    assert.match(article, /https:\/\/x\.com\/LiWen563/);
    assert.match(article, /https:\/\/github\.com\/CH563"/);
    const expectedLabel = publicationLabel(closingPublishedAt, lang);
    const times = [...article.matchAll(/<time datetime="([^"]+)">([^<]+)<\/time>/g)];
    assert.deepEqual(times.map(match => match[1]), [closingPublishedAt, releaseModifiedAt], lang);
    assert.deepEqual(times.map(match => match[2]), [expectedLabel, publicationLabel(releaseModifiedAt, lang)], lang);
    for (const label of times.map(match => match[2])) assert.doesNotMatch(label, /\+08:00|CST|UTC|GMT|时区/);
    assert.match(article, lang === 'zh' ? /发布于/ : /Published/);
    assert.match(article, lang === 'zh' ? /更新于/ : /Updated/);
    for (const sentence of copy[lang].limits) assert.ok(article.includes(sentence), sentence);
    for (const link of copy[lang].links) assert.match(article, new RegExp(`href="${link.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}"`));
    assert.deepEqual([...article.matchAll(/href="(https:\/\/apps\.apple\.com[^"]*)"/g)].map(match => match[1]), [store]);
    assert.doesNotMatch(article, /\?platform=|\?mt=12|platform=macos|visionOS|Apple Vision|badge-download|macos-v0|mac-store-badge|限免|价格|已测试成功|github\.com\/CH563\/oralo\/releases/);
    if (lang === 'en') assert.doesNotMatch(html, /dingtalk-window-casting-teleprompter|钉钉/);
    if (lang === 'zh') {
      assert.match(article, /href="https:\/\/oralo\.fun\/zh\/blog\/dingtalk-window-casting-teleprompter\/"/);
      assert.match(article, /以当时的预览条件为准/);
      assert.doesNotMatch(html, /\/en\/blog\/dingtalk-window-casting-teleprompter/);
    }
    assert.doesNotMatch(article, /内部交付说明|内部编辑说明|editorial-notes|contentId|reviewStatus|pending-editorial|datePublished:|heroImage|status: draft|author:|seoTitle:|```|:\s*null\b|\bnull\b|zh-article-|en-article-|Search Console|free_credit/);
    assert.doesNotMatch(html, /<meta name="robots" content="noindex, nofollow">|blog-draft-banner|编辑预览，尚未发布|Editorial preview\. Not published/);
    assert.match(html, /data-content-status="published"/);
    assert.match(html, /data-review-status="approved"/);
    assert.match(html, /data-drafted-at="2026-12-02"/);
    assert.doesNotMatch(html, /<time datetime="2026-12-02">/);
    assert.match(html, new RegExp(`<link rel="canonical" href="${origin}${route}">`));
    assert.match(html, new RegExp(`hreflang="zh-Hans" href="${origin}/zh/blog/${slug}/"`));
    assert.match(html, new RegExp(`hreflang="en" href="${origin}/en/blog/${slug}/"`));
    assert.match(html, new RegExp(`hreflang="x-default" href="${origin}/en/blog/${slug}/"`));
    assert.match(html, new RegExp(`href="/zh/blog/${slug}/"[^>]*data-language-link="zh"`));
    assert.match(html, new RegExp(`href="/en/blog/${slug}/"[^>]*data-language-link="en"`));
    const graph = JSON.parse(html.match(/<script id="site-structured-data" type="application\/ld\+json">([\s\S]*?)<\/script>/)[1]);
    const posting = graph['@graph'].find(node => node['@type'] === 'BlogPosting');
    assert.equal(posting.headline, copy[lang].title);
    assert.equal(posting.description, html.match(/<meta name="description" content="([^"]+)"/)[1]);
    assert.equal(posting.datePublished, closingPublishedAt);
    assert.equal(posting.dateModified, releaseModifiedAt);
    assert.deepEqual(posting.author, publisher);
    assert.equal(posting.url, `${origin}${route}`);
    assert.equal(posting.image, undefined);
    assert.equal(posting.publisher.name, 'Oralo');
    assert.ok(graph['@graph'].every(node => node['@type'] !== 'Person'));
    const index = read(`public/${lang}/blog/index.html`);
    const cards = [...index.matchAll(/<article class="blog-card">([\s\S]*?)<\/article>/g)].map(match => match[1]);
    assert.equal(cards.length, lang === 'zh' ? 17 : 16);
    const card = cards.find(item => item.includes(`href="${route}"`));
    assert.match(card, new RegExp(`href="${route}"`));
    assert.match(card, new RegExp(copy[lang].title.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')));
    assert.match(card, new RegExp(copy[lang].excerpt.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')));
    assert.equal((card.match(/<time\b/g) || []).length, 1);
    assert.ok(card.includes(`<time datetime="${closingPublishedAt}">${publicationLabel(closingPublishedAt, lang)}</time>`));
    assert.match(card, lang === 'zh' ? /发布于/ : /Published/);
    assert.doesNotMatch(card, /blog-draft-banner|blog-byline|更新于|Updated|<time datetime="2026-12-02">/);
    assert.ok(cards.findIndex(item => item.includes('teleprompter-for-zoom')) < cards.findIndex(item => item.includes(`href="${route}"`)));
    assert.ok(cards.findIndex(item => item.includes(`href="${route}"`)) < cards.length - 1);
    assert.match(read('public/sitemap.xml'), new RegExp(`<loc>${origin}${route}</loc><lastmod>${releaseModifiedPattern}</lastmod>`));
    assert.doesNotMatch(read('public/sitemap.xml'), /<lastmod>2026-12-02<\/lastmod>|status: draft|noindex/);
  }
  assert.ok(read('public/sitemap.xml').includes(`<loc>${origin}/zh/blog/</loc><lastmod>${read('src/content/blog/pronunciation-notes-for-your-script.zh.md').match(/^datePublished: (.+)$/m)[1]}</lastmod>`));
  assert.ok(read('public/sitemap.xml').includes(`<loc>${origin}/en/blog/</loc><lastmod>${read('src/content/blog/pronunciation-notes-for-your-script.en.md').match(/^datePublished: (.+)$/m)[1]}</lastmod>`));
  assert.equal(existsSync(new URL('../public/en/blog/dingtalk-window-casting-teleprompter/index.html', import.meta.url)), false);
});

test('the cutting article is published with its Shanghai time and the site publisher', () => {
  const slug = 'cut-a-speech-to-time';
  const store = 'https://apps.apple.com/app/oralo-ai-teleprompter/id6835449605';
  const copy = {
    zh: {
      hash: '9ea676f2f811f7525fbc61289e4be94356afe6133a4f399f990fe0816a4f90fb',
      title: '时间不够时，怎样把讲稿删到能讲完',
      seoTitle: '讲稿超时了怎么办：先删重复，再自己计时 · Oralo',
      excerpt: '不要靠加快语速把超时的稿塞进时限。先保护判断和请求，再删重复总结、已知背景和只适合扫一眼的清单，然后用自己的声音把删后的稿计时讲完。',
      limits: [
        '完整稿往往比你真正能用的时间长。',
        '婚礼致辞、毕业发言和典礼司仪不在本稿范围。',
        '以下是教学示例，不是真实项目或真实会议记录。',
        '估算结果不是实际演讲时间，也不保证现场不超时。',
        '页面上的默认语速和示例预算只是可调起点，不是标准，也不保证不超时。',
        '修改前约 752 个汉字，大约 3 分 46 秒；修改后约 224 个汉字，大约 1 分 07 秒。',
        '三分钟里留给讲稿的示例预算是 500 个汉字',
        '合成声音读完用了多久，不等于你会讲多久。',
        '不要把未公开的客户数、排期或内部名称粘贴进网页工具。',
        '文章里的操作以当时的预览条件为准，不等同于已经完成某个版本的兼容性实测。',
        'Oralo 已在 App Store 可用地区提供 iPhone、iPad 与 Mac 版。暂未在中国大陆 App Store 提供，原因是尚未完成备案。',
        '不保证能跳到任意较远的段落',
        '系统相机拍照预览已在 iPhone 15 Pro／iOS 18.1 验证',
        '本稿没有新的录屏或真机测试，不把已公布范围写成所有会议软件都可用。',
        '这是普通的下载链接，不会把文章或网页工具里的讲稿传到 App。',
        '同一 Apple 账户下的一次获取可用于这三种设备（以商店「通用购买」说明为准）'
      ],
      links: [
        'https://oralo.fun/zh/blog/five-minute-work-update/',
        'https://oralo.fun/zh/blog/from-slides-to-script/',
        'https://oralo.fun/zh/blog/one-minute-standup/',
        'https://oralo.fun/zh/blog/start-a-short-presentation/',
        'https://oralo.fun/zh/blog/end-a-short-presentation/',
        'https://oralo.fun/zh/tools/speech-length/',
        'https://oralo.fun/zh/tools/speech-preview/',
        'https://oralo.fun/zh/tools/teleprompter/',
        'https://oralo.fun/zh/blog/teleprompter-for-presentations/',
        'https://oralo.fun/zh/blog/dingtalk-window-casting-teleprompter/',
        'https://oralo.fun/zh/blog/teleprompter-for-zoom/',
        'https://oralo.fun/zh/blog/get-back-on-script/',
        'https://oralo.fun/zh/voice-following/',
        'https://oralo.fun/zh/floating-prompt/',
        'https://oralo.fun/zh/blog/on-camera-update/',
        'https://oralo.fun/zh/tools/camera-test/',
        'https://oralo.fun/zh/tools/microphone-test/',
        store
      ]
    },
    en: {
      hash: '77286999b4d00493d0e3f711d02ee8663f48738c4c3cb925ca587ae6e9b21bcf',
      title: 'How to cut a talk so it fits the time you have',
      seoTitle: 'How to cut a talk that runs too long · Oralo',
      excerpt: 'Do not rely on talking faster to fit a long draft into a short slot. Protect the judgment and the request, cut repeated summaries and lists that belong on a slide, then time the shortened script in your own voice.',
      limits: [
        'A complete draft is often longer than the time you can actually use.',
        'Wedding remarks, graduation speeches, and ceremonial toasts are outside its scope.',
        'The following example is for teaching. It is not a real project or a real meeting record.',
        'An estimate is not your real speaking time, and it does not guarantee that you will finish on time.',
        'The default pace and sample budgets on that page are adjustable starting points, not standards, and they do not guarantee that you will stay on time.',
        'the “before” draft is 505 words, about 3 minutes 53 seconds; the “after” draft is 177 words, about 1 minute 22 seconds.',
        'the sample budget for a three-minute speaking window is 325 words.',
        'The length of a synthetic reading is not your speaking time.',
        'Do not paste unpublished customer figures, schedules, or internal names into a web tool.',
        'Those articles describe the preview conditions at the time they were written; they are not a compatibility test of every current version.',
        'Oralo is available on the App Store for iPhone, iPad, and Mac in regions where it is listed. It is not currently available on the App Store in mainland China, because the required filing is not complete.',
        'they do not guarantee a jump to a distant section.',
        'System Camera photo preview was checked on iPhone 15 Pro / iOS 18.1.',
        'This article includes no new screen recording or device test, and it does not treat the published scope as support for every meeting app.',
        'This is an ordinary download link; it does not send the article or any script from the web tools to the app.',
        'on iPhone, iPad, and Mac where the App Store offers universal purchase'
      ],
      links: [
        'https://oralo.fun/en/blog/five-minute-work-update/',
        'https://oralo.fun/en/blog/from-slides-to-script/',
        'https://oralo.fun/en/blog/one-minute-standup/',
        'https://oralo.fun/en/blog/start-a-short-presentation/',
        'https://oralo.fun/en/blog/end-a-short-presentation/',
        'https://oralo.fun/en/tools/speech-length/',
        'https://oralo.fun/en/tools/speech-preview/',
        'https://oralo.fun/en/tools/teleprompter/',
        'https://oralo.fun/en/blog/teleprompter-for-presentations/',
        'https://oralo.fun/en/blog/teleprompter-for-zoom/',
        'https://oralo.fun/en/blog/get-back-on-script/',
        'https://oralo.fun/en/voice-following/',
        'https://oralo.fun/en/floating-prompt/',
        'https://oralo.fun/en/blog/on-camera-update/',
        'https://oralo.fun/en/tools/camera-test/',
        'https://oralo.fun/en/tools/microphone-test/',
        store
      ]
    }
  };
  for (const lang of ['zh', 'en']) {
    const source = read(`src/content/blog/${slug}.${lang}.md`);
    const body = source.replace(/^---\n[\s\S]*?\n---\n/, '').replace(/^\n/, '');
    assert.equal(createHash('sha256').update(body).digest('hex'), copy[lang].hash);
    assert.match(source, /^status: published$/m);
    assert.match(source, /^reviewStatus: approved$/m);
    assert.match(source, /^draftedAt: 2026-12-03$/m);
    assert.match(source, new RegExp(`^datePublished: ${cuttingPublishedPattern}$`, 'm'));
    assert.match(source, new RegExp(`^dateModified: ${releaseModifiedPattern}$`, 'm'));
    assert.notEqual(cuttingPublishedAt, '2026-12-03');
    assert.match(source, /^author: null$/m);
    assert.match(source, /^heroImage: null$/m);
    assert.doesNotMatch(source, /^author: (?!null$)/m);
    assert.doesNotMatch(source, /^datePublished: null$/m);
    assert.doesNotMatch(source, /^dateModified: null$/m);
    assert.doesNotMatch(source, /<!--|zh-article-|en-article-|内部交付说明|内部编辑说明|!\[/);
    const route = `/${lang}/blog/${slug}/`;
    const html = read(`public${route}index.html`);
    const visible = html.replace(/<script\b[^>]*>[\s\S]*?<\/script>/g, '');
    const article = visible.match(/<article class="blog-article">([\s\S]*?)<\/article>/)[1];
    assert.equal((visible.match(/<h1\b/g) || []).length, 1);
    assert.match(visible, new RegExp(`<title>${copy[lang].seoTitle.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}</title>`));
    assert.match(visible, new RegExp(`<h1>${copy[lang].title.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}</h1>`));
    assert.match(article, new RegExp(copy[lang].excerpt.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')));
    assert.equal((article.match(/<h2\b/g) || []).length, 7);
    assert.equal((article.match(/<h3\b/g) || []).length, 4);
    assert.equal((article.match(/<figure\b/g) || []).length, 0);
    assert.equal((article.match(/<img\b/g) || []).length, 1);
    assert.match(article, /src="\/assets\/liwen-chen.jpg"/);
    assert.match(article, /LiWen Chen/);
    assert.match(article, /https:\/\/x\.com\/LiWen563/);
    assert.match(article, /https:\/\/github\.com\/CH563"/);
    const expectedLabel = publicationLabel(cuttingPublishedAt, lang);
    const times = [...article.matchAll(/<time datetime="([^"]+)">([^<]+)<\/time>/g)];
    assert.deepEqual(times.map(match => match[1]), [cuttingPublishedAt, releaseModifiedAt], lang);
    assert.deepEqual(times.map(match => match[2]), [expectedLabel, publicationLabel(releaseModifiedAt, lang)], lang);
    for (const label of times.map(match => match[2])) assert.doesNotMatch(label, /\+08:00|CST|UTC|GMT|时区/);
    assert.match(article, lang === 'zh' ? /发布于/ : /Published/);
    assert.match(article, lang === 'zh' ? /更新于/ : /Updated/);
    for (const sentence of copy[lang].limits) assert.ok(article.includes(sentence), sentence);
    for (const link of copy[lang].links) assert.match(article, new RegExp(`href="${link.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}"`));
    assert.deepEqual([...article.matchAll(/href="(https:\/\/apps\.apple\.com[^"]*)"/g)].map(match => match[1]), [store]);
    assert.doesNotMatch(article, /\?platform=|\?mt=12|platform=macos|visionOS|Apple Vision|badge-download|macos-v0|mac-store-badge|限免|价格|已测试成功|github\.com\/CH563\/oralo\/releases/);
    if (lang === 'en') assert.doesNotMatch(html, /dingtalk-window-casting-teleprompter|钉钉/);
    if (lang === 'zh') {
      assert.match(article, /href="https:\/\/oralo\.fun\/zh\/blog\/dingtalk-window-casting-teleprompter\/"/);
      assert.match(article, /以当时的预览条件为准/);
      assert.doesNotMatch(html, /\/en\/blog\/dingtalk-window-casting-teleprompter/);
    }
    assert.doesNotMatch(article, /内部交付说明|内部编辑说明|editorial-notes|contentId|reviewStatus|pending-editorial|datePublished:|heroImage|status: draft|author:|seoTitle:|```|:\s*null\b|\bnull\b|zh-article-|en-article-|Search Console|free_credit/);
    assert.doesNotMatch(html, /<meta name="robots" content="noindex, nofollow">|blog-draft-banner|编辑预览，尚未发布|Editorial preview\. Not published/);
    assert.match(html, /data-content-status="published"/);
    assert.match(html, /data-review-status="approved"/);
    assert.match(html, /data-drafted-at="2026-12-03"/);
    assert.doesNotMatch(html, /<time datetime="2026-12-03">/);
    assert.match(html, new RegExp(`<link rel="canonical" href="${origin}${route}">`));
    assert.match(html, new RegExp(`hreflang="zh-Hans" href="${origin}/zh/blog/${slug}/"`));
    assert.match(html, new RegExp(`hreflang="en" href="${origin}/en/blog/${slug}/"`));
    assert.match(html, new RegExp(`hreflang="x-default" href="${origin}/en/blog/${slug}/"`));
    assert.match(html, new RegExp(`href="/zh/blog/${slug}/"[^>]*data-language-link="zh"`));
    assert.match(html, new RegExp(`href="/en/blog/${slug}/"[^>]*data-language-link="en"`));
    const graph = JSON.parse(html.match(/<script id="site-structured-data" type="application\/ld\+json">([\s\S]*?)<\/script>/)[1]);
    const posting = graph['@graph'].find(node => node['@type'] === 'BlogPosting');
    assert.equal(posting.headline, copy[lang].title);
    assert.equal(posting.description, html.match(/<meta name="description" content="([^"]+)"/)[1]);
    assert.equal(posting.datePublished, cuttingPublishedAt);
    assert.equal(posting.dateModified, releaseModifiedAt);
    assert.deepEqual(posting.author, publisher);
    assert.equal(posting.url, `${origin}${route}`);
    assert.equal(posting.image, undefined);
    assert.equal(posting.publisher.name, 'Oralo');
    assert.ok(graph['@graph'].every(node => node['@type'] !== 'Person'));
    const index = read(`public/${lang}/blog/index.html`);
    const cards = [...index.matchAll(/<article class="blog-card">([\s\S]*?)<\/article>/g)].map(match => match[1]);
    assert.equal(cards.length, lang === 'zh' ? 17 : 16);
    const card = cards.find(item => item.includes(`href="${route}"`));
    assert.match(card, new RegExp(`href="${route}"`));
    assert.match(card, new RegExp(copy[lang].title.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')));
    assert.match(card, new RegExp(copy[lang].excerpt.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')));
    assert.equal((card.match(/<time\b/g) || []).length, 1);
    assert.ok(card.includes(`<time datetime="${cuttingPublishedAt}">${publicationLabel(cuttingPublishedAt, lang)}</time>`));
    assert.match(card, lang === 'zh' ? /发布于/ : /Published/);
    assert.doesNotMatch(card, /blog-draft-banner|blog-byline|更新于|Updated|<time datetime="2026-12-03">/);
    assert.ok(cards.findIndex(item => item.includes('end-a-short-presentation')) < cards.findIndex(item => item.includes(`href="${route}"`)));
    assert.ok(cards.findIndex(item => item.includes(`href="${route}"`)) < cards.length - 1);
    assert.match(read('public/sitemap.xml'), new RegExp(`<loc>${origin}${route}</loc><lastmod>${releaseModifiedPattern}</lastmod>`));
    assert.doesNotMatch(read('public/sitemap.xml'), /<lastmod>2026-12-03<\/lastmod>|status: draft|noindex/);
  }
  assert.ok(read('public/sitemap.xml').includes(`<loc>${origin}/zh/blog/</loc><lastmod>${read('src/content/blog/pronunciation-notes-for-your-script.zh.md').match(/^datePublished: (.+)$/m)[1]}</lastmod>`));
  assert.ok(read('public/sitemap.xml').includes(`<loc>${origin}/en/blog/</loc><lastmod>${read('src/content/blog/pronunciation-notes-for-your-script.en.md').match(/^datePublished: (.+)$/m)[1]}</lastmod>`));
  assert.equal(existsSync(new URL('../public/en/blog/dingtalk-window-casting-teleprompter/index.html', import.meta.url)), false);
});

test('the speak-from-notes article is published with its Shanghai time and the site publisher', () => {
  const slug = 'speak-from-notes';
  const store = 'https://apps.apple.com/app/oralo-ai-teleprompter/id6835449605';
  const copy = {
    zh: {
      hash: '81c95004b2e2f11d5a924982199bc216008641b007d6fc5d267e12a1d3dff4f2',
      title: '怎样按要点讲，而不是把稿子念完',
      seoTitle: '按要点讲，不把整篇稿念完：把判断、数字和请求写成能扫一眼的提示 · Oralo',
      excerpt: '不要把完整稿直接拿去现场宣读。先把判断、数字和请求收成能扫一眼的要点，再用自己的声音按这份要点把同一段讲完。',
      limits: [
        '完整写好的稿，一到现场很容易变成低头往下念。',
        '讨论范围是工作里的短分享、汇报和镜头口播，不是背诵比赛，也不是完全不看稿的即兴演讲。',
        '以下是教学示例，不是真实项目或真实会议记录。',
        '不要为了让结果刚好等于时限而调高语速。',
        '页面上的默认语速和示例预算只是可调起点',
        '工具不会给标点或「〔停顿〕」自动加秒。',
        '合成朗读的时长不是你实际演讲的时间。',
        '不要把保密内容贴进网页。',
        '系统相机拍照预览已在 iPhone 15 Pro／iOS 18.1 验证',
        '本稿没有新的录屏或真机测试，不把已公布范围写成所有会议软件都可用。',
        '这是普通的下载链接，不会把文章或网页工具里的讲稿传到 App。',
        '同一 Apple 账户下的一次获取可用于这三种设备（以商店「通用购买」说明为准）',
        '暂未在中国大陆 App Store 提供，原因是尚未完成备案。',
        '开讲时不要把这几个字读出来。'
      ],
      links: [
        'https://oralo.fun/zh/blog/from-slides-to-script/',
        'https://oralo.fun/zh/blog/five-minute-work-update/',
        'https://oralo.fun/zh/blog/cut-a-speech-to-time/',
        'https://oralo.fun/zh/tools/speech-length/',
        'https://oralo.fun/zh/tools/speech-preview/',
        'https://oralo.fun/zh/tools/teleprompter/',
        'https://oralo.fun/zh/blog/teleprompter-for-presentations/',
        'https://oralo.fun/zh/voice-following/',
        'https://oralo.fun/zh/floating-prompt/',
        'https://oralo.fun/zh/blog/on-camera-update/',
        'https://oralo.fun/zh/tools/camera-test/',
        'https://oralo.fun/zh/tools/microphone-test/',
        'https://oralo.fun/zh/blog/get-back-on-script/',
        store
      ]
    },
    en: {
      hash: '4d9dcd64d798d181f29c00bf682729ebc97643bf1bfe640440d7d2f9e5c08af5',
      title: 'How to speak from notes instead of reading the script',
      seoTitle: 'How to speak from notes in a work update · Oralo',
      excerpt: 'Do not take a full script into the room and read it end to end. Reduce it to notes you can glance at, then time a full pass from those notes in your own voice.',
      limits: [
        'A script that is already written is easy to read line by line once you are in the room.',
        'It is not about memorizing a speech for a contest, and it is not about speaking with no notes at all.',
        'The following is a teaching example, not a real project or a real meeting record.',
        'Do not raise the rate just to make the result match the time limit.',
        'The default rate and the example budgets on the page are adjustable starting points',
        'Do not read that mark out loud.',
        'The length of that playback is not your speaking time.',
        'Do not paste confidential text into a web page.',
        'the system Camera photo preview has been verified on iPhone 15 Pro / iOS 18.1.',
        'This article has no new screen recording or device test, and it does not treat the published range as proof that every meeting app will work.',
        'This is an ordinary download link; it does not send the script from the article or the web tools to the app.',
        'on iPhone, iPad, and Mac where the App Store offers universal purchase',
        'Oralo is not yet available on the App Store in mainland China, because the required filing is not complete.'
      ],
      links: [
        'https://oralo.fun/en/blog/from-slides-to-script/',
        'https://oralo.fun/en/blog/five-minute-work-update/',
        'https://oralo.fun/en/blog/cut-a-speech-to-time/',
        'https://oralo.fun/en/tools/speech-length/',
        'https://oralo.fun/en/tools/speech-preview/',
        'https://oralo.fun/en/tools/teleprompter/',
        'https://oralo.fun/en/blog/teleprompter-for-presentations/',
        'https://oralo.fun/en/voice-following/',
        'https://oralo.fun/en/floating-prompt/',
        'https://oralo.fun/en/blog/on-camera-update/',
        'https://oralo.fun/en/tools/camera-test/',
        'https://oralo.fun/en/tools/microphone-test/',
        'https://oralo.fun/en/blog/get-back-on-script/',
        store
      ]
    }
  };
  for (const lang of ['zh', 'en']) {
    const source = read(`src/content/blog/${slug}.${lang}.md`);
    const body = source.replace(/^---\n[\s\S]*?\n---\n/, '').replace(/^\n/, '');
    assert.equal(createHash('sha256').update(body).digest('hex'), copy[lang].hash);
    assert.match(source, /^status: published$/m);
    assert.match(source, /^reviewStatus: approved$/m);
    assert.match(source, /^draftedAt: 2026-12-07$/m);
    assert.match(source, new RegExp(`^datePublished: ${notesPublishedPattern}$`, 'm'));
    assert.match(source, new RegExp(`^dateModified: ${releaseModifiedPattern}$`, 'm'));
    assert.notEqual(notesPublishedAt, '2026-12-07');
    assert.match(source, /^author: null$/m);
    assert.match(source, /^heroImage: null$/m);
    assert.doesNotMatch(source, /^author: (?!null$)/m);
    assert.doesNotMatch(source, /^datePublished: null$/m);
    assert.doesNotMatch(source, /^dateModified: null$/m);
    assert.doesNotMatch(source, /<!--|zh-article-|en-article-|内部交付说明|内部编辑说明|!\[|talk-slower/);
    const route = `/${lang}/blog/${slug}/`;
    const html = read(`public${route}index.html`);
    const visible = html.replace(/<script\b[^>]*>[\s\S]*?<\/script>/g, '');
    const article = visible.match(/<article class="blog-article">([\s\S]*?)<\/article>/)[1];
    assert.equal((visible.match(/<h1\b/g) || []).length, 1);
    assert.match(visible, new RegExp(`<title>${copy[lang].seoTitle.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}</title>`));
    assert.match(visible, new RegExp(`<h1>${copy[lang].title.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}</h1>`));
    assert.match(article, new RegExp(copy[lang].excerpt.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')));
    assert.equal((article.match(/<h2\b/g) || []).length, 6);
    assert.equal((article.match(/<h3\b/g) || []).length, 4);
    assert.equal((article.match(/<figure\b/g) || []).length, 0);
    assert.equal((article.match(/<img\b/g) || []).length, 1);
    assert.match(article, /src="\/assets\/liwen-chen.jpg"/);
    assert.match(article, /LiWen Chen/);
    assert.match(article, /https:\/\/x\.com\/LiWen563/);
    assert.match(article, /https:\/\/github\.com\/CH563"/);
    const expectedLabel = publicationLabel(notesPublishedAt, lang);
    const times = [...article.matchAll(/<time datetime="([^"]+)">([^<]+)<\/time>/g)];
    assert.deepEqual(times.map(match => match[1]), [notesPublishedAt, releaseModifiedAt], lang);
    assert.deepEqual(times.map(match => match[2]), [expectedLabel, publicationLabel(releaseModifiedAt, lang)], lang);
    for (const label of times.map(match => match[2])) assert.doesNotMatch(label, /\+08:00|CST|UTC|GMT|时区/);
    assert.match(article, lang === 'zh' ? /发布于/ : /Published/);
    assert.match(article, lang === 'zh' ? /更新于/ : /Updated/);
    for (const sentence of copy[lang].limits) assert.ok(article.includes(sentence), sentence);
    for (const link of copy[lang].links) assert.match(article, new RegExp(`href="${link.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}"`));
    assert.deepEqual([...article.matchAll(/href="(https:\/\/apps\.apple\.com[^"]*)"/g)].map(match => match[1]), [store]);
    assert.doesNotMatch(article, /\?platform=|\?mt=12|platform=macos|visionOS|Apple Vision|badge-download|macos-v0|mac-store-badge|限免|价格|已测试成功|github\.com\/CH563\/oralo\/releases|talk-slower|dingtalk/);
    assert.doesNotMatch(html, /dingtalk-window-casting-teleprompter|钉钉|talk-slower/);
    assert.doesNotMatch(article, /内部交付说明|内部编辑说明|editorial-notes|contentId|reviewStatus|pending-editorial|datePublished:|heroImage|status: draft|author:|seoTitle:|```|:\s*null\b|\bnull\b|zh-article-|en-article-|Search Console|free_credit/);
    assert.doesNotMatch(html, /<meta name="robots" content="noindex, nofollow">|blog-draft-banner|编辑预览，尚未发布|Editorial preview\. Not published/);
    assert.match(html, /data-content-status="published"/);
    assert.match(html, /data-review-status="approved"/);
    assert.match(html, /data-drafted-at="2026-12-07"/);
    assert.doesNotMatch(html, /<time datetime="2026-12-07">/);
    assert.match(html, new RegExp(`<link rel="canonical" href="${origin}${route}">`));
    assert.match(html, new RegExp(`hreflang="zh-Hans" href="${origin}/zh/blog/${slug}/"`));
    assert.match(html, new RegExp(`hreflang="en" href="${origin}/en/blog/${slug}/"`));
    assert.match(html, new RegExp(`hreflang="x-default" href="${origin}/en/blog/${slug}/"`));
    assert.match(html, new RegExp(`href="/zh/blog/${slug}/"[^>]*data-language-link="zh"`));
    assert.match(html, new RegExp(`href="/en/blog/${slug}/"[^>]*data-language-link="en"`));
    const graph = JSON.parse(html.match(/<script id="site-structured-data" type="application\/ld\+json">([\s\S]*?)<\/script>/)[1]);
    const posting = graph['@graph'].find(node => node['@type'] === 'BlogPosting');
    assert.equal(posting.headline, copy[lang].title);
    assert.equal(posting.description, html.match(/<meta name="description" content="([^"]+)"/)[1]);
    assert.equal(posting.datePublished, notesPublishedAt);
    assert.equal(posting.dateModified, releaseModifiedAt);
    assert.deepEqual(posting.author, publisher);
    assert.equal(posting.url, `${origin}${route}`);
    assert.equal(posting.image, undefined);
    assert.equal(posting.publisher.name, 'Oralo');
    assert.ok(graph['@graph'].every(node => node['@type'] !== 'Person'));
    const index = read(`public/${lang}/blog/index.html`);
    const cards = [...index.matchAll(/<article class="blog-card">([\s\S]*?)<\/article>/g)].map(match => match[1]);
    assert.equal(cards.length, lang === 'zh' ? 17 : 16);
    const card = cards.find(item => item.includes(`href="${route}"`));
    assert.equal(cards.at(-4), card);
    assert.match(card, new RegExp(`href="${route}"`));
    assert.match(card, new RegExp(copy[lang].title.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')));
    assert.match(card, new RegExp(copy[lang].excerpt.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')));
    assert.equal((card.match(/<time\b/g) || []).length, 1);
    assert.ok(card.includes(`<time datetime="${notesPublishedAt}">${publicationLabel(notesPublishedAt, lang)}</time>`));
    assert.match(card, lang === 'zh' ? /发布于/ : /Published/);
    assert.doesNotMatch(card, /blog-draft-banner|blog-byline|更新于|Updated|<time datetime="2026-12-07">/);
    assert.match(cards.at(-5), /cut-a-speech-to-time/);
    assert.match(cards.at(-3), /replace-um-with-a-pause/);
    assert.match(cards.at(-2), /remember-a-speech-without-memorizing/);
    assert.match(cards.at(-1), /pronunciation-notes-for-your-script/);
    assert.match(read('public/sitemap.xml'), new RegExp(`<loc>${origin}${route}</loc><lastmod>${releaseModifiedPattern}</lastmod>`));
    assert.doesNotMatch(read('public/sitemap.xml'), /<lastmod>2026-12-07<\/lastmod>|status: draft|noindex|talk-slower/);
  }
  assert.ok(read('public/sitemap.xml').includes(`<loc>${origin}/zh/blog/</loc><lastmod>${read('src/content/blog/pronunciation-notes-for-your-script.zh.md').match(/^datePublished: (.+)$/m)[1]}</lastmod>`));
  assert.ok(read('public/sitemap.xml').includes(`<loc>${origin}/en/blog/</loc><lastmod>${read('src/content/blog/pronunciation-notes-for-your-script.en.md').match(/^datePublished: (.+)$/m)[1]}</lastmod>`));
  assert.equal(existsSync(new URL('../public/en/blog/dingtalk-window-casting-teleprompter/index.html', import.meta.url)), false);
  assert.equal(existsSync(new URL('../public/zh/blog/talk-slower/index.html', import.meta.url)), false);
  assert.equal(existsSync(new URL('../public/en/blog/talk-slower/index.html', import.meta.url)), false);
});

test('the replace-um-with-a-pause article is published with its Shanghai time and the site publisher', () => {
  const slug = 'replace-um-with-a-pause';
  const store = 'https://apps.apple.com/app/oralo-ai-teleprompter/id6835449605';
  const copy = {
    zh: {
      hash: '83ea6309c15bc0b4131eb5fa09e370b3ecf286fa0eb5afd1f4f25ef3822307b9',
      title: '汇报时嘴里的「嗯」「那个」，怎样换成停顿',
      seoTitle: '汇报时总说「嗯」「那个」：先标出空隙，再把下一句的开头写在眼前 · Oralo',
      excerpt: '不要靠临场提醒自己「别嗯」。先标出「嗯」「那个」出现的空隙，把下一句的开头写在那里，再用自己的声音练一次：到了空隙就停住，看着下一句再开口。',
      limits: [
        '上一句已经说完，下一句还没到嘴边，中间这段空隙很容易被「嗯」「啊」「那个」填上。',
        '讨论范围是工作里的短分享、汇报和镜头口播，不讨论言语治疗，也不讨论日常聊天里的口头习惯。',
        '以下是教学示例，不是真实项目或真实会议记录。',
        '不要为了让结果刚好等于时限而调高语速。',
        '页面上的默认语速和示例预算只是可调起点',
        '工具不会给标点或「〔停顿〕」自动加秒。',
        '合成朗读不会重现你自己的「嗯」，它的时长也不是你实际演讲的时间。',
        '不要把保密内容贴进网页。',
        '系统相机拍照预览已在 iPhone 15 Pro／iOS 18.1 验证',
        '本稿没有新的录屏或真机测试，不把已公布范围写成所有会议软件都可用。',
        '这是普通的下载链接，不会把文章或网页工具里的讲稿传到 App。',
        '同一 Apple 账户下的一次获取可用于这三种设备（以商店「通用购买」说明为准）',
        '暂未在中国大陆 App Store 提供，原因是尚未完成备案。',
        '开讲时不要把这几个字读出来，也不要用「嗯」代替它。'
      ],
      links: [
        'https://oralo.fun/zh/blog/get-back-on-script/',
        'https://oralo.fun/zh/blog/speak-from-notes/',
        'https://oralo.fun/zh/blog/five-minute-work-update/',
        'https://oralo.fun/zh/blog/from-slides-to-script/',
        'https://oralo.fun/zh/blog/cut-a-speech-to-time/',
        'https://oralo.fun/zh/tools/speech-length/',
        'https://oralo.fun/zh/tools/speech-preview/',
        'https://oralo.fun/zh/tools/teleprompter/',
        'https://oralo.fun/zh/voice-following/',
        'https://oralo.fun/zh/floating-prompt/',
        'https://oralo.fun/zh/blog/on-camera-update/',
        store
      ]
    },
    en: {
      hash: '1611727d36ca499acb306afecce7bf3b8154161bdc0f547a06e7e41385b76104',
      title: 'How to replace “um” with a pause in a work update',
      seoTitle: 'How to stop saying “um” in a presentation: mark the gap and keep the next line in view · Oralo',
      excerpt: 'Do not rely on telling yourself not to say “um.” Mark the gap where it appears, write the start of the next sentence there, and rehearse stopping in that gap before you continue.',
      limits: [
        'When one sentence is finished and the next one is not ready, the gap in between is easy to fill with “um,” “uh,” or “you know.”',
        'The scope is short work presentations, status updates, and on-camera briefings. It is not speech therapy, and it is not about habits in everyday conversation.',
        'The following is a teaching example, not a real project or a real meeting record.',
        'Do not raise the rate just to make the result match the time limit.',
        'The default rate and the example budgets on the page are adjustable starting points',
        'That playback will not reproduce your own “um,” and its length is not your speaking time.',
        'Do not paste confidential text into a web page.',
        'the system Camera photo preview has been verified on iPhone 15 Pro / iOS 18.1.',
        'This article has no new screen recording or device test, and it does not treat the published range as proof that every meeting app will work.',
        'This is an ordinary download link; it does not send the script from the article or the web tools to the app.',
        'on iPhone, iPad, and Mac where the App Store offers universal purchase',
        'Oralo is not yet available on the App Store in mainland China, because the required filing is not complete.',
        'Do not read that mark out loud, and do not replace it with “um.”'
      ],
      links: [
        'https://oralo.fun/en/blog/get-back-on-script/',
        'https://oralo.fun/en/blog/speak-from-notes/',
        'https://oralo.fun/en/blog/five-minute-work-update/',
        'https://oralo.fun/en/blog/from-slides-to-script/',
        'https://oralo.fun/en/blog/cut-a-speech-to-time/',
        'https://oralo.fun/en/tools/speech-length/',
        'https://oralo.fun/en/tools/speech-preview/',
        'https://oralo.fun/en/tools/teleprompter/',
        'https://oralo.fun/en/voice-following/',
        'https://oralo.fun/en/floating-prompt/',
        'https://oralo.fun/en/blog/on-camera-update/',
        store
      ]
    }
  };
  for (const lang of ['zh', 'en']) {
    const source = read(`src/content/blog/${slug}.${lang}.md`);
    const body = source.replace(/^---\n[\s\S]*?\n---\n/, '').replace(/^\n/, '');
    assert.equal(createHash('sha256').update(body).digest('hex'), copy[lang].hash);
    assert.match(source, /^status: published$/m);
    assert.match(source, /^reviewStatus: approved$/m);
    assert.match(source, /^draftedAt: 2026-12-08$/m);
    assert.match(source, new RegExp(`^datePublished: ${pausePublishedPattern}$`, 'm'));
    assert.match(source, new RegExp(`^dateModified: ${releaseModifiedPattern}$`, 'm'));
    assert.notEqual(pausePublishedAt, '2026-12-08');
    assert.match(source, /^author: null$/m);
    assert.match(source, /^heroImage: null$/m);
    assert.doesNotMatch(source, /^author: (?!null$)/m);
    assert.doesNotMatch(source, /^datePublished: null$/m);
    assert.doesNotMatch(source, /^dateModified: null$/m);
    assert.doesNotMatch(source, /<!--|zh-article-|en-article-|内部交付说明|内部编辑说明|!\[|talk-slower|选题依据/);
    const route = `/${lang}/blog/${slug}/`;
    const html = read(`public${route}index.html`);
    const visible = html.replace(/<script\b[^>]*>[\s\S]*?<\/script>/g, '');
    const article = visible.match(/<article class="blog-article">([\s\S]*?)<\/article>/)[1];
    assert.equal((visible.match(/<h1\b/g) || []).length, 1);
    assert.match(visible, new RegExp(`<title>${copy[lang].seoTitle.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}</title>`));
    assert.match(visible, new RegExp(`<h1>${copy[lang].title.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}</h1>`));
    assert.match(article, new RegExp(copy[lang].excerpt.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')));
    assert.equal((article.match(/<h2\b/g) || []).length, 6);
    assert.equal((article.match(/<h3\b/g) || []).length, 4);
    assert.equal((article.match(/<figure\b/g) || []).length, 0);
    assert.equal((article.match(/<img\b/g) || []).length, 1);
    assert.match(article, /src="\/assets\/liwen-chen.jpg"/);
    assert.match(article, /LiWen Chen/);
    assert.match(article, /https:\/\/x\.com\/LiWen563/);
    assert.match(article, /https:\/\/github\.com\/CH563"/);
    const expectedLabel = publicationLabel(pausePublishedAt, lang);
    const times = [...article.matchAll(/<time datetime="([^"]+)">([^<]+)<\/time>/g)];
    assert.deepEqual(times.map(match => match[1]), [pausePublishedAt, releaseModifiedAt], lang);
    assert.deepEqual(times.map(match => match[2]), [expectedLabel, publicationLabel(releaseModifiedAt, lang)], lang);
    for (const label of times.map(match => match[2])) assert.doesNotMatch(label, /\+08:00|CST|UTC|GMT|时区/);
    assert.match(article, lang === 'zh' ? /发布于/ : /Published/);
    assert.match(article, lang === 'zh' ? /更新于/ : /Updated/);
    for (const sentence of copy[lang].limits) assert.ok(article.includes(sentence), sentence);
    for (const link of copy[lang].links) assert.match(article, new RegExp(`href="${link.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}"`));
    assert.deepEqual([...article.matchAll(/href="(https:\/\/apps\.apple\.com[^"]*)"/g)].map(match => match[1]), [store]);
    assert.doesNotMatch(article, /\?platform=|\?mt=12|platform=macos|visionOS|Apple Vision|badge-download|macos-v0|mac-store-badge|限免|价格|已测试成功|github\.com\/CH563\/oralo\/releases|talk-slower|dingtalk/);
    assert.doesNotMatch(html, /dingtalk-window-casting-teleprompter|钉钉|talk-slower/);
    assert.doesNotMatch(article, /内部交付说明|内部编辑说明|editorial-notes|contentId|reviewStatus|pending-editorial|datePublished:|heroImage|status: draft|author:|seoTitle:|```|:\s*null\b|\bnull\b|zh-article-|en-article-|Search Console|free_credit/);
    assert.doesNotMatch(html, /<meta name="robots" content="noindex, nofollow">|blog-draft-banner|编辑预览，尚未发布|Editorial preview\. Not published/);
    assert.match(html, /data-content-status="published"/);
    assert.match(html, /data-review-status="approved"/);
    assert.match(html, /data-drafted-at="2026-12-08"/);
    assert.doesNotMatch(html, /<time datetime="2026-12-08">/);
    assert.match(html, new RegExp(`<link rel="canonical" href="${origin}${route}">`));
    assert.match(html, new RegExp(`hreflang="zh-Hans" href="${origin}/zh/blog/${slug}/"`));
    assert.match(html, new RegExp(`hreflang="en" href="${origin}/en/blog/${slug}/"`));
    assert.match(html, new RegExp(`hreflang="x-default" href="${origin}/en/blog/${slug}/"`));
    assert.match(html, new RegExp(`href="/zh/blog/${slug}/"[^>]*data-language-link="zh"`));
    assert.match(html, new RegExp(`href="/en/blog/${slug}/"[^>]*data-language-link="en"`));
    const graph = JSON.parse(html.match(/<script id="site-structured-data" type="application\/ld\+json">([\s\S]*?)<\/script>/)[1]);
    const posting = graph['@graph'].find(node => node['@type'] === 'BlogPosting');
    assert.equal(posting.headline, copy[lang].title);
    assert.equal(posting.description, html.match(/<meta name="description" content="([^"]+)"/)[1]);
    assert.equal(posting.datePublished, pausePublishedAt);
    assert.equal(posting.dateModified, releaseModifiedAt);
    assert.deepEqual(posting.author, publisher);
    assert.equal(posting.url, `${origin}${route}`);
    assert.equal(posting.image, undefined);
    assert.equal(posting.publisher.name, 'Oralo');
    assert.ok(graph['@graph'].every(node => node['@type'] !== 'Person'));
    const index = read(`public/${lang}/blog/index.html`);
    const cards = [...index.matchAll(/<article class="blog-card">([\s\S]*?)<\/article>/g)].map(match => match[1]);
    assert.equal(cards.length, lang === 'zh' ? 17 : 16);
    assert.equal(cards.at(-3), cards.find(item => item.includes(`href="${route}"`)));
    assert.match(cards.at(-3), new RegExp(copy[lang].title.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')));
    assert.match(cards.at(-3), new RegExp(copy[lang].excerpt.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')));
    assert.equal((cards.at(-3).match(/<time\b/g) || []).length, 1);
    assert.ok(cards.at(-3).includes(`<time datetime="${pausePublishedAt}">${publicationLabel(pausePublishedAt, lang)}</time>`));
    assert.match(cards.at(-3), lang === 'zh' ? /发布于/ : /Published/);
    assert.doesNotMatch(cards.at(-3), /blog-draft-banner|blog-byline|更新于|Updated|<time datetime="2026-12-08">/);
    assert.match(cards.at(-4), /speak-from-notes/);
    assert.match(cards.at(-2), /remember-a-speech-without-memorizing/);
    assert.match(cards.at(-1), /pronunciation-notes-for-your-script/);
    const sitemap = read('public/sitemap.xml');
    assert.match(sitemap, new RegExp(`<loc>${origin}${route}</loc><lastmod>${releaseModifiedPattern}</lastmod>`));
    assert.doesNotMatch(sitemap, /<lastmod>2026-12-08<\/lastmod>|talk-slower|replace-um-with-a-pause\/[^<]/);
  }
  assert.ok(read('public/sitemap.xml').includes(`<loc>${origin}/zh/blog/</loc><lastmod>${read('src/content/blog/pronunciation-notes-for-your-script.zh.md').match(/^datePublished: (.+)$/m)[1]}</lastmod>`));
  assert.ok(read('public/sitemap.xml').includes(`<loc>${origin}/en/blog/</loc><lastmod>${read('src/content/blog/pronunciation-notes-for-your-script.en.md').match(/^datePublished: (.+)$/m)[1]}</lastmod>`));
  assert.equal(existsSync(new URL('../src/content/blog/talk-slower.zh.md', import.meta.url)), false);
  assert.equal(existsSync(new URL('../src/content/blog/talk-slower.en.md', import.meta.url)), false);
  assert.equal(existsSync(new URL('../public/zh/blog/talk-slower/index.html', import.meta.url)), false);
  assert.equal(existsSync(new URL('../public/en/blog/talk-slower/index.html', import.meta.url)), false);
});

test('the remember-a-speech-without-memorizing article is published with its Shanghai time and the site publisher', () => {
  const slug = 'remember-a-speech-without-memorizing';
  const store = 'https://apps.apple.com/app/oralo-ai-teleprompter/id6835449605';
  const copy = {
    zh: {
      hash: '8fd6b75c95f59ab29d5cc960ebbee499d4ee05fcbb07ed2917ddbc8cd42ae438',
      title: '演讲前想把稿子背下来，不如先记住顺序：用回忆卡和遮稿回想来排练',
      seoTitle: '演讲前想背稿？先记住顺序，再用遮稿回想检查 · Oralo',
      excerpt: '背下每一句，不等于记住了要讲的顺序。先分段、写下每段开头和必须说准的内容，再用遮稿回想讲一遍，看哪一段接不上。',
      limits: [
        '离一场汇报还有一两天，很多人会开始一遍遍读稿，想把整篇背下来。',
        '讨论范围是工作里的短分享、汇报和镜头口播，不是背诵比赛，也不是不看任何提示的即兴演讲。',
        '以下是教学示例，不是真实项目或真实会议记录。',
        '页面上的默认语速和示例预算只是可调起点，不是标准，也不保证不超时。',
        '不要把保密内容贴进网页。',
        '暂未在中国大陆 App Store 提供，原因是尚未完成备案。',
        '本稿不承诺在某个时间内记住一篇稿。'
      ],
      links: [
        'https://oralo.fun/zh/blog/speak-from-notes/',
        'https://oralo.fun/zh/blog/get-back-on-script/',
        'https://oralo.fun/zh/tools/speech-length/',
        'https://oralo.fun/zh/blog/cut-a-speech-to-time/',
        'https://oralo.fun/zh/tools/speech-preview/',
        'https://oralo.fun/zh/tools/teleprompter/',
        'https://oralo.fun/zh/voice-following/',
        'https://oralo.fun/zh/blog/on-camera-update/',
        store
      ]
    },
    en: {
      hash: '9ca828f66583afc0905583d4fd35073a08ad42a96a5739d204cb2f9b559f16f8',
      title: 'How to remember a speech without memorizing every line: recall cards and covered-script practice',
      seoTitle: 'How to remember a speech without memorizing it word for word · Oralo',
      excerpt: 'Knowing every sentence is not the same as knowing the order. Split the talk into parts, write the opening of each part and the lines that must be exact, then cover the script and speak from the recall card.',
      limits: [
        'A day or two before a work update, many people start reading the script again and again, hoping to memorize all of it.',
        'In front of people, the stall often comes at “what comes next?”',
        'The scope is short work presentations, status updates, and on-camera briefings. It is not a memorization contest, and it is not an improvised talk with no prompts at all.',
        'The following is a teaching example, not a real project or a real meeting record.',
        'The default rate and the example budgets on the page are adjustable starting points.',
        'Do not paste confidential text into a web page.',
        'Oralo is not yet available on the App Store in mainland China, because the required filing is not complete.',
        'This article does not promise that you will remember a script within a set time.',
        'confirm their team’s contact by this Friday'
      ],
      links: [
        'https://oralo.fun/en/blog/speak-from-notes/',
        'https://oralo.fun/en/blog/get-back-on-script/',
        'https://oralo.fun/en/tools/speech-length/',
        'https://oralo.fun/en/blog/cut-a-speech-to-time/',
        'https://oralo.fun/en/tools/speech-preview/',
        'https://oralo.fun/en/tools/teleprompter/',
        'https://oralo.fun/en/voice-following/',
        'https://oralo.fun/en/blog/on-camera-update/',
        store
      ]
    }
  };
  for (const lang of ['zh', 'en']) {
    const source = read(`src/content/blog/${slug}.${lang}.md`);
    const body = source.replace(/^---\n[\s\S]*?\n---\n/, '').replace(/^\n/, '');
    assert.equal(createHash('sha256').update(body).digest('hex'), copy[lang].hash);
    assert.match(source, /^status: published$/m);
    assert.match(source, /^reviewStatus: approved$/m);
    assert.match(source, /^draftedAt: 2026-12-09$/m);
    assert.match(source, new RegExp(`^datePublished: ${recallPublishedPattern}$`, 'm'));
    assert.match(source, new RegExp(`^dateModified: ${releaseModifiedPattern}$`, 'm'));
    assert.notEqual(recallPublishedAt, '2026-12-09');
    assert.match(source, /^author: null$/m);
    assert.match(source, /^heroImage: null$/m);
    assert.doesNotMatch(source, /^author: (?!null$)/m);
    assert.doesNotMatch(source, /^datePublished: null$/m);
    assert.doesNotMatch(source, /^dateModified: null$/m);
    assert.doesNotMatch(source, /<!--|zh-article-|en-article-|内部交付说明|内部编辑说明|!\[|talk-slower|选题依据/);
    const route = `/${lang}/blog/${slug}/`;
    const html = read(`public${route}index.html`);
    const visible = html.replace(/<script\b[^>]*>[\s\S]*?<\/script>/g, '');
    const article = visible.match(/<article class="blog-article">([\s\S]*?)<\/article>/)[1];
    assert.equal((visible.match(/<h1\b/g) || []).length, 1);
    assert.match(visible, new RegExp(`<title>${copy[lang].seoTitle.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}</title>`));
    assert.match(visible, new RegExp(`<h1>${copy[lang].title.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}</h1>`));
    assert.match(article, new RegExp(copy[lang].excerpt.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')));
    assert.equal((article.match(/<h2\b/g) || []).length, 6);
    assert.equal((article.match(/<h3\b/g) || []).length, 4);
    assert.equal((article.match(/<figure\b/g) || []).length, 0);
    assert.equal((article.match(/<img\b/g) || []).length, 1);
    assert.match(article, /src="\/assets\/liwen-chen.jpg"/);
    assert.match(article, /LiWen Chen/);
    assert.match(article, /https:\/\/x\.com\/LiWen563/);
    assert.match(article, /https:\/\/github\.com\/CH563"/);
    const expectedLabel = publicationLabel(recallPublishedAt, lang);
    const times = [...article.matchAll(/<time datetime="([^"]+)">([^<]+)<\/time>/g)];
    assert.deepEqual(times.map(match => match[1]), [recallPublishedAt, releaseModifiedAt], lang);
    assert.deepEqual(times.map(match => match[2]), [expectedLabel, publicationLabel(releaseModifiedAt, lang)], lang);
    for (const label of times.map(match => match[2])) assert.doesNotMatch(label, /\+08:00|CST|UTC|GMT|时区/);
    assert.match(article, lang === 'zh' ? /发布于/ : /Published/);
    assert.match(article, lang === 'zh' ? /更新于/ : /Updated/);
    for (const sentence of copy[lang].limits) assert.ok(article.includes(sentence), sentence);
    for (const link of copy[lang].links) assert.match(article, new RegExp(`href="${link.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}"`));
    assert.deepEqual([...article.matchAll(/href="(https:\/\/apps\.apple\.com[^"]*)"/g)].map(match => match[1]), [store]);
    assert.doesNotMatch(article, /\?platform=|\?mt=12|platform=macos|visionOS|Apple Vision|badge-download|macos-v0|mac-store-badge|限免|价格|已测试成功|github\.com\/CH563\/oralo\/releases|talk-slower|dingtalk/);
    assert.doesNotMatch(html, /dingtalk-window-casting-teleprompter|钉钉|talk-slower/);
    assert.doesNotMatch(article, /内部交付说明|内部编辑说明|editorial-notes|contentId|reviewStatus|pending-editorial|datePublished:|heroImage|status: draft|author:|seoTitle:|```|:\s*null\b|\bnull\b|zh-article-|en-article-|Search Console|free_credit/);
    assert.doesNotMatch(html, /<meta name="robots" content="noindex, nofollow">|blog-draft-banner|编辑预览，尚未发布|Editorial preview\. Not published/);
    assert.match(html, /data-content-status="published"/);
    assert.match(html, /data-review-status="approved"/);
    assert.match(html, /data-drafted-at="2026-12-09"/);
    assert.doesNotMatch(html, /<time datetime="2026-12-09">/);
    assert.match(html, new RegExp(`<link rel="canonical" href="${origin}${route}">`));
    assert.match(html, new RegExp(`hreflang="zh-Hans" href="${origin}/zh/blog/${slug}/"`));
    assert.match(html, new RegExp(`hreflang="en" href="${origin}/en/blog/${slug}/"`));
    assert.match(html, new RegExp(`hreflang="x-default" href="${origin}/en/blog/${slug}/"`));
    assert.match(html, new RegExp(`href="/zh/blog/${slug}/"[^>]*data-language-link="zh"`));
    assert.match(html, new RegExp(`href="/en/blog/${slug}/"[^>]*data-language-link="en"`));
    const graph = JSON.parse(html.match(/<script id="site-structured-data" type="application\/ld\+json">([\s\S]*?)<\/script>/)[1]);
    const posting = graph['@graph'].find(node => node['@type'] === 'BlogPosting');
    assert.equal(posting.headline, copy[lang].title);
    assert.equal(posting.description, html.match(/<meta name="description" content="([^"]+)"/)[1]);
    assert.equal(posting.datePublished, recallPublishedAt);
    assert.equal(posting.dateModified, releaseModifiedAt);
    assert.deepEqual(posting.author, publisher);
    assert.equal(posting.url, `${origin}${route}`);
    assert.equal(posting.image, undefined);
    assert.equal(posting.publisher.name, 'Oralo');
    assert.ok(graph['@graph'].every(node => node['@type'] !== 'Person'));
    const index = read(`public/${lang}/blog/index.html`);
    const cards = [...index.matchAll(/<article class="blog-card">([\s\S]*?)<\/article>/g)].map(match => match[1]);
    assert.equal(cards.length, lang === 'zh' ? 17 : 16);
    assert.equal(cards.at(-2), cards.find(item => item.includes(`href="${route}"`)));
    assert.match(cards.at(-2), new RegExp(copy[lang].title.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')));
    assert.match(cards.at(-2), new RegExp(copy[lang].excerpt.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')));
    assert.equal((cards.at(-2).match(/<time\b/g) || []).length, 1);
    assert.ok(cards.at(-2).includes(`<time datetime="${recallPublishedAt}">${publicationLabel(recallPublishedAt, lang)}</time>`));
    assert.match(cards.at(-2), lang === 'zh' ? /发布于/ : /Published/);
    assert.doesNotMatch(cards.at(-2), /blog-draft-banner|blog-byline|更新于|Updated|<time datetime="2026-12-09">/);
    assert.match(cards.at(-3), /replace-um-with-a-pause/);
    assert.match(cards.at(-1), /pronunciation-notes-for-your-script/);
    const sitemap = read('public/sitemap.xml');
    assert.match(sitemap, new RegExp(`<loc>${origin}${route}</loc><lastmod>${releaseModifiedPattern}</lastmod>`));
    assert.doesNotMatch(sitemap, /<lastmod>2026-12-09<\/lastmod>|talk-slower|remember-a-speech-without-memorizing\/[^<]/);
  }
  assert.ok(read('public/sitemap.xml').includes(`<loc>${origin}/zh/blog/</loc><lastmod>${read('src/content/blog/pronunciation-notes-for-your-script.zh.md').match(/^datePublished: (.+)$/m)[1]}</lastmod>`));
  assert.ok(read('public/sitemap.xml').includes(`<loc>${origin}/en/blog/</loc><lastmod>${read('src/content/blog/pronunciation-notes-for-your-script.en.md').match(/^datePublished: (.+)$/m)[1]}</lastmod>`));
  assert.equal(existsSync(new URL('../src/content/blog/talk-slower.zh.md', import.meta.url)), false);
  assert.equal(existsSync(new URL('../src/content/blog/talk-slower.en.md', import.meta.url)), false);
  assert.equal(existsSync(new URL('../public/zh/blog/talk-slower/index.html', import.meta.url)), false);
  assert.equal(existsSync(new URL('../public/en/blog/talk-slower/index.html', import.meta.url)), false);
});

test('the pronunciation-notes-for-your-script article is published with its Shanghai time and the site publisher', () => {
  const slug = 'pronunciation-notes-for-your-script';
  const store = 'https://apps.apple.com/app/oralo-ai-teleprompter/id6835449605';
  const copy = {
    zh: {
      hash: '88ce80a5984e633bedc8ead423827aff83626767399e735b1e1d33864874732a',
      title: '汇报前拿不准的读音，怎样在稿上标出来：人名、多音字和英文术语',
      seoTitle: '汇报前给讲稿标读音：人名、多音字和英文术语 · Oralo',
      excerpt: '不要给整篇稿注音。先找出开口会犹豫的人名、多音字、术语和缩写，确认采用哪种读法，只标这几处，再把含这些词的句子单独出声练一遍。',
      category: '人名和地名。',
      limits: [
        '讲稿在屏幕上看着很顺，一开口，却在一个同事的姓、一个多音字或一个英文缩写前停了一下。',
        '讨论范围是工作汇报、现场分享和镜头口播前的准备，不是发音教学，也不讨论某种读法是否符合某个方言或口音标准。',
        '以下是教学示例，不是真实项目或真实会议记录。',
        '不要把保密内容贴进网页。',
        '暂未在中国大陆 App Store 提供，原因是尚未完成备案。',
        '本稿不提供临场补救的固定说法，按场合自己判断。'
      ],
      links: [
        'https://oralo.fun/zh/tools/speech-preview/',
        'https://oralo.fun/zh/tools/teleprompter/',
        'https://oralo.fun/zh/voice-following/',
        'https://apps.apple.com/app/oralo-ai-teleprompter/id6835449605',
        'https://oralo.fun/zh/blog/remember-a-speech-without-memorizing/'
      ]
    },
    en: {
      hash: '5863136d6105766aed687ee0bd358baa43cee8e5a5706d4f139352f753bcd8c0',
      title: 'How to mark pronunciation in your script: names, tricky words, and acronyms before a presentation',
      seoTitle: 'How to mark pronunciation in your script before a presentation · Oralo',
      excerpt: 'Do not add pronunciation notes to the whole script. Find the names, terms, and acronyms that make you hesitate, decide how you will say them, mark only those words, and rehearse the sentences that contain them.',
      category: 'People’s names and place names.',
      limits: [
        'A script can look smooth on screen, and then you pause for a beat at a colleague’s name, an unfamiliar term, or an acronym.',
        'The scope is preparation for work updates, live talks, and on-camera briefings.',
        'The following is a teaching example, not a real project or a real meeting record.',
        'Do not paste confidential text into a web page.',
        'Oralo is not yet available on the App Store in mainland China, because the required filing is not complete.',
        'This article does not give a fixed recovery line; judge it by the occasion.'
      ],
      links: [
        'https://oralo.fun/en/tools/speech-preview/',
        'https://oralo.fun/en/tools/teleprompter/',
        'https://oralo.fun/en/voice-following/',
        'https://apps.apple.com/app/oralo-ai-teleprompter/id6835449605',
        'https://oralo.fun/en/blog/remember-a-speech-without-memorizing/'
      ]
    }
  };
  for (const lang of ['zh', 'en']) {
    const source = read(`src/content/blog/${slug}.${lang}.md`);
    const body = source.replace(/^---\n[\s\S]*?\n---\n/, '').replace(/^\n/, '');
    assert.equal(createHash('sha256').update(body).digest('hex'), copy[lang].hash);
    assert.match(source, /^status: published$/m);
    assert.match(source, /^reviewStatus: approved$/m);
    assert.match(source, /^draftedAt: 2026-12-10$/m);
    assert.match(source, new RegExp(`^datePublished: ${pronunciationPublishedPattern}$`, 'm'));
    assert.match(source, new RegExp(`^dateModified: ${releaseModifiedPattern}$`, 'm'));
    assert.notEqual(pronunciationPublishedAt, '2026-12-10');
    assert.match(source, /^author: null$/m);
    assert.match(source, /^heroImage: null$/m);
    assert.doesNotMatch(source, /^author: (?!null$)/m);
    assert.doesNotMatch(source, /^datePublished: null$/m);
    assert.doesNotMatch(source, /^dateModified: null$/m);
    assert.doesNotMatch(source, /<!--|zh-article-|en-article-|内部交付说明|内部编辑说明|!\[|talk-slower|选题依据/);
    if (lang === 'zh') assert.match(source, /^- \*\*人名和地名。\*\*/m);
    if (lang === 'en') assert.match(source, /^- \*\*People’s names and place names\.\*\*/m);
    assert.doesNotMatch(source, /^   - /m);
    const route = `/${lang}/blog/${slug}/`;
    const html = read(`public${route}index.html`);
    const visible = html.replace(/<script\b[^>]*>[\s\S]*?<\/script>/g, '');
    const article = visible.match(/<article class="blog-article">([\s\S]*?)<\/article>/)[1];
    assert.equal((visible.match(/<h1\b/g) || []).length, 1);
    assert.match(visible, new RegExp(`<title>${copy[lang].seoTitle.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}</title>`));
    assert.match(visible, new RegExp(`<h1>${copy[lang].title.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}</h1>`));
    assert.match(article, new RegExp(copy[lang].excerpt.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')));
    assert.equal((article.match(/<h2\b/g) || []).length, 6);
    assert.equal((article.match(/<h3\b/g) || []).length, 4);
    assert.equal((article.match(/<figure\b/g) || []).length, 0);
    assert.equal((article.match(/<img\b/g) || []).length, 1);
    assert.match(article, /src="\/assets\/liwen-chen.jpg"/);
    assert.match(article, /LiWen Chen/);
    assert.match(article, /https:\/\/x\.com\/LiWen563/);
    assert.match(article, /https:\/\/github\.com\/CH563"/);
    const expectedLabel = publicationLabel(pronunciationPublishedAt, lang);
    const modifiedLabel = publicationLabel(releaseModifiedAt, lang);
    const times = [...article.matchAll(/<time datetime="([^"]+)">([^<]+)<\/time>/g)];
    assert.deepEqual(times.map(match => match[1]), [pronunciationPublishedAt, releaseModifiedAt], lang);
    assert.deepEqual(times.map(match => match[2]), [expectedLabel, modifiedLabel], lang);
    for (const label of times.map(match => match[2])) assert.doesNotMatch(label, /\+08:00|CST|UTC|GMT|时区/);
    assert.match(article, lang === 'zh' ? /发布于/ : /Published/);
    assert.match(article, lang === 'zh' ? /更新于/ : /Updated/);
    for (const sentence of copy[lang].limits) assert.ok(article.includes(sentence), sentence);
    for (const link of copy[lang].links) assert.match(article, new RegExp(`href="${link.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}"`));
    assert.deepEqual([...article.matchAll(/href="(https:\/\/apps\.apple\.com[^"]*)"/g)].map(match => match[1]), [store]);
    const categories = article.match(/<ul><li><strong>[\s\S]*?<\/ul>/g).find(list => list.includes(copy[lang].category));
    assert.equal((categories.match(/<li>/g) || []).length, 4, lang);
    assert.equal(categories.replace(/<[^>]+>/g, '').includes('-'), false, lang);
    assert.doesNotMatch(article, /\?platform=|\?mt=12|platform=macos|visionOS|Apple Vision|badge-download|macos-v0|mac-store-badge|限免|价格|已测试成功|github\.com\/CH563\/oralo\/releases|talk-slower|dingtalk/);
    assert.doesNotMatch(html, /dingtalk-window-casting-teleprompter|钉钉|talk-slower/);
    assert.doesNotMatch(article, /内部交付说明|内部编辑说明|editorial-notes|contentId|reviewStatus|pending-editorial|datePublished:|heroImage|status: draft|author:|seoTitle:|```|:\s*null\b|\bnull\b|zh-article-|en-article-|Search Console|free_credit/);
    assert.doesNotMatch(html, /<meta name="robots" content="noindex, nofollow">|blog-draft-banner|编辑预览，尚未发布|Editorial preview\. Not published/);
    assert.match(html, /data-content-status="published"/);
    assert.match(html, /data-review-status="approved"/);
    assert.match(html, /data-drafted-at="2026-12-10"/);
    assert.doesNotMatch(html, /<time datetime="2026-12-10">/);
    assert.match(html, new RegExp(`<link rel="canonical" href="${origin}${route}">`));
    assert.match(html, new RegExp(`hreflang="zh-Hans" href="${origin}/zh/blog/${slug}/"`));
    assert.match(html, new RegExp(`hreflang="en" href="${origin}/en/blog/${slug}/"`));
    assert.match(html, new RegExp(`hreflang="x-default" href="${origin}/en/blog/${slug}/"`));
    assert.match(html, new RegExp(`href="/zh/blog/${slug}/"[^>]*data-language-link="zh"`));
    assert.match(html, new RegExp(`href="/en/blog/${slug}/"[^>]*data-language-link="en"`));
    const graph = JSON.parse(html.match(/<script id="site-structured-data" type="application\/ld\+json">([\s\S]*?)<\/script>/)[1]);
    const posting = graph['@graph'].find(node => node['@type'] === 'BlogPosting');
    assert.equal(posting.headline, copy[lang].title);
    assert.equal(posting.description, html.match(/<meta name="description" content="([^"]+)"/)[1]);
    assert.equal(posting.datePublished, pronunciationPublishedAt);
    assert.equal(posting.dateModified, releaseModifiedAt);
    assert.deepEqual(posting.author, publisher);
    assert.equal(posting.url, `${origin}${route}`);
    assert.equal(posting.image, undefined);
    assert.equal(posting.publisher.name, 'Oralo');
    assert.ok(graph['@graph'].every(node => node['@type'] !== 'Person'));
    const index = read(`public/${lang}/blog/index.html`);
    const cards = [...index.matchAll(/<article class="blog-card">([\s\S]*?)<\/article>/g)].map(match => match[1]);
    assert.equal(cards.length, lang === 'zh' ? 17 : 16);
    assert.equal(cards.at(-1), cards.find(item => item.includes(`href="${route}"`)));
    assert.match(cards.at(-1), new RegExp(copy[lang].title.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')));
    assert.match(cards.at(-1), new RegExp(copy[lang].excerpt.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')));
    assert.equal((cards.at(-1).match(/<time\b/g) || []).length, 1);
    assert.ok(cards.at(-1).includes(`<time datetime="${pronunciationPublishedAt}">${publicationLabel(pronunciationPublishedAt, lang)}</time>`));
    assert.match(cards.at(-1), lang === 'zh' ? /发布于/ : /Published/);
    assert.doesNotMatch(cards.at(-1), /blog-draft-banner|blog-byline|更新于|Updated|<time datetime="2026-12-10">/);
    assert.match(cards.at(-2), /remember-a-speech-without-memorizing/);
    const sitemap = read('public/sitemap.xml');
    assert.match(sitemap, new RegExp(`<loc>${origin}${route}</loc><lastmod>${releaseModifiedPattern}</lastmod>`));
    assert.doesNotMatch(sitemap, /<lastmod>2026-12-10<\/lastmod>|talk-slower|pronunciation-notes-for-your-script\/[^<]/);
  }
  assert.ok(read('public/sitemap.xml').includes(`<loc>${origin}/zh/blog/</loc><lastmod>${read('src/content/blog/pronunciation-notes-for-your-script.zh.md').match(/^datePublished: (.+)$/m)[1]}</lastmod>`));
  assert.ok(read('public/sitemap.xml').includes(`<loc>${origin}/en/blog/</loc><lastmod>${read('src/content/blog/pronunciation-notes-for-your-script.en.md').match(/^datePublished: (.+)$/m)[1]}</lastmod>`));
  assert.equal((read('public/sitemap.xml').match(/<loc>/g) || []).length, 62);
  assert.equal(existsSync(new URL('../src/content/blog/talk-slower.zh.md', import.meta.url)), false);
  assert.equal(existsSync(new URL('../src/content/blog/talk-slower.en.md', import.meta.url)), false);
  assert.equal(existsSync(new URL('../public/zh/blog/talk-slower/index.html', import.meta.url)), false);
  assert.equal(existsSync(new URL('../public/en/blog/talk-slower/index.html', import.meta.url)), false);
});
