/* Free Web Tools — 인기 웹 5종 공통 유틸 (토스트 · 복사 · localStorage · 다운로드 · 포맷)
   100% 클라이언트 사이드 · 외부 요청 0 */
(function () {
  'use strict';

  var FWT = {};

  FWT.KEYS = {
    lottoSim: 'fwt_lotto_sim_v1',
    stockBest: 'fwt_stock_best_v1',
    stockLast: 'fwt_stock_last_v1',
    drawRoulette: 'fwt_draw_roulette_items_v1',
    drawLadder: 'fwt_draw_ladder_rows_v1',
    drawLottery: 'fwt_draw_lottery_items_v1',
    potteryBest: 'fwt_pottery_best_v1'
  };

  /* ---------------- localStorage ---------------- */
  FWT.store = {
    get: function (key, fallback) {
      try {
        var raw = window.localStorage.getItem(key);
        if (!raw) return fallback;
        var val = JSON.parse(raw);
        return val === null || val === undefined ? fallback : val;
      } catch (e) {
        return fallback;
      }
    },
    set: function (key, value) {
      try {
        window.localStorage.setItem(key, JSON.stringify(value));
        return true;
      } catch (e) {
        return false;
      }
    },
    remove: function (key) {
      try {
        window.localStorage.removeItem(key);
      } catch (e) {}
    }
  };

  /* ---------------- 포맷 ---------------- */
  FWT.fmt = function (n) {
    var num = Number(n);
    if (!isFinite(num)) return '0';
    try {
      return Math.round(num).toLocaleString('ko-KR');
    } catch (e) {
      return String(Math.round(num));
    }
  };

  FWT.won = function (n) {
    return FWT.fmt(n) + '원';
  };

  FWT.dec = function (n, digits) {
    var d = typeof digits === 'number' ? digits : 1;
    var num = Number(n);
    if (!isFinite(num)) return '0';
    return num.toFixed(d);
  };

  /* 큰 금액을 한국어 단위로 짧게 (예: 1234567890 → "약 12.3억 원") */
  FWT.wonShort = function (n) {
    var v = Number(n);
    if (!isFinite(v)) return '0원';
    var sign = v < 0 ? '-' : '';
    var a = Math.abs(v);
    if (a >= 1000000000000) return sign + '약 ' + (a / 1000000000000).toFixed(1) + '조 원';
    if (a >= 100000000) return sign + '약 ' + (a / 100000000).toFixed(1) + '억 원';
    if (a >= 10000) return sign + '약 ' + FWT.fmt(a / 10000) + '만 원';
    return sign + FWT.fmt(a) + '원';
  };

  FWT.pad2 = function (n) {
    return (n < 10 ? '0' : '') + n;
  };

  FWT.today = function () {
    var d = new Date();
    return d.getFullYear() + '-' + FWT.pad2(d.getMonth() + 1) + '-' + FWT.pad2(d.getDate());
  };

  FWT.nowTime = function () {
    var d = new Date();
    return FWT.pad2(d.getHours()) + ':' + FWT.pad2(d.getMinutes());
  };

  FWT.shareUrl = function () {
    return String(location.href).split('#')[0].split('?')[0];
  };

  FWT.escapeHtml = function (s) {
    return String(s == null ? '' : s)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  };

  /* ---------------- 난수 · 배열 ---------------- */
  FWT.randInt = function (min, max) {
    return Math.floor(Math.random() * (max - min + 1)) + min;
  };

  FWT.shuffle = function (arr) {
    var a = arr.slice();
    for (var i = a.length - 1; i > 0; i--) {
      var j = Math.floor(Math.random() * (i + 1));
      var t = a[i];
      a[i] = a[j];
      a[j] = t;
    }
    return a;
  };

  FWT.debounce = function (fn, ms) {
    var timer = null;
    return function () {
      var self = this;
      var args = arguments;
      clearTimeout(timer);
      timer = setTimeout(function () {
        fn.apply(self, args);
      }, ms);
    };
  };

  FWT.prefersReducedMotion = function () {
    try {
      return window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    } catch (e) {
      return false;
    }
  };

  /* ---------------- 토스트 ---------------- */
  var toastTimer = null;
  FWT.toast = function (msg) {
    var el = document.getElementById('toast');
    if (!el) return;
    el.textContent = msg;
    el.classList.add('is-show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () {
      el.classList.remove('is-show');
    }, 2300);
  };

  /* ---------------- 클립보드 복사 (실패 시 execCommand 폴백) ---------------- */
  function fallbackCopy(text) {
    var ta = document.createElement('textarea');
    ta.value = text;
    ta.setAttribute('readonly', '');
    ta.style.cssText = 'position:fixed;left:-9999px;top:0;opacity:0;';
    document.body.appendChild(ta);
    ta.focus();
    ta.select();
    ta.setSelectionRange(0, text.length);
    var ok = false;
    try {
      ok = document.execCommand('copy');
    } catch (e) {
      ok = false;
    }
    ta.remove();
    if (!ok) throw new Error('copy-failed');
  }

  FWT.copy = function (text, okMsg, failMsg) {
    function done() {
      FWT.toast(okMsg || '복사됐어요!');
      return true;
    }
    function fail() {
      FWT.toast(failMsg || '복사가 안 됐어요. 길게 눌러 복사해 주세요.');
      return false;
    }
    function tryFallback() {
      try {
        fallbackCopy(text);
        return done();
      } catch (e) {
        return fail();
      }
    }
    if (navigator.clipboard && window.isSecureContext) {
      return navigator.clipboard.writeText(text).then(done, tryFallback);
    }
    return Promise.resolve(tryFallback());
  };

  /* ---------------- 파일 다운로드 (텍스트·CSV) ---------------- */
  FWT.downloadText = function (filename, text, withBom) {
    try {
      var blob = new Blob([(withBom ? '\ufeff' : '') + text], { type: 'text/plain;charset=utf-8' });
      var url = URL.createObjectURL(blob);
      var a = document.createElement('a');
      a.href = url;
      a.download = filename;
      a.rel = 'noopener';
      document.body.appendChild(a);
      a.click();
      a.remove();
      setTimeout(function () {
        URL.revokeObjectURL(url);
      }, 1500);
      return true;
    } catch (e) {
      return false;
    }
  };

  FWT.downloadCsv = function (filename, csvText) {
    try {
      var blob = new Blob(['\ufeff' + csvText], { type: 'text/csv;charset=utf-8' });
      var url = URL.createObjectURL(blob);
      var a = document.createElement('a');
      a.href = url;
      a.download = filename;
      a.rel = 'noopener';
      document.body.appendChild(a);
      a.click();
      a.remove();
      setTimeout(function () {
        URL.revokeObjectURL(url);
      }, 1500);
      return true;
    } catch (e) {
      return false;
    }
  };

  FWT.downloadDataUrl = function (filename, dataUrl) {
    try {
      var a = document.createElement('a');
      a.href = dataUrl;
      a.download = filename;
      a.rel = 'noopener';
      document.body.appendChild(a);
      a.click();
      a.remove();
      return true;
    } catch (e) {
      return false;
    }
  };

  /* CSV 셀 이스케이프 */
  FWT.csvCell = function (s) {
    var v = String(s == null ? '' : s);
    if (/[",\r\n]/.test(v)) return '"' + v.replace(/"/g, '""') + '"';
    return v;
  };

  window.FWT = FWT;
})();
