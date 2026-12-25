import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import {readFileSync, readdirSync} from 'node:fs';
const read = file => readFileSync(new URL('../' + file, import.meta.url), 'utf8');
const source = read('public/analytics.js');
const id = 'G-MGJEFEW7F5', key = 'oralo-analytics-consent-v1';
function browser({saved, url='https://oralo.fun/en/tools/teleprompter/?script=PRIVATE#secret', lang='en', robots='', storageBlocked=false}={}) {
  const elements = [], listeners = {}, storage = new Map(saved ? [[key, JSON.stringify(saved)]] : []), cookies = [];
  class Element {
    constructor(tag) { this.tagName=tag; this.children=[]; this.dataset={}; this.events={}; elements.push(this); }
    append(...els) { this.children.push(...els); }
    setAttribute(name, value) { this[name]=value; }
    addEventListener(name, fn) { this.events[name]=fn; }
    querySelector(tag) { return this.children.find(el=>el.tagName===tag); }
    focus() { this.focused=true; }
    click() { this.events.click?.({target:this}); }
  }
  const head = new Element('head'), body = new Element('body'), footer = new Element('div');
  const document = {head, body, documentElement:{lang}, title:'Online teleprompter — Oralo', referrer:'https://example.com/private?email=SECRET#fragment',
    createElement:tag=>new Element(tag),
    querySelector:selector=>selector.includes('robots') ? {content:robots} : {href:'https://oralo.fun/en/tools/teleprompter/'},
    querySelectorAll:()=>[footer], addEventListener:(name,fn)=>{listeners[name]=fn;},
    get cookie(){return '_ga=123; _ga_MGJEFEW7F5=456; unrelated=keep';}, set cookie(value){cookies.push(value);}
  };
  const window = {addEventListener:(name,fn)=>{listeners[name]=fn;}};
  vm.runInNewContext(source,{window,document,location:new URL(url),URL,Date,localStorage:{
    getItem:k=>{if(storageBlocked)throw Error('blocked');return storage.get(k)||null;},
    setItem:(k,v)=>{if(storageBlocked)throw Error('blocked');storage.set(k,v);}
  }});
  return {window,elements,head,body,footer,cookies,storage,listeners,
    commands:()=>Array.from(window.dataLayer||[], x=>Array.from(x)),
    choose:value=>elements.find(e=>e.dataset.analyticsChoice===value)?.click(),
    click:(href,placement)=>listeners.click?.({target:{closest:()=>({href, closest:s=>s===placement, textContent:'PRIVATE SCRIPT'})}})
  };
}
test('GA makes no requests before consent or after refusing, and rejects expired/corrupt choices',()=>{
  for(const saved of [undefined,{value:'denied',time:Date.now()},{value:'granted',time:0},{value:'unexpected',time:Date.now()}]) {
    const b=browser({saved});
    assert.equal(b.head.children.length,0);
    assert.equal(b.commands().length,0);
    b.choose('denied'); b.click('https://apps.apple.com/app/oralo-ai-teleprompter/id6835449605');
    assert.equal(b.head.children.length,0); assert.equal(b.window[`ga-disable-${id}`],true);
    assert.ok(b.cookies.every(c=>!c.startsWith('unrelated')));
  }
});
test('consent loads one tag and one page view with sanitized metadata and advertising disabled',()=>{
  const b=browser(); b.choose('granted'); b.choose('granted');
  assert.equal(b.head.children.length,1);
  assert.equal(b.head.children[0].src,`https://www.googletagmanager.com/gtag/js?id=${id}`);
  const commands=b.commands(), views=commands.filter(c=>c[0]==='event'&&c[1]==='page_view');
  assert.equal(views.length,1);
  assert.equal(views[0][2].page_location,'https://oralo.fun/en/tools/teleprompter/');
  assert.equal(views[0][2].page_referrer,'https://example.com/');
  const defaults=commands.find(c=>c[0]==='set');
  assert.equal(defaults[1].send_page_view,false);
  assert.ok(commands.indexOf(defaults)<commands.findIndex(c=>c[0]==='js'));
  const config=commands.find(c=>c[0]==='config')[2];
  assert.equal(config.send_page_view,false); assert.equal(config.allow_google_signals,false); assert.equal(config.allow_ad_personalization_signals,false);
  assert.doesNotMatch(JSON.stringify(commands),/PRIVATE|SECRET|fragment|email|script=/);
  assert.equal(commands[0][2].ad_storage,'denied');
  assert.equal(commands[0][2].ad_user_data,'denied');
  assert.equal(commands[0][2].ad_personalization,'denied');
});
test('withdrawal disables collection, clears only GA cookies, syncs tabs and does not duplicate page views',()=>{
  const b=browser({saved:{value:'granted',time:Date.now()}});
  assert.equal(b.head.children.length,1);
  b.choose('denied');
  assert.equal(b.window[`ga-disable-${id}`],true);
  assert.ok(b.cookies.some(c=>c.startsWith('_ga=;')));
  assert.ok(b.cookies.some(c=>c.includes('domain=.oralo.fun')));
  const count=b.commands().length;b.click('https://github.com/CH563/oralo');assert.equal(b.commands().length,count);
  b.choose('granted');assert.equal(b.head.children.length,1);
  assert.equal(b.commands().filter(c=>c[1]==='page_view').length,1);
  b.storage.set(key,JSON.stringify({value:'denied',time:Date.now()}));
  b.listeners.storage({key});assert.equal(b.window[`ga-disable-${id}`],true);
});
test('events accept only known destinations and never copy arbitrary link text, queries or input',()=>{
  const b=browser();b.choose('granted');
  for(const href of ['https://apps.apple.com/app/oralo-ai-teleprompter/id6835449605?platform=mac', 'https://github.com/CH563/oralo', 'https://oralo.fun/zh/tools/teleprompter/?private=SECRET']) b.click(href);
  for(const href of ['https://example.com/SECRET','https://apps.apple.com/app/other/id123','https://github.com/CH563/private','https://oralo.fun/en/?private=SECRET']) b.click(href);
  assert.deepEqual(b.commands().filter(c=>c[0]==='event').map(c=>c[1]),['page_view','app_store_click','github_click','online_teleprompter_open']);
  assert.doesNotMatch(JSON.stringify(b.commands()),/PRIVATE|SECRET/);
  assert.doesNotMatch(source,/\b(?:input|textarea|target|link)\.value\b|innerHTML|FormData|querySelector\(['"](?:input|textarea)|getUserMedia|MediaRecorder/);
});
test('local, preview and draft pages cannot initialize analytics; blocked storage does not break consent UI',()=>{
  for(const opts of [{url:'http://localhost:4193/en/'},{url:'https://oralo-preview.vercel.app/en/'},{robots:'noindex, nofollow'}]) {
    const b=browser(opts);assert.equal(b.head.children.length,0);assert.equal(b.body.children.length,0);
  }
  const b=browser({lang:'zh-Hans',storageBlocked:true});b.choose('granted');assert.equal(b.head.children.length,1);b.choose('denied');assert.equal(b.window[`ga-disable-${id}`],true);
  assert.ok(b.elements.some(e=>e.textContent==='允许统计'));
});
test('all published routes load exactly one local analytics entry point; drafts and root redirect do not',()=>{
  const paths=[...read('public/sitemap.xml').matchAll(/<loc>https:\/\/oralo.fun([^<]*)<\/loc>/g)].map(m=>m[1]);
  assert.equal(paths.length,155);
  for(const path of paths){
    const html=read(`public${path}index.html`);
    assert.equal((html.match(/src="\/analytics.js"/g)||[]).length,1,path);
    assert.equal((html.match(/href="\/analytics.css"/g)||[]).length,1,path);
    assert.doesNotMatch(html,/<script[^>]*src="https?:/);
  }
  assert.doesNotMatch(read('public/index.html'),/analytics/);
  for(const lang of ['en','zh']) for(const dir of readdirSync(new URL(`../public/${lang}/blog/`,import.meta.url),{withFileTypes:true}).filter(d=>d.isDirectory())) {
    const html=read(`public/${lang}/blog/${dir.name}/index.html`);
    if(html.includes('content="noindex, nofollow"'))assert.doesNotMatch(html,/analytics.js/);
  }
});
test('CSP allows only tag and collection hosts alongside existing local resources',()=>{
  const rules=JSON.parse(read('vercel.json')).headers.flatMap(r=>r.headers).filter(h=>h.key==='Content-Security-Policy');
  assert.equal(rules.length,10);
  for(const {value} of rules){
    const directives=Object.fromEntries(value.split(';').filter(s=>s.trim()).map(s=>{const [name,...sources]=s.trim().split(/\s+/);return [name,sources];}));
    assert.deepEqual(directives['script-src'],["'self'",'https://www.googletagmanager.com']);
    assert.deepEqual(directives['connect-src'].filter(s=>s!=="'self'"),['https://www.googletagmanager.com','https://*.google-analytics.com']);
    assert.doesNotMatch(value,/unsafe-inline|unsafe-eval|doubleclick|googleadservices/);
  }
});

test('store clicks carry only known platform and placement labels, successful copies stay separate',()=>{
  const b=browser();
  const copy=()=>b.listeners['oralo:store-link-copied']();
  copy();
  assert.equal(b.commands().length,0);
  b.choose('granted');
  const store='https://apps.apple.com/app/oralo-ai-teleprompter/id6835449605';
  b.click(store+'?platform=mac&info=SECRET','.hero, .mac-hero');
  b.click(store+'?platform=PRIVATE','.header');
  b.click('http://apps.apple.com/app/oralo-ai-teleprompter/id6835449605');
  copy();
  b.choose('denied'); copy();
  assert.deepEqual(b.commands().filter(c=>c[0]==='event'&&c[1].startsWith('app_store')).map(([,name,p])=>[name,p.store_platform,p.cta_location]),[
    ['app_store_click','mac','hero'],['app_store_click','universal','header'],['app_store_link_copy','universal','transfer']
  ]);
  assert.doesNotMatch(JSON.stringify(b.commands()),/SECRET|PRIVATE/);
});

test('locale homepages show translated consent and keep opted-in App Store clicks distinct',()=>{
  for (const [lang,allow,info] of [['ja','許可する','ja'],['ko','허용','ko'],['zh-Hant','允許統計','zh-hant']]) {
    const b = browser({lang});
    assert.equal(b.commands().length,0);
    assert.ok(b.elements.some(e=>e.textContent===allow));
    assert.ok(b.elements.some(e=>e.href==='/'+info+'/privacy/'));
    b.choose('granted');
    b.click('https://apps.apple.com/app/oralo-ai-teleprompter/id6835449605','.hero, .mac-hero');
    const clicks = b.commands().filter(([,event])=>event==='app_store_click');
    assert.equal(clicks.length,1);
    assert.equal(clicks[0][2].language,lang);
    assert.equal(clicks[0][2].cta_location,'hero');
  }
});
