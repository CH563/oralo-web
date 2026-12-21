import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';

const read = file => readFileSync(new URL(`../${file}`, import.meta.url), 'utf8');
const iosUrl = 'https://apps.apple.com/app/oralo-ai-teleprompter/id6835449605';
const macUrl = `${iosUrl}?platform=mac`;
const previewUrl = 'https://github.com/CH563/oralo/releases/tag/macos-v0.1.0-beta.12';
const zhPreview = '若仍需较早的测试预览版安装包，见 GitHub Release。预览版尚未通过 Apple 公证，且与 App Store 版本使用各自的本机存储；换用商店版前，请把重要讲稿导出为纯文本（不含注音和排练记录）。';
const enPreview = 'An earlier test preview remains on GitHub. It is not notarized, and it uses separate local storage from the App Store build. Export important scripts as plain text before switching; the export does not include pronunciation hints or rehearsal history.';

function visible(html) {
  return html
    .replace(/<script\b[^>]*>[\s\S]*?<\/script>/g, '')
    .replace(/\shref="[^"]*"/g, '')
    .replace(/<[^>]+>/g, '');
}
function hrefs(html, pattern) {
  const flags = pattern.flags.includes('g') ? pattern.flags : `${pattern.flags}g`;
  return [...html.matchAll(new RegExp(pattern.source, flags))].map(match => match[1]);
}

test('homepage Mac actions use the Mac App Store page, and the preview build stays secondary', () => {
  const pages = {
    zh: read('public/zh/index.html'),
    en: read('public/en/index.html')
  };
  for (const [lang, html] of Object.entries(pages)) {
    const text = visible(html);
    assert.deepEqual(hrefs(html, /<div class="announcement">[\s\S]*?<a href="([^"]+)"/), [macUrl]);
    assert.deepEqual(hrefs(html, /<header class="header wrap">[\s\S]*?<a class="button small" href="([^"]+)"/), [iosUrl]);
    assert.deepEqual(hrefs(html, /class="app-store-badge download-link" href="([^"]+)"/), [iosUrl]);
    assert.deepEqual(hrefs(html, /class="app-store-badge mac-store-badge" href="([^"]+)"/g), [macUrl, macUrl]);
    assert.equal((html.match(/class="mac-download"/g) || []).length, 0);
    assert.doesNotMatch(html, /badge-download-on-the-mac-app-store-cn\.svg|Download_on_the_Mac_App_Store_Badge_CNSC/);
    const badges = [...html.matchAll(/<a class="app-store-badge mac-store-badge" href="[^"]+">([\s\S]*?)<\/a>/g)].map(match => match[1]);
    assert.equal(badges.length, 2);
    for (const badge of badges) {
      assert.match(badge, /src="\/assets\/badge-download-on-the-mac-app-store\.svg"/);
      assert.equal((badge.match(/<img\b/g) || []).length, 1);
      assert.doesNotMatch(badge, /↗|<svg|mac-link-arrow/);
    }
    const heroActions = html.match(/<div class="download-actions hero-download-actions">([\s\S]*?)<\/div>/)[1];
    assert.ok(heroActions.indexOf('app-store-badge download-link') < heroActions.indexOf('app-store-badge mac-store-badge'));
    if (lang === 'zh') assert.ok(heroActions.indexOf('app-store-badge mac-store-badge') < heroActions.indexOf('class="source-link"'));
    else {
      assert.doesNotMatch(heroActions, /source-link/);
      assert.match(html, /id="about-oralo"[\s\S]*class="source-link" href="https:\/\/github\.com\/CH563\/oralo"/);
    }
    assert.match(html, /id="download"[\s\S]*class="button download-link"[\s\S]*class="app-store-badge mac-store-badge"/);
    assert.deepEqual(hrefs(html, /class="mac-release-link" href="([^"]+)"/), [macUrl]);
    assert.deepEqual(hrefs(html, /class="button download-link" href="([^"]+)"/), [iosUrl]);
    assert.deepEqual(hrefs(html, /class="source-link" href="([^"]+)"/), ['https://github.com/CH563/oralo']);
    assert.equal((html.match(new RegExp(previewUrl.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'g')) || []).length, 1);
    assert.match(html, new RegExp(`<p class="mac-release-note">[\\s\\S]*href="${previewUrl.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}"`));
    assert.ok(text.includes(lang === 'zh' ? zhPreview : enPreview));
    assert.ok(text.includes(lang === 'zh' ? '原因是尚未完成备案' : 'because the required filing has not been completed'));
    assert.ok(text.includes(lang === 'zh' ? '暂未在中国大陆 App Store 提供' : 'not currently available on the App Store in mainland China'));
    assert.doesNotMatch(text, /Apple silicon|Intel|0\.1\.0 \(12\)|platform=macos|\?mt=12|visionOS|Apple Vision|Not verified for macOS|尚未通过验证/);
    assert.doesNotMatch(text, /测试预览版现已开放|前往 GitHub 下载预览版|当前为测试预览版|Mac test preview|Test preview|Get the preview on GitHub|not yet notarized by Apple|not publicly available/);
    // Only original screenshot captions should retain the earlier build number.
    assert.equal((text.match(/(?<![.\d])1\.0\b/g) || []).length, lang === 'en' ? (text.match(/Oralo 1\.0 \(14\)/g) || []).length : 0);
  }
  const zh = visible(pages.zh);
  const en = visible(pages.en);
  assert.ok(zh.includes('在 App Store 查看 Mac 版 ↗'));
  assert.ok(zh.includes('下载 Mac 版'));
  assert.ok(pages.zh.includes('alt="在 Mac App Store 下载"'));
  assert.ok(en.includes('View on the App Store ↗'));
  assert.ok(en.includes('Get it on the App Store'));
  assert.ok(pages.en.includes('alt="Download on the Mac App Store"'));
  const badge = read('public/assets/badge-download-on-the-mac-app-store.svg');
  assert.match(badge, /<title>Download_on_the_Mac_App_Store_Badge_US-UK_RGB_blk_092917<\/title>/);
  assert.match(badge, /width="156\.10054" height="40"/);
  assert.doesNotMatch(badge, /CNSC|rotate|animation/);
  assert.equal(JSON.parse(read('src/content/product.json')).macStoreUrl, macUrl);
});

test('support and the updated articles no longer present the preview as the current Mac download', () => {
  const support = read('public/support/index.html');
  const supportText = visible(support);
  assert.equal((support.match(new RegExp(`href="${macUrl.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}"`, 'g')) || []).length, 2);
  assert.equal((support.match(new RegExp(`href="${previewUrl.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}"`, 'g')) || []).length, 2);
  assert.ok(supportText.includes(macUrl));
  assert.ok(supportText.includes(zhPreview));
  assert.ok(supportText.includes(enPreview));
  assert.ok(supportText.includes('原因是尚未完成备案'));
  assert.ok(supportText.includes('because the required filing has not been completed'));
  assert.doesNotMatch(supportText, /正在准备中，暂未在商店公开发布|not publicly available there yet|Mac testing preview is available/);

  const slidesZh = visible(read('public/zh/blog/from-slides-to-script/index.html'));
  const slidesEn = visible(read('public/en/blog/from-slides-to-script/index.html'));
  const dingtalk = visible(read('public/zh/blog/dingtalk-window-casting-teleprompter/index.html'));
  assert.ok(slidesZh.includes('并在 App Store 可用地区提供 Mac 版。暂未在中国大陆 App Store 提供，原因是尚未完成备案。'));
  assert.ok(slidesZh.includes('那篇文章以当时的预览条件为准，不代表所有会议软件或正式 Mac 版已经同样验收。'));
  assert.doesNotMatch(slidesZh, /测试预览版还不是 App Store 中的正式 Mac 产品|Mac 测试预览版/);
  assert.ok(slidesEn.includes('where the App Store listing is available, for Mac. It is not currently available on the App Store in mainland China.'));
  assert.doesNotMatch(slidesEn, /Mac test preview|not a finished Mac App Store product/);
  assert.ok(dingtalk.includes('可在 App Store 可用地区下载 Oralo 的 Mac 版。暂未在中国大陆 App Store 提供，原因是尚未完成备案。'));
  assert.ok(dingtalk.includes('并以当时预览里实际看到的画面为准'));
  assert.doesNotMatch(dingtalk, /macOS 测试预览版|macos-v0/);
  for (const html of [slidesZh, slidesEn, dingtalk, supportText]) {
    assert.doesNotMatch(html, /Apple silicon|Intel|0\.1\.0 \(12\)|platform=macos|\?mt=12|visionOS|Apple Vision/);
  }
});
