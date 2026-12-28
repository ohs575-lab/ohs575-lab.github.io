/* 허브 공유 배너 (?r=유형ID) */
(function () {
  'use strict';
  function esc(s) {
    return String(s)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }
  function init() {
    var params;
    try {
      params = new URLSearchParams(location.search);
    } catch (e) {
      return;
    }
    var r = params.get('r');
    if (!r || !window.TYPE_INDEX) return;
    var info = window.TYPE_INDEX[r];
    if (!info) return;
    var banner = document.getElementById('shareBanner');
    var textEl = document.getElementById('bannerText');
    var cta = document.getElementById('bannerCta');
    if (!banner || !textEl || !cta) return;
    textEl.innerHTML = '친구는 <strong>' + esc(info.name) + '</strong> 유형!';
    cta.href = info.href + '?r=' + encodeURIComponent(r);
    cta.textContent = '나도 해보기';
    banner.classList.add('is-visible');
  }
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
