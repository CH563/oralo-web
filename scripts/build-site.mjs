import { localizeSite } from './localize-site.mjs';
import { readFileSync } from 'node:fs';
import { readFile, writeFile, mkdir, readdir } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { origin, homeLocales, structuredData, structuredDataScript } from './structured-data.mjs';
import { blogPublisher, publicationLabel, publisherMarkup } from './blog-byline.mjs';
import { renderMarkdown } from './render-markdown.mjs';
import { deviceCopy } from '../src/content/device-tools.mjs';
import { phoneticsMarkup } from './phonetics.mjs';
import { PREVIEW_RATES } from '../public/tools/speech-preview-core.js';

const root = fileURLToPath(new URL('../', import.meta.url));
const read = name => readFile(path.join(root, name), 'utf8');
const locales = Object.fromEntries(await Promise.all(['zh', 'en'].map(async lang => [lang, JSON.parse(await read(`src/content/${lang}.json`))])));
const homeEntries = Object.entries(homeLocales);
const guides = JSON.parse(await read('src/content/guides.json'));
const englishScreenshots = JSON.parse(await read('src/content/english-screenshots.json'));
const chineseScreenshots = JSON.parse(await read('src/content/chinese-screenshots.json'));
const samples = JSON.parse(await read('src/content/guide-samples.json'));
const downloads = JSON.parse(await read('src/content/download.json'));
const tools = Object.fromEntries(await Promise.all(['zh', 'en'].map(async lang => [lang, JSON.parse(await read(`src/content/speech-length-${lang}.json`))])));
const previews = Object.fromEntries(await Promise.all(['zh', 'en'].map(async lang => [lang, JSON.parse(await read(`src/content/speech-preview-${lang}.json`))])));
const charts = JSON.parse(await read('src/content/phonetics.json'));
const readers = JSON.parse(await read('src/content/text-to-speech.json'));
const macPages = JSON.parse(await read('src/content/mac.json'));
const macSlug = 'teleprompter-for-mac';
const prompters = JSON.parse(await read('src/content/teleprompter.json'));
const templates = Object.fromEntries(await Promise.all(['home', 'home-languages', 'language-links', 'mac', 'header', 'footer', 'floating', 'speech-length', 'speech-preview', 'text-to-speech', 'phonetics', 'device-tool', 'teleprompter'].map(async name => [name, await read(`src/templates/${name}.html`)])));
const homeHeader = templates.header;
templates.header = templates.header.replace('{{{languageLinks}}}', templates['language-links'].trim());
const blogIndexCopy = JSON.parse(await read('src/content/blog-index.json'));
const product = JSON.parse(await read('src/content/product.json'));
const appStoreUrl = product.appStoreUrl;
const escape = value => String(value).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
function render(template, context) {
  const value = key => {
    if (!(key in context)) throw new Error(`Missing template key: ${key}`);
    return context[key];
  };
  return template.replace(/\{\{\{(\w+)\}\}\}|\{\{(\w+)\}\}/g, (_, raw, text) => raw ? value(raw) : escape(value(text)));
}
function contextFor(lang, slug = '') {
  const suffix = slug ? `${slug}/` : '';
  return {...locales[lang], macStoreUrl: product.macStoreUrl, macPreviewUrl: product.macPreview.releaseUrl, imageSuffix: lang === 'en' ? '-en' : '', ipadWidth: lang === 'en' ? englishScreenshots.screenshots.ipad.width : 2420, ipadHeight: lang === 'en' ? englishScreenshots.screenshots.ipad.height : 1668, mirrorHeight: lang === 'en' ? 1566 : 960, desktopDownload: desktopDownload(lang), desktopDownloadJump: lang === 'en' ? 'Scan QR code or copy link' : '扫码或复制下载链接', appStoreUrl, developerName:product.developer.name, developerUrl:product.developer.url, slug, language:lang, htmlLang:lang === 'zh' ? 'zh-Hans' : 'en',
    phoneticsPath:`/${lang}/tools/phonetics/`, phoneticsLink:charts[lang].pageName, phoneticsListen:charts[lang].linkLabel,
    readerPath:`/${lang}/tools/text-to-speech/`, readerLink:readers[lang].pageName,
    macPath:`/${lang}/${macSlug}/`, prompterPath:`/${lang}/tools/teleprompter/`, homePath:`/${lang}/`, voicePath:`/${lang}/voice-following/`, floatingPath:`/${lang}/floating-prompt/`, toolPath:`/${lang}/tools/speech-length/`, previewPath:`/${lang}/tools/speech-preview/`, micPath:`/${lang}/tools/microphone-test/`, cameraPath:`/${lang}/tools/camera-test/`, blogPath:`/${lang}/blog/`,
    enPath:`/en/${suffix}`, zhPath:`/zh/${suffix}`, enCurrent:lang === 'en' ? 'page' : 'false', zhCurrent:lang === 'zh' ? 'page' : 'false', enLinkAttrs:' hreflang="en"',
    canonical:`${origin}/${lang}/${suffix}`, ogLocale:lang === 'zh' ? 'zh_CN' : 'en_US', alternateLocale:lang === 'zh' ? 'en_US' : 'zh_CN'};
}
function homeRelease(copy) {
  const releaseLabel = `Oralo ${product.softwareVersion} ${copy.releaseStatus}`;
  return {releaseLabel, languageSection: render(templates['home-languages'], {...copy, releaseLabel})};
}
function homeSourceLink(copy) {
  return `<a class="source-link" href="https://github.com/CH563/oralo" target="_blank" rel="noopener" aria-label="${escape(copy.sourceAria)}"><img src="/assets/github-mark.svg" alt="" width="98" height="96"><span><strong>GitHub</strong><small>${escape(copy.sourceLabel)}</small></span></a>`;
}
function homeMacExtended(copy) {
  return `<div class="mac-features">
      <div><span class="mac-feature-number" aria-hidden="true">01</span><h3>${escape(copy.macFeature1Title)}</h3><p>${escape(copy.macFeature1Desc)}</p></div>
      <div><span class="mac-feature-number" aria-hidden="true">02</span><h3>${escape(copy.macFeature2Title)}</h3><p>${escape(copy.macFeature2Desc)}</p></div>
      <div><span class="mac-feature-number" aria-hidden="true">03</span><h3>${escape(copy.macFeature3Title)}</h3><p>${escape(copy.macFeature3Desc)}</p></div>
    </div>
    <div class="mac-sharing-note"><span aria-hidden="true">↗</span><div><h3>${escape(copy.macShareTitle)}</h3><p>${escape(copy.macShareDesc)}</p></div></div>
    <p class="mac-voice-note">${escape(copy.macVoiceNote)}</p>`;
}
function homePageExtras(lang, copy) {
  const sourceLink = homeSourceLink(copy);
  if (lang === 'en') {
    return {
      heroSourceLink: '',
      aboutSourceLink: sourceLink,
      heroDownloadNotes: `<p class="download-note">${escape(copy.heroDownloadNote)}</p>`,
      heroJumpLinks: '',
      ipadDownload: `<p class="ipad-download"><a class="section-link" href="${escape(appStoreUrl)}">${escape(copy.ipadDownloadLabel)}</a></p>`,
      ipadFaq: `<details><summary data-i18n="q9">${escape(copy.q9)}</summary><p data-i18n="a9">${escape(copy.a9)}</p></details>`,
      macExtended: ''
    };
  }
  return {
    heroSourceLink: sourceLink,
    aboutSourceLink: '',
    heroDownloadNotes: `<p class="download-note">${escape(copy.downloadNote)}</p><p class="download-note">${escape(copy.macDownloadNote)}</p>`,
    heroJumpLinks: `<a class="mac-section-jump" href="#macos">${escape(copy.macLearn)} ↓</a><a class="desktop-download-jump" href="#download-transfer">${escape(lang === 'en' ? 'Scan QR code or copy link' : '扫码或复制下载链接')} ↓</a>`,
    ipadDownload: '',
    ipadFaq: '',
    macExtended: homeMacExtended(copy)
  };
}
function renderHomeHeader(c) {
  const current = homeLocales[c.language];
  const links = homeEntries.map(([slug, {tag, label}]) =>
    `<a href="/${slug}/" lang="${tag}" hreflang="${tag}" data-language-link="${slug}" aria-current="${slug === c.language ? 'page' : 'false'}">${escape(label)}</a>`
  ).join('');
  const languageLinks = `<details class="home-picker"><summary aria-label="${escape(c.languageLabel)} · ${current.label}">
    <svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7"><circle cx="12" cy="12" r="10"/><ellipse cx="12" cy="12" rx="4" ry="10"/><path d="M2 12h20"/></svg>
    ${current.label}</summary><div>${links}</div></details>`;
  return render(homeHeader, {...c, languageLinks});
}
const analyticsMarkup = '<link rel="stylesheet" href="/analytics.css"><script src="/analytics.js" defer></script>';
function document(context, body, home, tool = false, extras = {}) {
  const schema = structuredData({
    canonical: context.canonical, title: context.pageTitle, description: context.pageDescription,
    language: context.htmlLang, kind: extras.kind || (home ? 'home' : tool ? 'tool' : 'guide'), product, copy: context,
    article: extras.article, faqs: extras.faqs, breadcrumb: extras.breadcrumb || (home ? undefined : [
      {name: context.breadcrumbHome, url: `${origin}${context.homePath}`},
      {name: tool ? context.pageName : guides[context.slug][context.language].fields.H1, url: context.canonical}
    ])
  });
  const ogTitle = escape(extras.ogTitle || context.pageTitle);
  const socialImage = escape(`${origin}${context.socialImage || "/assets/oralo-social-v1.jpg?v=20261122-badges"}`);
  const c = Object.fromEntries(Object.entries(context).map(([k,v])=>[k,escape(v)]));
  const hreflang = home ? [...homeEntries.map(([slug, {tag}]) =>
    `  <link rel="alternate" hreflang="${tag}" href="${origin}/${slug}/">`),
    `  <link rel="alternate" hreflang="x-default" href="${origin}/en/">`].join('\n')
    : context.monolingual === 'zh'
    ? `  <link rel="alternate" hreflang="zh-Hans" href="${origin}${c.zhPath}">\n  <link rel="alternate" hreflang="x-default" href="${origin}${c.zhPath}">`
    : `  <link rel="alternate" hreflang="zh-Hans" href="${origin}${c.zhPath}">\n  <link rel="alternate" hreflang="en" href="${origin}${c.enPath}">\n  <link rel="alternate" hreflang="x-default" href="${origin}${c.enPath}">`;
  const alternates = home ? homeEntries.filter(([slug]) => slug !== context.language).map(([,locale]) => locale.og)
    : [context.alternateLocale].filter(Boolean);
  const ogLocales = `  <meta property="og:url" content="${c.canonical}"><meta property="og:locale" content="${c.ogLocale}">${alternates.map(locale => `<meta property="og:locale:alternate" content="${escape(locale)}">`).join('')}`;
  return `<!doctype html>
<html lang="${c.htmlLang}">
<head>
  <meta charset="UTF-8"><meta name="viewport" content="width=device-width, initial-scale=1">
  <meta name="theme-color" content="#faf9f5">
  <meta name="apple-itunes-app" content="app-id=6835449605">
  <title>${c.pageTitle}</title>
  <meta name="description" content="${c.pageDescription}">
  ${extras.robots ? `<meta name="robots" content="${escape(extras.robots)}">` : ''}
  <link rel="canonical" href="${c.canonical}">
${hreflang}
  <meta property="og:type" content="website"><meta property="og:site_name" content="Oralo">
${ogLocales}
  <meta property="og:title" content="${ogTitle}"><meta property="og:description" content="${c.pageDescription}">
  <meta property="og:image" content="${socialImage}"><meta property="og:image:secure_url" content="${socialImage}">
  <meta property="og:image:type" content="image/jpeg"><meta property="og:image:width" content="1200"><meta property="og:image:height" content="630"><meta property="og:image:alt" content="${c.socialAlt}">
  <meta name="twitter:card" content="summary_large_image"><meta name="twitter:title" content="${ogTitle}"><meta name="twitter:description" content="${c.pageDescription}">
  <meta name="twitter:image" content="${socialImage}"><meta name="twitter:image:alt" content="${c.socialAlt}">
  ${structuredDataScript(schema)}
  <link rel="icon" type="image/png" sizes="48x48" href="/assets/favicon-48.png"><link rel="apple-touch-icon" sizes="180x180" href="/assets/apple-touch-icon.png">
  <link rel="stylesheet" href="/styles.css"><link rel="stylesheet" href="/download.css"><script type="module" src="/download.js"></script>${tool === 'device' ? '<link rel="stylesheet" href="/tools/speech-length.css"><link rel="stylesheet" href="/tools/device-tool.css">' : tool === 'blog' ? '<link rel="stylesheet" href="/guides.css"><link rel="stylesheet" href="/blog.css">' : tool ? '<link rel="stylesheet" href="/tools/speech-length.css">' : home ? '<link rel="stylesheet" href="/macos.css">' : '<link rel="stylesheet" href="/guides.css">'}
  ${tool === 'phonetics' ? '<link rel="stylesheet" href="/tools/phonetics.css"><script type="module" src="/tools/phonetics.js"></script>' : tool === 'tts' ? '<link rel="stylesheet" href="/tools/text-to-speech.css"><script type="module" src="/tools/text-to-speech.js"></script>' : tool === 'prompter' ? '<link rel="stylesheet" href="/tools/teleprompter.css"><script type="module" src="/tools/teleprompter.js"></script>' : tool === 'preview' ? '<link rel="stylesheet" href="/tools/speech-preview.css"><script type="module" src="/tools/speech-preview.js"></script>' : tool === 'device' ? '<script type="module" src="/tools/device-tool.js"></script>' : tool === 'blog' ? '<script src="/navigation.js" defer></script>' : tool ? '<script type="module" src="/tools/speech-tool.js"></script>' : '<script src="/navigation.js" defer></script>'}
  ${extras.kind === 'mac' ? '<link rel="stylesheet" href="/mac-page.css">\n  ' : ''}${home ? '<link rel="stylesheet" href="/home-locales.css">' : ''}${home ? '<script src="/translations.js" defer></script><script src="/app.js" defer></script><script src="/mirror-demo.js" defer></script>' : ''}
  ${extras.robots?.includes('noindex') ? '' : analyticsMarkup}
</head>
<body>${body}</body>
</html>
`.replace(/[ \t]+$/gm, '');
}
const guideScreenshots = { en: englishScreenshots, zh: chineseScreenshots };
function guideImage({asset, alt, caption, source: provenance}, lang) {
  const {widths, width, height} = guideScreenshots[lang].screenshots[asset];
  const source = size => `/assets/app-${asset}-${lang}-${size}.webp`;
  const wide = asset === 'floating';
  return `<figure class="guide-capture${wide ? ' guide-capture-wide' : ''}"><a href="${source(widths[1])}" target="_blank" rel="noopener"><img src="${source(widths[0])}" srcset="${widths.map(size => `${source(size)} ${size}w`).join(', ')}" sizes="${wide ? '(max-width: 700px) calc(100vw - 48px), 380px' : '(max-width: 700px) 220px, 250px'}" width="${width}" height="${height}" loading="lazy" decoding="async" alt="${escape(alt)}"></a><figcaption>${escape(caption)}${provenance ? `<span class="guide-capture-source">${escape(provenance)}</span>` : ''}</figcaption></figure>`;
}
function guideRichText(value) {
  if (!Array.isArray(value)) return escape(value);
  return value.map(part => typeof part === 'string' ? escape(part) : `<a href="${escape(part.href)}">${escape(part.text)}</a>`).join('');
}
function guideSection(section, lang) {
  const entries = (items, ordered) => `<${ordered ? 'ol class="guide-steps"' : 'ul class="guide-checks"'}>${items.map(item => `<li><h3>${escape(item.title)}</h3><p>${escape(item.text)}</p></li>`).join('')}</${ordered ? 'ol' : 'ul'}>`;
  const evidence = section.evidence;
  return `<section id="${escape(section.id)}" class="guide-block${section.image ? ' guide-block-illustrated' : ''}" aria-labelledby="${escape(section.id)}-title"><div class="guide-copy"><h2 id="${escape(section.id)}-title">${escape(section.title)}</h2>
    ${section.intro ? `<p class="guide-section-intro">${escape(section.intro)}</p>` : ''}
    ${section.steps ? entries(section.steps, true) : ''}${section.items ? entries(section.items, false) : ''}${section.macGuide ? `\n    <p class="guide-section-intro">${guideRichText(section.macGuide)}</p>` : ''}
    ${evidence ? `<div class="guide-evidence"><table><caption>${escape(section.title)}</caption><thead><tr>${evidence.headers.map(label => `<th scope="col">${escape(label)}</th>`).join('')}</tr></thead><tbody>${evidence.rows.map(row => `<tr>${row.map((cell, index) => index === 0 ? `<th scope="row">${escape(cell)}</th>` : `<td><span class="guide-evidence-label" aria-hidden="true">${escape(evidence.headers[index])}</span>${escape(cell)}</td>`).join('')}</tr>`).join('')}</tbody></table></div>` : ''}
    ${section.note ? `<p class="guide-note">${guideRichText(section.note)}</p>` : ''}
  </div>${section.image ? guideImage(section.image, lang) : ''}</section>`;
}
function desktopDownload(lang, {home = false, macLinkLabel, macLead} = {}) {
  const copy = downloads[lang];
  const scan = home
    ? escape(copy.homeScan)
    : `${escape(copy.scan)}<br>${escape(macLead ?? copy.macLead)}<a class="download-mac-link" href="${escape(product.macStoreUrl)}">${escape(macLinkLabel || product.macStoreUrl)}</a>`;
  return `<section id="download-transfer" class="desktop-download" aria-labelledby="download-transfer-title" data-download>
    <div class="download-scan"><a href="${escape(appStoreUrl)}"><img src="/assets/app-store-qr.png" width="164" height="164" loading="lazy" alt="${escape(copy.alt)}"></a><div><h3 id="download-transfer-title">${escape(copy.title)}</h3><p>${scan}</p></div></div>
    <label for="app-store-link">${escape(copy.linkLabel)}</label><div class="download-copy-row"><input id="app-store-link" data-download-link type="url" value="${escape(appStoreUrl)}" readonly spellcheck="false" autocomplete="off"><button type="button" data-copy-download data-copied="${escape(copy.copied)}" data-fallback="${escape(copy.fallback)}" hidden>${escape(copy.copy)}</button></div>
    <p class="download-copy-status" data-copy-status role="status" aria-live="polite" aria-atomic="true"></p><p class="download-transfer-note">${escape(copy.note)}</p>
  </section>`;
}
function guideSample(lang, transition) {
  const sample = samples[lang];
  return `<section id="sample" class="guide-sample" aria-labelledby="sample-title"><div>${transition ? `<p class="guide-sample-transition">${escape(transition)}</p>` : ''}<span class="kicker">${lang === 'en' ? 'PRACTICE SCRIPT' : '练习讲稿'}</span><h2 id="sample-title">${escape(sample.title)}</h2><p>${escape(sample.intro)}</p><a class="section-link" href="/samples/work-update-${lang}.txt" download="oralo-work-update-${lang}.txt">${escape(sample.download)} ↓</a></div><div class="guide-sample-text">${sample.paragraphs.map(text => `<p>${escape(text)}</p>`).join('')}</div><p class="guide-sample-note">${escape(sample.note)}</p></section>`;
}
function guideDecision(decision) {
  if (!decision) return '';
  return `<section id="why-voice" class="guide-block guide-decision" aria-labelledby="why-voice-title"><div class="guide-copy"><h2 id="why-voice-title">${escape(decision.title)}</h2>
    <ul class="guide-checks">${decision.points.map(point => `<li><h3>${escape(point.title)}</h3><p>${guideRichText(point.text)}</p></li>`).join('')}</ul>
  </div></section>`;
}
function guideComparison(comparison) {
  if (!comparison) return '';
  const id = comparison.id || 'modes';
  const headers = comparison.headers;
  return `<section id="${escape(id)}" class="guide-block guide-comparison" aria-labelledby="${escape(id)}-title"><div class="guide-copy"><h2 id="${escape(id)}-title">${escape(comparison.title)}</h2>
    <p class="guide-section-intro">${escape(comparison.intro)}</p>
    <div class="guide-evidence"><table><caption>${escape(comparison.title)}</caption><thead><tr>${headers.map(label => `<th scope="col">${escape(label)}</th>`).join('')}</tr></thead><tbody>${comparison.rows.map(row => `<tr>${row.map((cell, index) => index === 0 ? `<th scope="row"><strong>${escape(cell)}</strong></th>` : `<td><span class="guide-evidence-label" aria-hidden="true">${escape(headers[index])}</span>${escape(cell)}</td>`).join('')}</tr>`).join('')}</tbody></table></div>
    ${comparison.note ? `<p class="guide-note">${guideRichText(comparison.note)}</p>` : ''}
  </div></section>`;
}
function guideBody(lang, slug, c) {
  const page = guides[slug][lang];
  const floating = slug === 'floating-prompt';
  const guide = page.guide;
  const otherPath = floating ? c.voicePath : c.floatingPath;
  const otherLabel = floating ? c.voiceLearn : c.floatingLearn;
  const badge = `<a class="app-store-badge" href="${c.appStoreUrl}"><img src="/assets/app-store-badge.svg" alt="${escape(c.downloadLabel)}" width="120" height="40"></a>`;
  const macBadge = page.macStoreLabel ? `<a class="app-store-badge mac-store-badge" href="${escape(c.macStoreUrl)}"><img src="/assets/badge-download-on-the-mac-app-store.svg" alt="Download on the Mac App Store" width="156" height="40"></a>` : '';
  const heroDownload = page.heroDownloadLabel ? `<a class="button" href="${c.appStoreUrl}">${escape(page.heroDownloadLabel)}</a>` : `${badge}${macBadge}`;
  const specBar = page.specBar ? `<p class="guide-spec">${escape(page.specBar)}</p>` : '';
  const heroNote = page.heroNote ? `<p class="guide-spec">${guideRichText(page.heroNote)}</p>` : '';
  const related = page.relatedLinks ? `<nav class="guide-related" aria-label="${escape(c.guideRelated)}">${page.relatedLinks.map(link => `<a class="section-link" href="${escape(link.href)}">${escape(link.label)}</a>`).join('')}</nav>` : '';
  const chrome = html => render(html,c).replace(/href="#(.*?)"/g,`href="${c.homePath}#$1"`);
  return `
<a class="skip" href="#main">${escape(c.skip)}</a>
${chrome(templates.header)}
<main id="main" class="wrap guide-page">
  <div class="guide-heading"><nav class="guide-back guide-breadcrumb" aria-label="${escape(c.breadcrumbLabel)}"><a href="${c.homePath}">${escape(c.breadcrumbHome)}</a><span aria-hidden="true">›</span><span aria-current="page">${escape(page.fields.H1)}</span></nav><span class="kicker">${escape(guide.label)}</span><h1>${escape(page.fields.H1)}</h1><p class="guide-intro">${escape(page.paragraphs[0])}</p><div class="guide-actions">${heroDownload}<a class="section-link" href="#sample">${escape(guide.startLabel)} ↓</a></div>${specBar}${heroNote}</div>${page.decision ? `\n  ${guideDecision(page.decision)}` : ''}${page.comparison ? `\n  ${guideComparison(page.comparison)}` : ''}
  <nav class="guide-contents" aria-label="${escape(guide.contentsLabel)}"><span>${escape(guide.contentsLabel)}</span><ul><li><a href="#sample">${escape(samples[lang].title)}</a></li>${guide.sections.map(section => `<li><a href="#${escape(section.id)}">${escape(section.title)}</a></li>`).join('')}</ul></nav>
  ${guideSample(lang, page.sampleTransition)}
  <article class="guide-article">${guide.sections.map(section => guideSection(section, lang)).join('\n')}</article>
  <section id="faq" class="guide-faq"><h2>${escape(c.guideFaqTitle)}</h2><div class="faq-list">${page.faqs.map(([q,a])=>`<details><summary>${escape(q)}</summary><p>${guideRichText(a)}</p></details>`).join('\n')}</div></section>
  <section class="guide-cta"><span class="kicker">${escape(c.guideRelated)}</span><h2>${escape(c.guideCtaTitle)}</h2>${badge}<p>${escape(c.guideCtaNote)}</p>${desktopDownload(lang, {macLinkLabel: page.macStoreLabel})}${related}<a class="section-link" href="${otherPath}">${escape(otherLabel)} ↗</a></section>
</main>
${chrome(templates.footer)}
`;
}
await mkdir(path.join(root, 'public/samples'), {recursive: true});
for (const lang of ['en', 'zh']) {
  await writeFile(path.join(root, `public/samples/work-update-${lang}.txt`), samples[lang].paragraphs.join('\n\n') + '\n');
}
const urls=[];
const lastmod = new Map(['privacy', 'support'].map(page => [`${origin}/${page}/`, '2026-12-19']));
function chromeFor(lang, paths = {}) {
  const context = {...contextFor(lang), ...paths};
  return {
    header: render(templates.header, context).replace(/href="#(.*?)"/g, `href="${context.homePath}#$1"`),
    footer: render(templates.footer, context)
  };
}
function renderMacInline(text) {
  const pattern = /\[([^\]]+)\]\((\/en\/[^)\s]+)\)|`([^`]+)`/g;
  let html = '';
  let last = 0;
  for (const match of text.matchAll(pattern)) {
    html += escape(text.slice(last, match.index));
    if (match[1]) html += `<a href="${escape(match[2])}">${escape(match[1])}</a>`;
    else html += `<code>${escape(match[3])}</code>`;
    last = match.index + match[0].length;
  }
  return html + escape(text.slice(last));
}
function macDecisionModules(lang, copy) {
  if (lang !== 'en') return '';
  const benefits = copy.benefits.map(item => `<li><strong>${escape(item.title)}</strong>: ${renderMacInline(item.text)}</li>`).join('');
  const faqs = copy.faqs.map(item => `<details><summary>${escape(item.question)}</summary><p>${renderMacInline(item.answer)}</p></details>`).join('\n');
  return `\n  <section class="mac-offer" id="what-you-get" aria-labelledby="what-you-get-title"><h2 id="what-you-get-title">${escape(copy.benefitsTitle)}</h2><ul>${benefits}</ul></section>\n  <section class="mac-faq" id="faq" aria-labelledby="mac-faq-title"><h2 id="mac-faq-title">${escape(copy.faqTitle)}</h2><div class="faq-list">${faqs}</div></section>`;
}
for (const lang of ['zh','en']) {
  const c=contextFor(lang);
  const homeChrome = {header: renderHomeHeader(c), footer: render(templates.footer, c)};
  await mkdir(path.join(root,`public/${lang}`),{recursive:true});
  await writeFile(path.join(root,`public/${lang}/index.html`),document(c,render(templates.home,{...c, ...homeRelease(c), ...homePageExtras(lang, c), desktopDownload:desktopDownload(lang,{home:true}), siteHeader:homeChrome.header, siteFooter:homeChrome.footer}),true));
  urls.push(c.canonical);
  lastmod.set(c.canonical, '2026-12-19');

  const mac = {...contextFor(lang, macSlug), ...macPages[lang],
    readerWidth:lang === 'en' ? 1040 : 2240, readerHeight:lang === 'en' ? 720 : 1560};
  const macChrome = chromeFor(lang, {...mac, appStoreUrl: product.macStoreUrl});
  const macBody = render(templates.mac, {...mac, decisionModules:macDecisionModules(lang, macPages[lang]), siteHeader:macChrome.header, siteFooter:macChrome.footer});
  const macDirectory = path.join(root, 'public', lang, macSlug);
  await mkdir(macDirectory, {recursive:true});
  await writeFile(path.join(macDirectory, 'index.html'), document(mac, macBody, false, false, {
    kind:'mac', robots:'index, follow, max-image-preview:large',
    breadcrumb:[{name:mac.breadcrumbHome, url:origin+mac.homePath}, {name:mac.pageName, url:mac.canonical}]
  }));
  urls.push(mac.canonical);
  lastmod.set(mac.canonical, '2026-12-19');
  for (const slug of ['voice-following','floating-prompt']) {
    const page = guides[slug][lang];
    const context={...contextFor(lang,slug),pageTitle:page.fields.title,pageDescription:page.fields.description,guideCtaNote:downloads[lang].guideNote};
    await mkdir(path.join(root,`public/${lang}/${slug}`),{recursive:true});
    await writeFile(path.join(root,`public/${lang}/${slug}/index.html`),document(context,guideBody(lang,slug,context),false,false, lang === 'en' && slug === 'voice-following' ? {faqs: page.faqs} : {}));
    urls.push(context.canonical);
    lastmod.set(context.canonical, slug === 'voice-following' ? (lang === 'en' ? '2026-12-22' : '2026-12-19') : '2026-12-15');
  }
}
for (const lang of ['zh', 'en']) {
  const base = contextFor(lang, 'tools/speech-length');
  const c = {...base, ...tools[lang]};
  const chrome = html => render(html, base).replace(/href="#(.*?)"/g, `href="${c.homePath}#$1"`);
  const context = {...c, pageName: c.breadcrumb.split('›').at(-1).trim(), breadcrumbHome: c.breadcrumb.split('›')[0].trim(),
    zhSelected: lang === 'zh' ? 'selected' : '', enSelected: lang === 'en' ? 'selected' : '',
    zhHidden: lang === 'zh' ? '' : 'hidden', enHidden: lang === 'en' ? '' : 'hidden',
    siteHeader: chrome(templates.header), siteFooter: chrome(templates.footer),
    faqHtml: c.faqs.map(([q,a]) => `<details><summary>${escape(q)}</summary><p>${escape(a)}</p></details>`).join('\n'),
    runtimeCopy: JSON.stringify(tools[lang]).replace(/</g, '\\u003c')};
  const directory = path.join(root, `public/${lang}/tools/speech-length`);
  await mkdir(directory, {recursive: true});
  await writeFile(path.join(directory, 'index.html'), document(context, render(templates['speech-length'], context), false, true));
  urls.push(c.canonical);
}
for (const lang of ['zh', 'en']) {
  const base = contextFor(lang, 'tools/speech-preview');
  const c = {...base, ...previews[lang]};
  const chrome = html => render(html, base).replace(/href="#(.*?)"/g, `href="${c.homePath}#$1"`);
  const context = {...c, pageName:c.breadcrumb.split('›').at(-1).trim(), breadcrumbHome:c.breadcrumb.split('›')[0].trim(),
    zhSelected:lang === 'zh' ? 'selected' : '', enSelected:lang === 'en' ? 'selected' : '',
    siteHeader:chrome(templates.header), siteFooter:chrome(templates.footer),
    faqHtml:c.faqs.map(([q,a]) => `<details><summary>${escape(q)}</summary><p>${escape(a)}</p></details>`).join('\n'),
    runtimeCopy:JSON.stringify(previews[lang]).replace(/</g, '\\u003c')};
  const directory = path.join(root, `public/${lang}/tools/speech-preview`);
  await mkdir(directory, {recursive:true});
  await writeFile(path.join(directory, 'index.html'), document(context, render(templates['speech-preview'], context), false, 'preview'));
  urls.push(c.canonical);
  lastmod.set(c.canonical,'2026-12-15');
}
function practiceTool(lang, base, copy) {
  const chrome = chromeFor(lang, base);
  return {
    ...base, ...copy, siteHeader:chrome.header, siteFooter:chrome.footer,
    socialImage:'/assets/oralo-social-v1.jpg?v=20261122-badges',
    stepsHtml:copy.steps.map(([title,body],i)=>`<li id="step-${i+1}"><strong>${escape(title)}</strong>${escape(body)}</li>`).join(''),
    faqHtml:copy.faqs.map(([q,a])=>`<details><summary>${escape(q)}</summary><p>${escape(a)}</p></details>`).join('\n')
  };
}
for (const lang of ['zh', 'en']) {
  const base = contextFor(lang, 'tools/phonetics');
  const copy = charts[lang];
  const context = {...practiceTool(lang, base, copy), ...phoneticsMarkup(lang, copy, escape)};
  const directory = path.join(root, 'public', lang, 'tools/phonetics');
  await mkdir(directory, {recursive:true});
  await writeFile(path.join(directory,'index.html'),document(context,render(templates.phonetics,context),false,'phonetics'));
  urls.push(context.canonical);
  lastmod.set(context.canonical,'2026-12-15');
}
for (const lang of ['zh', 'en']) {
  const base = contextFor(lang, 'tools/text-to-speech');
  const copy = readers[lang];
  const errors = ['loading','unsupported','empty','voiceInvalid','cluster','notAllowed','audioError',
    'networkError','startTimeout','endTimeout','engineTooLong','invalidArgument','interrupted','genericError'];
  const runtime = Object.fromEntries(errors.map(key => [key, previews[lang][key]]));
  for (const [key,value] of Object.entries(copy)) if (typeof value === 'string') runtime[key] = value;
  const context = {
    ...practiceTool(lang, base, copy),
    zhSelected:lang === 'zh' ? 'selected' : '', enSelected:lang === 'en' ? 'selected' : '',
    runtimeCopy:JSON.stringify(runtime).replace(/</g, '\\u003c'),
    ratesHtml:PREVIEW_RATES.map(rate => `<label><input type="radio" name="speed" value="${rate}"${rate===1?' checked':''}><span>${rate}×</span></label>`).join(''),
    waveHtml:Array.from({length:68}, (_,i) => {
      const h = Math.round(5 + 30*Math.abs(Math.sin(i*.24)*Math.cos(i*1.7)));
      return `<rect x="${i*5+1}" y="${(38-h)/2}" width="3" height="${h}" rx="1.5"/>`;
    }).join('')
  };
  const directory = path.join(root, 'public', lang, 'tools/text-to-speech');
  await mkdir(directory, {recursive:true});
  await writeFile(path.join(directory,'index.html'),document(context, render(templates['text-to-speech'],context),false,'tts'));
  urls.push(context.canonical);
  lastmod.set(context.canonical,'2026-12-15');
}
const prompterIcons = {
 play:'M8 5v14l11-7z',pause:'M8 5v14M16 5v14',reset:'M4 10a8 8 0 1 1 1 8M4 4v6h6',
 page:'M3 7h18v14H3zM3 3h18',close:'M6 6l12 12M18 6 6 18',fullscreen:'M8 3H3v5M16 3h5v5M3 16v5h5M21 16v5h-5',
 audio:'M4 14v-3a8 8 0 0 1 16 0v3M4 12H2v7h4v-7zM20 12h2v7h-4v-7z',stop:'M6 6h12v12H6z',
 annotation:'M3 20 8 7l5 13M5 15h6M16 8h5M18 8v12M5 3h6',colors:'M12 3a9 9 0 1 0 0 18h2a2 2 0 0 0 0-4h-1a2 2 0 0 1 0-4h4a4 4 0 0 0 4-4c0-4-5-6-9-6M7 9h.01M11 6h.01M16 7h.01M6 14h.01',
 settings:'M4 7h4M12 7h8M4 17h8M16 17h4M8 4v6M16 14v6',refresh:'M20 7a8 8 0 1 0 1 9M20 3v5h-5'
};
const prompterSymbols = '<svg class="prompter-symbols" xmlns="http://www.w3.org/2000/svg" aria-hidden="true"><defs>'+Object.entries(prompterIcons).map(([name,d])=>`<symbol id="prompter-icon-${name}" viewBox="0 0 24 24"><path d="${d}"/></symbol>`).join('')+'</defs></svg>';
function prompterChoices(name,choices,selected) {return choices.map(([value,label])=>`<label class="prompter-choice"><input type="radio" name="prompter-${name}" value="${escape(value)}"${value===selected?' checked':''}><span>${escape(label)}</span></label>`).join('');}
function prompterSettings(copy) {
  const icons = {
    speed: '<path d="M4 17a9 9 0 1 1 16 0M12 13l4-5"/><circle cx="12" cy="13" r="1"/>',
    type: '<path d="M3 19 8 5l5 14M5 14h6M16 11c5-2 6 2 5 8m0-5c-8-2-6 7 0 3"/>',
    width: '<path d="M4 5v14M20 5v14M7 12h10M9 9l-3 3 3 3M15 9l3 3-3 3"/>',
    align: '<path d="M4 5h16M4 10h10M4 15h16M4 20h10"/>',
    theme: '<circle cx="12" cy="12" r="8"/><path d="M12 4v16"/>',
    timer: '<circle cx="12" cy="14" r="7"/><path d="M9 3h6M12 3v4M12 10v4l3 2"/>',
    mirror: '<path d="M12 3v18M8 6H4v12h4zM16 6h4v12h-4z"/>'
  };
  return copy.groups.map(group => `<fieldset class="prompter-option-group"><legend>${escape(group.label)}${group.unit ? ` <output id="prompter-${group.name}-value">${escape(group.default)}</output> <span class="prompter-unit">${escape(group.unit)}</span>` : ''}</legend><div class="prompter-segment-row"><span class="prompter-setting-icon" aria-hidden="true"><svg viewBox="0 0 24 24" width="21" height="21" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round">${icons[group.icon]}</svg></span><div class="prompter-segments">${group.choices.map(([value,label]) => `<label class="prompter-choice"><input type="radio" name="prompter-${group.name}" data-setting="${group.name}" value="${escape(value)}"${value === group.default ? ' checked' : ''} aria-label="${escape(label)}${group.unit ? ` · ${escape(value)} ${escape(group.unit)}` : ''}"><span>${group.name === 'theme' ? `<i class="prompter-swatch swatch-${value}" aria-hidden="true"></i>` : ''}${escape(label)}</span></label>`).join('')}</div></div></fieldset>`).join('');
}
const englishPrompterCompare = `<div class="prompter-compare"><table><thead><tr><th scope="col">Need</th><th scope="col">Free online teleprompter (this page)</th><th scope="col">Oralo app (iPhone, iPad &amp; Mac)</th></tr></thead><tbody><tr><th scope="row">Start immediately in browser</th><td>Yes — no sign-up or download</td><td>Native app on iOS 18+, iPadOS 18+, macOS 15+</td></tr><tr><th scope="row">Scrolling &amp; pacing</th><td>Fixed speed (px/s), manual pause</td><td>Voice-following in Mandarin, English, Japanese &amp; Korean, plus manual / fixed-pace modes</td></tr><tr><th scope="row">Read over Camera or Zoom</th><td>Separate browser window only (cannot pin on top)</td><td>Floating prompt window (test with your camera or meeting app before recording)</td></tr><tr><th scope="row">Scripts &amp; sync</th><td>Kept only in this tab; cleared on reload</td><td>Saved locally on device; optional iCloud sync across Mac, iPhone &amp; iPad</td></tr><tr><th scope="row">Mirror mode &amp; pronunciation</th><td>Mirror text + pinyin / US English IPA hints</td><td>Mirror mode + pinyin / English pronunciation hints</td></tr><tr><th scope="row">Pricing model</th><td>Free in browser</td><td>No subscriptions or in-app purchases (pricing shown in your local App Store)</td></tr></tbody></table></div>`;
function prompterFaqHtml(lang, faqs) {
  return faqs.map(([q, a]) => {
    let answer = escape(a);
    if (lang === 'en') {
      answer = answer
        .replace('Oralo app for iPhone, iPad, and Mac', '<a href="/en/">Oralo app for iPhone, iPad, and Mac</a>')
        .replace('voice-following guide', '<a href="/en/voice-following/">voice-following guide</a>');
    }
    return `<details><summary>${escape(q)}</summary><p>${answer}</p></details>`;
  }).join('\n');
}
for (const lang of ['zh', 'en']) {
  const base = contextFor(lang, 'tools/teleprompter');
  const c = {...base, ...prompters[lang]};
  lastmod.set(c.canonical, lang === 'en' ? '2026-12-23' : '2026-12-15');
  const chrome = blogChrome(base);
  const context = {...c, settingsHtml: prompterSettings(c), iconsHtml:prompterSymbols,
    paletteHtml:c.palettes.map(([value,label])=>`<label class="prompter-palette palette-${value}"><input type="radio" name="prompter-palette" value="${value}"${value==='dark'?' checked':''}><span><b aria-hidden="true">Aa <i>▰</i></b>${escape(label)}</span></label>`).join(''),
    colorHtml:[['background',c.backgroundColor],['text',c.textColor],['highlight',c.highlightColor]].map(([name,label])=>`<label class="prompter-color-field"><span>${escape(label)}</span><input type="color" id="prompter-color-${name}" aria-label="${escape(label)}"><output id="prompter-hex-${name}"></output></label>`).join(''),
    speechLanguageHtml:prompterChoices('speech-language',c.speechLanguages,lang),
    speechRateHtml:prompterChoices('speech-rate',[['0.75','0.75×'],['1','1×'],['1.25','1.25×'],['1.5','1.5×']],'1'),
    featuresHtml:c.features.map(([title,body])=>`<article><h3>${escape(title)}</h3><p>${escape(body)}</p></article>`).join(''),
    stepsHtml:c.steps.map(([title,body],index)=>`<li id="step-${index+1}"><h3>${escape(title)}</h3><p>${escape(body)}</p></li>`).join(''), siteHeader: chrome(templates.header), siteFooter: chrome(templates.footer),
    nextCompare: lang === 'en' ? englishPrompterCompare : '',
    iphoneAppLink: lang === 'en' ? '<a class="section-link" href="/en/">Teleprompter app for iPhone &amp; iPad ↗</a>' : '',
    desktopDownload: lang === 'en' ? desktopDownload(lang, {macLead: 'On a Mac, open ', macLinkLabel: 'Oralo on the Mac App Store ↗'}) : desktopDownload(lang),
    faqHtml: prompterFaqHtml(lang, c.faqs),
    runtimeCopy: JSON.stringify(prompters[lang]).replace(/</g, '\\u003c')};
  const directory = path.join(root, `public/${lang}/tools/teleprompter`);
  await mkdir(directory, {recursive:true});
  await writeFile(path.join(directory, 'index.html'), document(context, render(templates.teleprompter, context), false, 'prompter', {robots:'index, follow, max-image-preview:large'}));
  urls.push(c.canonical);
}
// Localized pages are generated from the same complete product and tool layouts below.
await writeFile(path.join(root,'public/index.html'),'<!doctype html>\n<html lang="zh-Hans"><head><meta charset="UTF-8"><meta http-equiv="refresh" content="0;url=/zh/"><title>Oralo</title><link rel="canonical" href="https://oralo.fun/zh/"></head><body><a href="/zh/">Oralo</a></body></html>\n');
// These bilingual information pages are authored as static HTML. Replace only
// the managed data block, so repeated builds cannot duplicate schema or page copy.
for (const slug of ['privacy', 'support']) {
  const file = `public/${slug}/index.html`;
  const shared = ['zh', 'en'].map(lang => {
    const chrome = chromeFor(lang, {zhPath: `/${slug}/?lang=zh`, enPath: `/${slug}/?lang=en`});
    const hidden = lang === 'zh' ? ' hidden' : '';
    return {
      header: chrome.header.replace('<header class="header wrap">', `<header class="header wrap" data-content-language="${lang}"${hidden}>`),
      footer: chrome.footer.replace('<footer class="footer wrap">', `<footer class="footer wrap" data-content-language="${lang}"${hidden}>`)
    };
  });
  const headerMarkup = `<!-- shared-header -->${shared.map(item => item.header).join('')}<!-- /shared-header -->`;
  const footerMarkup = `<!-- shared-footer -->${shared.map(item => item.footer).join('')}<!-- /shared-footer -->`;
  const html = (await read(file))
    .replace(/<meta name="robots" content="noindex, follow">/g, '')
    .replace(/<link rel="stylesheet" href="\/analytics\.css"><script src="\/analytics\.js" defer><\/script>/g, '')
    .replace(/\n?<script id="site-structured-data" type="application\/ld\+json">[\s\S]*?<\/script>/g, '')
    .replace(/<!-- shared-header -->[\s\S]*?<!-- \/shared-header -->|<header class="header info-header[\s\S]*?<\/header>/, headerMarkup)
    .replace(/<!-- shared-footer -->[\s\S]*?<!-- \/shared-footer -->|<footer class="info-footer[\s\S]*?<\/footer>/, footerMarkup);
  const title = html.match(/<title>(.*?)<\/title>/)[1];
  const description = html.match(/<meta name="description" content="([^"]+)"/)[1];
  const alternateName = html.match(/data-zh-title="([^"]+)"/)[1];
  const schema = structuredData({canonical: `${origin}/${slug}/`, title, description,
    language: ['en', 'zh-Hans'], kind: slug, alternateName});
  await writeFile(path.join(root, file), html.replace('</head>', `<meta name="robots" content="noindex, follow">\n${structuredDataScript(schema)}${analyticsMarkup}</head>`));
  // Keep the legacy bilingual entry point for old app links. Clean locale URLs go in the index.
}
function parseFrontMatter(raw, name) {
  const match = raw.match(/^---\n([\s\S]*?)\n---\n([\s\S]*)$/);
  if (!match) throw new Error(`${name} is missing front matter`);
  const meta = {};
  for (const line of match[1].split('\n')) {
    if (!line.trim()) continue;
    const cut = line.indexOf(':');
    if (cut < 1) throw new Error(`${name} has an invalid front matter line`);
    const key = line.slice(0, cut).trim();
    let value = line.slice(cut + 1).trim();
    if (value === 'null') value = null;
    else if (value.startsWith('"') && value.endsWith('"')) value = value.slice(1, -1);
    meta[key] = value;
  }
  return {meta, markdown: match[2]};
}
function publishedArticle(meta) {
  return meta.status === 'published';
}
const blogArticles = [];
for (const name of (await readdir(path.join(root, 'src/content/blog'))).filter(name => name.endsWith('.md')).sort()) {
  const lang = name.endsWith('.zh.md') ? 'zh' : name.endsWith('.en.md') ? 'en' : '';
  if (!lang) throw new Error(`Unexpected blog filename: ${name}`);
  const article = parseFrontMatter(await read(`src/content/blog/${name}`), name);
  if (!/^[a-z0-9-]+$/.test(article.meta.slug || '')) throw new Error(`${name} has an unsafe slug`);
  const canonical = `${origin}/${lang}/blog/${article.meta.slug}/`;
  if (article.meta.canonical !== canonical) throw new Error(`${name} canonical must be ${canonical}`);
  if (publishedArticle(article.meta)) {
    // An authorized listing may still be waiting for its Asia/Shanghai first-publication time.
    // Leave datePublished unset; never substitute draftedAt. The publisher row is added only with that time.
    if (article.meta.datePublished && article.meta.datePublished === article.meta.draftedAt) throw new Error(`${name} needs a publication time distinct from draftedAt`);
    if (article.meta.author) throw new Error(`${name} must not override the site publisher`);
  }
  blogArticles.push({lang, file: name, ...article});
}
function blogChrome(base) {
  return html => render(html, base).replace(/href="#(.*?)"/g, `href="${base.homePath}#$1"`);
}
function imageDimensions(buffer) {
  if (buffer.toString('ascii', 0, 4) === 'RIFF' && buffer.toString('ascii', 8, 12) === 'WEBP') {
    const kind = buffer.toString('ascii', 12, 16);
    if (kind === 'VP8X') return {width: buffer.readUIntLE(24, 3) + 1, height: buffer.readUIntLE(27, 3) + 1};
    if (kind === 'VP8 ') return {width: buffer.readUInt16LE(26) & 0x3fff, height: buffer.readUInt16LE(28) & 0x3fff};
    if (kind === 'VP8L') {
      const bits = buffer.readUInt32LE(21);
      return {width: (bits & 0x3fff) + 1, height: ((bits >>> 14) & 0x3fff) + 1};
    }
  }
  if (buffer[0] === 0xFF && buffer[1] === 0xD8) {
    let offset = 2;
    while (offset < buffer.length - 8) {
      if (buffer[offset] !== 0xFF) { offset += 1; continue; }
      const marker = buffer[offset + 1];
      if (marker === 0xC0 || marker === 0xC1 || marker === 0xC2) {
        return {width: buffer.readUInt16BE(offset + 7), height: buffer.readUInt16BE(offset + 5)};
      }
      if (marker === 0xD8 || marker === 0xD9 || marker === 0x01) { offset += 2; continue; }
      offset += 2 + buffer.readUInt16BE(offset + 2);
    }
  }
  const png = Buffer.from([0x89, 0x50, 0x4E, 0x47, 0x0D, 0x0A, 0x1A, 0x0A]);
  if (buffer.subarray(0, 8).equals(png)) return {width: buffer.readUInt32BE(16), height: buffer.readUInt32BE(20)};
  throw new Error('Could not read image dimensions');
}
const languagesBySlug = new Map();
for (const article of blogArticles) {
  const languages = languagesBySlug.get(article.meta.slug) || new Set();
  languages.add(article.lang);
  languagesBySlug.set(article.meta.slug, languages);
}
function byPublication(a, b) {
  return String(a.meta.datePublished || '9999').localeCompare(String(b.meta.datePublished || '9999')) || a.file.localeCompare(b.file);
}
function publishedTime(iso, lang) {
  return `<time datetime="${escape(iso)}">${escape(publicationLabel(iso, lang))}</time>`;
}
for (const lang of ['zh', 'en']) {
  const indexCopy = blogIndexCopy[lang];
  const items = blogArticles.filter(article => article.lang === lang);
  const published = items.filter(article => publishedArticle(article.meta));
  const visible = (published.length ? published : items).slice().sort(byPublication);
  const indexable = published.length > 0 && visible.every(article => publishedArticle(article.meta));
  const base = contextFor(lang, 'blog');
  const chrome = blogChrome(base);
  const cards = visible.map(article => {
    const draft = !publishedArticle(article.meta);
    const href = `/${lang}/blog/${article.meta.slug}/`;
    const date = !draft && article.meta.datePublished ? `<p class="blog-dates">${escape(indexCopy.publishedLabel)} ${publishedTime(article.meta.datePublished, lang)}</p>` : '';
    return `<article class="blog-card"><h2><a href="${href}">${escape(article.meta.title)}</a></h2><p>${escape(article.meta.excerpt)}</p>${date}<a class="section-link" href="${href}">${escape(indexCopy.read)}</a>${draft ? `<p class="blog-draft-banner" role="note">${escape(indexCopy.draftBanner)}</p>` : ''}</article>`;
  }).join('');
  const indexBody = `<a class="skip" href="#main">${escape(base.skip)}</a>
${chrome(templates.header)}
<main id="main" class="wrap guide-page blog-page" data-editorial-index="${indexable ? 'public' : 'draft'}">
  ${indexable ? '' : `<p class="blog-draft-banner" role="note">${escape(indexCopy.draftBanner)}</p>`}
  <nav class="guide-breadcrumb" aria-label="${escape(base.breadcrumbLabel)}"><a href="${base.homePath}">${escape(base.breadcrumbHome)}</a><span aria-hidden="true">›</span><span aria-current="page">${escape(indexCopy.heading)}</span></nav>
  <header class="guide-heading"><h1>${escape(indexCopy.heading)}</h1><p class="guide-intro">${escape(indexCopy.intro)}</p></header>
  <div class="blog-list">${cards}</div>
</main>
${chrome(templates.footer)}`;
  const indexContext = {...base, pageTitle: indexCopy.pageTitle, pageDescription: indexCopy.description};
  const indexDirectory = path.join(root, `public/${lang}/blog`);
  await mkdir(indexDirectory, {recursive: true});
  await writeFile(path.join(indexDirectory, 'index.html'), document(indexContext, indexBody, false, 'blog', {
    kind: 'guide',
    robots: indexable ? undefined : 'noindex, nofollow',
    breadcrumb: [
      {name: base.breadcrumbHome, url: `${origin}${base.homePath}`},
      {name: indexCopy.heading, url: base.canonical}
    ]
  }));
  for (const article of items) {
    const draft = !publishedArticle(article.meta);
    const articleBase = contextFor(lang, `blog/${article.meta.slug}`);
    const available = languagesBySlug.get(article.meta.slug);
    if (available.size < 2) {
      if (!(available.size === 1 && available.has('zh') && lang === 'zh')) {
        throw new Error(`${article.file} has no translated page, and an invented translation must not be generated`);
      }
      articleBase.enPath = '/en/blog/';
      articleBase.enLinkAttrs = ' data-language-fallback="blog-index" title="这篇只有中文" aria-label="这篇只有中文，前往英文指南列表"';
      articleBase.alternateLocale = '';
      articleBase.monolingual = 'zh';
    }
    const rendered = renderMarkdown(article.markdown, {
      resolveImage: filename => {
        const shared = /^app-[a-z-]+-(?:en|zh)-\d+\.webp$/.test(filename);
        const source = shared ? `/assets/${filename}` : `/${article.meta.slug === "dingtalk-window-casting-teleprompter" ? "zh" : lang}/blog/${article.meta.slug}/${filename}`;
        const imageFile = path.join(root, 'public', source);
        let buffer;
        try { buffer = readFileSync(imageFile); }
        catch { throw new Error(`${article.file} references missing image ${filename}`); }
        // Each prompter guide has one small app capture below the fold. Fetch it
        // with the article, even in readers that never trigger lazy loading.
        return {src: source, ...imageDimensions(buffer), eager: shared};
      }
    });
    const articleChrome = blogChrome(articleBase);
    const toc = rendered.toc.length ? `<div class="blog-toc"><button type="button" aria-expanded="false" aria-controls="blog-toc-panel">${escape(indexCopy.contentsLabel)}</button><nav id="blog-toc-panel" class="guide-contents" aria-label="${escape(indexCopy.contentsLabel)}"><ul>${rendered.toc.map(item => `<li><a href="#${item.id}">${item.text}</a></li>`).join('')}</ul></nav></div>` : '';
    const dated = !draft && Boolean(article.meta.datePublished);
    const byline = dated ? publisherMarkup(lang) : '';
    const dates = dated ? `<p class="blog-dates">${escape(indexCopy.publishedLabel)} ${publishedTime(article.meta.datePublished, lang)}${article.meta.dateModified ? ` · ${escape(indexCopy.updatedLabel)} ${publishedTime(article.meta.dateModified, lang)}` : ''}</p>` : '';
    const articleBody = `<a class="skip" href="#main">${escape(articleBase.skip)}</a>
${articleChrome(templates.header)}
<main id="main" class="wrap guide-page blog-page" data-content-status="${escape(article.meta.status)}" data-review-status="${escape(article.meta.reviewStatus || '')}" data-drafted-at="${escape(article.meta.draftedAt || '')}">
  ${draft ? `<p class="blog-draft-banner" role="note">${escape(indexCopy.draftBanner)}</p>` : ''}
  <nav class="guide-breadcrumb" aria-label="${escape(articleBase.breadcrumbLabel)}"><a href="${articleBase.homePath}">${escape(articleBase.breadcrumbHome)}</a><span aria-hidden="true">›</span><a href="${articleBase.blogPath}">${escape(indexCopy.heading)}</a><span aria-hidden="true">›</span><span aria-current="page">${escape(article.meta.title)}</span></nav>
  ${toc}
  <article class="blog-article">
    <header class="guide-heading"><h1>${escape(article.meta.title)}</h1><p class="guide-intro">${escape(article.meta.excerpt)}</p>${byline}${dates}</header>
    ${rendered.html}
  </article>
</main>
${toc ? '<script type="module" src="/blog-toc.js"></script>' : ''}
${articleChrome(templates.footer)}`;
    const directory = path.join(root, `public/${lang}/blog/${article.meta.slug}`);
    await mkdir(directory, {recursive: true});
    await writeFile(path.join(directory, 'index.html'), document({
      ...articleBase, pageTitle: article.meta.seoTitle, pageDescription: article.meta.description
    }, articleBody, false, 'blog', {
      kind: 'guide',
      robots: draft ? 'noindex, nofollow' : undefined,
      ogTitle: article.meta.seoTitle,
      breadcrumb: [
        {name: articleBase.breadcrumbHome, url: `${origin}${articleBase.homePath}`},
        {name: indexCopy.heading, url: `${origin}${articleBase.blogPath}`},
        {name: article.meta.title, url: articleBase.canonical}
      ],
      article: draft ? undefined : {
        headline: article.meta.title,
        datePublished: article.meta.datePublished || undefined,
        dateModified: article.meta.dateModified,
        author: dated ? {
          '@type': 'Person',
          name: blogPublisher.name,
          url: blogPublisher.x,
          image: `${origin}${blogPublisher.avatar}`,
          sameAs: [blogPublisher.x, blogPublisher.github]
        } : undefined
      }
    }));
    if (!draft) {
      urls.push(articleBase.canonical);
      if (article.meta.datePublished) lastmod.set(articleBase.canonical, article.meta.dateModified || article.meta.datePublished);
    }
  }
  if (indexable) {
    urls.push(base.canonical);
    const publishedAt = published.map(item => item.meta.datePublished).filter(Boolean).sort().at(-1);
    if (publishedAt) lastmod.set(base.canonical, publishedAt);
  }
}
function microphoneVisual(copy) {
  return `<p class="device-prompt">${escape(copy.say)}</p><div class="device-meter" id="device-meter" hidden><p class="device-meter-name" id="device-meter-name">${escape(copy.meter_label)}</p><div class="device-meter-track" aria-hidden="true"><span id="device-meter-bar"></span></div></div><p class="tool-help">${escape(copy.meter_note)}</p><p class="tool-help">${escape(copy.no_playback)}</p>`;
}
function cameraVisual(copy) {
  return `<div class="device-preview-frame"><video id="device-video" hidden muted playsinline aria-label="${escape(copy.preview_label)}"></video><p id="device-preview-empty">${escape(copy.preview_empty)}</p></div><button type="button" class="button" id="device-play" hidden>${escape(copy.tap_preview)}</button><label class="device-mirror"><input id="device-mirror" type="checkbox"> ${escape(copy.mirror)}</label><p class="tool-help">${escape(copy.mirror_note)}</p><p id="device-resolution" class="tool-help" hidden></p><p class="tool-help">${escape(copy.resolution_note)}</p><p class="tool-help">${escape(copy.framing_tip)}</p>`;
}
for (const kind of ['microphone', 'camera']) {
  for (const lang of ['zh', 'en']) {
    const copy = deviceCopy(lang, kind);
    const slug = kind === 'microphone' ? 'tools/microphone-test' : 'tools/camera-test';
    const base = contextFor(lang, slug);
    const chrome = html => render(html, base).replace(/href="#(.*?)"/g, `href="${base.homePath}#$1"`);
    const runtime = Object.fromEntries(Object.entries(copy).filter(([, value]) => typeof value === 'string'));
    const context = {
      ...base, ...copy, pageTitle: copy.pageTitle, pageDescription: copy.pageDescription, pageName: copy.heading,
      deviceKind: kind, deviceVisual: kind === 'microphone' ? microphoneVisual(copy) : cameraVisual(copy),
      otherPath: `/${lang}/tools/${copy.otherSlug}/`,
      faqHtml: copy.faqs.map(([question, answer]) => `<details><summary>${escape(question)}</summary><p>${escape(answer)}</p></details>`).join('\n'),
      runtimeCopy: JSON.stringify(runtime).replace(/</g, '\\u003c'),
      siteHeader: chrome(templates.header), siteFooter: chrome(templates.footer)
    };
    const directory = path.join(root, `public/${lang}/${slug}`);
    await mkdir(directory, {recursive: true});
    await writeFile(path.join(directory, 'index.html'), document(context, render(templates['device-tool'], context), false, 'device', {
      kind: 'tool', ogTitle: copy.ogTitle,
      breadcrumb: [
        {name: base.breadcrumbHome, url: `${origin}${base.homePath}`},
        {name: copy.toolsLabel, url: `${origin}${base.homePath}#tools`},
        {name: copy.heading, url: base.canonical}
      ]
    }));
    urls.push(base.canonical);
    lastmod.set(base.canonical, '2026-11-23');
  }
}
await localizeSite({root, urls, lastmod, locales, samples, product});
await writeFile(path.join(root,'public/sitemap.xml'),`<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls.map(url=>`  <url><loc>${url}</loc>${lastmod.has(url) ? `<lastmod>${lastmod.get(url)}</lastmod>` : ''}</url>`).join('\n')}\n</urlset>\n`);
// Track discovery of App Store landing pages separately from the full site.
// Selecting from the canonical list keeps drafts and redirects out of both maps.
const appRoutes = new Set([
  '', 'teleprompter-for-mac/', 'voice-following/', 'floating-prompt/',
  'tools/teleprompter/', 'blog/teleprompter-for-zoom/', 'blog/teleprompter-for-youtube/'
]);
const appUrls = urls.filter(url => {
  const [,lang,...parts] = new URL(url).pathname.split('/');
  return Object.hasOwn(homeLocales,lang) && appRoutes.has(parts.join('/'));
});
await writeFile(path.join(root, 'public/sitemap-app.txt'), appUrls.join('\n') + '\n');
console.log(`Built localized pages and sitemaps with ${urls.length} URLs, including ${appUrls.length} app landing pages.`);
