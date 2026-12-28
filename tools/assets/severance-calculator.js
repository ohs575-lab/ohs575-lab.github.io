/* 퇴직금 계산기 — 1일 평균임금(퇴직 전 3개월 + 연간 상여금·연차수당 3/12) × 30일 × 재직일수/365, 브라우저 로컬 계산 */
(function () {
  'use strict';
  var T = window.Tools;
  var doc = document;

  var DAY = 86400000;
  var hireEl = doc.getElementById('hireDate');
  var leaveEl = doc.getElementById('leaveDate');
  var payModeInputs = doc.querySelectorAll('input[name="payMode"]');
  var totalEl = doc.getElementById('threeMonthTotal');
  var monthWrap = doc.getElementById('monthWrap');
  var m1El = doc.getElementById('month1');
  var m2El = doc.getElementById('month2');
  var m3El = doc.getElementById('month3');
  var bonusEl = doc.getElementById('annualBonus');
  var leavePayEl = doc.getElementById('leavePay');
  var hoursEl = doc.getElementById('weeklyHours');
  var out = doc.getElementById('resultArea');
  var alertEl = doc.getElementById('alert');
  var actionsEl = doc.getElementById('resultActions');
  var copyBtn = doc.getElementById('copyResultBtn');
  var copyMsg = doc.getElementById('copyResultMsg');
  var resetBtn = doc.getElementById('resetInputsBtn');
  var lastSummary = '';

  function L(ko, en) { return T.getLang() === 'en' ? en : ko; }
  function fmtWon(n) {
    var s = Math.round(n).toLocaleString('en-US');
    return T.getLang() === 'en' ? '₩' + s : s + '원';
  }
  function parseDate(s) {
    var m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(s || '').trim());
    if (!m) return null;
    var y = +m[1], mo = +m[2], d = +m[3];
    var t = Date.UTC(y, mo - 1, d);
    var dt = new Date(t);
    if (dt.getUTCFullYear() !== y || dt.getUTCMonth() !== mo - 1 || dt.getUTCDate() !== d) return null;
    return t;
  }
  function fmtDate(t) {
    var d = new Date(t);
    var y = d.getUTCFullYear(), m = d.getUTCMonth() + 1, dd = d.getUTCDate();
    return y + '.' + (m < 10 ? '0' + m : m) + '.' + (dd < 10 ? '0' + dd : dd);
  }
  function addMonthsUTC(t, delta) {
    var d = new Date(t);
    var y = d.getUTCFullYear(), m = d.getUTCMonth() + delta, day = d.getUTCDate();
    var target = new Date(Date.UTC(y, m, 1));
    var last = new Date(Date.UTC(target.getUTCFullYear(), target.getUTCMonth() + 1, 0)).getUTCDate();
    if (day > last) day = last;
    return Date.UTC(target.getUTCFullYear(), target.getUTCMonth(), day);
  }
  function num(el) {
    var v = parseFloat(String(el && el.value || '').replace(/,/g, ''));
    return isFinite(v) && v > 0 ? v : 0;
  }
  function readPayMode() {
    for (var i = 0; i < payModeInputs.length; i++) if (payModeInputs[i].checked) return payModeInputs[i].value;
    return 'total';
  }
  function updatePayModeUI() {
    var monthly = readPayMode() === 'monthly';
    if (monthWrap) monthWrap.hidden = !monthly;
    if (totalEl) totalEl.closest('.field').hidden = monthly;
  }

  function render() {
    updatePayModeUI();
    T.showAlert(alertEl, '');
    out.innerHTML = '';

    var hire = parseDate(hireEl.value), leave = parseDate(leaveEl.value);
    if (hire == null || leave == null) {
      lastSummary = '';
      if (actionsEl) actionsEl.hidden = true;
      T.showAlert(alertEl, L('입사일과 퇴사일을 모두 입력해 주세요.', 'Please enter both the start and leaving dates.'));
      return;
    }
    if (leave < hire) {
      lastSummary = '';
      if (actionsEl) actionsEl.hidden = true;
      T.showAlert(alertEl, L('퇴사일이 입사일보다 앞설 수 없습니다.', 'The leaving date cannot be before the start date.'));
      return;
    }

    var days = Math.round((leave - hire) / DAY) + 1; // 입사일·마지막 근무일 모두 포함
    var start3 = addMonthsUTC(leave, -3);
    var days3 = Math.round((leave - start3) / DAY);
    if (days3 <= 0) days3 = 1;

    var threeMonthPay = readPayMode() === 'monthly' ? (num(m1El) + num(m2El) + num(m3El)) : num(totalEl);
    var bonus = num(bonusEl);
    var leavePay = num(leavePayEl);
    var hours = parseFloat(hoursEl && hoursEl.value);
    if (!isFinite(hours) || hours < 0) hours = 0;

    var bonusAdd = bonus * 3 / 12;
    var leaveAdd = leavePay * 3 / 12;
    var wageTotal = threeMonthPay + bonusAdd + leaveAdd;
    var avgDaily = wageTotal / days3;
    var severance = Math.floor(avgDaily * 30 * days / 365);

    var eligibleYear = days >= 365;
    var eligibleHours = hours >= 15;
    var eligible = eligibleYear && eligibleHours;

    var html = '';
    html += '<div class="big-result">';
    html += '<div class="big-label">' + L('예상 퇴직금 (세전)', 'Estimated severance pay (before tax)') + '</div>';
    html += '<div class="big-value" id="severanceValue">' + fmtWon(severance) + '</div>';
    html += '<div class="big-sub">' + L('1일 평균임금', 'Average daily wage') + ' <strong>' + fmtWon(avgDaily) + '</strong> × 30일 × ' +
      L('재직일수', 'service days') + ' <strong>' + days.toLocaleString('en-US') + '</strong>' + L('일 ÷ 365', ' days ÷ 365') + '</div>';
    html += '</div>';

    html += '<div class="stat-grid">';
    html += '<div class="stat"><div class="stat-label">' + L('재직일수', 'Service days') + '</div><div class="stat-value">' + days.toLocaleString('en-US') + L('일', ' days') + '</div><div class="stat-sub">' + L('약 ' + (days / 365).toFixed(2) + '년', (days / 365).toFixed(2) + ' years') + '</div></div>';
    html += '<div class="stat highlight"><div class="stat-label">' + L('1일 평균임금', 'Average daily wage') + '</div><div class="stat-value">' + fmtWon(avgDaily) + '</div><div class="stat-sub">' + L('3개월 총일수 ' + days3 + '일 기준', 'over ' + days3 + ' calendar days') + '</div></div>';
    html += '<div class="stat"><div class="stat-label">' + L('평균임금 산정 기간', '3-month average period') + '</div><div class="stat-value">' + fmtDate(start3 + DAY) + ' ~ ' + fmtDate(leave) + '</div><div class="stat-sub">' + L(days3 + '일', days3 + ' days') + '</div></div>';
    html += '<div class="stat"><div class="stat-label">' + L('3개월 임금 총액 (가산 포함)', '3-month pay incl. additions') + '</div><div class="stat-value">' + fmtWon(wageTotal) + '</div><div class="stat-sub">' + L('상여·연차 가산 ' + fmtWon(bonusAdd + leaveAdd), 'bonus & leave add-ons ' + fmtWon(bonusAdd + leaveAdd)) + '</div></div>';
    html += '</div>';

    // 지급 요건
    html += '<div class="stat-grid">';
    html += '<div class="stat"><div class="stat-label">' + L('지급 요건 ① 계속근로 1년 이상', 'Condition 1: 1+ year of service') + '</div><div class="stat-value">' + (eligibleYear ? '✓ ' + L('충족', 'Met') : '✗ ' + L('미충족', 'Not met')) + '</div><div class="stat-sub">' + L(days + '일 재직', days + ' days') + '</div></div>';
    html += '<div class="stat"><div class="stat-label">' + L('지급 요건 ② 주 15시간 이상', 'Condition 2: 15+ hours per week') + '</div><div class="stat-value">' + (eligibleHours ? '✓ ' + L('충족', 'Met') : '✗ ' + L('미충족', 'Not met')) + '</div><div class="stat-sub">' + L('주 평균 ' + hours + '시간', hours + ' h/week') + '</div></div>';
    html += '</div>';
    if (!eligible) {
      html += '<div class="note warn"><strong>' + L('법정 퇴직금 지급 대상 요건을 충족하지 않습니다.', 'The statutory severance eligibility conditions are not met.') + '</strong> ' +
        L('계속근로기간 1년 이상, 4주 평균 주 15시간 이상 근로한 경우에 퇴직금이 발생합니다(근로자퇴직급여 보장법).', 'Severance pay applies to employees who worked 1 year or more and at least 15 hours per week on average over 4 weeks.') + '</div>';
    }

    // 계산 내역 표
    html += '<div class="table-wrap"><table class="data-table" aria-label="' + L('퇴직금 계산 내역', 'Severance calculation breakdown') + '">';
    html += '<thead><tr><th>' + L('항목', 'Item') + '</th><th>' + L('금액 · 값', 'Amount / value') + '</th><th>' + L('비고', 'Note') + '</th></tr></thead><tbody>';
    html += '<tr><td>' + L('퇴직 전 3개월 임금 총액', 'Pay for the last 3 months') + '</td><td>' + fmtWon(threeMonthPay) + '</td><td class="rate">' + L('세전 · 수당 포함', 'gross, incl. allowances') + '</td></tr>';
    html += '<tr><td>' + L('연간 상여금 가산', 'Annual bonus add-on') + '</td><td>' + fmtWon(bonusAdd) + '</td><td class="rate">' + L('연간 상여금 × 3/12', 'annual bonus × 3/12') + '</td></tr>';
    html += '<tr><td>' + L('미사용 연차수당 가산', 'Unused leave pay add-on') + '</td><td>' + fmtWon(leaveAdd) + '</td><td class="rate">' + L('연차수당 × 3/12', 'leave pay × 3/12') + '</td></tr>';
    html += '<tr><td>' + L('평균임금 산정 임금총액', 'Total wages for average wage') + '</td><td>' + fmtWon(wageTotal) + '</td><td class="rate">' + L('①+②+③', '①+②+③') + '</td></tr>';
    html += '<tr><td>' + L('÷ 퇴직 전 3개월 총일수', '÷ calendar days in 3 months') + '</td><td>' + days3 + L('일', ' days') + '</td><td class="rate">' + fmtDate(start3 + DAY) + ' ~ ' + fmtDate(leave) + '</td></tr>';
    html += '<tr><td>' + L('1일 평균임금', 'Average daily wage') + '</td><td>' + fmtWon(avgDaily) + '</td><td class="rate">' + L('임금총액 ÷ ' + days3 + '일', 'wages ÷ ' + days3) + '</td></tr>';
    html += '<tr><td>' + L('예상 퇴직금', 'Estimated severance') + '</td><td>' + fmtWon(severance) + '</td><td class="rate">' + L('1일 평균임금 × 30 × ' + days + '/365', 'daily wage × 30 × ' + days + '/365') + '</td></tr>';
    html += '</tbody></table></div>';

    html += '<div class="note warn"><strong>' + L('퇴직소득세·지방소득세를 빼지 않은 세전 추정치입니다.', 'Gross estimate before severance income tax and local income tax.') + '</strong> ' +
      L(' 실제 지급액은 퇴직소득세, 회사 규정, 평균임금보다 큰 통상임금(근로기준법 제2조), 육아휴직 등 평균임금 산정 제외 기간에 따라 달라질 수 있습니다.', ' The actual payout depends on severance income tax, company rules, ordinary hourly wage if higher than the average wage, and excluded periods such as parental leave.') + '</div>';

    out.innerHTML = html;

    lastSummary = L(
      '[퇴직금 계산기] ' + fmtDate(hire) + '~' + fmtDate(leave) + ' (' + days.toLocaleString('en-US') + '일) · 3개월 임금 ' + fmtWon(threeMonthPay) + ' · 상여·연차 가산 ' + fmtWon(bonusAdd + leaveAdd) + ' → 1일 평균임금 ' + fmtWon(avgDaily) + ' · 예상 퇴직금(세전) ' + fmtWon(severance) + (eligible ? '' : ' (지급 요건 미충족)') + ' | https://ohs575-lab.github.io/tools/severance-calculator.html',
      '[Severance Calculator] ' + fmtDate(hire) + '–' + fmtDate(leave) + ' (' + days.toLocaleString('en-US') + ' days) · 3-month pay ' + fmtWon(threeMonthPay) + ' → daily average wage ' + fmtWon(avgDaily) + ' · estimated severance (gross) ' + fmtWon(severance) + ' | https://ohs575-lab.github.io/tools/severance-calculator.html'
    );
    if (actionsEl) actionsEl.hidden = false;
  }

  for (var i = 0; i < payModeInputs.length; i++) payModeInputs[i].addEventListener('change', render);
  [hireEl, leaveEl, totalEl, m1El, m2El, m3El, bonusEl, leavePayEl, hoursEl].forEach(function (el) {
    if (!el) return;
    el.addEventListener('input', render);
    el.addEventListener('change', render);
  });
  doc.addEventListener('langchange', render);

  T.rememberInputs('severance', doc.querySelector('.tool-card'), resetBtn, render);
  T.setupCopyButton(copyBtn, copyMsg, function () { return lastSummary; });

  render();
})();
