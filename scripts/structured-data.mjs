// JSON-LD is built into the initial HTML; no browser request or runtime is needed.
export const origin = 'https://oralo.fun';
// Only the product homepages have all five editions. Other routes define their own alternates.
export const homeLocales = {
  zh: {tag:'zh-Hans', og:'zh_CN', label:'简体中文'},
  'zh-hant': {tag:'zh-Hant', og:'zh_TW', label:'繁體中文'},
  en: {tag:'en', og:'en_US', label:'English'},
  ja: {tag:'ja', og:'ja_JP', label:'日本語'},
  ko: {tag:'ko', og:'ko_KR', label:'한국어'}
};
export const websiteId = `${origin}/#website`;
export const applicationId = `${origin}/#app`;
export const developerId = `${origin}/#developer`;

export function structuredData({canonical, title, description, language, kind, product, copy, breadcrumb, alternateName, article, faqs}) {
  const page = {
    '@type': kind === 'support' ? 'ContactPage' : 'WebPage',
    '@id': `${canonical}#webpage`, url: canonical,
    name: title, description, inLanguage: language,
    isPartOf: {'@id': websiteId}
  };
  if (alternateName) page.alternateName = alternateName;
  const graph = [
    {'@type': 'WebSite', '@id': websiteId, url: `${origin}/`, name: 'Oralo', inLanguage: Object.values(homeLocales).map(locale => locale.tag)},
    page
  ];
  if (kind !== 'tool') page.about = {'@id': applicationId};
  if (kind === 'home' || kind === 'mac') {
    page.mainEntity = {'@id': applicationId};
    graph.push({
      '@type': 'SoftwareApplication', '@id': applicationId,
      name: product.name, url: `${origin}/`,
      identifier: product.appStoreId,
      softwareVersion: product.softwareVersion,
      inLanguage: product.interfaceLanguages,
      description: copy.productSummary,
      applicationCategory: product.applicationCategory,
      operatingSystem: product.operatingSystem,
      availableOnDevice: product.devices,
      softwareRequirements: copy.productRequirements,
      installUrl: kind === 'mac' ? product.macStoreUrl : product.appStoreUrl,
      sameAs: [product.appStoreUrl, product.sourceUrl],
      image: `${origin}/assets/oralo-icon-288.webp`,
      author: {'@id': developerId}
    }, {'@type': 'Person', '@id': developerId, name: product.developer.name, url: product.developer.url});
  }
  if (kind === 'tool' && copy.schemaFeatures) {
    const toolId = `${canonical}#tool`, faqId = `${canonical}#faq`, howToId = `${canonical}#how-to`;
    page.mainEntity = {'@id': toolId};
    page.hasPart = [{'@id': faqId}, {'@id': howToId}];
    graph.push({
      '@type': 'WebApplication', '@id': toolId,
      name: `Oralo · ${copy.pageName}`, url: canonical, description,
      inLanguage: language, applicationCategory: 'UtilitiesApplication',
      operatingSystem: 'Web browser', browserRequirements: 'JavaScript enabled',
      isAccessibleForFree: true, offers: {'@type':'Offer', price:'0', priceCurrency:'USD'},
      featureList: copy.schemaFeatures, image:`${origin}${copy.socialImage}`, mainEntityOfPage: {'@id': page['@id']},
      provider: {'@type':'Organization', name:'Oralo', url:origin}
    }, {
      '@type':'FAQPage', '@id':faqId, inLanguage:language, isPartOf:{'@id':page['@id']},
      mainEntity:copy.faqs.map(([question,answer])=>({'@type':'Question',name:question,acceptedAnswer:{'@type':'Answer',text:answer}}))
    }, {
      '@type':'HowTo', '@id':howToId, name:copy.stepsTitle, inLanguage:language,
      isPartOf:{'@id':page['@id']},
      step:copy.steps.map(([name,text],index)=>({'@type':'HowToStep',position:index+1,name,text,url:`${canonical}#step-${index+1}`}))
    });
  }
  if (article) {
    const posting = {
      '@type': 'BlogPosting', '@id': `${canonical}#article`,
      headline: article.headline, description, inLanguage: language,
      ...(article.datePublished ? {datePublished: article.datePublished} : {}),
      url: canonical, mainEntityOfPage: {'@id': `${canonical}#webpage`},
      isPartOf: {'@id': websiteId},
      publisher: {'@type': 'Organization', name: 'Oralo', url: origin}
    };
    if (article.dateModified) posting.dateModified = article.dateModified;
    if (article.author) posting.author = article.author;
    page.mainEntity = {'@id': posting['@id']};
    graph.push(posting);
  }
  if (breadcrumb) {
    const id = `${canonical}#breadcrumb`;
    page.breadcrumb = {'@id': id};
    graph.push({
      '@type': 'BreadcrumbList', '@id': id,
      itemListElement: breadcrumb.map(({name, url}, index) => ({'@type': 'ListItem', position: index + 1, name, item: url}))
    });
  }
  if (faqs?.length) {
    const faqId = `${canonical}#faq`;
    page.hasPart = [...(page.hasPart || []), {'@id': faqId}];
    graph.push({
      '@type': 'FAQPage', '@id': faqId, inLanguage: language, isPartOf: {'@id': page['@id']},
      mainEntity: faqs.map(([question, answer]) => ({'@type': 'Question', name: question, acceptedAnswer: {'@type': 'Answer', text: answer}}))
    });
  }
  return {'@context': 'https://schema.org', '@graph': graph};
}

export function structuredDataScript(data) {
  // A future translated string must not be able to terminate this data block.
  const json = JSON.stringify(data).replace(/</g, '\\u003c').replace(/>/g, '\\u003e').replace(/&/g, '\\u0026').replace(/\u2028/g, '\\u2028').replace(/\u2029/g, '\\u2029');
  return `<script id="site-structured-data" type="application/ld+json">${json}</script>`;
}
