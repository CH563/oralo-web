import test from 'node:test';
import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {mkdtempSync, mkdirSync, symlinkSync, copyFileSync, rmSync, readFileSync, existsSync} from 'node:fs';
import {tmpdir} from 'node:os';
import path from 'node:path';

const root = path.resolve(new URL('..', import.meta.url).pathname);

function trackedFiles() {
  return execFileSync('git', ['ls-files', '-z'], {cwd: root}).toString().split('\0').filter(Boolean);
}

function localImports(file, seen = new Set()) {
  const relative = path.relative(root, file);
  if (seen.has(relative)) return seen;
  seen.add(relative);
  const source = readFileSync(file, 'utf8');
  for (const match of source.matchAll(/from\s+['"](\.[^'"]+)['"]/g)) {
    let target = path.normalize(path.join(path.dirname(file), match[1]));
    if (!path.extname(target)) target += '.mjs';
    localImports(target, seen);
  }
  return seen;
}

function uploadSet(files) {
  const directory = mkdtempSync(path.join(tmpdir(), 'oralo-vercel-upload-'));
  for (const file of files) {
    const destination = path.join(directory, file);
    mkdirSync(path.dirname(destination), {recursive: true});
    copyFileSync(path.join(root, file), destination);
  }
  copyFileSync(path.join(root, '.vercelignore'), path.join(directory, '.gitignore'));
  const git = ['-c', 'safe.directory=*', '-C', directory];
  execFileSync('git', [...git, 'init', '-q']);
  execFileSync('git', [...git, 'add', '-A']);
  return {
    directory,
    kept: execFileSync('git', [...git, 'ls-files', '-z']).toString().split('\0').filter(Boolean)
  };
}

test('the Vercel upload keeps every file npm run build imports and still builds', () => {
  const files = trackedFiles();
  const {directory, kept} = uploadSet(files);
  try {
    const imported = [...localImports(path.join(root, 'scripts/build-site.mjs'))];
    assert.deepEqual(imported.sort(), [
      'public/tools/speech-preview-core.js',
      'scripts/blog-byline.mjs',
      'scripts/build-site.mjs',
      'scripts/localize-site.mjs',
      'scripts/phonetics.mjs',
      'scripts/render-markdown.mjs',
      'scripts/structured-data.mjs',
      'src/content/device-tools.mjs',
      'src/content/phonetics.mjs'
    ]);
    for (const file of imported) assert.ok(kept.includes(file), `${file} would be removed by .vercelignore`);
    for (const file of [
      'src/content/locale-homes.json',
      'src/templates/home-languages.html',
      'src/content/i18n/markets.json', 'src/content/i18n/titles.json',
      ...['zh-hant','ja','ko'].map(lang=>'src/content/i18n/'+lang+'.json'),
      'src/templates/language-links.html',
      'public/home-locales.css',
      'src/content/phonetics.json',
      'src/templates/phonetics.html',
      'public/tools/phonetics.js',
      'public/tools/phonetics.css',
      'public/sounds/english/ee.mp3',
      'src/content/text-to-speech.json',
      'src/templates/text-to-speech.html',
      'public/tools/text-to-speech-core.js',
      'public/tools/text-to-speech.js',
      'public/tools/text-to-speech.css',
      'src/content/blog-index.json',
      'src/content/blog/five-minute-work-update.zh.md',
      'src/content/blog/five-minute-work-update.en.md',
      'src/content/blog/get-back-on-script.zh.md',
      'src/content/blog/get-back-on-script.en.md',
      'src/content/blog/dingtalk-window-casting-teleprompter.zh.md',
      'src/content/blog/from-slides-to-script.zh.md',
      'src/content/blog/from-slides-to-script.en.md',
      'src/content/blog/on-camera-update.zh.md',
      'src/content/blog/on-camera-update.en.md',
      'src/content/blog/one-minute-standup.zh.md',
      'src/content/blog/one-minute-standup.en.md',
      'src/content/blog/start-a-short-presentation.zh.md',
      'src/content/blog/start-a-short-presentation.en.md',
      'src/content/blog/end-a-short-presentation.zh.md',
      'src/content/blog/end-a-short-presentation.en.md',
      'src/content/blog/cut-a-speech-to-time.zh.md',
      'src/content/blog/cut-a-speech-to-time.en.md',
      'src/content/blog/speak-from-notes.zh.md',
      'src/content/blog/speak-from-notes.en.md',
      'src/content/blog/replace-um-with-a-pause.zh.md',
      'src/content/blog/replace-um-with-a-pause.en.md',
      'src/content/blog/remember-a-speech-without-memorizing.zh.md',
      'src/content/blog/remember-a-speech-without-memorizing.en.md',
      'src/content/blog/pronunciation-notes-for-your-script.zh.md',
      'src/content/blog/pronunciation-notes-for-your-script.en.md',
      'public/zh/blog/dingtalk-window-casting-teleprompter/dingtalk-window-casting-redacted.jpg',
      'public/zh/blog/dingtalk-window-casting-teleprompter/dingtalk-window-guide.png',
      'public/zh/blog/from-slides-to-script/from-slides-to-script-demo-audience-display-and-mac-prompter.jpg',
      'public/en/blog/from-slides-to-script/from-slides-to-script-demo-audience-display-and-mac-prompter.jpg',
      'public/zh/blog/from-slides-to-script/from-slides-to-script-demo-chart-slide-and-prompter.jpg',
      'public/en/blog/from-slides-to-script/from-slides-to-script-demo-chart-slide-and-prompter.jpg',
      'src/templates/device-tool.html',
      'public/assets/liwen-chen.jpg',
      'public/privacy/index.html',
      'public/support/index.html'
    ]) assert.ok(kept.includes(file), file);
    for (const file of [
      'scripts/build-unicode-data.mjs',
      'scripts/optimize-images.mjs',
      'scripts/optimize-videos.mjs',
      'scripts/generate-app-store-qr.swift',
      'tests/device-session.test.js'
    ]) {
      assert.ok(files.includes(file), `${file} is not tracked, so the ignore rule is untested`);
      assert.equal(kept.includes(file), false, `${file} is still in the Vercel upload`);
    }
    // Vercel installs production dependencies from the uploaded lockfile.
    assert.ok(JSON.parse(readFileSync(path.join(directory,'package.json'))).dependencies.parse5);
    symlinkSync(path.join(root,'node_modules'),path.join(directory,'node_modules'),'dir');
    execFileSync(process.execPath, ['scripts/build-site.mjs'], {cwd: directory, stdio: 'pipe'});
    for (const page of [
      'public/zh/blog/index.html',
      'public/en/blog/five-minute-work-update/index.html',
      'public/zh/blog/get-back-on-script/index.html',
      'public/en/blog/get-back-on-script/index.html',
      'public/zh/tools/microphone-test/index.html',
      'public/en/tools/camera-test/index.html'
    ]) assert.ok(existsSync(path.join(directory, page)), page);
    const article = readFileSync(path.join(directory, 'public/zh/blog/five-minute-work-update/index.html'), 'utf8');
    assert.doesNotMatch(article, /noindex, nofollow/);
    assert.match(article, /2026-11-23T18:06:07\+08:00/);
    assert.match(article, /900/);
    const second = readFileSync(path.join(directory, 'public/zh/blog/get-back-on-script/index.html'), 'utf8');
    assert.doesNotMatch(second, /noindex, nofollow|内部交付说明|内部编辑说明|\bnull\b|已测试成功/);
    assert.match(second, /2026-11-24T12:43:08\+08:00/);
    assert.match(second, /离稿发挥之后，怎样接回下一句/);
    assert.match(second, /虚构的内部分享教学示例/);
    const uploadedConfig = JSON.parse(readFileSync(path.join(directory, 'vercel.json'), 'utf8'));
    assert.ok(uploadedConfig.headers.some(entry => entry.source === '/:lang(zh|en|zh-hant|ja|ko)/blog/:slug((?!(?:five-minute-work-update|get-back-on-script|dingtalk-window-casting-teleprompter|from-slides-to-script|on-camera-update|one-minute-standup|start-a-short-presentation|teleprompter-for-youtube|teleprompter-for-presentations|teleprompter-for-podcasts|teleprompter-for-zoom|end-a-short-presentation|cut-a-speech-to-time|speak-from-notes|replace-um-with-a-pause|remember-a-speech-without-memorizing|pronunciation-notes-for-your-script)(?:/|$))[a-z0-9-]+)'));
    const dingtalk = readFileSync(path.join(directory, 'public/zh/blog/dingtalk-window-casting-teleprompter/index.html'), 'utf8');
    assert.doesNotMatch(dingtalk, /noindex, nofollow/);
    assert.match(dingtalk, /2026-11-24T19:22:47\+08:00/);
    assert.equal(existsSync(path.join(directory, 'public/en/blog/dingtalk-window-casting-teleprompter/index.html')), true);
    for (const lang of ['zh', 'en']) {
      const slides = readFileSync(path.join(directory, `public/${lang}/blog/from-slides-to-script/index.html`), 'utf8');
      assert.doesNotMatch(slides, /noindex, nofollow|内部交付说明|内部编辑说明|ready-for-publication|已测试成功|\bnull\b/);
      assert.match(slides, /2026-11-25T10:42:42\+08:00/);
      assert.match(slides, /from-slides-to-script-demo-audience-display-and-mac-prompter\.jpg/);
      assert.match(slides, /from-slides-to-script-demo-chart-slide-and-prompter\.jpg/);
      const camera = readFileSync(path.join(directory, `public/${lang}/blog/on-camera-update/index.html`), 'utf8');
      assert.doesNotMatch(camera, /noindex, nofollow|blog-draft-banner|内部交付说明|内部编辑说明|status: draft|已测试成功|\bnull\b/);
      assert.match(camera, /2026-11-26T10:36:00\+08:00/);
      assert.match(camera, /LiWen Chen/);
      assert.doesNotMatch(camera, /<figure class="blog-figure">/);
      if (lang === 'en') assert.doesNotMatch(camera, /dingtalk-window-casting-teleprompter/);
      const standup = readFileSync(path.join(directory, `public/${lang}/blog/one-minute-standup/index.html`), 'utf8');
      assert.doesNotMatch(standup, /noindex, nofollow|blog-draft-banner|内部交付说明|内部编辑说明|status: draft|已测试成功|\bnull\b/);
      assert.match(standup, /2026-11-27T10:19:31\+08:00/);
      assert.match(standup, /LiWen Chen/);
      assert.doesNotMatch(standup, /<figure class="blog-figure">/);
      if (lang === 'en') assert.doesNotMatch(standup, /dingtalk/);
      if (lang === 'zh') assert.match(standup, /\/zh\/blog\/dingtalk-window-casting-teleprompter\//);
      const opening = readFileSync(path.join(directory, `public/${lang}/blog/start-a-short-presentation/index.html`), 'utf8');
      assert.doesNotMatch(opening, /noindex, nofollow|blog-draft-banner|已测试成功|\bnull\b|status: draft|platform=mac|platform=macos|\?mt=12/);
      assert.ok(opening.includes('2026-11-30T11:08:45+08:00'));
      assert.match(opening, /LiWen Chen/);
      assert.ok(opening.includes('<time datetime="2026-11-30T11:08:45+08:00">'));
      assert.match(opening, /data-content-status="published"/);
      assert.match(opening, /data-review-status="approved"/);
      assert.match(opening, /data-drafted-at="2026-11-30"/);
      assert.match(opening, /https:\/\/apps\.apple\.com\/app\/oralo-ai-teleprompter\/id6835449605/);
      if (lang === 'en') assert.doesNotMatch(opening, /dingtalk/);
      if (lang === 'zh') assert.match(opening, /那篇文章以当时的预览条件为准/);
      const closing = readFileSync(path.join(directory, `public/${lang}/blog/end-a-short-presentation/index.html`), 'utf8');
      assert.doesNotMatch(closing, /noindex, nofollow|blog-draft-banner|已测试成功|\bnull\b|status: draft|platform=mac|platform=macos|\?mt=12/);
      assert.ok(closing.includes('2026-12-02T10:30:56+08:00'));
      assert.match(closing, /LiWen Chen/);
      assert.ok(closing.includes('<time datetime="2026-12-02T10:30:56+08:00">'));
      assert.match(closing, /data-content-status="published"/);
      assert.match(closing, /data-review-status="approved"/);
      assert.match(closing, /data-drafted-at="2026-12-02"/);
      assert.match(closing, /https:\/\/apps\.apple\.com\/app\/oralo-ai-teleprompter\/id6835449605/);
      if (lang === 'en') assert.doesNotMatch(closing, /dingtalk/);
      if (lang === 'zh') assert.match(closing, /文章里的操作以当时的预览条件为准/);
      const cutting = readFileSync(path.join(directory, `public/${lang}/blog/cut-a-speech-to-time/index.html`), 'utf8');
      assert.doesNotMatch(cutting, /noindex, nofollow|blog-draft-banner|已测试成功|\bnull\b|status: draft|platform=mac|platform=macos|\?mt=12/);
      assert.ok(cutting.includes('2026-12-03T10:25:56+08:00'));
      assert.match(cutting, /LiWen Chen/);
      assert.ok(cutting.includes('<time datetime="2026-12-03T10:25:56+08:00">'));
      assert.match(cutting, /src="\/assets\/liwen-chen.jpg"/);
      assert.match(cutting, /data-content-status="published"/);
      assert.match(cutting, /data-review-status="approved"/);
      assert.match(cutting, /data-drafted-at="2026-12-03"/);
      assert.doesNotMatch(cutting, /<time datetime="2026-12-03">/);
      assert.match(cutting, /https:\/\/apps\.apple\.com\/app\/oralo-ai-teleprompter\/id6835449605/);
      if (lang === 'en') assert.doesNotMatch(cutting, /dingtalk/);
      if (lang === 'zh') assert.match(cutting, /文章里的操作以当时的预览条件为准/);
      const notes = readFileSync(path.join(directory, `public/${lang}/blog/speak-from-notes/index.html`), 'utf8');
      assert.doesNotMatch(notes, /noindex, nofollow|blog-draft-banner|已测试成功|\bnull\b|status: draft|platform=mac|platform=macos|\?mt=12|talk-slower|dingtalk/);
      assert.ok(notes.includes('2026-12-07T10:35:42+08:00'));
      assert.match(notes, /LiWen Chen/);
      assert.ok(notes.includes('<time datetime="2026-12-07T10:35:42+08:00">'));
      assert.match(notes, /src="\/assets\/liwen-chen.jpg"/);
      assert.doesNotMatch(notes, /avatar-liwen/);
      assert.match(notes, /https:\/\/x\.com\/LiWen563/);
      assert.match(notes, /https:\/\/github\.com\/CH563"/);
      assert.match(notes, /data-content-status="published"/);
      assert.match(notes, /data-review-status="approved"/);
      assert.match(notes, /data-drafted-at="2026-12-07"/);
      assert.doesNotMatch(notes, /<time datetime="2026-12-07">/);
      assert.match(notes, /https:\/\/apps\.apple\.com\/app\/oralo-ai-teleprompter\/id6835449605/);
      assert.doesNotMatch(notes, /apps\.apple\.com[^"']*\?/);
      const pause = readFileSync(path.join(directory, `public/${lang}/blog/replace-um-with-a-pause/index.html`), 'utf8');
      assert.doesNotMatch(pause, /noindex, nofollow|blog-draft-banner|已测试成功|\bnull\b|status: draft|platform=mac|platform=macos|\?mt=12|talk-slower|dingtalk/);
      assert.ok(pause.includes('2026-12-08T11:38:09+08:00'));
      assert.match(pause, /LiWen Chen/);
      assert.ok(pause.includes('<time datetime="2026-12-08T11:38:09+08:00">'));
      assert.match(pause, /src="\/assets\/liwen-chen.jpg"/);
      assert.match(pause, /https:\/\/x\.com\/LiWen563/);
      assert.match(pause, /https:\/\/github\.com\/CH563"/);
      assert.match(pause, /data-content-status="published"/);
      assert.match(pause, /data-review-status="approved"/);
      assert.match(pause, /data-drafted-at="2026-12-08"/);
      assert.doesNotMatch(pause, /<time datetime="2026-12-08">/);
      assert.match(pause, /https:\/\/apps\.apple\.com\/app\/oralo-ai-teleprompter\/id6835449605/);
      assert.doesNotMatch(pause, /apps\.apple\.com[^"']*\?/);
      if (lang === 'zh') assert.match(pause, /汇报时嘴里的「嗯」「那个」，怎样换成停顿/);
      if (lang === 'en') assert.match(pause, /How to replace “um” with a pause in a work update/);
      const recall = readFileSync(path.join(directory, `public/${lang}/blog/remember-a-speech-without-memorizing/index.html`), 'utf8');
      assert.doesNotMatch(recall, /noindex, nofollow|blog-draft-banner|已测试成功|\bnull\b|status: draft|platform=mac|platform=macos|\?mt=12|talk-slower|dingtalk/);
      assert.ok(recall.includes('2026-12-09T10:39:08+08:00'));
      assert.match(recall, /LiWen Chen/);
      assert.ok(recall.includes('<time datetime="2026-12-09T10:39:08+08:00">'));
      assert.match(recall, /src="\/assets\/liwen-chen.jpg"/);
      assert.match(recall, /https:\/\/x\.com\/LiWen563/);
      assert.match(recall, /https:\/\/github\.com\/CH563"/);
      assert.match(recall, /data-content-status="published"/);
      assert.match(recall, /data-review-status="approved"/);
      assert.match(recall, /data-drafted-at="2026-12-09"/);
      assert.doesNotMatch(recall, /<time datetime="2026-12-09">/);
      assert.match(recall, /https:\/\/apps\.apple\.com\/app\/oralo-ai-teleprompter\/id6835449605/);
      assert.doesNotMatch(recall, /apps\.apple\.com[^"']*\?/);
      if (lang === 'zh') assert.match(recall, /演讲前想把稿子背下来，不如先记住顺序：用回忆卡和遮稿回想来排练/);
      if (lang === 'en') assert.match(recall, /How to remember a speech without memorizing every line: recall cards and covered-script practice/);
      const pronunciation = readFileSync(path.join(directory, `public/${lang}/blog/pronunciation-notes-for-your-script/index.html`), 'utf8');
      assert.doesNotMatch(pronunciation, /noindex, nofollow|blog-draft-banner|已测试成功|\bnull\b|status: draft|platform=mac|platform=macos|\?mt=12|talk-slower|dingtalk/);
      assert.ok(pronunciation.includes('2026-12-10T11:18:38+08:00'));
      assert.match(pronunciation, /LiWen Chen/);
      assert.ok(pronunciation.includes('<time datetime="2026-12-10T11:18:38+08:00">'));
      assert.match(pronunciation, /src="\/assets\/liwen-chen.jpg"/);
      assert.match(pronunciation, /https:\/\/x\.com\/LiWen563/);
      assert.match(pronunciation, /https:\/\/github\.com\/CH563"/);
      assert.match(pronunciation, /data-content-status="published"/);
      assert.match(pronunciation, /data-review-status="approved"/);
      assert.match(pronunciation, /data-drafted-at="2026-12-10"/);
      assert.doesNotMatch(pronunciation, /<time datetime="2026-12-10">/);
      assert.match(pronunciation, /https:\/\/apps\.apple\.com\/app\/oralo-ai-teleprompter\/id6835449605/);
      assert.doesNotMatch(pronunciation, /apps\.apple\.com[^"']*\?/);
      if (lang === 'zh') assert.match(pronunciation, /汇报前拿不准的读音，怎样在稿上标出来：人名、多音字和英文术语/);
      if (lang === 'en') assert.match(pronunciation, /How to mark pronunciation in your script: names, tricky words, and acronyms before a presentation/);
    }
  } finally {
    rmSync(directory, {recursive: true, force: true});
  }
});
