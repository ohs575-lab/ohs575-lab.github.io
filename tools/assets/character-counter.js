/* 글자수·바이트 세기 (실시간, 브라우저 로컬 계산) */
(function () {
  'use strict';
  var T = window.Tools;
  var doc = document;

  var ta = doc.getElementById('textInput');
  var tidyBtn = doc.getElementById('tidyBtn');
  var noNewlineBtn = doc.getElementById('noNewlineBtn');
  var copyBtn = doc.getElementById('copyBtn');
  var clearBtn = doc.getElementById('clearTextBtn');
  var copyMsg = doc.getElementById('copyMsg');

  var els = {
    chars: doc.getElementById('statChars'),
    noSpace: doc.getElementById('statNoSpace'),
    words: doc.getElementById('statWords'),
    lines: doc.getElementById('statLines'),
    paras: doc.getElementById('statParas'),
    read: doc.getElementById('statRead'),
    euc: doc.getElementById('statEuc'),
    utf8: doc.getElementById('statUtf8'),
    eucSub: doc.getElementById('statEucSub'),
    utf8Sub: doc.getElementById('statUtf8Sub')
  };

  function L(ko, en) { return T.getLang() === 'en' ? en : ko; }
  function fmt(n) { return Number(n).toLocaleString('en-US'); }

  // 코드 포인트 기준 길이(이모지 등 서로게이트 쌍을 1자로 셈)
  function codePoints(s) { return Array.from ? Array.from(s).length : s.length; }

  // EUC-KR 근사 바이트: ASCII 1, 한글·한자·전각/비ASCII 2 (줄바꿈 LF는 1)
  function eucKrBytes(s) {
    var total = 0;
    for (var i = 0; i < s.length; i++) {
      var cp = s.codePointAt(i);
      if (cp > 0xFFFF) i++; // 서로게이트 쌍
      total += cp < 0x80 ? 1 : 2;
    }
    return total;
  }
  function utf8Bytes(s) {
    try { return new TextEncoder().encode(s).length; }
    catch (e) { return unescape(encodeURIComponent(s)).length; }
  }

  function compute() {
    var text = ta.value || '';
    var has = text.length > 0;
    var chars = codePoints(text);
    var noSpace = codePoints(text.replace(/\s/g, ''));
    var trimmed = text.trim();
    var words = trimmed ? trimmed.split(/\s+/).length : 0;
    var lines = has ? text.replace(/\r\n/g, '\n').replace(/\r/g, '\n').split('\n').length : 0;
    // 문단: 빈 줄(두 번 이상의 줄바꿈)로 구분된 덩어리
    var paras = trimmed ? trimmed.replace(/\r\n/g, '\n').replace(/\r/g, '\n').split(/\n\s*\n+/).filter(function (p) { return p.trim().length > 0; }).length : 0;
    var euc = eucKrBytes(text);
    var utf8 = utf8Bytes(text);

    // 읽기 시간: 한국어 1분에 약 500자(공백 제외) 기준
    var secs = noSpace / 500 * 60;
    var readText;
    if (!noSpace) readText = L('0초', '0 sec');
    else if (secs < 60) readText = L('약 ' + Math.max(1, Math.round(secs)) + '초', 'about ' + Math.max(1, Math.round(secs)) + ' sec');
    else {
      var m = Math.floor(secs / 60), s = Math.round(secs % 60);
      readText = L('약 ' + m + '분' + (s ? ' ' + s + '초' : ''), 'about ' + m + ' min' + (s ? ' ' + s + ' sec' : ''));
    }

    els.chars.textContent = fmt(chars);
    els.noSpace.textContent = fmt(noSpace);
    els.words.textContent = fmt(words);
    els.lines.textContent = fmt(lines);
    els.paras.textContent = fmt(paras);
    els.read.textContent = readText;
    els.euc.textContent = fmt(euc) + L('바이트', ' bytes');
    els.utf8.textContent = fmt(utf8) + L('바이트', ' bytes');
    if (els.eucSub) els.eucSub.textContent = L('한글 1자 = 2바이트 · 자소서·NEIS 기준', 'Korean char = 2 bytes · common in Korea');
    if (els.utf8Sub) els.utf8Sub.textContent = L('UTF-8 인코딩 실제 바이트 수', 'Actual UTF-8 encoded bytes');
  }

  function tidySpaces() {
    var v = ta.value;
    v = v.replace(/[ \t\u00A0]+/g, ' ')
      .replace(/ *\n */g, '\n')
      .replace(/\n{2,}/g, '\n');
    ta.value = v;
    compute();
  }
  function removeNewlines() {
    var v = ta.value;
    v = v.replace(/\s*\r?\n\s*/g, ' ').replace(/[ \t]+/g, ' ').trim();
    ta.value = v;
    compute();
  }
  function copyText() {
    var text = ta.value || '';
    function done(ok) {
      copyMsg.textContent = ok ? L('복사됨 ✓', 'Copied ✓') : L('복사에 실패했습니다.', 'Copy failed.');
      clearTimeout(copyMsg._t);
      copyMsg._t = setTimeout(function () { copyMsg.textContent = ''; }, 1800);
    }
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).then(function () { done(true); }, function () { fallback(); });
    } else fallback();
    function fallback() {
      try {
        ta.focus(); ta.select();
        var ok = doc.execCommand('copy');
        done(!!ok);
      } catch (e) { done(false); }
    }
  }
  function clearText() {
    ta.value = '';
    compute();
    ta.focus();
  }

  ta.addEventListener('input', compute);
  tidyBtn.addEventListener('click', tidySpaces);
  noNewlineBtn.addEventListener('click', removeNewlines);
  copyBtn.addEventListener('click', copyText);
  clearBtn.addEventListener('click', clearText);
  doc.addEventListener('langchange', compute);

  compute();
})();
