// Older app releases link to the bilingual URLs. Use the browser's locale to
// recover the original language when the old app can only send "zh" or "en".
(() => {
  const url = new URL(location.href);
  const page = url.pathname.match(/^\/(support|privacy)(?:\/index\.html|\/)?$/)?.[1];
  if (!page) return;
  function edition(tag) {
    const normalized = tag?.toLowerCase();
    if (/^zh-(hant|tw|hk|mo)(-|$)/.test(normalized)) return 'zh-hant';
    const lang = normalized?.split('-')[0];
    return ['zh','ja','ko','en'].includes(lang) ? lang : null;
  }
  let saved;
  try { saved = localStorage.getItem('oralo-language'); } catch {}
  const preferred = edition(saved) || edition(navigator.language) || 'en';
  const requested = edition(url.searchParams.get('lang'));
  const fallback = {'zh-hant':'zh',ja:'en',ko:'en'};
  const lang = !requested || fallback[preferred] === requested ? preferred : requested;
  url.pathname = '/' + lang + '/' + page + '/';
  url.searchParams.delete('lang');
  url.hash = url.hash.replace(/^#(?:zh|en)-/, lang.startsWith('zh') ? '#zh-' : '#en-');
  location.replace(url.href);
})();
