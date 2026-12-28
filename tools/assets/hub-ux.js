/* Free Web Tools — hub UX helpers: quick search filter + "Recently used tools" (localStorage only, no network). */
(function () {
  'use strict';

  var root = document.documentElement;

  function getLang() {
    return root.getAttribute('data-lang') === 'en' ? 'en' : 'ko';
  }

  function escapeHtml(s) {
    return String(s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }

  /* slug: [Korean name, English name] — every tool page on /tools/ */
  var TOOLS = {
    'image-compressor': ['이미지 압축', 'Image Compressor'],
    'image-converter': ['이미지 포맷 변환', 'Image Converter'],
    'images-to-pdf': ['이미지 → PDF', 'Images to PDF'],
    'merge-pdf': ['PDF 합치기', 'Merge PDF'],
    'split-pdf': ['PDF 분할', 'Split PDF'],
    'rotate-pdf': ['PDF 회전', 'Rotate PDF'],
    'id-photo-resizer': ['여권·증명사진 리사이즈', 'ID Photo Resizer'],
    'salary-calculator': ['연봉·월급 실수령액 계산기', 'Take-Home Pay Calculator'],
    'severance-calculator': ['퇴직금 계산기', 'Severance Pay Calculator'],
    'character-counter': ['글자수·바이트 세기', 'Character Counter'],
    'qr-generator': ['QR 코드 생성기', 'QR Code Generator'],
    'date-calculator': ['날짜·D-day 계산기', 'Date & D-day Calculator'],
    'yearend-tax-calculator': ['연말정산 절세·환급 미리계산기', 'Year-End Tax Calculator'],
    'loan-calculator': ['대출이자 계산기', 'Loan Interest Calculator'],
    'savings-calculator': ['예금·적금 이자 계산기', 'Savings Interest Calculator'],
    'wage-calculator': ['시급·월급·연봉 & 주휴수당 계산기', 'Wage & Holiday Pay Calculator'],
    'rent-vs-jeonse-calculator': ['전세 vs 월세 비교 계산기', 'Rent vs Jeonse Calculator'],
    'compound-calculator': ['복리·적립식 투자 계산기', 'Compound & ETF Calculator'],
    'margin-calculator': ['판매·리셀 마진 계산기', 'Resale Margin Calculator'],
    'car-tax-calculator': ['자동차세 연납 할인 계산기', 'Car Tax Prepayment Calculator'],
    'bonus-calculator': ['성과급·상여금 실수령액 계산기', 'Bonus Take-Home Calculator'],
    'freelancer-tax-calculator': ['프리랜서 3.3% 원천징수 계산기', 'Freelancer Withholding Calculator']
  };

  /* Tool pages that exist as separate English URLs under /tools/en/ */
  var EN_SLUGS = {
    'image-compressor': 1, 'image-converter': 1, 'images-to-pdf': 1, 'merge-pdf': 1,
    'split-pdf': 1, 'rotate-pdf': 1, 'qr-generator': 1, 'id-photo-resizer': 1
  };

  var STORE_KEY = 'tools-recent-v1';
  var MAX_SHOWN = 4;
  var MAX_STORED = 8;

  function inEnDir() {
    return /\/en\/[^/]*$/.test(location.pathname);
  }

  function currentToolSlug() {
    var p = location.pathname;
    if (/\/$/.test(p)) return '';
    if (/\/(guides|tests)\//.test(p)) return '';
    var m = p.match(/\/([a-z0-9-]+)\.html$/);
    if (!m || !Object.prototype.hasOwnProperty.call(TOOLS, m[1])) return '';
    return m[1];
  }

  function readRecent() {
    try {
      var arr = JSON.parse(localStorage.getItem(STORE_KEY) || '[]');
      return Array.isArray(arr) ? arr : [];
    } catch (e) { return []; }
  }

  function recordVisit() {
    var slug = currentToolSlug();
    if (!slug) return;
    try {
      var arr = readRecent().filter(function (x) { return x && x.id && x.id !== slug; });
      arr.unshift({ id: slug, ts: Date.now() });
      localStorage.setItem(STORE_KEY, JSON.stringify(arr.slice(0, MAX_STORED)));
    } catch (e) { /* storage disabled — ignore */ }
  }

  function renderRecent() {
    var box = document.getElementById('recentTools');
    if (!box) return;
    var row = document.getElementById('recentRow');
    if (!row) return;

    var arr = readRecent();
    var seen = {};
    var items = [];
    for (var i = 0; i < arr.length && items.length < MAX_SHOWN; i++) {
      var id = arr[i] && arr[i].id;
      if (!id || !Object.prototype.hasOwnProperty.call(TOOLS, id) || seen[id]) continue;
      seen[id] = 1;
      items.push(id);
    }

    if (!items.length) {
      row.textContent = '';
      box.hidden = true;
      return;
    }

    var en = getLang() === 'en';
    var hubEn = inEnDir();
    var html = '';
    for (var j = 0; j < items.length; j++) {
      var slug = items[j];
      var href;
      if (hubEn) href = EN_SLUGS[slug] ? './' + slug + '.html' : '../' + slug + '.html?lang=en';
      else href = './' + slug + '.html';
      html += '<a class="recent-item" href="' + href + '">' + escapeHtml(TOOLS[slug][en ? 1 : 0]) + '</a>';
    }
    row.innerHTML = html;
    box.hidden = false;
  }

  function initSearch() {
    var input = document.getElementById('hubSearch');
    if (!input) return;
    var status = document.getElementById('searchStatus');
    var empty = document.getElementById('searchEmpty');
    var blocks = Array.prototype.slice.call(document.querySelectorAll('main .cat-block'));

    function apply() {
      var q = input.value.trim().toLowerCase();
      var tokens = q ? q.split(/\s+/) : [];
      var total = 0;
      for (var b = 0; b < blocks.length; b++) {
        var blk = blocks[b];
        var cards = blk.querySelectorAll('.tool-link, .guide-card');
        var shown = 0;
        for (var i = 0; i < cards.length; i++) {
          var card = cards[i];
          var hay = ((card.getAttribute('data-tags') || '') + ' ' + card.textContent).toLowerCase();
          var ok = true;
          for (var t = 0; t < tokens.length; t++) {
            if (hay.indexOf(tokens[t]) === -1) { ok = false; break; }
          }
          card.hidden = !ok;
          if (ok) shown++;
        }
        if (cards.length) blk.hidden = shown === 0;
        total += shown;
      }
      if (status) {
        status.textContent = q ? (getLang() === 'en' ? total + ' found' : total + '개 결과') : '';
      }
      if (empty) empty.hidden = !(q && total === 0);
    }

    input.addEventListener('input', apply);
    input.addEventListener('search', apply);
    input.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && input.value) { input.value = ''; apply(); }
    });
    document.addEventListener('langchange', apply);
    apply();
  }

  recordVisit();
  renderRecent();
  initSearch();

  document.addEventListener('langchange', renderRecent);
  window.addEventListener('storage', function (e) {
    if (e.key === STORE_KEY) renderRecent();
  });
})();
