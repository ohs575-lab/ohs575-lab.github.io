/* 연차수당·연차 발생일수 계산기 — 근로기준법 제60조, 시행령 제6조(통상임금), 209시간 기준 (브라우저 로컬 계산) */
(function () {
  'use strict';
  var T = window.Tools;
  var doc = document;

  /* ---------- 기준 ---------- */
  var RULE = {
    weeklyHolidayMinHours: 15,   // 4주 평균 주 소정근로시간 15시간 미만은 연차휴가 미적용(근로기준법 제18조 제3항)
    firstYearMonthlyDays: 1,     // 1년 미만: 1개월 개근 시 1일 (최대 11일)
    firstYearMax: 11,
    baseDays: 15,                // 1년 이상 80% 이상 출근: 15일
    extraPerTwoYears: 1,         // 최초 1년 초과 계속 근로연수 매 2년마다 1일 가산
    maxDays: 25
  };

  function clamp(n, lo, hi) {
    if (!isFinite(n)) return lo;
    return Math.max(lo, Math.min(hi, n));
  }

  /**
   * 월 통상임금 산정 기준시간 수
   * = (주 소정근로시간 + 주휴시간) × (365 ÷ 7 ÷ 12), 주휴시간 = 주 소정근로시간 ÷ 5 (주 5일 기준)
   * 주 40시간 → (40+8) × 365 ÷ 7 ÷ 12 = 208.57 → 반올림 209시간 (고용노동부 실무 기준)
   */
  function monthHours(weeklyHours) {
    var w = clamp(Number(weeklyHours) || 0, 0, 60);
    var holiday = w >= RULE.weeklyHolidayMinHours ? w / 5 : 0;
    return Math.round((w + holiday) * 365 / 7 / 12);
  }

  /**
   * 연차수당(세전) 계산
   * opts: { monthlyWage(원), weeklyHours, dailyHours(1일 소정근로시간), unusedDays }
   * 통상시급 = 월 통상임금 ÷ 월 산정 기준시간 수
   * 1일 통상임금 = 통상시급 × 1일 소정근로시간
   * 연차수당 = 1일 통상임금 × 미사용 연차일수 (원 미만 절사)
   */
  function computeAllowance(opts) {
    var monthlyWage = Math.max(0, Math.round(Number(opts.monthlyWage) || 0));
    var weekly = clamp(Number(opts.weeklyHours) || 40, 1, 60);
    var daily = clamp(Number(opts.dailyHours) || 8, 1, 12);
    var unused = clamp(Number(opts.unusedDays) || 0, 0, 40);
    var mh = monthHours(weekly);
    var hourly = mh > 0 ? monthlyWage / mh : 0;
    var dailyWage = Math.floor(hourly * daily + 1e-6);
    var total = Math.floor(dailyWage * unused + 1e-6);
    return {
      monthlyWage: monthlyWage, weeklyHours: weekly, dailyHours: daily, unusedDays: unused,
      monthHours: mh, hourlyWage: hourly, dailyWage: dailyWage, total: total,
      eligible: weekly >= RULE.weeklyHolidayMinHours
    };
  }

  /* ---------- 날짜 계산 ---------- */
  function parseYMD(str) {
    var m = /^(\d{4})-(\d{1,2})-(\d{1,2})$/.exec(String(str || '').trim());
    if (!m) return null;
    var y = parseInt(m[1], 10), mo = parseInt(m[2], 10), d = parseInt(m[3], 10);
    if (mo < 1 || mo > 12 || d < 1 || d > 31) return null;
    var t = Date.UTC(y, mo - 1, d);
    var dt = new Date(t);
    if (dt.getUTCFullYear() !== y || dt.getUTCMonth() !== mo - 1 || dt.getUTCDate() !== d) return null;
    return { y: y, m: mo, d: d, t: t };
  }
  function daysInMonth(y, m) { // m: 1~12
    return new Date(Date.UTC(y, m, 0)).getUTCDate();
  }
  /** start에 n개월을 더한 날짜 (그 달에 없는 일자는 말일로 맞춤) */
  function addMonthsClamped(a, n) {
    var total = (a.m - 1) + n;
    var y = a.y + Math.floor(total / 12);
    var m = ((total % 12) + 12) % 12 + 1;
    var d = Math.min(a.d, daysInMonth(y, m));
    return { y: y, m: m, d: d, t: Date.UTC(y, m - 1, d) };
  }
  /** start일로부터 asOf까지 지난 만 년/월/일 (입사일 기준 주년 계산) */
  function elapsedYMD(a, b) {
    var totalMonths = (b.y - a.y) * 12 + (b.m - a.m);
    if (addMonthsClamped(a, totalMonths).t > b.t) totalMonths -= 1;
    if (totalMonths < 0) totalMonths = 0;
    var anchor = addMonthsClamped(a, totalMonths);
    var years = Math.floor(totalMonths / 12);
    var months = totalMonths % 12;
    var days = Math.round((b.t - anchor.t) / 86400000);
    var totalDays = Math.round((b.t - a.t) / 86400000);
    return { years: years, months: months, days: days, totalDays: totalDays };
  }

  /** 근로기준법 제60조 입사일 기준 연차 발생일수 */
  function leaveDaysFor(years, months) {
    if (years >= 1) {
      var add = Math.floor((years - 1) / 2);
      return Math.min(RULE.maxDays, RULE.baseDays + add * RULE.extraPerTwoYears);
    }
    return Math.min(RULE.firstYearMax, Math.max(0, months));
  }

  /**
   * 입사일·기준일로 연차 발생일수 계산 (입사일 기준)
   * 반환: { valid, years, months, days, totalDays, leaveDays, phase: 'under1y'|'over1y' }
   */
  function computeAccrual(startStr, asOfStr) {
    var a = parseYMD(startStr), b = parseYMD(asOfStr);
    if (!a || !b) return { valid: false, reason: 'format' };
    if (b.t < a.t) return { valid: false, reason: 'order' };
    var e = elapsedYMD(a, b);
    var leave = leaveDaysFor(e.years, e.months);
    return {
      valid: true, years: e.years, months: e.months, days: e.days, totalDays: e.totalDays,
      leaveDays: leave, phase: e.years >= 1 ? 'over1y' : 'under1y'
    };
  }

  /* ---------- DOM ---------- */
  var wageInput = doc.getElementById('wageInput');
  var weeklyInput = doc.getElementById('weeklyInput');
  var dailyInput = doc.getElementById('dailyInput');
  var unusedInput = doc.getElementById('unusedInput');
  var startInput = doc.getElementById('startDateInput');
  var asOfInput = doc.getElementById('asOfDateInput');
  var out = doc.getElementById('resultArea');
  var out2 = doc.getElementById('accrualArea');
  var alertEl = doc.getElementById('alert');
  var alertEl2 = doc.getElementById('alert2');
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
  function fmtNum(n, dp) {
    var v = Number(n) || 0;
    return v.toLocaleString('en-US', { minimumFractionDigits: dp || 0, maximumFractionDigits: dp || 0 });
  }
  function fmtManInput(n) { return Number(n).toLocaleString('en-US'); }

  function readValues() {
    var wageMan = parseFloat(String(wageInput.value).replace(/,/g, ''));
    if (!isFinite(wageMan) || wageMan < 0) wageMan = 0;
    var weekly = parseFloat(weeklyInput.value);
    if (!isFinite(weekly) || weekly <= 0) weekly = 40;
    if (weekly > 60) weekly = 60;
    var daily = parseFloat(dailyInput.value);
    if (!isFinite(daily) || daily <= 0) daily = 8;
    if (daily > 12) daily = 12;
    var unused = parseFloat(unusedInput.value);
    if (!isFinite(unused) || unused < 0) unused = 0;
    if (unused > 40) unused = 40;
    return { wageMan: wageMan, weekly: weekly, daily: daily, unused: unused };
  }

  function renderAllowance() {
    var v = readValues();
    if (!v.wageMan) {
      out.innerHTML = '';
      lastSummary = '';
      if (actionsEl) actionsEl.hidden = true;
      T.showAlert(alertEl, '');
      renderAccrual();
      return;
    }
    var r = computeAllowance({
      monthlyWage: Math.round(v.wageMan * 10000), weeklyHours: v.weekly, dailyHours: v.daily, unusedDays: v.unused
    });
    if (!r.eligible) {
      T.showAlert(alertEl, L('4주 평균 주 소정근로시간이 15시간 미만이면 연차유급휴가가 적용되지 않습니다(근로기준법 제18조 제3항).', 'Annual paid leave does not apply when average weekly hours are under 15 (Labour Standards Act Art. 18(3)).'));
    } else {
      T.showAlert(alertEl, '');
    }

    var html = '';
    html += '<div class="big-result">';
    html += '<div class="big-label">' + L('미사용 연차수당 (세전)', 'Unused annual leave allowance (gross)') + '</div>';
    html += '<div class="big-value" id="leaveTotalValue">' + fmtWon(r.total) + '</div>';
    html += '<div class="big-sub">' + L('미사용 연차', 'Unused leave') + ' <strong>' + fmtNum(r.unusedDays, (r.unusedDays % 1 ? 1 : 0)) + L('일', ' days') + '</strong> × ' +
      L('1일 통상임금', 'daily ordinary wage') + ' <strong>' + fmtWon(r.dailyWage) + '</strong></div>';
    html += '</div>';

    html += '<div class="table-wrap"><table class="data-table" aria-label="' + L('연차수당 계산 내역', 'Annual leave allowance breakdown') + '">';
    html += '<thead><tr><th>' + L('계산 단계', 'Step') + '</th><th>' + L('값', 'Value') + '</th><th>' + L('적용 기준', 'Basis') + '</th></tr></thead><tbody>';
    html += '<tr><td>' + L('월 통상임금', 'Monthly ordinary wage') + '</td><td>' + fmtWon(r.monthlyWage) + '</td><td>' + L('기본급 + 매달 고정적으로 지급되는 수당', 'Base salary + fixed monthly allowances') + '</td></tr>';
    html += '<tr><td>' + L('월 통상임금 산정시간', 'Monthly hours') + '</td><td>' + r.monthHours + L('시간', ' h') + '</td><td>' + L('(주 ' + fmtNum(r.weeklyHours, 1) + 'h + 주휴 ' + fmtNum(r.weeklyHours / 5, 1) + 'h) × 365 ÷ 7 ÷ 12', '(weekly ' + fmtNum(r.weeklyHours, 1) + 'h + holiday ' + fmtNum(r.weeklyHours / 5, 1) + 'h) × 365 ÷ 7 ÷ 12') + '</td></tr>';
    html += '<tr><td>' + L('통상시급', 'Hourly ordinary wage') + '</td><td>' + fmtWon(Math.floor(r.hourlyWage + 1e-6)) + '</td><td>' + L('월 통상임금 ÷ ' + r.monthHours + '시간', 'monthly wage ÷ ' + r.monthHours + ' h') + '</td></tr>';
    html += '<tr><td>' + L('1일 통상임금', 'Daily ordinary wage') + '</td><td>' + fmtWon(r.dailyWage) + '</td><td>' + L('통상시급 × 1일 소정근로 ' + fmtNum(r.dailyHours, 1) + '시간', 'hourly × ' + fmtNum(r.dailyHours, 1) + ' h/day') + '</td></tr>';
    html += '</tbody><tfoot><tr><td>' + L('연차수당 합계 (세전)', 'Total allowance (gross)') + '</td><td>' + fmtWon(r.total) + '</td><td>' + L('1일 통상임금 × ' + fmtNum(r.unusedDays, (r.unusedDays % 1 ? 1 : 0)) + '일', 'daily × ' + fmtNum(r.unusedDays, (r.unusedDays % 1 ? 1 : 0)) + ' days') + '</td></tr></tfoot></table></div>';
    html += '<p class="table-caption">' + L('원 미만은 절사했습니다. 통상임금은 기본급과 매월 정기적·일률적으로 지급되는 수당(직책수당·근속수당 등)을 합친 금액으로 넣으세요. 상여금·성과급처럼 지급 조건이 있는 수당은 통상임금이 아닐 수 있습니다.', 'Rounded down to the won. Enter base pay plus allowances paid regularly and uniformly each month. Conditionally paid bonuses may not count as ordinary wage.') + '</p>';

    // 미사용 일수별 참고 표
    html += '<h2 style="font-size:1.05rem;margin:22px 0 0">' + L('미사용 일수별 금액 참고', 'By number of unused days') + '</h2>';
    html += '<div class="table-wrap"><table class="data-table" aria-label="' + L('미사용 일수별 연차수당', 'Allowance by unused days') + '">';
    html += '<thead><tr><th>' + L('미사용 연차', 'Unused days') + '</th><th>1' + L('일', ' day') + '</th><th>3' + L('일', ' days') + '</th><th>5' + L('일', ' days') + '</th><th>10' + L('일', ' days') + '</th><th>15' + L('일', ' days') + '</th></tr></thead><tbody><tr>';
    html += '<td>' + L('연차수당 (세전)', 'Allowance') + '</td>';
    [1, 3, 5, 10, 15].forEach(function (d) {
      html += '<td>' + fmtWon(Math.floor(r.dailyWage * d + 1e-6)) + '</td>';
    });
    html += '</tr></tbody></table></div>';
    html += '<p class="table-caption">' + L('1일 통상임금 ' + fmtWon(r.dailyWage) + ' 기준. 세금과 4대보험은 급여에 합산해 원천징수되므로 위 금액은 세전 금액입니다.', 'Based on a daily ordinary wage of ' + fmtWon(r.dailyWage) + '. Tax and insurance are withheld with your salary, so this is a gross amount.') + '</p>';

    if (r.eligible) {
      out.innerHTML = html;
      lastSummary = L(
        '[연차수당 계산기] 월 통상임금 ' + fmtManInput(v.wageMan) + '만 원 · 주 ' + fmtNum(r.weeklyHours, 1) + '시간 · 1일 ' + fmtNum(r.dailyHours, 1) + '시간 · 미사용 ' + fmtNum(r.unusedDays, 1) + '일 → 통상시급 ' + fmtWon(Math.floor(r.hourlyWage + 1e-6)) + ' · 1일 통상임금 ' + fmtWon(r.dailyWage) + ' · 연차수당 ' + fmtWon(r.total) + ' (세전) | https://ohs575-lab.github.io/tools/annual-leave-allowance-calculator.html',
        '[Annual Leave Allowance Calculator] monthly ordinary wage ' + fmtManInput(v.wageMan) + '×10k KRW · ' + fmtNum(r.weeklyHours, 1) + ' h/week · ' + fmtNum(r.unusedDays, 1) + ' unused days → hourly ' + fmtWon(Math.floor(r.hourlyWage + 1e-6)) + ' · daily ' + fmtWon(r.dailyWage) + ' · allowance ' + fmtWon(r.total) + ' (gross) | https://ohs575-lab.github.io/tools/annual-leave-allowance-calculator.html'
      );
      if (actionsEl) actionsEl.hidden = false;
    } else {
      out.innerHTML = '';
      lastSummary = '';
      if (actionsEl) actionsEl.hidden = true;
    }
    renderAccrual();
  }

  function renderAccrual() {
    if (!out2) return;
    var a = computeAccrual(startInput.value, asOfInput.value);
    if (!a.valid) {
      out2.innerHTML = '';
      T.showAlert(alertEl2, a.reason === 'order'
        ? L('기준일은 입사일보다 뒤 날짜여야 합니다.', 'The reference date must be after the start date.')
        : L('입사일과 기준일을 모두 입력해 주세요.', 'Enter both the start date and the reference date.'));
      return;
    }
    T.showAlert(alertEl2, '');
    var html = '';
    html += '<div class="big-result">';
    html += '<div class="big-label">' + L('입사일 기준 연차 발생일수', 'Annual leave days (from start date)') + '</div>';
    html += '<div class="big-value" id="leaveDaysValue">' + fmtNum(a.leaveDays, 0) + L('일', ' days') + '</div>';
    html += '<div class="big-sub">' + L('근속', 'Tenure') + ' <strong>' + a.years + L('년 ', 'y ') + a.months + L('개월 ', 'm ') + a.days + L('일', 'd') + '</strong> (' + fmtNum(a.totalDays, 0) + L('일', ' days') + ')</div>';
    html += '</div>';
    html += '<div class="table-wrap"><table class="data-table" aria-label="' + L('근속연수별 연차 발생일수', 'Annual leave by tenure') + '">';
    html += '<thead><tr><th>' + L('근속연수', 'Tenure') + '</th><th>1' + L('년차', 'yr') + '</th><th>2' + L('년차', 'yr') + '</th><th>3' + L('년차', 'yr') + '</th><th>4' + L('년차', 'yr') + '</th><th>5' + L('년차', 'yr') + '</th><th>10' + L('년차', 'yr') + '</th><th>15' + L('년차', 'yr') + '</th><th>21' + L('년차~', 'yr+') + '</th></tr></thead><tbody><tr>';
    html += '<td>' + L('발생일수', 'Days') + '</td>';
    [1, 2, 3, 4, 5, 10, 15, 21].forEach(function (yr) {
      html += '<td>' + leaveDaysFor(yr, 0) + '</td>';
    });
    html += '</tr></tbody></table></div>';
    html += '<p class="table-caption">' + L(
      a.phase === 'under1y'
        ? '입사 1년 미만: 1개월 개근마다 1일(최대 11일)이 발생합니다. 지금까지 ' + a.months + '개월을 채워 ' + a.leaveDays + '일이 발생한 것으로 계산했습니다.'
        : '1년 이상 80% 이상 출근: 15일 + 최초 1년 초과 계속 근로연수 매 2년마다 1일(최대 25일). 현재 ' + a.years + '년 차로 ' + a.leaveDays + '일이 발생합니다.',
      a.phase === 'under1y'
        ? 'Under 1 year: 1 day per full month of attendance (up to 11). ' + a.months + ' completed months give ' + a.leaveDays + ' days.'
        : '1 year or more with 80%+ attendance: 15 days plus 1 day per 2 extra years of service (up to 25). At ' + a.years + ' years you accrue ' + a.leaveDays + ' days.') + '</p>';
    html += '<p class="table-caption">' + L('입사일 기준 계산입니다. 회사가 회계연도(1월 1일) 기준으로 일괄 부여하면 첫해는 비례(15일 × 재직일수 ÷ 연간소정근로일수)로 계산하고, 퇴직할 때 입사일 기준 법정 일수보다 적으면 차이를 연차수당으로 정산해야 합니다.', 'Calculated on the start date. If a company grants leave by calendar year, the first year is prorated and any shortfall against the start-date entitlement must be settled at exit.') + '</p>';
    out2.innerHTML = html;
  }

  [wageInput, weeklyInput, dailyInput, unusedInput].forEach(function (el) {
    if (!el) return;
    el.addEventListener('input', renderAllowance);
    el.addEventListener('change', renderAllowance);
  });
  [startInput, asOfInput].forEach(function (el) {
    if (!el) return;
    el.addEventListener('input', renderAccrual);
    el.addEventListener('change', renderAccrual);
  });
  doc.addEventListener('langchange', function () { renderAllowance(); });

  if (wageInput && !wageInput.value) wageInput.value = '350';
  if (weeklyInput && !weeklyInput.value) weeklyInput.value = '40';
  if (dailyInput && !dailyInput.value) dailyInput.value = '8';
  if (unusedInput && !unusedInput.value) unusedInput.value = '5';
  if (asOfInput && !asOfInput.value) {
    var now = new Date();
    asOfInput.value = now.getFullYear() + '-' + ('0' + (now.getMonth() + 1)).slice(-2) + '-' + ('0' + now.getDate()).slice(-2);
  }

  T.rememberInputs('annual-leave', doc.querySelector('.tool-card'), resetBtn, function () {
    if (asOfInput && !asOfInput.value) {
      var now = new Date();
      asOfInput.value = now.getFullYear() + '-' + ('0' + (now.getMonth() + 1)).slice(-2) + '-' + ('0' + now.getDate()).slice(-2);
    }
    renderAllowance();
  });
  T.setupCopyButton(copyBtn, copyMsg, function () { return lastSummary; });
  renderAllowance();

  window.AnnualLeaveCalc = {
    RULE: RULE, monthHours: monthHours, computeAllowance: computeAllowance,
    computeAccrual: computeAccrual, leaveDaysFor: leaveDaysFor, elapsedYMD: elapsedYMD
  };
})();
