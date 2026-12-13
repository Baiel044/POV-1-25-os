/* Тил: кыргызча (ky) / русский (ru). Тил localStorage'те сакталат, которгондо бет кайра жүктөлөт.
   M('кыргызча', 'по-русски') – учурдагы тилдеги текстти кайтарат. */
(function (G) {
  let l = 'ky';
  try { l = JSON.parse(localStorage.getItem('pov_lang')) || 'ky'; } catch (e) {}
  if (/[?&]lang=ru\b/.test(location.search)) l = 'ru';
  if (/[?&]lang=ky\b/.test(location.search)) l = 'ky';
  const L = l === 'ru' ? 'ru' : 'ky';
  G.I18N = {
    L,
    M: (ky, ru) => (L === 'ru' && ru != null ? ru : ky),
    set(x) {
      try { localStorage.setItem('pov_lang', JSON.stringify(x)); } catch (e) {}
      const q = location.search.replace(/([?&])lang=(ru|ky)\b&?/, '$1').replace(/[?&]$/, '');
      if (q !== location.search) location.href = location.pathname + q + location.hash; else location.reload();
    }
  };
  G.M = G.I18N.M;
  document.documentElement.lang = L === 'ru' ? 'ru' : 'ky';
})(window);
