import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync,existsSync} from 'node:fs';
import {PrompterClock,formatElapsed} from '../public/tools/teleprompter-clock.js';
const read = file => readFileSync(new URL('../'+file,import.meta.url),'utf8');

test('scrolling covers the same distance at different display refresh rates',()=>{
  const run = interval => {const c=new PrompterClock();c.start(0);for(let i=interval;i<=1000;i+=interval)c.tick(i,35,1000);return c;};
  const fast=run(10),slow=run(50);
  assert.ok(Math.abs(fast.position-35)<.001);assert.ok(Math.abs(slow.position-fast.position)<.001);
  assert.equal(fast.elapsed,1000);
});
test('countdown holds the script, and paused time never advances it',()=>{
  const c=new PrompterClock();c.start(0,3);
  for(let i=100;i<=2900;i+=100)c.tick(i,40,1000);
  assert.equal(c.state,'countdown');assert.equal(c.position,0);assert.equal(c.elapsed,0);
  c.tick(3000,40,1000);c.tick(3100,40,1000);assert.equal(c.position,4);
  c.pause();c.tick(20000,40,1000);assert.equal(c.position,4);
  c.start(20000,3);c.tick(20100,40,1000);assert.equal(c.position,8);assert.equal(c.elapsed,200);
});
test('a cancelled countdown stays still and can resume without a stale timer',()=>{
  const c=new PrompterClock();c.start(0,3);c.tick(100,20,200);c.pause();
  c.tick(10000,20,200);assert.equal(c.position,0);
  c.start(10000,3);c.tick(10100,20,200);assert.equal(c.state,'playing');assert.equal(c.position,2);
});
test('seeking is bounded and reaching the end stops and allows a fresh take',()=>{
  const c=new PrompterClock();c.seek(-10,100);assert.equal(c.position,0);c.seek(1000,100);assert.equal(c.position,100);
  c.start(0);c.tick(100,30,100);assert.equal(c.state,'finished');assert.equal(c.position,100);
  c.start(200,0);assert.equal(c.position,0);assert.equal(c.elapsed,0);
  c.tick(300,30,100);assert.equal(c.position,3);
  c.reset();assert.equal(c.state,'idle');assert.equal(c.elapsed,0);assert.equal(c.position,0);
});
test('a suspended frame does not jump through the script',()=>{
  const c=new PrompterClock();c.start(0);c.tick(60000,50,5000);assert.equal(c.position,5);
  assert.equal(formatElapsed(61000),'01:01');
});
test('the browser tool is script-local and its headers allow only GA connections and forbid device access',()=>{
  const js=read('public/tools/teleprompter.js');
  assert.doesNotMatch(js,/fetch\(|XMLHttpRequest|sendBeacon|localStorage|sessionStorage|indexedDB|innerHTML|getUserMedia|SpeechRecognition/);
  assert.match(js,/text\.textContent/);
  const config=JSON.parse(read('vercel.json'));
  const headers=config.headers.find(e=>e.source==='/(zh|en|zh-hant|ja|ko)/tools/teleprompter(.*)').headers;
  assert.match(headers.find(e=>e.key==='Content-Security-Policy').value,/connect-src https:\/\/www\.googletagmanager\.com https:\/\/\*\.google-analytics\.com;/);
  assert.match(config.headers[0].headers.find(e=>e.key==='Permissions-Policy').value,/camera=\(\), microphone=\(\)/);
});
test('both tools and all eight guides have reachable local links, language-matched images, metadata and sitemap entries',()=>{
 const sitemap=read('public/sitemap.xml');
 for(const lang of ['en','zh']){
  const route=`/${lang}/tools/teleprompter/`;
  const html=read(`public${route}index.html`);
  assert.ok(sitemap.includes(`<loc>https://oralo.fun${route}</loc>`));
  assert.ok(read(`public/${lang}/index.html`).includes(`href="${route}"`));
  assert.ok(html.includes(`href="/${lang==='en'?'zh':'en'}/tools/teleprompter/"`));
  assert.match(html,/id="prompter-play"[^>]*disabled/);
  const copy=JSON.parse(html.match(/id="prompter-copy">([\s\S]*?)<\/script>/)[1]);
  assert.ok(lang==='zh'?/[\u4e00-\u9fff]/.test(copy.sample):!/\p{Script=Han}/u.test(copy.sample));
  for(const topic of ['youtube','presentations','podcasts','zoom']){
   const articleRoute=`/${lang}/blog/teleprompter-for-${topic}/`;
   const article=read(`public${articleRoute}index.html`);
   assert.ok(article.includes(`href="https://oralo.fun${route}"`));
   assert.ok(html.includes(`href="${articleRoute}"`));
   assert.ok(sitemap.includes(`<loc>https://oralo.fun${articleRoute}</loc>`));
   assert.doesNotMatch(article, /noindex|blog-draft-banner/);
   const schema=JSON.parse(article.match(/id="site-structured-data" type="application\/ld\+json">([\s\S]*?)<\/script>/)[1]);
   assert.equal(schema['@graph'].find(n=>n['@type']==='BlogPosting').url,`https://oralo.fun${articleRoute}`);
   const screenshot=article.match(/<figure class="blog-figure"><img src="([^"]+)"[^>]*width="(\d+)" height="(\d+)"/);
   assert.ok(screenshot);assert.ok(screenshot[1].endsWith(`-${lang}-640.webp`));
   assert.match(article, /<figure class="blog-figure"><img [^>]*loading="eager"/);
   assert.ok(Number(screenshot[2])>0&&Number(screenshot[3])>0);
   assert.ok(existsSync(new URL('../public'+screenshot[1],import.meta.url)));
   for(const match of article.matchAll(/href="(?:https:\/\/oralo\.fun)?(\/[^"#?]*)/g)){
    const pathname=match[1];if(pathname.endsWith('/'))assert.ok(existsSync(new URL('../public'+pathname+'index.html',import.meta.url)),pathname);
   }
  }
 }
});

test('pronunciation preserves script offsets, markup, unknown words and polyphonic phrases',async()=>{
  const {annotateScript,scriptTokens,tokenAtOffset}=await import('../public/tools/teleprompter-pronunciation.js');
  const source='你好，重庆银行。 Hello world. Zzqvzx!\n<img onerror="bad"> 👩🏽‍🚀';
  const tokens=await annotateScript(source,'both');
  assert.equal(tokens.map(token=>token.text).join(''),source);
  assert.equal(tokens.find(token=>token.text==='重').reading,'chóng');
  assert.equal(tokens.find(token=>token.text==='行').reading,'háng');
  assert.match(tokens.find(token=>token.text==='Hello').reading,/^\/.*\/$/);
  assert.equal(tokens.find(token=>token.text==='Zzqvzx').reading,'');
  assert.ok((await annotateScript(source,'off')).every(token=>token.reading===''));
  assert.ok((await annotateScript('Hello','pinyin')).every(token=>token.reading===''));
  for(const token of tokens)assert.equal(source.slice(token.start,token.end),token.text);
  for(let i=0;i<source.length;i++){const token=tokens[tokenAtOffset(tokens,i)];assert.ok(token.start<=i&&token.end>i);}
  assert.equal(tokenAtOffset(tokens,source.length),-1);
  const long='讲稿 Hello 👨‍👩‍👧‍👦\n'.repeat(1000);assert.equal(scriptTokens(long).map(t=>t.text).join(''),long);
});
test('recommended palettes keep readable body and highlight contrast ',async()=>{
  const {PALETTES,contrastRatio}=await import('../public/tools/teleprompter-colors.js');
  for(const p of Object.values(PALETTES)){
    assert.ok(contrastRatio(p.background,p.text)>=4.5);
    assert.ok(contrastRatio(p.background,p.highlight)>=4.5);
  }
});
test('teleprompter search data describes the web tool and matches visible bilingual content',()=>{
  const content=JSON.parse(read('src/content/teleprompter.json'));
  for(const lang of ['en','zh']){
    const html=read(`public/${lang}/tools/teleprompter/index.html`),c=content[lang];
    const data=JSON.parse(html.match(/id="site-structured-data" type="application\/ld\+json">([\s\S]*?)<\/script>/)[1]);
    const graph=data['@graph'];const app=graph.find(n=>n['@type']==='WebApplication');
    assert.equal(app.url,`https://oralo.fun/${lang}/tools/teleprompter/`);
    assert.equal(app.offers.price,'0');assert.equal(app.isAccessibleForFree,true);assert.equal(app.installUrl,undefined);
    assert.equal(app.image,`https://oralo.fun${c.socialImage}`);
    assert.ok(html.includes(`property="og:image" content="${app.image}"`));
    assert.ok(html.includes(`name="twitter:image" content="${app.image}"`));
    assert.ok(html.includes('name="twitter:card" content="summary_large_image"'));
    assert.ok(html.includes('property="og:image:width" content="1200"'));
    assert.ok(html.includes('property="og:image:height" content="630"'));
    assert.ok(existsSync(new URL('../public'+c.socialImage,import.meta.url)));
    assert.equal(app.aggregateRating,undefined);assert.deepEqual(app.featureList,c.schemaFeatures);
    assert.deepEqual(graph.find(n=>n['@type']==='FAQPage').mainEntity.map(q=>[q.name,q.acceptedAnswer.text]),c.faqs);
    const steps=graph.find(n=>n['@type']==='HowTo').step;
    assert.deepEqual(steps.map(s=>[s.name,s.text]),c.steps);
    for(const step of steps)assert.ok(html.includes(`id="step-${step.position}"`));
    assert.equal((html.match(/<h1>/g)||[]).length,1);assert.doesNotMatch(html,/<select|noindex/);
    assert.ok(html.includes(`hreflang="${lang==='en'?'zh-Hans':'en'}"`));
    assert.ok(html.includes(`<title>${c.pageTitle.replaceAll("&","&amp;")}</title>`));
  }
  const english = read('public/en/tools/teleprompter/index.html');
  assert.ok(english.includes('<title>Free Online Teleprompter with Mirror Mode | Oralo</title>'));
  assert.ok(english.includes('The browser tool scrolls at a fixed speed and clears when you close the tab. If you record often or speak live, Oralo for iPhone, iPad, and Mac adds voice following, a floating window, and saved scripts—with no subscriptions or in-app purchases (check your local App Store for availability and pricing).'));
  const next = english.match(/<section class="prompter-next">[\s\S]*?<\/section>/)[0];
  assert.ok(next.indexOf('prompter-compare') > next.indexOf('clears when you close the tab'));
  assert.ok(next.indexOf('prompter-compare') < next.indexOf('app-store-badge'));
  for (const cell of [
    'Need', 'Free online teleprompter (this page)', 'Oralo app (iPhone, iPad &amp; Mac)',
    'Start immediately in browser', 'Yes — no sign-up or download', 'Native app on iOS 18+, iPadOS 18+, macOS 15+',
    'Scrolling &amp; pacing', 'Fixed speed (px/s), manual pause', 'Voice-following in Mandarin, English, Japanese &amp; Korean, plus manual / fixed-pace modes',
    'Read over Camera or Zoom', 'Separate browser window only (cannot pin on top)', 'Floating prompt window (test with your camera or meeting app before recording)',
    'Scripts &amp; sync', 'Kept only in this tab; cleared on reload', 'Saved locally on device; optional iCloud sync across Mac, iPhone &amp; iPad',
    'Mirror mode &amp; pronunciation', 'Mirror text + pinyin / US English IPA hints', 'Mirror mode + pinyin / English pronunciation hints',
    'Pricing model', 'Free in browser', 'No subscriptions or in-app purchases (pricing shown in your local App Store)'
  ]) assert.ok(english.includes(cell), cell);
  assert.doesNotMatch(english, /one-time purchase/i);
  assert.ok(english.includes('<a class="section-link" href="/en/">Teleprompter app for iPhone &amp; iPad ↗</a>'));
  assert.ok(english.includes('Teleprompter for Mac ↗'));
  assert.ok(english.includes('Voice-following guide ↗'));
  assert.ok(english.includes('Floating prompt guide ↗'));
  assert.ok(english.includes('On a Mac, open <a class="download-mac-link" href="https://apps.apple.com/app/oralo-ai-teleprompter/id6835449605?platform=mac">Oralo on the Mac App Store ↗</a>'));
  assert.ok(english.includes('Availability and pricing are those shown in your local store. The app is not currently available on the App Store in mainland China, because the required filing has not been completed.'));
  assert.ok(english.includes('id="app-store-link"'));
  const faqHtml = english.match(/<div class="faq-list">([\s\S]*?)<\/div>/)[1];
  const faqText = faqHtml.replace(/<[^>]+>/g, '');
  const faqSchema = JSON.parse(english.match(/id="site-structured-data" type="application\/ld\+json">([\s\S]*?)<\/script>/)[1])['@graph'].find(n => n['@type'] === 'FAQPage');
  for (const [question, answer] of content.en.faqs) {
    assert.ok(faqText.includes(question), question);
    assert.ok(faqText.includes(answer), answer);
    assert.equal(faqSchema.mainEntity.find(item => item.name === question).acceptedAnswer.text, answer);
  }
  assert.ok(english.includes('<a href="/en/">Oralo app for iPhone, iPad, and Mac</a>'));
  assert.ok(english.includes('<a href="/en/voice-following/">voice-following guide</a>'));
  const chinese = read('public/zh/tools/teleprompter/index.html');
  assert.doesNotMatch(chinese, /prompter-compare|Teleprompter app for iPhone/);
  assert.ok(chinese.includes('网页版按设定速度滚动。在 iPhone、iPad 和 Mac 上使用 Oralo App，提词会随你的讲话节奏前进。'));
  assert.ok(chinese.includes('Mac 请使用 Mac App Store 链接：'));
});
test('the bilingual homepage links directly to its online tool beside the native download badges',()=>{
 for(const lang of ['zh','en']){
  const home=read(`public/${lang}/index.html`);
  const hero=home.slice(home.indexOf('<section class="hero '),home.indexOf('<section id="inside"'));
  const actions=hero.match(/<div class="download-actions hero-download-actions">([\s\S]*?)<\/div>/)[1];
  assert.match(actions,new RegExp(`class="hero-online-link" href="/${lang}/tools/teleprompter/"`));
  assert.match(actions,/app-store-badge/);assert.match(actions,/mac-store-badge/);
 }
});

test('hints are opt-in per occurrence; edits shift intact hints and remove changed words',async()=>{
 const {tokensWithAnnotations,reconcileAnnotations,upsertAnnotation}=await import('../public/tools/teleprompter-marks.js');
 const source='Hello world. Hello again. 中文讲稿';
 let marks=[{id:1,start:0,end:5,text:'Hello',reading:'/həˈloʊ/'}];
 let tokens=tokensWithAnnotations(source,marks);assert.equal(tokens.filter(t=>t.reading).length,1);
 assert.equal(tokens.find(t=>t.start===13).reading,'');assert.equal(tokens.map(t=>t.text).join(''),source);
 const shifted=reconcileAnnotations(source,'Hi! '+source,marks);assert.equal(shifted[0].start,4);assert.equal(shifted[0].end,9);
 assert.equal(reconcileAnnotations(source,source.replace('Hello','Hallo'),marks).length,0);
 assert.equal(reconcileAnnotations(source,source+'!',marks).length,1);
 const replacement={id:2,start:0,end:11,text:'Hello world',reading:'custom hint'};
 marks=upsertAnnotation(marks,replacement);assert.deepEqual(marks,[replacement]);
 assert.equal(tokensWithAnnotations(source,[]).filter(t=>t.reading).length,0);
 const malformed=[{id:3,start:0,end:5,text:'Other',reading:'incorrect'}];assert.equal(tokensWithAnnotations(source,malformed).filter(t=>t.reading).length,0);
});
