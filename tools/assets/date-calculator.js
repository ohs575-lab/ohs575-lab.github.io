/* D-day·날짜 차이·만 나이·영업일 계산기 (브라우저 로컬 계산) */
(function () {
  'use strict';
  var T = window.Tools;
  var doc = document;
  var DAY = 86400000;

  function L(ko, en) { return T.getLang() === 'en' ? en : ko; }
  function pad2(n) { return n < 10 ? '0' + n : '' + n; }
  function fmtDate(d) { return d.getFullYear() + '-' + pad2(d.getMonth() + 1) + '-' + pad2(d.getDate()); }
  function fmtDateDot(d) { return d.getFullYear() + '.' + pad2(d.getMonth() + 1) + '.' + pad2(d.getDate()); }
  function weekday(d) {
    var ko = ['일', '월', '화', '수', '목', '금', '토'];
    var en = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
    return T.getLang() === 'en' ? en[d.getDay()] : ko[d.getDay()] + '요일';
  }
  function parse(s) {
    var m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(s || ''));
    if (!m) return null;
    var d = new Date(+m[1], +m[2] - 1, +m[3]);
    if (d.getFullYear() !== +m[1] || d.getMonth() !== +m[2] - 1 || d.getDate() !== +m[3]) return null;
    return d;
  }
  function today() { var n = new Date(); return new Date(n.getFullYear(), n.getMonth(), n.getDate()); }
  function dayDiff(a, b) { return Math.round((Date.UTC(b.getFullYear(), b.getMonth(), b.getDate()) - Date.UTC(a.getFullYear(), a.getMonth(), a.getDate())) / DAY); }
  function addDays(d, n) { var x = new Date(d.getFullYear(), d.getMonth(), d.getDate()); x.setDate(x.getDate() + n); return x; }
  function fmtNum(n) { return Number(n).toLocaleString('en-US'); }

  /* ---------- Tabs ---------- */
  var tabBtns = doc.querySelectorAll('.tabbar button[data-dtab]');
  var panels = doc.querySelectorAll('.tab-panel');
  function setTab(tab) {
    tabBtns.forEach(function (b) {
      var on = b.getAttribute('data-dtab') === tab;
      b.setAttribute('aria-selected', on ? 'true' : 'false');
      b.setAttribute('tabindex', on ? '0' : '-1');
    });
    panels.forEach(function (p) { p.hidden = p.getAttribute('data-dpanel') !== tab; });
  }
  tabBtns.forEach(function (b) {
    b.addEventListener('click', function () { setTab(b.getAttribute('data-dtab')); });
    b.addEventListener('keydown', function (e) {
      if (e.key !== 'ArrowRight' && e.key !== 'ArrowLeft') return;
      e.preventDefault();
      var list = Array.prototype.slice.call(tabBtns);
      var idx = list.indexOf(b);
      var next = list[(idx + (e.key === 'ArrowRight' ? 1 : list.length - 1)) % list.length];
      next.focus(); setTab(next.getAttribute('data-dtab'));
    });
  });

  var els = {
    diffStart: doc.getElementById('diffStart'), diffEnd: doc.getElementById('diffEnd'), diffOut: doc.getElementById('diffResult'), diffBadge: doc.getElementById('diffBadge'),
    offBase: doc.getElementById('offBase'), offN: doc.getElementById('offN'), offOut: doc.getElementById('offResult'),
    birth: doc.getElementById('birthDate'), ageRef: doc.getElementById('ageRef'), ageOut: doc.getElementById('ageResult'),
    bizStart: doc.getElementById('bizStart'), bizEnd: doc.getElementById('bizEnd'), bizCountOut: doc.getElementById('bizCountResult'),
    bizBase: doc.getElementById('bizBase'), bizN: doc.getElementById('bizN'), bizAddOut: doc.getElementById('bizAddResult')
  };

  /* ---------- ① 날짜 차이 & D-day ---------- */
  function statCard(label, value, sub, highlight) {
    return '<div class="stat' + (highlight ? ' highlight' : '') + '"><div class="stat-label">' + label + '</div><div class="stat-value">' + value + '</div>' + (sub ? '<div class="stat-sub">' + sub + '</div>' : '') + '</div>';
  }

  function renderDiff() {
    var a = parse(els.diffStart.value), b = parse(els.diffEnd.value);
    var t = today();
    if (!a || !b) { els.diffOut.innerHTML = ''; els.diffBadge.textContent = ''; return; }
    var diff = dayDiff(a, b);
    var abs = Math.abs(diff);
    var inc = (diff >= 0 ? diff + 1 : diff - 1);
    var weeks = Math.floor(abs / 7), rem = abs % 7;
    var tdiff = dayDiff(t, b);
    var ddayLabel = tdiff === 0 ? 'D-Day' : (tdiff > 0 ? 'D-' + fmtNum(tdiff) : 'D+' + fmtNum(-tdiff));
    els.diffBadge.textContent = ddayLabel;
    var html = '<div class="stat-grid">';
    html += statCard(L('두 날짜 사이', 'Days between'), fmtNum(abs) + L('일', ' days'), L(a.getFullYear() + '.' + pad2(a.getMonth() + 1) + '.' + pad2(a.getDate()) + ' (' + weekday(a) + ') → ' + b.getFullYear() + '.' + pad2(b.getMonth() + 1) + '.' + pad2(b.getDate()) + ' (' + weekday(b) + ')', fmtDateDot(a) + ' (' + weekday(a) + ') → ' + fmtDateDot(b) + ' (' + weekday(b) + ')'), true);
    html += statCard(L('시작일 포함 일수', 'Including the start day'), fmtNum(Math.abs(inc)) + L('일', ' days'), L('시작일과 종료일을 모두 포함', 'both start and end counted'));
    html += statCard(L('주 · 일로 보면', 'In weeks & days'), L(weeks + '주 ' + rem + '일', weeks + ' w ' + rem + ' d'), L(abs + '일 = ' + (abs * 24) + '시간', abs + ' days = ' + (abs * 24) + ' hours'));
    html += statCard(L('오늘 기준 D-day', 'Relative to today'), ddayLabel, L('기준일: ' + fmtDateDot(t) + ' (' + weekday(t) + ')', 'as of ' + fmtDateDot(t) + ' (' + weekday(t) + ')'));
    html += '</div>';
    els.diffOut.innerHTML = html;
  }

  function renderOffset() {
    var base = parse(els.offBase.value);
    var n = parseInt(els.offN.value, 10);
    if (!base || !isFinite(n)) { els.offOut.innerHTML = ''; return; }
    var res = addDays(base, n);
    var html = '<div class="stat-grid">';
    html += statCard(L('기준일', 'Base date'), fmtDateDot(base) + ' (' + weekday(base) + ')', '');
    html += statCard(L((n >= 0 ? '+' : '') + fmtNum(n) + '일 후', n + ' days later'), fmtDateDot(res) + ' (' + weekday(res) + ')', L('요일 포함', 'with weekday'), true);
    html += statCard(L('올해의 몇 번째 날', 'Day of the year'), fmtNum(Math.floor(dayDiff(new Date(res.getFullYear(), 0, 1), res)) + 1) + L('일째', 'th day'), L(res.getFullYear() + '년 기준', 'in ' + res.getFullYear()));
    html += '</div>';
    els.offOut.innerHTML = html;
  }

  /* ---------- ② 만 나이 ---------- */
  function renderAge() {
    var b = parse(els.birth.value), ref = parse(els.ageRef.value);
    if (!b || !ref) { els.ageOut.innerHTML = ''; return; }
    var y = ref.getFullYear() - b.getFullYear();
    var hadBirthday = (ref.getMonth() > b.getMonth()) || (ref.getMonth() === b.getMonth() && ref.getDate() >= b.getDate());
    var full = hadBirthday ? y : y - 1;
    var yearly = y; // 연 나이
    var korean = y + 1; // 세는 나이
    // 다음 생일
    var nextBirthday = new Date(ref.getFullYear(), b.getMonth(), b.getDate());
    if (dayDiff(ref, nextBirthday) < 0) nextBirthday = new Date(ref.getFullYear() + 1, b.getMonth(), b.getDate());
    // 2/29 등 보정: Date가 다음 달로 넘어가는 경우 그대로 둠
    var daysTo = dayDiff(ref, nextBirthday);
    var dday = daysTo === 0 ? 'D-Day' : 'D-' + fmtNum(daysTo);
    var html = '<div class="big-result"><div class="big-label">' + L('만 나이', 'International age') + '</div><div class="big-value">' + fmtNum(full) + L('세', ' years old') + '</div><div class="big-sub">' +
      L('기준일 ' + fmtDateDot(ref) + ' 기준 · 생일이 ' + (hadBirthday ? '지났습니다' : '아직 오지 않았습니다'), 'as of ' + fmtDateDot(ref) + ' · birthday ' + (hadBirthday ? 'has passed' : 'has not arrived yet')) + '</div></div>';
    html += '<div class="stat-grid">';
    html += statCard(L('다음 생일', 'Next birthday'), fmtDateDot(nextBirthday) + ' (' + weekday(nextBirthday) + ')', dday, true);
    html += statCard(L('태어난 날', 'Birth date'), fmtDateDot(b) + ' (' + weekday(b) + ')', '');
    html += statCard(L('세는 나이 (참고)', 'Korean age (reference)'), fmtNum(korean) + L('세', ''), L('2023.6.28.부터 법적 기준은 만 나이', 'international age is the legal standard since 28 Jun 2023'));
    html += statCard(L('연 나이 (참고)', 'Year age (reference)'), fmtNum(yearly) + L('세', ''), L('현재 연도 − 출생 연도', 'current year − birth year'));
    html += '</div>';
    els.ageOut.innerHTML = html;
  }

  /* ---------- ③ 영업일 ---------- */
  function isWeekend(d) { var w = d.getDay(); return w === 0 || w === 6; }
  function countWeekdays(a, b) {
    var s = a <= b ? a : b, e = a <= b ? b : a;
    var total = 0, cur = s;
    var guard = 0;
    while (cur <= e && guard < 100000) {
      if (!isWeekend(cur)) total++;
      cur = addDays(cur, 1); guard++;
    }
    return total;
  }
  function addBusinessDays(base, n) {
    var d = new Date(base.getFullYear(), base.getMonth(), base.getDate());
    if (n <= 0) {
      var k = -n;
      while (k > 0) { d = addDays(d, -1); if (!isWeekend(d)) k--; }
      return d;
    }
    var left = n;
    while (left > 0) {
      d = addDays(d, 1);
      if (!isWeekend(d)) left--;
    }
    return d;
  }
  function renderBizCount() {
    var a = parse(els.bizStart.value), b = parse(els.bizEnd.value);
    if (!a || !b) { els.bizCountOut.innerHTML = ''; return; }
    var totalDays = Math.abs(dayDiff(a, b)) + 1;
    var wd = countWeekdays(a, b);
    var weekend = totalDays - wd;
    var html = '<div class="stat-grid">';
    html += statCard(L('영업일 수 (주말 제외)', 'Business days (excl. weekends)'), fmtNum(wd) + L('일', ' days'), L('양 끝 날짜 포함 · 월~금', 'both ends included · Mon–Fri'), true);
    html += statCard(L('전체 달력 일수', 'Total calendar days'), fmtNum(totalDays) + L('일', ' days'), '');
    html += statCard(L('주말 (토·일)', 'Weekend days'), fmtNum(weekend) + L('일', ' days'), L('공휴일은 제외하지 않음', 'public holidays are not excluded'));
    html += '</div>';
    els.bizCountOut.innerHTML = html;
  }
  function renderBizAdd() {
    var base = parse(els.bizBase.value);
    var n = parseInt(els.bizN.value, 10);
    if (!base || !isFinite(n)) { els.bizAddOut.innerHTML = ''; return; }
    var res = addBusinessDays(base, n);
    var elapsed = Math.abs(dayDiff(base, res));
    var html = '<div class="stat-grid">';
    html += statCard(L('기준일', 'Base date'), fmtDateDot(base) + ' (' + weekday(base) + ')', L('이 날은 세지 않습니다', 'the base day is not counted'));
    html += statCard(L(fmtNum(n) + '영업일 뒤', fmtNum(n) + ' business days later'), fmtDateDot(res) + ' (' + weekday(res) + ')', L('달력 ' + fmtNum(elapsed) + '일 후', fmtNum(elapsed) + ' calendar days later'), true);
    html += '</div>';
    els.bizAddOut.innerHTML = html;
  }

  function renderAll() {
    renderDiff(); renderOffset(); renderAge(); renderBizCount(); renderBizAdd();
  }

  ['diffStart', 'diffEnd', 'offBase', 'offN', 'birth', 'ageRef', 'bizStart', 'bizEnd', 'bizBase', 'bizN'].forEach(function (k) {
    var el = els[k];
    if (!el) return;
    el.addEventListener('input', renderAll);
    el.addEventListener('change', renderAll);
  });
  doc.addEventListener('langchange', renderAll);

  // 초기 날짜
  var t = today();
  if (!els.diffStart.value) els.diffStart.value = fmtDate(t);
  if (!els.diffEnd.value) els.diffEnd.value = fmtDate(addDays(t, 100));
  if (!els.offBase.value) els.offBase.value = fmtDate(t);
  if (!els.ageRef.value) els.ageRef.value = fmtDate(t);
  if (!els.bizStart.value) els.bizStart.value = fmtDate(new Date(t.getFullYear(), t.getMonth(), 1));
  if (!els.bizEnd.value) els.bizEnd.value = fmtDate(new Date(t.getFullYear(), t.getMonth() + 1, 0));
  if (!els.bizBase.value) els.bizBase.value = fmtDate(t);

  setTab('diff');
  renderAll();
})();
