/* 시급·월급·연봉 & 주휴수당 계산기 — 2026년 최저임금 10,320원 기준 (브라우저 로컬 계산) */
(function () {
  'use strict';
  var T = window.Tools;
  var doc = document;

  var MIN_WAGE = 10320;          // 2026년 적용 최저임금 시간급 (고용노동부 고시 제2025-47호)
  var MIN_MONTHLY_HOURS = 209;   // 주 40시간 기준 월 환산 기준시간 (주휴 8시간 포함)
  var WEEKS_PER_MONTH = 365 / 12 / 7; // 약 4.3452주
  var MODES = ['hourly', 'daily', 'weekly', 'monthly', 'annual'];

  /* 주휴시간: 주 소정근로 15시간 이상일 때 (주 소정근로시간 ÷ 40) × 8시간, 40시간 초과분은 8시간으로 제한 */
  function holidayHours(h) {
    if (h < 15) return 0;
    return Math.min(8, (Math.min(h, 40) / 40) * 8);
  }
  function monthlyHoursIncl(h, hol) {
    if (Math.abs(h - 40) < 1e-9) return MIN_MONTHLY_HOURS; // 공식 209시간
    return (h + hol) * WEEKS_PER_MONTH;
  }
  function monthlyHoursExcl(h) { return h * WEEKS_PER_MONTH; }

  function computeAll(mode, amount, h, days, include) {
    h = Math.max(0, h);
    days = Math.max(1, Math.min(days || 1, Math.max(1, h || 1)));
    var hol = holidayHours(h);
    var dailyHours = h / days;
    var mhIncl = monthlyHoursIncl(h, hol);
    var mhExcl = monthlyHoursExcl(h);
    var hourly;
    if (mode === 'hourly') hourly = amount;
    else if (mode === 'daily') hourly = amount / dailyHours;
    else if (mode === 'weekly') hourly = amount / (include ? (h + hol) : h);
    else if (mode === 'monthly') hourly = amount / (include ? mhIncl : mhExcl);
    else hourly = (amount / 12) / (include ? mhIncl : mhExcl);

    return {
      hourly: hourly,
      daily: hourly * dailyHours,
      weeklyIncl: hourly * (h + hol),
      weeklyExcl: hourly * h,
      monthlyIncl: hourly * mhIncl,
      monthlyExcl: hourly * mhExcl,
      annualIncl: hourly * mhIncl * 12,
      annualExcl: hourly * mhExcl * 12,
      holidayWeekly: hourly * hol,
      holidayMonthly: hourly * hol * WEEKS_PER_MONTH,
      holidayHours: hol, dailyHours: dailyHours, monthlyHoursIncl: mhIncl, monthlyHoursExcl: mhExcl
    };
  }

  /* ---------- DOM ---------- */
  var modeInputs = doc.querySelectorAll('input[name="wageMode"]');
  var holidayInputs = doc.querySelectorAll('input[name="holidayMode"]');
  var amountInput = doc.getElementById('wageAmount');
  var hoursInput = doc.getElementById('weekHours');
  var daysInput = doc.getElementById('weekDays');
  var unitEl = doc.getElementById('wageUnit');
  var minBtn = doc.getElementById('minWageBtn');
  var out = doc.getElementById('resultArea');
  var alertEl = doc.getElementById('alert');
  var actionsEl = doc.getElementById('resultActions');
  var copyBtn = doc.getElementById('copyResultBtn');
  var copyMsg = doc.getElementById('copyResultMsg');
  var resetBtn = doc.getElementById('resetInputsBtn');
  var lastSummary = '';
  var hoursHint = doc.getElementById('hoursHint');
  var currentMode = 'hourly';

  function L(ko, en) { return T.getLang() === 'en' ? en : ko; }
  function fmtWon(n) {
    var s = Math.round(Math.abs(n)).toLocaleString('en-US');
    return T.getLang() === 'en' ? (n < 0 ? '-' : '') + '₩' + s : (n < 0 ? '-' : '') + s + '원';
  }
  function fmtMan(n) { return (Math.round(n * 100) / 100).toLocaleString('en-US'); }
  function readRadio(list, dflt) {
    for (var i = 0; i < list.length; i++) if (list[i].checked) return list[i].value;
    return dflt;
  }
  function readVal(input, min, max, dflt) {
    var x = parseFloat(String(input && input.value).replace(/,/g, ''));
    if (!isFinite(x)) x = dflt;
    if (x < min) x = min;
    if (x > max) x = max;
    return x;
  }

  function updateLabels() {
    var map = {
      hourly: ['원 / 시간', 'KRW / hour'],
      daily: ['원 / 일', 'KRW / day'],
      weekly: ['원 / 주', 'KRW / week'],
      monthly: ['원 / 월', 'KRW / month'],
      annual: ['원 / 년', 'KRW / year']
    };
    if (unitEl) {
      unitEl.setAttribute('data-ko', map[currentMode][0]);
      unitEl.setAttribute('data-en', map[currentMode][1]);
      unitEl.textContent = T.getLang() === 'en' ? map[currentMode][1] : map[currentMode][0];
    }
    var nH = daysInput ? parseInt(daysInput.value, 10) : 5;
    if (!isFinite(nH) || nH < 1) nH = 1;
    if (hoursHint) {
      var h = parseFloat(hoursInput && hoursInput.value) || 0;
      hoursHint.textContent = h > 0 && nH > 0
        ? L('1일 근무시간 약 ' + fmtMan(h / Math.min(nH, Math.max(1, h))) + '시간 (' + h + '시간 ÷ ' + Math.min(nH, Math.max(1, h)) + '일)', 'About ' + fmtMan(h / Math.min(nH, Math.max(1, h))) + ' hours per day (' + h + ' h ÷ ' + Math.min(nH, Math.max(1, h)) + ' days)')
        : '';
    }
  }

  function render() {
    var amount = readVal(amountInput, 0, 1000000000, 0);
    var h = readVal(hoursInput, 0, 100, 0);
    var days = Math.round(readVal(daysInput, 1, 7, 5));
    var include = readRadio(holidayInputs, 'include') === 'include';

    updateLabels();
    if (!amount || !h) { out.innerHTML = ''; lastSummary = ''; if (actionsEl) actionsEl.hidden = true; T.showAlert(alertEl, ''); return; }
    T.showAlert(alertEl, '');

    var r = computeAll(currentMode, amount, h, days, include);
    var ratio = r.hourly / MIN_WAGE * 100;
    var below = r.hourly < MIN_WAGE - 0.5;
    var mh = r.monthlyHoursIncl;

    var html = '';
    if (below) {
      html += '<p class="alert" role="alert">' + L('입력한 금액을 시급으로 환산하면 ' + fmtWon(r.hourly) + '으로, 2026년 최저임금 ' + fmtWon(MIN_WAGE) + '보다 낮습니다. 최저임금 미만은 법 위반입니다.', 'The hourly equivalent is ' + fmtWon(r.hourly) + ', below the 2026 minimum wage of ' + fmtWon(MIN_WAGE) + '.') + '</p>';
    }

    html += '<div class="big-result">';
    html += '<div class="big-label">' + L('월급 환산 (세전, 주휴수당 포함)', 'Monthly pay (gross, incl. weekly holiday pay)') + '</div>';
    html += '<div class="big-value" id="monthlyValue">' + fmtWon(r.monthlyIncl) + '</div>';
    html += '<div class="big-sub">' + L('시급 환산', 'Hourly equivalent') + ' <strong>' + fmtWon(r.hourly) + '</strong> · ' +
      L('연봉(주휴 포함)', 'Annual (incl. holiday)') + ' <strong>' + fmtWon(r.annualIncl) + '</strong> · ' +
      L('월 주휴수당', 'Monthly holiday pay') + ' <strong>' + fmtWon(r.holidayMonthly) + '</strong> · ' +
      L('월 환산 시간', 'Monthly hours') + ' <strong>' + fmtMan(mh) + L('시간', ' h') + '</strong></div>';
    html += '</div>';

    html += '<div class="stat-grid">';
    function stat(label, value, sub, hi) {
      return '<div class="stat' + (hi ? ' highlight' : '') + '"><div class="stat-label">' + label + '</div><div class="stat-value">' + value + '</div><div class="stat-sub">' + (sub || '') + '</div></div>';
    }
    html += stat(L('시급', 'Hourly'), fmtWon(r.hourly), L('2026년 최저임금의 ' + ratio.toFixed(1) + '%', ratio.toFixed(1) + '% of 2026 minimum wage'), true);
    html += stat(L('일급', 'Daily'), fmtWon(r.daily), L('1일 ' + fmtMan(r.dailyHours) + '시간 기준', 'Based on ' + fmtMan(r.dailyHours) + ' h/day'));
    html += stat(L('주급 (주휴 포함)', 'Weekly (incl. holiday)'), fmtWon(r.weeklyIncl), L('주휴수당 ' + fmtWon(r.holidayWeekly) + ' 포함', 'incl. ' + fmtWon(r.holidayWeekly) + ' holiday pay'));
    html += stat(L('월급 (주휴 포함)', 'Monthly (incl. holiday)'), fmtWon(r.monthlyIncl), L('월 환산 ' + fmtMan(mh) + '시간', fmtMan(mh) + ' hours/month'), true);
    html += stat(L('연봉 (주휴 포함)', 'Annual (incl. holiday)'), fmtWon(r.annualIncl), L('월급 × 12', 'Monthly × 12'));
    html += stat(L('월 주휴수당', 'Monthly holiday pay'), fmtWon(r.holidayMonthly), r.holidayHours > 0 ? L('주 ' + fmtMan(r.holidayHours) + '시간 × ' + fmtMan(WEEKS_PER_MONTH) + '주', fmtMan(r.holidayHours) + ' h/week × ' + fmtMan(WEEKS_PER_MONTH) + ' weeks') : L('주 15시간 미만은 주휴수당 없음', 'No holiday pay under 15 h/week'));
    html += '</div>';

    // 상호 변환 표
    html += '<h2 style="font-size:1.05rem;margin:22px 0 0">' + L('시급 ↔ 일급 ↔ 주급 ↔ 월급 ↔ 연봉 상호 변환', 'Hourly · daily · weekly · monthly · annual equivalents') + '</h2>';
    html += '<div class="table-wrap"><table class="data-table" aria-label="' + L('임금 상호 변환', 'Wage equivalents') + '">';
    html += '<thead><tr><th>' + L('구분', 'Basis') + '</th><th>' + L('주휴수당 포함', 'With holiday pay') + '</th><th>' + L('주휴수당 미포함', 'Without holiday pay') + '</th><th>' + L('환산 기준', 'Basis') + '</th></tr></thead><tbody>';
    html += '<tr><td>' + L('시급', 'Hourly') + '</td><td>' + fmtWon(r.hourly) + '</td><td>' + fmtWon(r.hourly) + '</td><td class="rate">' + L('1시간', 'per hour') + '</td></tr>';
    html += '<tr><td>' + L('일급', 'Daily') + '</td><td>' + fmtWon(r.daily) + '</td><td>' + fmtWon(r.daily) + '</td><td class="rate">' + L('1일 ' + fmtMan(r.dailyHours) + '시간 (' + h + '시간 ÷ ' + days + '일)', fmtMan(r.dailyHours) + ' h/day') + '</td></tr>';
    html += '<tr><td>' + L('주급', 'Weekly') + '</td><td>' + fmtWon(r.weeklyIncl) + '</td><td>' + fmtWon(r.weeklyExcl) + '</td><td class="rate">' + L('주 ' + h + '시간 + 주휴 ' + fmtMan(r.holidayHours) + '시간', h + ' h + ' + fmtMan(r.holidayHours) + ' h holiday') + '</td></tr>';
    html += '<tr class="is-current"><td>' + L('월급', 'Monthly') + '</td><td>' + fmtWon(r.monthlyIncl) + '</td><td>' + fmtWon(r.monthlyExcl) + '</td><td class="rate">' + L('월 ' + fmtMan(mh) + '시간(주휴 포함) / ' + fmtMan(r.monthlyHoursExcl) + '시간(미포함)', fmtMan(mh) + ' h incl. / ' + fmtMan(r.monthlyHoursExcl) + ' h excl.') + '</td></tr>';
    html += '<tr><td>' + L('연봉', 'Annual') + '</td><td>' + fmtWon(r.annualIncl) + '</td><td>' + fmtWon(r.annualExcl) + '</td><td class="rate">' + L('월급 × 12', 'Monthly × 12') + '</td></tr>';
    html += '</tbody></table></div>';
    html += '<p class="table-caption">' + L('월 환산 시간은 1년 365일 ÷ 12개월 ÷ 7일 ≈ 4.345주를 기준으로 합니다. 주 40시간이면 (40 + 주휴 8) × 4.345 ≈ 208.6시간을 반올림한 209시간을 씁니다. ' + (h < 15 ? '지금 입력한 주 ' + h + '시간은 15시간 미만이라 주휴수당이 발생하지 않습니다.' : ''),
      'Monthly hours use 365 ÷ 12 ÷ 7 ≈ 4.345 weeks; at 40 h/week, (40 + 8) × 4.345 rounds to the official 209 hours.') + '</p>';

    // 2026 최저임금 기준표
    html += '<h2 style="font-size:1.05rem;margin:22px 0 0">' + L('2026년 최저임금 기준표', '2026 minimum wage reference') + '</h2>';
    html += '<div class="table-wrap"><table class="data-table" aria-label="' + L('2026년 최저임금 기준', '2026 minimum wage') + '">';
    html += '<thead><tr><th>' + L('구분', 'Item') + '</th><th>' + L('금액', 'Amount') + '</th><th>' + L('기준', 'Basis') + '</th></tr></thead><tbody>';
    html += '<tr><td>' + L('시간급', 'Hourly') + '</td><td>' + fmtWon(MIN_WAGE) + '</td><td class="rate">' + L('2026.1.1~12.31·모든 사업장 동일', '1 Jan – 31 Dec 2026, all workplaces') + '</td></tr>';
    html += '<tr><td>' + L('일급', 'Daily') + '</td><td>' + fmtWon(MIN_WAGE * 8) + '</td><td class="rate">' + L('1일 8시간 기준', '8 hours/day') + '</td></tr>';
    html += '<tr><td>' + L('월급', 'Monthly') + '</td><td>' + fmtWon(MIN_WAGE * MIN_MONTHLY_HOURS) + '</td><td class="rate">' + L('주 40시간·월 209시간(주휴 8시간 포함)', '40 h/week, 209 h/month incl. holiday') + '</td></tr>';
    html += '<tr><td>' + L('연봉 환산', 'Annual equivalent') + '</td><td>' + fmtWon(MIN_WAGE * MIN_MONTHLY_HOURS * 12) + '</td><td class="rate">' + L('월급 × 12', 'Monthly × 12') + '</td></tr>';
    html += '</tbody></table></div>';
    html += '<p class="table-caption">' + L('2026년 최저임금은 시간급 10,320원(월 환산 2,156,880원)으로 2025년 10,030원보다 290원(2.9%) 올랐습니다. 출처: 고용노동부 고시 제2025-47호.', '2026 minimum wage: 10,320 KRW/hour (2,156,880 KRW/month), up 2.9% from 10,030 KRW. Source: MOEL Notice 2025-47.') + '</p>';

    out.innerHTML = html;

    lastSummary = L(
      '[시급·주휴수당 계산기] 시급 환산 ' + fmtWon(r.hourly) + ' · 주 ' + fmtMan(h) + '시간/' + days + '일 · 주휴수당 ' + (include ? '포함' : '미포함') + ' → 월급 ' + fmtWon(include ? r.monthlyIncl : r.monthlyExcl) + ' · 월 주휴수당 ' + fmtWon(r.holidayMonthly) + ' · 연봉 ' + fmtWon(include ? r.annualIncl : r.annualExcl) + (below ? ' (2026 최저임금 10,320원 미만)' : '') + ' | https://ohs575-lab.github.io/tools/wage-calculator.html',
      '[Wage Calculator] hourly ' + fmtWon(r.hourly) + ' · ' + fmtMan(h) + ' h/week · weekly holiday pay ' + (include ? 'included' : 'excluded') + ' → monthly ' + fmtWon(include ? r.monthlyIncl : r.monthlyExcl) + ' · annual ' + fmtWon(include ? r.annualIncl : r.annualExcl) + ' | https://ohs575-lab.github.io/tools/wage-calculator.html'
    );
    if (actionsEl) actionsEl.hidden = false;
  }

  function onModeChange() {
    var next = readRadio(modeInputs, 'hourly');
    if (next === currentMode) return;
    var amount = parseFloat(String(amountInput && amountInput.value).replace(/,/g, ''));
    var h = readVal(hoursInput, 0, 100, 0);
    var days = Math.round(readVal(daysInput, 1, 7, 5));
    var include = readRadio(holidayInputs, 'include') === 'include';
    if (isFinite(amount) && amount > 0 && h > 0) {
      var r = computeAll(currentMode, amount, h, days, include);
      var converted = r.hourly;
      if (next === 'daily') converted = r.daily;
      else if (next === 'weekly') converted = include ? r.weeklyIncl : r.weeklyExcl;
      else if (next === 'monthly') converted = include ? r.monthlyIncl : r.monthlyExcl;
      else if (next === 'annual') converted = include ? r.annualIncl : r.annualExcl;
      amountInput.value = String(Math.round(converted));
    }
    currentMode = next;
    render();
  }

  for (var i = 0; i < modeInputs.length; i++) modeInputs[i].addEventListener('change', onModeChange);
  for (var j = 0; j < holidayInputs.length; j++) holidayInputs[j].addEventListener('change', render);
  [amountInput, hoursInput, daysInput].forEach(function (el) {
    if (!el) return;
    el.addEventListener('input', render);
    el.addEventListener('change', render);
  });
  if (minBtn) {
    minBtn.addEventListener('click', function () {
      currentMode = 'hourly';
      for (var k = 0; k < modeInputs.length; k++) modeInputs[k].checked = modeInputs[k].value === 'hourly';
      amountInput.value = String(MIN_WAGE);
      hoursInput.value = '40';
      daysInput.value = '5';
      for (var m = 0; m < holidayInputs.length; m++) holidayInputs[m].checked = holidayInputs[m].value === 'include';
      render();
    });
  }
  doc.addEventListener('langchange', render);

  T.rememberInputs('wage', doc.querySelector('.tool-card'), resetBtn, function () { currentMode = readRadio(modeInputs, 'hourly'); updateLabels(); render(); });
  T.setupCopyButton(copyBtn, copyMsg, function () { return lastSummary; });

  currentMode = readRadio(modeInputs, 'hourly');
  updateLabels();
  render();

  window.WageCalc = {
    MIN_WAGE: MIN_WAGE, holidayHours: holidayHours, monthlyHoursIncl: monthlyHoursIncl, computeAll: computeAll
  };
})();
