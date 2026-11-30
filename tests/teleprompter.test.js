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
test('the browser tool is script-local and its privacy response headers forbid connections and device access',()=>{
  const js=read('public/tools/teleprompter.js');
  assert.doesNotMatch(js,/fetch\(|XMLHttpRequest|sendBeacon|localStorage|sessionStorage|indexedDB|innerHTML|getUserMedia|SpeechRecognition/);
  assert.match(js,/text\.textContent/);
  const config=JSON.parse(read('vercel.json'));
  const headers=config.headers.find(e=>e.source==='/(zh|en)/tools/teleprompter(.*)').headers;
  assert.match(headers.find(e=>e.key==='Content-Security-Policy').value,/connect-src 'none'/);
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
   assert.ok(Number(screenshot[2])>0&&Number(screenshot[3])>0);
   assert.ok(existsSync(new URL('../public'+screenshot[1],import.meta.url)));
   for(const match of article.matchAll(/href="(?:https:\/\/oralo\.fun)?(\/[^"#?]*)/g)){
    const pathname=match[1];if(pathname.endsWith('/'))assert.ok(existsSync(new URL('../public'+pathname+'index.html',import.meta.url)),pathname);
   }
  }
 }
});
