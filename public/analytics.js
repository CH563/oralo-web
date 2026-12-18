// GA4 is limited to published production pages and an explicit analytics choice.
(() => {
  if (location.hostname !== 'oralo.fun' || location.protocol !== 'https:' || document.querySelector('meta[name="robots"]')?.content.includes('noindex')) return;
  const id = 'G-MGJEFEW7F5';
  const key = 'oralo-analytics-consent-v1';
  const lifetime = 180 * 24 * 60 * 60 * 1000;
  const disabled = `ga-disable-${id}`;
  const tag = document.documentElement.lang;
  const lang = ['ja','ko','zh-Hant'].includes(tag) ? tag : tag.startsWith('zh') ? 'zh' : 'en';
  const copy = lang === 'ja' ? {
    title:'Oralo サイトの改善にご協力ください', text:'訪問数とダウンロードリンクのクリック数を測るため、Google Analytics の Cookie を許可しますか？原稿、発音メモ、音声、動画は収集しません。',
    allow:'許可する', deny:'許可しない', settings:'アクセス解析の設定', privacy:'プライバシー（英語）'
  } : lang === 'ko' ? {
    title:'Oralo 웹사이트 개선에 참여해 주세요', text:'방문 횟수와 다운로드 링크 클릭 수를 측정하기 위해 Google Analytics 쿠키를 허용하시겠어요? 대본, 발음 메모, 음성 및 영상은 수집하지 않습니다.',
    allow:'허용', deny:'거부', settings:'분석 설정', privacy:'개인정보 처리방침(영어)'
  } : lang === 'zh-Hant' ? {
    title:'協助改善 Oralo 官網', text:'允許 Google Analytics 使用 Cookie 統計瀏覽次數和下載連結點擊次數嗎？不會收集講稿、注音、音訊或影片。',
    allow:'允許統計', deny:'不允許', settings:'統計設定', privacy:'隱私權（簡中）'
  } : lang === 'zh' ? {
    title: '帮助改进 Oralo 官网', text: '允许 Google Analytics 使用 Cookie 统计页面访问和下载入口点击？不会收集讲稿、注音、音频或视频。',
    allow: '允许统计', deny: '不允许', settings: '统计设置', privacy: '隐私说明'
  } : {
    title: 'Help improve Oralo', text: 'Allow Google Analytics cookies to measure page visits and download clicks? Scripts, pronunciation notes, audio and video are never included.',
    allow: 'Allow analytics', deny: 'No thanks', settings: 'Analytics settings', privacy: 'Privacy'
  };
  let choice = null, loaded = false, viewed = false;
  const page = {
    page_location: document.querySelector('link[rel="canonical"]').href,
    page_title: document.title,
    page_referrer: '',
    language: lang
  };
  // Only the referring origin is needed for acquisition; never send its query or path.
  try { const ref = new URL(document.referrer); if (/^https?:$/.test(ref.protocol)) page.page_referrer = ref.origin + '/'; } catch {}
  window[disabled] = true;
  function readChoice() {
    try {
      const saved = JSON.parse(localStorage.getItem(key));
      if (saved && ['granted', 'denied'].includes(saved.value) && saved.time <= Date.now() && Date.now() - saved.time < lifetime) return saved.value;
    } catch {}
    return null;
  }
  function gtag() { window.dataLayer.push(arguments); }
  function clearCookies() {
    for (const cookie of document.cookie.split(';')) {
      const name = cookie.split('=')[0].trim();
      if (name !== '_ga' && !name.startsWith('_ga_')) continue;
      for (const domain of ['', '; domain=oralo.fun', '; domain=.oralo.fun']) {
        document.cookie = `${name}=; Max-Age=0; path=/; SameSite=Lax; Secure${domain}`;
      }
    }
  }
  function enable() {
    window[disabled] = false;
    if (!loaded) {
      loaded = true;
      window.dataLayer = window.dataLayer || [];
      window.gtag = gtag;
      gtag('consent', 'default', {analytics_storage:'denied', ad_storage:'denied', ad_user_data:'denied', ad_personalization:'denied'});
      gtag('consent', 'update', {analytics_storage:'granted'});
      // Set privacy defaults before initialization, including the automatic page-view switch.
      gtag('set', {...page, send_page_view:false, allow_google_signals:false, allow_ad_personalization_signals:false, cookie_expires:lifetime / 1000});
      gtag('js', new Date());
      gtag('config', id, {...page, send_page_view:false, allow_google_signals:false, allow_ad_personalization_signals:false, cookie_expires:lifetime / 1000});
      const script = document.createElement('script');
      script.async = true;
      script.src = `https://www.googletagmanager.com/gtag/js?id=${id}`;
      document.head.append(script);
    } else {
      gtag('consent', 'update', {analytics_storage:'granted'});
    }
    if (!viewed) { viewed = true; gtag('event', 'page_view', {...page, send_to:id}); }
  }
  function apply(value) {
    choice = value;
    if (value === 'granted') enable();
    else {
      // Disable collection before updating consent so withdrawing cannot send a ping.
      window[disabled] = true;
      if (loaded) gtag('consent', 'update', {analytics_storage:'denied'});
      clearCookies();
    }
    banner.hidden = value !== null;
  }
  function element(tag, text, className) {
    const el = document.createElement(tag);
    if (text) el.textContent = text;
    if (className) el.className = className;
    return el;
  }
  const banner = element('section', '', 'analytics-choice');
  banner.setAttribute('aria-label', copy.settings);
  banner.hidden = true;
  const title = element('strong', copy.title);
  const explanation = element('p', copy.text);
  const privacy = element('a', copy.privacy);
  privacy.href = `/privacy/?lang=${lang.startsWith('zh') ? 'zh' : 'en'}`;
  const actions = element('div', '', 'analytics-actions');
  let trigger;
  for (const [value, label] of [['denied', copy.deny], ['granted', copy.allow]]) {
    const button = element('button', label);
    button.type = 'button';
    button.dataset.analyticsChoice = value;
    button.addEventListener('click', () => {
      try { localStorage.setItem(key, JSON.stringify({value, time:Date.now()})); } catch {}
      apply(value);
      trigger?.focus();
    });
    actions.append(button);
  }
  banner.append(title, explanation, privacy, actions);
  document.body.append(banner);
  for (const footer of document.querySelectorAll('.footer > div')) {
    const button = element('button', copy.settings, 'analytics-settings');
    button.type = 'button';
    button.addEventListener('click', () => { trigger = button; banner.hidden = false; actions.querySelector('button').focus(); });
    footer.append(button);
  }
  window.addEventListener('storage', event => { if (event.key === key || event.key === null) apply(readChoice()); });
  // Only fixed labels leave the page. Never copy link text, arbitrary paths or query values.
  const placements = [
    ['.header', 'header'], ['.announcement', 'announcement'], ['.hero, .mac-hero', 'hero'],
    ['.mac-section', 'mac_section'], ['.prompter-next, .tool-cta', 'tool'],
    ['.desktop-download', 'transfer'], ['.guide-heading', 'guide_intro'],
    ['.guide-cta, .mac-get, .final-section', 'closing'], ['article', 'article']
  ];
  document.addEventListener('oralo:store-link-copied', () => {
    if (choice === 'granted') gtag('event', 'app_store_link_copy', {...page, send_to:id, cta_location:'transfer', store_platform:'universal'});
  });
  // Only known destinations are measured. Never read form values, link text or arbitrary URLs.
  document.addEventListener('click', event => {
    if (choice !== 'granted') return;
    const link = event.target.closest?.('a[href]');
    if (!link) return;
    let url;
    try { url = new URL(link.href); } catch { return; }
    let name;
    const details = {};
    if (url.origin === 'https://apps.apple.com' && /\/id6835449605$/.test(url.pathname)) {
      name = 'app_store_click';
      details.store_platform = url.searchParams.get('platform') === 'mac' ? 'mac' : 'universal';
      details.cta_location = placements.find(([selector]) => link.closest?.(selector))?.[1] || 'other';
    }
    if (url.origin === 'https://github.com' && ['/CH563/oralo', '/CH563/oralo-web'].includes(url.pathname)) name = 'github_click';
    if (url.origin === location.origin && /^\/(?:en|zh)\/tools\/teleprompter\/$/.test(url.pathname)) name = 'online_teleprompter_open';
    if (name) gtag('event', name, {...page, ...details, send_to:id, transport_type:'beacon'});
  });
  apply(readChoice());
})();
