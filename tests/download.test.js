import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';
const read = name => readFileSync(new URL(`../${name}`, import.meta.url), 'utf8');
const source = read('public/download.js');
const url = JSON.parse(read('src/content/product.json')).appStoreUrl;
function harness(clipboard) {
  let click;
  const events=[];
  const button = {hidden:true, disabled:false, dataset:{copied:'Copied',fallback:'Copy manually'}, addEventListener(event, handler) {assert.equal(event,'click'); click=handler;}};
  const link = {defaultValue:url, value:'Private script text must not be copied', focused:false, selected:false, focus(){this.focused=true;}, select(){this.selected=true;}};
  const status = {textContent:''};
  const elements = {'[data-copy-download]':button,'[data-download-link]':link,'[data-copy-status]':status};
  const panel = {querySelector(selector){assert.ok(selector in elements);return elements[selector];}};
  vm.runInNewContext(source, {Event,document:{dispatchEvent(event){events.push(event.type);},querySelectorAll(selector){assert.equal(selector,'[data-download]');return [panel];}}, navigator:{clipboard}});
  return {button,link,status,events,click:()=>click()};
}
test('download copy waits for a click, copies only the published URL and announces completion', async () => {
  const calls=[];
  const ui=harness({writeText:async text=>calls.push(text)});
  assert.deepEqual(calls,[]);
  assert.equal(ui.button.hidden,false);
  await ui.click();
  assert.deepEqual(calls,[url]);
  assert.deepEqual(ui.events,['oralo:store-link-copied']);
  assert.equal(ui.status.textContent,'Copied');
  assert.equal(ui.link.value,'Private script text must not be copied');
  assert.equal(ui.button.disabled,false);
});
test('denied or unavailable clipboard offers focused manual selection and allows a retry', async () => {
  for(const clipboard of [undefined,{writeText:async()=>{throw new Error('NotAllowedError');}}]) {
    const ui=harness(clipboard);
    await ui.click();
    assert.equal(ui.status.textContent,'Copy manually');
    assert.deepEqual(ui.events,[]);
    assert.equal(ui.link.focused,true);
    assert.equal(ui.link.selected,true);
    assert.equal(ui.button.disabled,false);
    await ui.click();
    assert.equal(ui.status.textContent,'Copy manually');
  }
});
test('tool and guide download areas name iPhone, iPad, and Mac, plus the mainland filing limit', () => {
  const store = 'https://apps.apple.com/app/oralo-ai-teleprompter/id6835449605';
  const mac = `${store}?platform=mac`;
  const qrRoutes = ['voice-following/', 'floating-prompt/', 'tools/speech-length/', 'tools/speech-preview/', 'tools/teleprompter/'];
  const copy = {
    zh: {
      scan: '用相机扫码，前往 App Store。请以所在地区商店显示的可用性和价格为准。暂未在中国大陆 App Store 提供，原因是尚未完成备案。',
      macLead: 'Mac 请使用 Mac App Store 链接：',
      filing: '暂未在中国大陆 App Store 提供，原因是尚未完成备案。',
      guide: '在 App Store 可用的地区，iPhone 与 iPad 需 iOS 18 及以上，下载后即可使用全部功能，无订阅。Mac 需 macOS 15 及以上，无订阅、无 App 内购买。'
    },
    en: {
      scan: 'Scan with your camera to open the App Store. Availability and pricing are those shown in your local store. The app is not currently available on the App Store in mainland China, because the required filing has not been completed.',
      macLead: 'On a Mac, use this Mac App Store link: ',
      filing: 'The app is not currently available on the App Store in mainland China, because the required filing has not been completed.',
      guide: 'Where the App Store listing is available, Oralo supports iPhone and iPad on iOS 18 or later. One download, all features. No subscriptions. Mac requires macOS 15 or later, with no subscriptions or in-app purchases.'
    }
  };
  for (const lang of ['zh', 'en']) {
    const home = read(`public/${lang}/index.html`);
    assert.equal((home.match(/id="download-transfer"/g) || []).length, 1);
    const homeTransfer = home.match(/<section id="download-transfer"[\s\S]*?<\/section>/)[0];
    assert.ok(homeTransfer.includes(lang === 'zh'
      ? '用相机扫码，前往 App Store 下载 iPhone 或 iPad 版。Mac 请使用上方的 Mac 商店链接。'
      : 'Scan with your camera to open the App Store for iPhone or iPad. On a Mac, use the Mac App Store link above.'));
    assert.doesNotMatch(homeTransfer, /download-mac-link|请以所在地区商店显示的可用性和价格为准|Availability and pricing are those shown in your local store/);
    for (const slug of qrRoutes) {
      const html = read(`public/${lang}/${slug}index.html`);
      const transfer = html.match(/<section id="download-transfer"[\s\S]*?<\/section>/)[0];
      assert.ok(transfer.includes(copy[lang].scan), slug);
      if (lang === 'en' && slug === 'tools/teleprompter/') {
        assert.ok(transfer.includes('On a Mac, open '), slug);
        assert.equal((transfer.match(new RegExp(`<a class="download-mac-link" href="${mac.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}">Oralo on the Mac App Store ↗</a>`, 'g')) || []).length, 1, slug);
        assert.equal(transfer.includes(`>${mac}<`), false, slug);
        assert.equal(transfer.includes(copy[lang].macLead), false, slug);
      } else {
        assert.ok(transfer.includes(copy[lang].macLead), slug);
      }
      if (lang === 'en' && slug === 'voice-following/') {
        assert.equal((transfer.match(new RegExp(`<a class="download-mac-link" href="${mac.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}">Download Oralo on the Mac App Store</a>`, 'g')) || []).length, 1, slug);
        assert.equal(transfer.includes(`>${mac}<`), false, slug);
      } else if (!(lang === 'en' && slug === 'tools/teleprompter/')) {
        assert.equal((transfer.match(new RegExp(`<a class="download-mac-link" href="${mac.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}">${mac.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}</a>`, 'g')) || []).length, 1, slug);
      }
      assert.equal((transfer.match(/href="https:\/\/apps\.apple\.com\/app\/oralo-ai-teleprompter\/id6835449605"/g) || []).length, 1, slug);
      assert.ok(transfer.includes(`value="${store}"`), slug);
      assert.doesNotMatch(transfer, /platform=macos|\?mt=12|mac-store-badge/);
      assert.doesNotMatch(html, /platform=macos|\?mt=12/);
      if (slug === 'tools/speech-length/' || slug === 'tools/speech-preview/') {
        assert.ok(html.includes(lang === 'zh'
          ? '在 App Store 可用的地区，可用 Oralo 在 iPhone、iPad 或 Mac 上排练与提词。暂未在中国大陆 App Store 提供，原因是尚未完成备案。'
          : 'Where the App Store listing is available, you can use Oralo to rehearse and follow a script on iPhone, iPad, or Mac. The app is not currently available on the App Store in mainland China, because the required filing has not been completed.'), slug);
        assert.ok(html.includes(copy[lang].filing), slug);
      }
      if (slug === 'tools/teleprompter/') {
        assert.ok(html.includes(lang === 'zh'
          ? '在 iPhone、iPad 和 Mac 上使用 Oralo App，提词会随你的讲话节奏前进。'
          : 'The browser tool scrolls at a fixed speed and clears when you close the tab.'));
      }
      if (slug === 'voice-following/' || slug === 'floating-prompt/') {
        assert.ok(html.includes(copy[lang].guide), slug);
        assert.ok(html.includes(lang === 'zh' ? '在 iPhone 或 iPad 上打开 Oralo' : 'Take Oralo to your iPhone or iPad'), slug);
      }
    }
    for (const kind of ['microphone-test', 'camera-test']) {
      const html = read(`public/${lang}/tools/${kind}/index.html`);
      assert.ok(html.includes(copy[lang].filing));
      assert.ok(html.includes(lang === 'zh'
        ? '在 App Store 可用的地区，支持 iPhone、iPad 与 Mac。暂未在中国大陆 App Store 提供，原因是尚未完成备案。价格与可用性以所在地区商店显示为准。'
        : 'Where the App Store listing is available, Oralo supports iPhone, iPad, and Mac. The app is not currently available on the App Store in mainland China, because the required filing has not been completed. Availability and pricing are those shown in your local store.'));
      assert.ok(html.includes(lang === 'zh'
        ? '网页测试不验证 App 内权限或语音跟随效果，使用前仍需在 App 内排练。'
        : 'This web test does not verify in-app permissions or voice-following performance. Rehearse in the app before presenting.'));
      assert.doesNotMatch(html, /id="download-transfer"|platform=mac|platform=macos|\?mt=12|mac-store-badge/);
      assert.ok(html.includes(`href="${store}"`));
    }
  }
});
test('download component has no clipboard-reading, script-input, storage or network path', () => {
  assert.doesNotMatch(source,/readText|navigator\.clipboard\.read\b|textarea|fetch\(|XMLHttpRequest|WebSocket|sendBeacon|localStorage|sessionStorage|indexedDB|innerHTML|eval\(/);
});
test('localized samples and desktop transfer remain usable without JavaScript', () => {
  const samples=JSON.parse(read('src/content/guide-samples.json'));
  const escape=text=>text.replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  for(const lang of ['en','zh']) {
    const txt=read(`public/samples/work-update-${lang}.txt`);
    assert.equal(txt,samples[lang].paragraphs.join('\n\n')+'\n');
    if(lang==='en') assert.doesNotMatch(txt,/\p{Script=Han}/u);
    for(const slug of ['', 'voice-following/', 'floating-prompt/', 'tools/speech-length/', 'tools/speech-preview/']) {
      const html=read(`public/${lang}/${slug}index.html`);
      assert.equal((html.match(/id="download-transfer"/g)||[]).length,1);
      assert.ok(html.includes(`value="${url}" readonly`));
      assert.ok(html.includes('src="/assets/app-store-qr.png"'));
      assert.match(html,/<button[^>]*data-copy-download[^>]* hidden>/);
      if(['voice-following/','floating-prompt/'].includes(slug)) {
        for(const paragraph of samples[lang].paragraphs)assert.ok(html.includes(escape(paragraph)));
        assert.ok(html.includes(`href="/samples/work-update-${lang}.txt" download=`));
        assert.equal((html.match(/class="guide-capture-source"/g)||[]).length,(html.match(/<figcaption>/g)||[]).length);
      }
    }
  }
});
