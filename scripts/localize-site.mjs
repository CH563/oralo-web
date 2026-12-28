// Build every edition from the complete, published templates. The catalogs contain
// public copy only. No translation service, user input or HTML is needed at runtime.
import {parse, parseFragment, serialize} from 'parse5';
import {mkdir, readFile, writeFile} from 'node:fs/promises';
import path from 'node:path';
import {homeLocales as editions, origin} from './structured-data.mjs';

const languages = Object.keys(editions);
const additional = ['zh-hant', 'ja', 'ko'];
const info = ['support/', 'privacy/'];
const ding = 'blog/dingtalk-window-casting-teleprompter/';
const labels = {en:'Language', zh:'语言', 'zh-hant':'語言', ja:'言語', ko:'언어'};
const speechLabels = {
  en:['Chinese','English','Japanese','Korean'], zh:['中文','英语','日语','韩语'],
  'zh-hant':['中文','英語','日語','韓語'], ja:['中国語','英語','日本語','韓国語'], ko:['중국어','영어','일본어','한국어']
};
const escape = s => s.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');
const json = data => JSON.stringify(data).replaceAll('<','\\u003c').replaceAll('>','\\u003e').replaceAll('&','\\u0026');
const field = (el,name) => el.attrs?.find(a=>a.name===name)?.value;
const inner = el => el.nodeName==='#text' ? el.value : (el.childNodes||[]).map(inner).join('');
const content = (el,html) => {
  el.childNodes=parseFragment(html).childNodes;
  for (const child of el.childNodes) child.parentNode=el;
};
const localPath = (lang,route) => '/' + lang + '/' + route;
const urlFor = (lang,route) => origin + localPath(lang, route);
const texts = new Set(['title','aria-label','placeholder','alt','data-copied','data-fallback','data-playing','data-failed']);
const schemaCopy = new Set(['name','headline','description','text','featureList','softwareRequirements']);
const excluded = /^(?:https?:|\/|#|[^\p{L}]*$|(?:Oralo|iPhone|iPad|Mac|en|zh|LiWen Chen|ChenLiwen|GitHub|App Store|Apple|EN|© 2026 Oralo|立文 陈|Oralo: AI Teleprompter)$)/iu;

function localLink(href,lang) {
  if (!href.startsWith('/') && !href.startsWith(origin+'/')) return href;
  const url = new URL(href,origin);
  if (url.origin!==origin) return href;
  if (/^\/(?:privacy|support)\/$/.test(url.pathname)) {
    url.searchParams.delete('lang');
    url.pathname='/'+lang+url.pathname;
  } else if (/^\/(?:zh|en)\//.test(url.pathname) && url.pathname.endsWith('/')) {
    url.pathname=url.pathname.replace(/^\/(?:zh|en)\//,'/'+lang+'/');
  } else if (/^\/samples\/work-update-(zh|en)\.txt$/.test(url.pathname)) {
    url.pathname='/samples/work-update-'+lang+'.txt';
  } else return href;
  return href.startsWith('/') ? url.pathname+url.search+url.hash : url.href;
}

function menu(lang,route) {
  const links=languages.map(code=>{
    const {tag,label}=editions[code];
    return '<a href="'+localPath(code,route)+'" lang="'+tag+'" hreflang="'+tag+'" data-language-link="'+code+'" aria-current="'+(lang===code?'page':'false')+'">'+label+'</a>';
  });
  return '<details class="home-picker"><summary aria-label="'+labels[lang]+' · '+editions[lang].label+'"><svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7"><circle cx="12" cy="12" r="10"/><ellipse cx="12" cy="12" rx="4" ry="10"/><path d="M2 12h20"/></svg> '+editions[lang].label+'</summary><div>'+links.join('')+'</div></details>';
}

function languageControls(html,lang) {
  const choice=lang==='zh-hant'?'zh':lang;
  const codes=['zh','en','ja','ko'];
  const options=codes.map((id,i)=>'<option value="'+id+'"'+(choice===id?' selected':'')+'>'+speechLabels[lang][i]+'</option>');
  const radios=codes.map((id,i)=>'<label class="prompter-choice"><input type="radio" name="prompter-speech-language" value="'+id+'"'+(choice===id?' checked':'')+'><span>'+speechLabels[lang][i]+'</span></label>');
  return html.replace(/(<select id="(?:language|preview-language)"[^>]*>)[\s\S]*?<\/select>/g,(_,open)=>open+options.join('')+'</select>')
    .replace(/(?:<label class="prompter-choice"><input type="radio" name="prompter-speech-language"[^>]*><span>[^<]+<\/span><\/label>)+/g,radios.join(''));
}

// Add directory badges after localization so each homepage gets its own set.
const maczoneBadge = '<a href="https://maczone.app/apps/oralo?ref=badge" target="_blank" rel="noopener"><img src="https://maczone.app/badge.svg?theme=light" alt="Featured on MacZone" width="200" height="54" /></a>';
const macAppDirectoryBadge = '<a href="https://macapp.directory/apps/oralo-ai-teleprompter-2?ref=badge" target="_blank" rel="noopener"><img src="https://macapp.directory/badge/listed-light.svg" alt="Listed on macapp.directory" width="208" height="54" loading="lazy" /></a>';
const macAppIndexBadge = '<a href="https://macappindex.com/apps/oralo-ai-teleprompter?ref=badge" target="_blank" title="Oralo: AI Teleprompter on Mac App Index"><img src="https://macappindex.com/apps/oralo-ai-teleprompter/badge.svg?theme=light" alt="Oralo: AI Teleprompter on Mac App Index" height="40" width="160" /></a>';
const nativeShelfBadge = '<a href="https://nativeshelf.com?ref=badge" target="_blank" title="Featured on NativeShelf.com"><img src="https://nativeshelf.com/badge/laurel-dark.png?v=8" alt="Featured on NativeShelf.com" width="232" height="68" /></a>';
const macNativeBadge = '<a href="https://macnative.io/apps/oralo-ai-teleprompter" target="_blank" rel="noopener"><img src="https://macnative.io/badge?kind=listed&theme=default&slug=oralo-ai-teleprompter" alt="Listed on MacNative" width="212" height="58" loading="lazy" /></a>';
const builtByIndiesBadge = '<a href="https://builtbyindies.com/products/oralo?utm_source=badge&amp;utm_medium=embed&amp;utm_campaign=live" target="_blank" rel="noopener"><img src="https://builtbyindies.com/badge/cffe4766-92e8-43e3-8c98-4771169e69d5.svg?count=0" alt="BuiltByIndies" width="201" height="60" loading="lazy" /></a>';

// Existing editions retain their authored markup, including the hand-checked
// punctuation, download badges and consent settings.
function navigation(html, lang, route) {
  if (route === '') {
    const badges = (lang === 'zh' || lang === 'en' ? maczoneBadge : '') + macAppDirectoryBadge + macAppIndexBadge + nativeShelfBadge + macNativeBadge + builtByIndiesBadge;
    if (!html.includes('</footer>')) throw Error('Missing homepage footer for ' + lang);
    html = html.replace('</footer>', `<span class="footer-badges">${badges}</span></footer>`);
  }
  const canonical=urlFor(lang,route);
  const alternates=languages.map(code=>'<link rel="alternate" hreflang="'+editions[code].tag+'" href="'+urlFor(code,route)+'">');
  alternates.push('<link rel="alternate" hreflang="x-default" href="'+urlFor('en',route)+'">');
  const og=languages.filter(code=>code!==lang).map(code=>'<meta property="og:locale:alternate" content="'+editions[code].og+'">');
  const tags=['<link rel="canonical" href="'+canonical+'">', ...alternates,
    '<meta property="og:url" content="'+canonical+'"><meta property="og:locale" content="'+editions[lang].og+'">'+og.join('')];
  if (!html.includes('href="/home-locales.css"')) tags.push('<link rel="stylesheet" href="/home-locales.css">');
  if (!html.includes('src="/navigation.js"')) tags.push('<script src="/navigation.js" defer></script>');
  html=html.replace(/\s*<link rel="(?:canonical|alternate)"[^>]*>/g,'')
    .replace(/<meta property="og:(?:url|locale|locale:alternate)"[^>]*>/g,'')
    .replace('</head>','  '+tags.join('\n  ')+'\n</head>')
    .replace(/<div class="languages"[^>]*>[\s\S]*?<\/div>|<details class="home-picker">[\s\S]*?<\/details>/,menu(lang,route))
    .replace(/href="(?:https:\/\/oralo\.fun)?\/(privacy|support)\/\?lang=(?:zh|en)(#[^"]*)?"/g,(_,page,hash)=>'href="/'+lang+'/'+page+'/'+(hash||'')+'"');
  return languageControls(html,lang).replace(/[ \t]+$/gm,'');
}

function localizeDocument(source, {lang, route, base, catalog, title, heading, description, ui, titles}) {
  const doc=parse(source);
  const label=editions[lang].tag;
  const isInfo=info.includes(route);
  const translate=(value)=>{
    const key=value.trim();
    if (!catalog || !key || excluded.test(key) || key.includes('@')) return value;
    if (!Object.hasOwn(catalog,key)) throw Error('Missing '+lang+' translation on '+route+' — '+key.slice(0,130));
    return value.replace(key,()=>catalog[key]);
  };
  const rewriteJson=(obj, ld, key='')=>{
    if(Array.isArray(obj))return obj.map(x=>rewriteJson(x,ld,key));
    if(obj && typeof obj==='object')return Object.fromEntries(Object.entries(obj).map(([k,x])=>[k,rewriteJson(x,ld,k)]));
    if(typeof obj!=='string')return obj;
    if(ld && obj.startsWith(origin+'/'))return localLink(obj,lang);
    if(!ld || schemaCopy.has(key))return translate(obj);
    return obj;
  };
  function structured(obj) {
    const graph=rewriteJson(obj,true);
    for (const node of graph['@graph']) {
      const type=node['@type'];
      if (type!=='WebSite' && type!=='SoftwareApplication' && node.inLanguage) node.inLanguage=label;
      if (type==='WebPage' || type==='ContactPage') {
        node.name=title;
        node.description=description;
        delete node.alternateName;
      } else if(type==='BlogPosting') {
        node.headline=heading;
        node.description=description;
      } else if(type==='WebApplication') {
        node.name='Oralo · '+heading;
        node.description=description;
      } else if(type==='BreadcrumbList') {
        node.itemListElement.at(-1).name=heading;
      }
    }
    return graph;
  }
  // Translate linked sentences as a whole so Japanese/Korean word order can
  // change. Keep the author's link destination even if the label is inflected.
  function paragraph(el) {
    let result=escape(translate(inner(el)));
    // Preserve inline emphasis wherever it survives the change in word order.
    for (const child of el.childNodes.filter(n=>['strong','em','code'].includes(n.tagName))) {
      const text=escape(catalog[inner(child).trim()] || '');
      if(text && result.includes(text)) result=result.replace(text,()=>'<'+child.tagName+'>'+text+'</'+child.tagName+'>');
    }
    const extra=[];
    for(const a of el.childNodes.filter(n=>n.tagName==='a')) {
      const text=escape(translate(inner(a)).trim());
      const href=escape(localLink(field(a,'href'),lang));
      const link='<a href="'+href+'">'+text+'</a>';
      if(text && result.includes(text))result=result.replace(text,()=>link);
      else extra.push(link);
    }
    if(extra.length)result+=' <span class="article-references">'+extra.join(' · ')+'</span>';
    content(el,result);
  }
  function visit(el) {
    if(el.nodeName==='#text'){el.value=translate(el.value);return;}
    const tag=el.tagName;
    const cls=field(el,'class');
    if(tag==='svg'||tag==='style'||['languages','home-picker'].includes(cls))return;
    if(tag==='script'){
      const type=field(el,'type');
      if(type?.includes('json')){
        const node=el.childNodes[0],data=JSON.parse(node.value);
        node.value=json(type.includes('ld')?structured(data):rewriteJson(data,false));
      }
      return;
    }
    if(tag==='html')el.attrs.find(a=>a.name==='lang').value=label;
    if(tag==='time' && !field(el,'datetime'))return;
    if(tag==='time'){
      const date=new Date(field(el,'datetime'));
      const parts=new Intl.DateTimeFormat(label,{dateStyle:'medium',timeStyle:field(el,'datetime').includes('T')?'short':undefined,timeZone:'Asia/Shanghai',hourCycle:'h23'});
      content(el,escape(parts.format(date)));
      return;
    }
    if(cls==='brand-cn' && (lang==='ja'||lang==='ko')) {content(el,'');return;}
    if(tag==='span' && field(el,'aria-current')==='page' && field(el.parentNode,'class')==='guide-breadcrumb'){
      content(el,escape(heading));return;
    }
    if(route==='blog/' && tag==='a' && el.parentNode.tagName==='h2'){
      const entry=field(el,'href').split('/').slice(2).join('/');
      el.attrs.find(a=>a.name==='href').value=localPath(lang,entry);
      content(el,escape(titles[entry][lang]));return;
    }
    if(tag==='title'){content(el,escape(title));return;}
    if(tag==='h1' && isInfo && catalog){content(el,escape(heading));return;}
    if(tag==='h1' && !isInfo){
      content(el,route===''?escape(ui.headline)+'<br><mark>'+escape(ui.highlight)+'</mark>':escape(heading));
      return;
    }
    if(tag!=='html'&&field(el,'lang')==='en'&&route==='tools/phonetics/')return;
    if(route.startsWith('blog/')&&['p','li'].includes(tag)&&el.childNodes.some(n=>['strong','em','a'].includes(n.tagName))&&el.childNodes.every(n=>['#text','strong','em','a','code'].includes(n.nodeName))){
      paragraph(el);return;
    }
    if(isInfo){
      el.childNodes=el.childNodes?.filter(c=>field(c,'data-content-language')===undefined||field(c,'data-content-language')===base);
      el.attrs=el.attrs?.filter(a=>!['data-content-language','data-zh-title','data-en-title','data-label-en','data-label-zh','data-local-link'].includes(a.name) && !(a.name==='hidden'&&field(el,'data-content-language')));
    }
    for (const a of el.attrs||[]){
      if(texts.has(a.name))a.value=translate(a.value);
      if(a.name==='href')a.value=localLink(a.value,lang);
      if(a.name==='download')a.value=a.value.replace(/work-update-(en|zh)\.txt/,'work-update-'+lang+'.txt');
      if(a.name==='content'){
        const kind=field(el,'name')||field(el,'property')||'';
        if(kind.endsWith('description'))a.value=description;
        if(kind.endsWith(':title'))a.value=title;
        if(kind.endsWith(':alt'))a.value=translate(a.value);
      }
    }
    if (isInfo && cls==='skip') {content(el,escape(ui.skip));return;}
    for(const child of el.childNodes||[])visit(child);
  }
  visit(doc);
  let html=serialize(doc).replace(/<script src="\/information.js" defer=""><\/script>/g,'');
  if(isInfo){
    const extra='<meta property="og:title" content="'+escape(title)+'"><meta property="og:description" content="'+escape(description)+'"><meta property="og:type" content="website">';
    html=html.replace('</head>',extra+'</head>');
  }
  return html;
}

function englishYoutubeIndexCardForLocalization(html) {
  const previous = '<article class="blog-card"><h2><a href="/en/blog/teleprompter-for-youtube/">Teleprompter for YouTube: prepare a script you can say naturally</a></h2><p>A practical YouTube teleprompter setup: write in short takes, place the text near your lens, rehearse the pace and recover from a missed line.</p><p class="blog-dates">Published <time datetime="2026-11-30T17:14:20+08:00">Nov 30, 2026, 17:14</time></p><a class="section-link" href="/en/blog/teleprompter-for-youtube/">Read the guide</a></article>';
  const next = html.replace(/<article class="blog-card"><h2><a href="\/en\/blog\/teleprompter-for-youtube\/">[\s\S]*?<\/article>/, previous);
  if (!next.includes(previous)) throw Error('English YouTube blog card localization source is missing the pre-revision card');
  return next;
}

function englishZoomIndexCardForLocalization(html) {
  const previous = '<article class="blog-card"><h2><a href="/en/blog/teleprompter-for-zoom/">Teleprompter for Zoom: keep your notes near the camera</a></h2><p>Prepare a brief meeting script, arrange a visible browser window near the webcam and check exactly what the audience can see before sharing.</p><p class="blog-dates">Published <time datetime="2026-11-30T17:14:20+08:00">Nov 30, 2026, 17:14</time></p><a class="section-link" href="/en/blog/teleprompter-for-zoom/">Read the guide</a></article>';
  const next = html.replace(/<article class="blog-card"><h2><a href="\/en\/blog\/teleprompter-for-zoom\/">[\s\S]*?<\/article>/, previous);
  if (!next.includes(previous)) throw Error('English Zoom blog card localization source is missing the pre-revision card');
  return next;
}

function englishTeleprompterCopyForLocalization(html) {
  const replacements = [
    ['The browser tool scrolls at a fixed speed and clears when you close the tab. If you record often or speak live, Oralo for iPhone, iPad, and Mac adds voice following, a floating window, and saved scripts—with no subscriptions or in-app purchases (check your local App Store for availability and pricing).',
      'The browser scrolls at a fixed speed. With Oralo for iPhone, iPad and Mac, you can pause mid-sentence and let the app follow as you speak. Use a floating window to keep your next line in view.'],
    ['No. The text is held in the current page, not saved to browser storage or uploaded. Keep a copy before leaving, reloading or changing language. If you want to keep scripts on your device—and optionally sync them across Mac, iPhone, and iPad via iCloud—use the Oralo app for iPhone, iPad, and Mac.',
      'No. The text is held in the current page, not saved to browser storage or uploaded. Keep a copy before leaving, reloading or changing language.'],
    ['No. The text is held in the current page, not saved to browser storage or uploaded. Keep a copy before leaving, reloading or changing language. If you want to keep scripts on your device—and optionally sync them across Mac, iPhone, and iPad via iCloud—use the <a href="/en/">Oralo app for iPhone, iPad, and Mac</a>.',
      'No. The text is held in the current page, not saved to browser storage or uploaded. Keep a copy before leaving, reloading or changing language.'],
    ['Voice rehearsal reads the script with synthesized speech so you can hear its rhythm. Voice following tracks your own spoken position. This web tool does not provide microphone-based voice following; see the voice-following guide to learn how it works in the Oralo app.',
      'Voice rehearsal reads the script with synthesized speech so you can hear its rhythm. Voice following tracks your own spoken position. This web tool does not provide microphone-based voice following; see the Oralo app guide for that feature.'],
    ['Voice rehearsal reads the script with synthesized speech so you can hear its rhythm. Voice following tracks your own spoken position. This web tool does not provide microphone-based voice following; see the <a href="/en/voice-following/">voice-following guide</a> to learn how it works in the Oralo app.',
      'Voice rehearsal reads the script with synthesized speech so you can hear its rhythm. Voice following tracks your own spoken position. This web tool does not provide microphone-based voice following; see the Oralo app guide for that feature.'],
    ['On a Mac, open <a class="download-mac-link" href="https://apps.apple.com/app/oralo-ai-teleprompter/id6835449605?platform=mac">Oralo on the Mac App Store ↗</a>',
      'On a Mac, use this Mac App Store link: <a class="download-mac-link" href="https://apps.apple.com/app/oralo-ai-teleprompter/id6835449605?platform=mac">https://apps.apple.com/app/oralo-ai-teleprompter/id6835449605?platform=mac</a>']
  ];
  html = html.replace(/<div class="prompter-compare">[\s\S]*?<\/div>/, '');
  html = html.replace('<a class="section-link" href="/en/">Teleprompter app for iPhone &amp; iPad ↗</a>', '');
  for (const [from, to] of replacements) {
    if (!html.includes(from)) throw Error('English teleprompter localization source is missing expected copy: ' + from.slice(0, 80));
    html = html.replaceAll(from, to);
  }
  return html;
}

function demoCopy(source, catalog) {
  const result={};
  for(const [key,s] of Object.entries(source)) {
    if(!/^(demo|audio|mirrorPlay|mirrorPause)/.test(key)) continue;
    result[key]=s.split(/(<[^>]+>)/g).map(part=>{
      if(!part||part.startsWith('<'))return part;
      const text=catalog[part.trim()];
      if(!text)throw Error('Missing localized demo string '+key);
      return escape(text);
    }).join('');
  }
  return result;
}

export async function localizeSite({root,urls,lastmod,locales,samples,product}) {
  const read = file=>readFile(path.join(root,file),'utf8');
  const load = async name=>JSON.parse(await read('src/content/'+name+'.json'));
  const titles=await load('i18n/titles');
  const markets=await load('i18n/markets');
  const homes=await load('locale-homes');
  const originals=new Map();
  // Snapshot the source pages before updating menus, so builds never translate
  // a translation or copy consent state between locales.
  for(const url of urls){
    const route=new URL(url).pathname;
    originals.set(route,await read('public'+route+'index.html'));
  }
  for(const route of info){
    const legacy=await read('public/'+route+'index.html');
    originals.set('/'+route,legacy.replace('<meta name="robots" content="noindex, follow">',''));
  }
  const routes=[...urls.filter(url=>url.startsWith(origin+'/zh/')).map(url=>url.slice((origin+'/zh/').length)),...info];
  const textForDemo={...locales};
  for(const lang of languages){
    const translated=additional.includes(lang);
    const catalog=translated?await load('i18n/'+lang):null;
    const base=translated?(lang==='zh-hant'?'zh':'en'):lang;
    const ui=homes[lang]||locales[lang];
    if(translated){
      textForDemo[lang]=demoCopy(locales[base],catalog);
      const paragraphs=samples[base].paragraphs.map(s=>catalog[s]);
      if(!paragraphs.every(Boolean))throw Error('Missing practice script for '+lang);
      await writeFile(path.join(root,'public/samples/work-update-'+lang+'.txt'),paragraphs.join('\n\n')+'\n');
    }
    for(const route of routes){
      const isInfo=info.includes(route);
      const sourceLang=translated && route===ding ? 'zh':base;
      const source=originals.get(isInfo?'/'+route:localPath(sourceLang,route));
      const canonical=urlFor(lang,route);
      if(!source)throw Error('Missing source page '+canonical);
      let html=source;
      // Japanese and Korean teleprompter pages are generated from English.
      // Keep their original copy when the English tool page adds download-intent structure.
      if (translated && (lang==='ja'||lang==='ko') && route==='tools/teleprompter/') html=englishTeleprompterCopyForLocalization(html);
      // Japanese and Korean YouTube pages are generated from English.
      // Keep the pre-revision English article and blog-index card so those editions stay unchanged.
      if (translated && (lang==='ja'||lang==='ko') && route==='blog/teleprompter-for-youtube/') html=await read('scripts/youtube-ja-ko-article-source.html');
      if (translated && (lang==='ja'||lang==='ko') && route==='blog/') html=englishYoutubeIndexCardForLocalization(html);
      // Japanese and Korean Zoom pages are generated from English.
      // Keep the pre-revision English article and blog-index card so those editions stay unchanged.
      if (translated && (lang==='ja'||lang==='ko') && route==='blog/teleprompter-for-zoom/') html=await read('scripts/zoom-ja-ko-article-source.html');
      if (translated && (lang==='ja'||lang==='ko') && route==='blog/') html=englishZoomIndexCardForLocalization(html);
      // Japanese and Korean floating-prompt pages are generated from English.
      // Keep the pre-revision English guide so those editions stay unchanged.
      if (translated && (lang==='ja'||lang==='ko') && route==='floating-prompt/') html=await read('scripts/floating-prompt-ja-ko-article-source.html');
      if(translated || isInfo){
        const headline=titles[route]?.[lang]||markets[lang]?.[route]?.[0];
        if(!headline)throw Error('Missing title '+canonical);
        const title=headline.includes('Oralo') ? headline:headline+' · Oralo';
        const heading=markets[lang]?.[route]?.[0]||headline;
        const originalDescription=JSON.parse(html.match(/<script id="site-structured-data"[^>]*>(.*?)<\/script>/s)[1])['@graph'][1].description;
        const description=markets[lang]?.[route]?.[1]||catalog?.[originalDescription]||(!translated && originalDescription);
        if(!description)throw Error('Missing description '+canonical);
        html=localizeDocument(html,{lang,route,base:sourceLang,catalog,title,heading,description,ui,titles});
        urls.push(canonical);
        lastmod.set(canonical,'2026-12-21');
      }
      html=navigation(html,lang,route);
      if (translated && route==='blog/') {
        const cta='<p class="blog-download">'+escape(ui.blogMessage)+' <a class="section-link" href="'+product.appStoreUrl+'">'+escape(ui.downloadShort)+' ↗</a></p>';
        html=html.replace('<div class="blog-list">',cta+'\n  <div class="blog-list">');
      }
      if (translated && route.startsWith('blog/') && !html.split('<main')[1].split('</main>')[0].includes('href="'+product.appStoreUrl)) {
        throw Error('Missing App Store link in article body '+canonical);
      }
      if (!translated && ['tools/speech-length/','tools/speech-preview/','tools/teleprompter/','tools/text-to-speech/'].includes(route)) {
        lastmod.set(canonical,'2026-12-21');
      }
      if(lang==='en' && route==='blog/') lastmod.set(canonical,'2026-12-21');
      const directory=path.join(root,'public',lang,route);
      await mkdir(directory,{recursive:true});
      await writeFile(path.join(directory,'index.html'),html);
    }
  }
  await writeFile(path.join(root,'public/translations.js'),'// Generated by scripts/build-site.mjs from src/content/.\nconst translations = '+json(textForDemo)+';\n');
}
