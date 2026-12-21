import test from 'node:test';
import {runInNewContext} from 'node:vm';
import {countScript} from '../public/tools/speech-math.js';
import {voiceLanguage, containsOtherScript} from '../public/tools/speech-preview-core.js';
import assert from 'node:assert/strict';
import {readFileSync,existsSync} from 'node:fs';

const read = file => readFileSync(new URL('../public/' + file, import.meta.url),'utf8');
const origin = 'https://oralo.fun';
const locales = {zh:'zh-Hans','zh-hant':'zh-Hant',en:'en',ja:'ja',ko:'ko'};
const headings = {ja:'プロンプターアプリ',ko:'프롬프터 앱','zh-hant':'提詞機 App'};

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
    assert.equal(app.softwareVersion,'1.1.0');
    assert.deepEqual(new Set(app.inLanguage),new Set(Object.values(locales)));
    const content = html.split('<body>')[1];
    assert.ok(content.includes(app.description));
    assert.ok(content.includes(app.softwareRequirements));
    assert.ok(content.includes('href="'+product.appStoreUrl+'"'));
    assert.ok(content.includes('href="'+product.macStoreUrl+'"'));
    assert.equal((content.match(/<h1\b/g)||[]).length,1);
    for (const id of ['inside','floating','mirror','macos','languages','faq','download']) {
      assert.ok(content.includes('id="'+id+'"'),slug+'/'+id);
    }
    const notice = {zh:'已上线','zh-hant':'現已推出',ja:'公開中',ko:'출시',en:'is available now'}[slug];
    const hero = content.match(/<a class="version-link" href="#languages">(.*?)<\/a>/)[1];
    const label = 'Oralo '+product.softwareVersion+' '+notice;
    assert.ok(hero.includes(label));
    const notes = content.match(/<div class="release-notes">([\s\S]*?)<\/div>/)[1];
    assert.ok(notes.includes(label) && notes.includes('iCloud'));
    assert.doesNotMatch(html,/coming soon|upcoming|will add|planned for Oralo|即将推出|即將推出|預計在 1\.1|近日公開|対応予定|곧 출시|지원할 예정/i);
    if (!headings[slug]) continue;
    assert.ok(head.match(/<title>(.*)<\/title>/)[1].includes(headings[slug]));
    assert.ok(content.includes('id="demo-line"'));
    assert.ok(head.includes('src="/app.js"'));
    assert.ok(content.includes('href="/'+slug+'/tools/teleprompter/"'));
    for (const [,ref] of content.matchAll(/(?:href|src)="([^"]+)"/g)){
      const target = new URL(ref, url);
      if(target.origin!==origin)continue;
      const relative = target.pathname.slice(1)+(target.pathname.endsWith('/')?'index.html':'');
      assert.ok(existsSync(new URL('../public/'+relative,import.meta.url)), ref);
      if(target.hash)assert.ok(read(relative).includes('id="'+target.hash.slice(1)+'"'),ref);
    }
  }
});


test('five editions have the same routes, an indexable canonical and a language picker for each page',()=>{
  const pages = [...read('sitemap.xml').matchAll(/<loc>https:\/\/oralo\.fun\/([^<]+)<\/loc>/g)].map(m=>m[1]);
  const titles=new Set();
  const descriptions=new Set();
  const missing=[];
  for(const route of pages){
    const html=read(route+'index.html');
    const [head,body]=html.split('</head>');
    const [slug,...parts]=route.split('/');
    const suffix=parts.join('/');
    assert.ok(head.includes('<html lang="'+locales[slug]+'">'),route);
    assert.ok(head.includes('rel="canonical" href="'+origin+'/'+route+'"'),route);
    assert.equal((head.match(/rel="canonical"/g)||[]).length,1,route);
    assert.equal((head.match(/rel="alternate"/g)||[]).length,6,route);
    assert.equal((head.match(/og:locale:alternate/g)||[]).length,4,route);
    assert.ok(head.includes('hreflang="x-default" href="'+origin+'/en/'+suffix+'"'),route);
    assert.doesNotMatch(head,/noindex|undefined|\{\{/i,route);
    assert.equal((body.match(/<h1\b/g)||[]).length,1,route);
    const menu=body.match(/<details class="home-picker">([\s\S]*?)<\/details>/)[1];
    assert.equal((menu.match(/aria-current="page"/g)||[]).length,1,route);
    assert.ok(menu.includes('data-language-link="'+slug+'" aria-current="page"'),route);
    for(const [code,tag] of Object.entries(locales)){
      const path='/'+code+'/'+suffix;
      assert.ok(head.includes('hreflang="'+tag+'" href="'+origin+path+'"'),route);
      assert.ok(menu.includes('href="'+path+'" lang="'+tag+'"'),route);
      assert.ok(pages.includes(path.slice(1)),path);
    }
    const graph=JSON.parse(head.match(/id="site-structured-data"[^>]*>(.*?)<\/script>/s)[1])['@graph'];
    const item=graph[1];
    assert.equal(item.inLanguage,locales[slug],route);
    assert.equal(item.url,origin+'/'+route,route);
    assert.ok(item.description && !descriptions.has(item.description),'description '+route);
    assert.ok(item.name && !titles.has(item.name),'title '+route);
    titles.add(item.name);descriptions.add(item.description);
    if(suffix!=='privacy/')assert.ok(body.includes('id6835449605'),route);
    if(suffix==='blog/')assert.equal((body.match(/class="blog-card"/g)||[]).length,17);
    for(const [,ref] of body.replace(menu,'').matchAll(/(?:href|src|poster)="([^"]+)"/g)){
      const target=new URL(ref,origin+'/'+route);
      if(target.origin!==origin)continue;
      if(target.pathname.endsWith('/') && !target.pathname.startsWith('/'+slug+'/'))missing.push([route,ref]);
      const file=target.pathname.slice(1)+(target.pathname.endsWith('/')?'index.html':'');
      if(!existsSync(new URL('../public/'+file,import.meta.url))||target.hash && !read(file).includes('id="'+decodeURIComponent(target.hash.slice(1))+'"'))missing.push([route,ref]);
    }
  }
  assert.deepEqual(missing,[]);
  assert.equal(titles.size,155);
});

test('the legacy app links resolve to clean localized support and privacy URLs',()=>{
  for(const [requested,language,expected] of [['ja','en-US','ja'],['ko','en','ko'],['zh-Hant','en','zh-hant'],['zh','zh-TW','zh-hant'],['en','ja-JP','ja'],['en','ko-KR','ko'],['zh','en-US','zh'],['','ko','ko'],['xx','es','en']]){
    for(const page of ['support','privacy']){
      let target;
      const location={href:origin+'/'+page+'/?lang='+requested+'&ref=app#en-01',replace:value=>{target=value}};
      runInNewContext(read('information.js'),{URL,location,navigator:{language},localStorage:{getItem(){throw Error('blocked')}}});
      assert.equal(target,origin+'/'+expected+'/'+page+'/?ref=app#'+(expected.startsWith('zh')?'zh':'en')+'-01');
      assert.ok(read(page+'/index.html').includes('content="noindex, follow"'));
      assert.ok(!read(expected+'/'+page+'/index.html').includes('/information.js'));
    }
  }
});

test('voice pickers and script counting respect the selected language',()=>{
  for(const [lang,tag] of Object.entries(locales)){
    const speech=lang==='zh-hant'?'zh':lang;
    assert.equal(voiceLanguage(tag),speech);
    for(const slug of ['text-to-speech','speech-preview','teleprompter']){
      const html=read(lang+'/tools/'+slug+'/index.html');
      const choices=slug==='teleprompter'?html.match(/name="prompter-speech-language" value="[a-z]+"(?: checked)?/g):html.match(/<select id="(?:language|preview-language)"[^>]*>(.*?)<\/select>/s)[1].match(/value="[a-z]+"(?: selected)?/g);
      assert.deepEqual(choices.map(x=>x.match(/value="(.*?)"/)[1]),['zh','en','ja','ko']);
      assert.deepEqual(choices.filter(x=>/checked|selected/.test(x)).map(x=>x.match(/value="(.*?)"/)[1]),[speech]);
    }
  }
  assert.deepEqual(countScript('日本語のカメラ Oralo','ja'),{H:7,E:1,errors:[]});
  assert.deepEqual(countScript('오늘의 발표 Oralo','ko'),{H:5,E:1,errors:[]});
  assert.equal(containsOtherScript('原稿をチェック','ja'),false);
  assert.equal(containsOtherScript('오늘의 발표','ko'),false);
  assert.equal(containsOtherScript('今日は 발표','ko'),true);
  assert.equal(containsOtherScript('原稿をチェック','zh'),true);
});
