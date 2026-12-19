import test from 'node:test';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {readFileSync} from 'node:fs';
import {blogPublisher, publicationLabel, publisherMarkup, shanghaiParts} from '../scripts/blog-byline.mjs';

const modified = '2026-12-19T16:12:03+08:00';
const read = path => readFileSync(new URL(`../${path}`, import.meta.url));
const pages = [
  ['zh', 'five-minute-work-update', '2026-11-23T18:06:07+08:00', '2026年11月23日 18:06'],
  ['en', 'five-minute-work-update', '2026-11-23T18:06:07+08:00', 'Nov 23, 2026, 18:06'],
  ['zh', 'get-back-on-script', '2026-11-24T12:43:08+08:00', '2026年11月24日 12:43'],
  ['en', 'get-back-on-script', '2026-11-24T12:43:08+08:00', 'Nov 24, 2026, 12:43'],
  ['zh', 'dingtalk-window-casting-teleprompter', '2026-11-24T19:22:47+08:00', '2026年11月24日 19:22'],
  ['zh', 'from-slides-to-script', '2026-11-25T10:42:42+08:00', '2026年11月25日 10:42'],
  ['en', 'from-slides-to-script', '2026-11-25T10:42:42+08:00', 'Nov 25, 2026, 10:42'],
  ['zh', 'on-camera-update', '2026-11-26T10:36:00+08:00', '2026年11月26日 10:36'],
  ['en', 'on-camera-update', '2026-11-26T10:36:00+08:00', 'Nov 26, 2026, 10:36'],
  ['zh', 'one-minute-standup', '2026-11-27T10:19:31+08:00', '2026年11月27日 10:19'],
  ['en', 'one-minute-standup', '2026-11-27T10:19:31+08:00', 'Nov 27, 2026, 10:19']
];

test('publication labels use the Asia/Shanghai clock without shifting to the runtime zone', () => {
  assert.deepEqual(shanghaiParts('2026-11-23T18:06:07+08:00'), {year: 2026, month: 11, day: 23, hour: '18', minute: '06'});
  assert.equal(publicationLabel('2026-11-25T16:00:00Z', 'zh'), '2026年11月26日 00:00');
  assert.equal(publicationLabel('2026-11-25T16:00:00Z', 'en'), 'Nov 26, 2026, 00:00');
  assert.equal(publicationLabel('2026-11-25T10:42:42+08:00', 'zh'), '2026年11月25日 10:42');
  assert.equal(publicationLabel('2026-11-25T10:42:42+08:00', 'en'), 'Nov 25, 2026, 10:42');
  for (const label of ['2026年11月25日 10:42', 'Nov 25, 2026, 10:42']) {
    assert.doesNotMatch(label, /\+08:00|CST|UTC|GMT|时区/);
  }
});

test('every published article names LiWen Chen and shows the Shanghai time', () => {
  const avatar = read('public/assets/liwen-chen.jpg');
  assert.equal(avatar[0], 0xFF);
  assert.equal(avatar[1], 0xD8);
  assert.equal(createHash('sha256').update(avatar).digest('hex'), 'fa8e0458f975b4f896226f08c9263977fdf6e1d34963096faca0cbba07e0cf9e');
  assert.equal(blogPublisher.avatarWidth, 387);
  assert.equal(blogPublisher.avatarHeight, 387);
  for (const [lang, slug, iso, label] of pages) {
    const html = read(`public/${lang}/blog/${slug}/index.html`).toString();
    const visible = html.replace(/<script\b[^>]*>[\s\S]*?<\/script>/g, '');
    const byline = publisherMarkup(lang);
    assert.ok(visible.includes(byline), `${lang}/${slug}`);
    assert.ok(visible.includes(`<time datetime="${iso}">${label}</time>`), `${lang}/${slug}`);
    assert.equal((visible.match(new RegExp(`datetime="${iso.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}"`, 'g')) || []).length, 1, `${lang}/${slug}`);
    const timeText = visible.match(/<time datetime="[^"]+">([^<]+)<\/time>/)[1];
    assert.equal(timeText, label);
    assert.doesNotMatch(timeText, /\+08:00|CST|UTC|GMT|时区/);
    assert.doesNotMatch(visible, /dateModified|twitter\.com|platform\.twitter|widgets\.js/);
    assert.match(visible, /M18\.244 2\.25h3\.308/);
    assert.doesNotMatch(visible, /M23\.643/);
    const graph = JSON.parse(html.match(/<script id="site-structured-data" type="application\/ld\+json">([\s\S]*?)<\/script>/)[1]);
    const posting = graph['@graph'].find(node => node['@type'] === 'BlogPosting');
    assert.equal(posting.datePublished, iso);
    assert.equal(posting.dateModified, undefined);
    assert.deepEqual(posting.author, {
      '@type': 'Person',
      name: 'LiWen Chen',
      url: 'https://x.com/LiWen563',
      image: 'https://oralo.fun/assets/liwen-chen.jpg',
      sameAs: ['https://x.com/LiWen563', 'https://github.com/CH563']
    });
  }
  for (const lang of ['zh', 'en']) {
    const index = read(`public/${lang}/blog/index.html`).toString();
    const times = [...index.matchAll(/<time datetime="([^"]+)">([^<]+)<\/time>/g)];
    assert.ok(times.length >= 3, lang);
    for (const [, iso, label] of times) {
      assert.equal(label, publicationLabel(iso, lang));
      assert.doesNotMatch(label, /\+08:00|CST|UTC|GMT|时区/);
    }
    assert.doesNotMatch(index, /blog-byline|liwen-chen/);
  }
});

test('the short-presentation pages name LiWen Chen and show the Shanghai publication time', () => {
  const iso = '2026-11-30T11:08:45+08:00';
  for (const [lang, title] of [
    ['zh', '短分享怎样开场，让人马上听出这次要解决什么'],
    ['en', 'How to start a short presentation without a long warm-up']
  ]) {
    const html = read(`public/${lang}/blog/start-a-short-presentation/index.html`).toString();
    const visible = html.replace(/<script\b[^>]*>[\s\S]*?<\/script>/g, '');
    const label = publicationLabel(iso, lang);
    assert.ok(visible.includes(publisherMarkup(lang)), lang);
    assert.ok(visible.includes(title), lang);
    const times = [...visible.matchAll(/<time datetime="([^"]+)">([^<]+)<\/time>/g)];
    assert.deepEqual(times.map(match => [match[1], match[2]]), [[iso, label], [modified, publicationLabel(modified, lang)]], lang);
    for (const match of times) assert.doesNotMatch(match[2], /\+08:00|CST|UTC|GMT|时区/);
    const graph = JSON.parse(html.match(/<script id="site-structured-data" type="application\/ld\+json">([\s\S]*?)<\/script>/)[1]);
    const posting = graph['@graph'].find(node => node['@type'] === 'BlogPosting');
    assert.equal(posting.headline, title);
    assert.equal(posting.datePublished, iso);
    assert.equal(posting.dateModified, modified);
    assert.deepEqual(posting.author, {
      '@type': 'Person',
      name: 'LiWen Chen',
      url: 'https://x.com/LiWen563',
      image: 'https://oralo.fun/assets/liwen-chen.jpg',
      sameAs: ['https://x.com/LiWen563', 'https://github.com/CH563']
    });
    assert.ok(graph['@graph'].every(node => node['@type'] !== 'Person'));
  }
});

test('the closing pages name LiWen Chen and show the Shanghai publication time', () => {
  const iso = '2026-12-02T10:30:56+08:00';
  for (const [lang, title] of [
    ['zh', '短分享怎样收尾，让人听清结论和下一步'],
    ['en', 'How to end a short presentation without just saying thank you']
  ]) {
    const html = read(`public/${lang}/blog/end-a-short-presentation/index.html`).toString();
    const visible = html.replace(/<script\b[^>]*>[\s\S]*?<\/script>/g, '');
    const label = publicationLabel(iso, lang);
    assert.ok(visible.includes(publisherMarkup(lang)), lang);
    assert.ok(visible.includes(title), lang);
    const times = [...visible.matchAll(/<time datetime="([^"]+)">([^<]+)<\/time>/g)];
    assert.deepEqual(times.map(match => [match[1], match[2]]), [[iso, label], [modified, publicationLabel(modified, lang)]], lang);
    for (const match of times) assert.doesNotMatch(match[2], /\+08:00|CST|UTC|GMT|时区/);
    assert.match(html, /data-drafted-at="2026-12-02"/);
    assert.doesNotMatch(html, /<time datetime="2026-12-02">/);
    const graph = JSON.parse(html.match(/<script id="site-structured-data" type="application\/ld\+json">([\s\S]*?)<\/script>/)[1]);
    const posting = graph['@graph'].find(node => node['@type'] === 'BlogPosting');
    assert.equal(posting.headline, title);
    assert.equal(posting.datePublished, iso);
    assert.equal(posting.dateModified, modified);
    assert.deepEqual(posting.author, {
      '@type': 'Person',
      name: 'LiWen Chen',
      url: 'https://x.com/LiWen563',
      image: 'https://oralo.fun/assets/liwen-chen.jpg',
      sameAs: ['https://x.com/LiWen563', 'https://github.com/CH563']
    });
    assert.ok(graph['@graph'].every(node => node['@type'] !== 'Person'));
  }
});

test('the cutting pages name LiWen Chen and show the Shanghai publication time', () => {
  const iso = '2026-12-03T10:25:56+08:00';
  for (const [lang, title] of [
    ['zh', '时间不够时，怎样把讲稿删到能讲完'],
    ['en', 'How to cut a talk so it fits the time you have']
  ]) {
    const html = read(`public/${lang}/blog/cut-a-speech-to-time/index.html`).toString();
    const visible = html.replace(/<script\b[^>]*>[\s\S]*?<\/script>/g, '');
    const label = publicationLabel(iso, lang);
    assert.ok(visible.includes(publisherMarkup(lang)), lang);
    assert.ok(visible.includes(title), lang);
    const times = [...visible.matchAll(/<time datetime="([^"]+)">([^<]+)<\/time>/g)];
    assert.deepEqual(times.map(match => [match[1], match[2]]), [[iso, label], [modified, publicationLabel(modified, lang)]], lang);
    for (const match of times) assert.doesNotMatch(match[2], /\+08:00|CST|UTC|GMT|时区/);
    assert.match(html, /data-drafted-at="2026-12-03"/);
    assert.doesNotMatch(html, /<time datetime="2026-12-03">/);
    const graph = JSON.parse(html.match(/<script id="site-structured-data" type="application\/ld\+json">([\s\S]*?)<\/script>/)[1]);
    const posting = graph['@graph'].find(node => node['@type'] === 'BlogPosting');
    assert.equal(posting.headline, title);
    assert.equal(posting.datePublished, iso);
    assert.equal(posting.dateModified, modified);
    assert.deepEqual(posting.author, {
      '@type': 'Person',
      name: 'LiWen Chen',
      url: 'https://x.com/LiWen563',
      image: 'https://oralo.fun/assets/liwen-chen.jpg',
      sameAs: ['https://x.com/LiWen563', 'https://github.com/CH563']
    });
    assert.ok(graph['@graph'].every(node => node['@type'] !== 'Person'));
  }
});

test('the speak-from-notes pages name LiWen Chen and show the Shanghai publication time', () => {
  const iso = '2026-12-07T10:35:42+08:00';
  for (const [lang, title] of [
    ['zh', '怎样按要点讲，而不是把稿子念完'],
    ['en', 'How to speak from notes instead of reading the script']
  ]) {
    const html = read(`public/${lang}/blog/speak-from-notes/index.html`).toString();
    const visible = html.replace(/<script\b[^>]*>[\s\S]*?<\/script>/g, '');
    const label = publicationLabel(iso, lang);
    assert.ok(visible.includes(publisherMarkup(lang)), lang);
    assert.ok(visible.includes(title), lang);
    const times = [...visible.matchAll(/<time datetime="([^"]+)">([^<]+)<\/time>/g)];
    assert.deepEqual(times.map(match => [match[1], match[2]]), [[iso, label], [modified, publicationLabel(modified, lang)]], lang);
    for (const match of times) assert.doesNotMatch(match[2], /\+08:00|CST|UTC|GMT|时区/);
    assert.match(html, /data-drafted-at="2026-12-07"/);
    assert.doesNotMatch(html, /<time datetime="2026-12-07">/);
    const graph = JSON.parse(html.match(/<script id="site-structured-data" type="application\/ld\+json">([\s\S]*?)<\/script>/)[1]);
    const posting = graph['@graph'].find(node => node['@type'] === 'BlogPosting');
    assert.equal(posting.headline, title);
    assert.equal(posting.datePublished, iso);
    assert.equal(posting.dateModified, modified);
    assert.deepEqual(posting.author, {
      '@type': 'Person',
      name: 'LiWen Chen',
      url: 'https://x.com/LiWen563',
      image: 'https://oralo.fun/assets/liwen-chen.jpg',
      sameAs: ['https://x.com/LiWen563', 'https://github.com/CH563']
    });
    assert.ok(graph['@graph'].every(node => node['@type'] !== 'Person'));
  }
});

test('the remember-a-speech-without-memorizing pages name LiWen Chen and show the Shanghai publication time', () => {
  const iso = '2026-12-09T10:39:08+08:00';
  for (const [lang, title] of [
    ['zh', '演讲前想把稿子背下来，不如先记住顺序：用回忆卡和遮稿回想来排练'],
    ['en', 'How to remember a speech without memorizing every line: recall cards and covered-script practice']
  ]) {
    const html = read(`public/${lang}/blog/remember-a-speech-without-memorizing/index.html`).toString();
    const visible = html.replace(/<script\b[^>]*>[\s\S]*?<\/script>/g, '');
    const label = publicationLabel(iso, lang);
    assert.ok(visible.includes(publisherMarkup(lang)), lang);
    assert.ok(visible.includes(title), lang);
    const times = [...visible.matchAll(/<time datetime="([^"]+)">([^<]+)<\/time>/g)];
    assert.deepEqual(times.map(match => [match[1], match[2]]), [[iso, label], [modified, publicationLabel(modified, lang)]], lang);
    for (const match of times) assert.doesNotMatch(match[2], /\+08:00|CST|UTC|GMT|时区/);
    assert.match(html, /data-drafted-at="2026-12-09"/);
    assert.match(html, /data-review-status="approved"/);
    assert.doesNotMatch(html, /<time datetime="2026-12-09">/);
    const graph = JSON.parse(html.match(/<script id="site-structured-data" type="application\/ld\+json">([\s\S]*?)<\/script>/)[1]);
    const posting = graph['@graph'].find(node => node['@type'] === 'BlogPosting');
    assert.equal(posting.headline, title);
    assert.equal(posting.datePublished, iso);
    assert.equal(posting.dateModified, modified);
    assert.deepEqual(posting.author, {
      '@type': 'Person',
      name: 'LiWen Chen',
      url: 'https://x.com/LiWen563',
      image: 'https://oralo.fun/assets/liwen-chen.jpg',
      sameAs: ['https://x.com/LiWen563', 'https://github.com/CH563']
    });
    assert.ok(graph['@graph'].every(node => node['@type'] !== 'Person'));
  }
});

test('the pronunciation-notes-for-your-script pages name LiWen Chen and show the Shanghai publication time', () => {
  const iso = '2026-12-10T11:18:38+08:00';
  for (const [lang, title] of [
    ['zh', '汇报前拿不准的读音，怎样在稿上标出来：人名、多音字和英文术语'],
    ['en', 'How to mark pronunciation in your script: names, tricky words, and acronyms before a presentation']
  ]) {
    const html = read(`public/${lang}/blog/pronunciation-notes-for-your-script/index.html`).toString();
    const visible = html.replace(/<script\b[^>]*>[\s\S]*?<\/script>/g, '');
    const label = publicationLabel(iso, lang);
    const modifiedLabel = publicationLabel(modified, lang);
    assert.ok(visible.includes(publisherMarkup(lang)), lang);
    assert.ok(visible.includes(title), lang);
    const times = [...visible.matchAll(/<time datetime="([^"]+)">([^<]+)<\/time>/g)];
    assert.deepEqual(times.map(match => [match[1], match[2]]), [[iso, label], [modified, modifiedLabel]], lang);
    for (const match of times) assert.doesNotMatch(match[2], /\+08:00|CST|UTC|GMT|时区/);
    assert.match(html, /data-drafted-at="2026-12-10"/);
    assert.match(html, /data-review-status="approved"/);
    assert.doesNotMatch(html, /<time datetime="2026-12-10">/);
    const graph = JSON.parse(html.match(/<script id="site-structured-data" type="application\/ld\+json">([\s\S]*?)<\/script>/)[1]);
    const posting = graph['@graph'].find(node => node['@type'] === 'BlogPosting');
    assert.equal(posting.headline, title);
    assert.equal(posting.datePublished, iso);
    assert.equal(posting.dateModified, modified);
    assert.deepEqual(posting.author, {
      '@type': 'Person',
      name: 'LiWen Chen',
      url: 'https://x.com/LiWen563',
      image: 'https://oralo.fun/assets/liwen-chen.jpg',
      sameAs: ['https://x.com/LiWen563', 'https://github.com/CH563']
    });
    assert.ok(graph['@graph'].every(node => node['@type'] !== 'Person'));
  }
});

test('the replace-um-with-a-pause pages name LiWen Chen and show the Shanghai publication time', () => {
  const iso = '2026-12-08T11:38:09+08:00';
  for (const [lang, title] of [
    ['zh', '汇报时嘴里的「嗯」「那个」，怎样换成停顿'],
    ['en', 'How to replace “um” with a pause in a work update']
  ]) {
    const html = read(`public/${lang}/blog/replace-um-with-a-pause/index.html`).toString();
    const visible = html.replace(/<script\b[^>]*>[\s\S]*?<\/script>/g, '');
    const label = publicationLabel(iso, lang);
    assert.ok(visible.includes(publisherMarkup(lang)), lang);
    assert.ok(visible.includes(title), lang);
    const times = [...visible.matchAll(/<time datetime="([^"]+)">([^<]+)<\/time>/g)];
    assert.deepEqual(times.map(match => [match[1], match[2]]), [[iso, label], [modified, publicationLabel(modified, lang)]], lang);
    for (const match of times) assert.doesNotMatch(match[2], /\+08:00|CST|UTC|GMT|时区/);
    assert.match(html, /data-drafted-at="2026-12-08"/);
    assert.match(html, /data-review-status="approved"/);
    assert.doesNotMatch(html, /<time datetime="2026-12-08">/);
    const graph = JSON.parse(html.match(/<script id="site-structured-data" type="application\/ld\+json">([\s\S]*?)<\/script>/)[1]);
    const posting = graph['@graph'].find(node => node['@type'] === 'BlogPosting');
    assert.equal(posting.headline, title);
    assert.equal(posting.datePublished, iso);
    assert.equal(posting.dateModified, modified);
    assert.deepEqual(posting.author, {
      '@type': 'Person',
      name: 'LiWen Chen',
      url: 'https://x.com/LiWen563',
      image: 'https://oralo.fun/assets/liwen-chen.jpg',
      sameAs: ['https://x.com/LiWen563', 'https://github.com/CH563']
    });
    assert.ok(graph['@graph'].every(node => node['@type'] !== 'Person'));
  }
});
