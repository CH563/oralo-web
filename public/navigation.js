(() => {
  const picker = document.querySelector('.home-picker');
  const language = picker?.querySelector('[aria-current="page"]')?.dataset.languageLink
    || (document.documentElement.lang.startsWith('zh') ? 'zh' : 'en');
  if (picker) {
    document.addEventListener('click', event => { if (!picker.contains(event.target)) picker.open = false; });
    picker.addEventListener('keydown', event => {
      if (event.key === 'Escape' && picker.open) {
        picker.open = false;
        picker.querySelector('summary').focus();
      }
    });
  }
  try { localStorage.setItem('oralo-language', language); } catch {}
  const url = new URL(location.href);
  if (url.searchParams.has('lang')) {
    url.searchParams.delete('lang');
    history.replaceState(null, '', url);
  }
  const links = document.querySelectorAll('[data-language-link]');
  const shared = ['#inside','#floating','#mirror','#macos','#languages','#faq','#download'];
  function syncAnchors() {
    // Only carry stable, shared section ids between languages. Article headings are localized.
    const hash = location.pathname.split('/').filter(Boolean).length === 1 && shared.includes(location.hash) ? location.hash : '';
    for (const link of links) link.hash = hash;
  }
  syncAnchors();
  window.addEventListener('hashchange', syncAnchors);
})();
