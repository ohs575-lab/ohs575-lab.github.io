/* Free Web Tools 미니게임 공통 유틸 (토스트 · 복사 · localStorage 기록 · 허브 기록 표시) */
(function () {
  'use strict';

  var FWT = {};

  FWT.KEYS = {
    reaction: 'fwt_reaction_best_v1',
    fasttap: 'fwt_fasttap_best_v1',
    g2048: 'fwt_2048_best_v1'
  };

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

  FWT.today = function () {
    var d = new Date();
    function p(n) {
      return (n < 10 ? '0' : '') + n;
    }
    return d.getFullYear() + '-' + p(d.getMonth() + 1) + '-' + p(d.getDate());
  };

  FWT.fmt = function (n) {
    var num = Number(n);
    if (!isFinite(num)) return '0';
    try {
      return num.toLocaleString('ko-KR');
    } catch (e) {
      return String(num);
    }
  };

  FWT.shareUrl = function () {
    return String(location.href).split('#')[0].split('?')[0];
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
    }, 2200);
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

  /* ---------------- 허브: 최고 기록 뱃지 ---------------- */
  function renderHubRecords() {
    var nodes = document.querySelectorAll('[data-record]');
    Array.prototype.forEach.call(nodes, function (el) {
      var kind = el.getAttribute('data-record');
      var html = '';
      if (kind === 'reaction') {
        var r = FWT.store.get(FWT.KEYS.reaction, null);
        if (r && typeof r.avg === 'number') {
          html = '내 최고 기록 <strong>' + Math.round(r.avg) + 'ms</strong> · 5회 평균';
          el.classList.remove('is-empty');
        } else {
          html = '아직 기록 없음 <strong>— 첫 기록을 세워보세요</strong>';
          el.classList.add('is-empty');
        }
      } else if (kind === 'fasttap') {
        var f = FWT.store.get(FWT.KEYS.fasttap, null);
        if (f && typeof f.sec === 'number') {
          html = '내 최고 기록 <strong>' + f.sec.toFixed(2) + '초</strong> · 실수 ' + (f.mistakes || 0) + '회';
          el.classList.remove('is-empty');
        } else {
          html = '아직 기록 없음 <strong>— 첫 기록을 세워보세요</strong>';
          el.classList.add('is-empty');
        }
      } else if (kind === 'g2048') {
        var g = FWT.store.get(FWT.KEYS.g2048, null);
        if (g && typeof g.best === 'number' && g.best > 0) {
          html = '최고 점수 <strong>' + FWT.fmt(g.best) + '점</strong>';
          el.classList.remove('is-empty');
        } else {
          html = '아직 기록 없음 <strong>— 첫 기록을 세워보세요</strong>';
          el.classList.add('is-empty');
        }
      }
      if (html) el.innerHTML = html;
    });
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', renderHubRecords);
  } else {
    renderHubRecords();
  }

  window.FWT = FWT;
})();
