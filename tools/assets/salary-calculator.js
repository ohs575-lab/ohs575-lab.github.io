/* 연봉·월급 실수령액 계산기 (2026년 요율 · 2026.3.1. 이후 근로소득 간이세액표, 브라우저 로컬 계산) */
(function () {
  'use strict';
  var T = window.Tools;
  var doc = document;

  /* ---------- 2026년 대한민국 공제 기준 (기준일 2026-12) ---------- */
  var RATE = {
    npsEmployee: 0.0475,          // 국민연금 근로자 4.75% (총 9.5%, 2026년 연금개혁 1단계)
    npsMinBase: 410000,           // 기준소득월액 하한 (2026.7.1~2027.6.30)
    npsMaxBase: 6590000,          // 기준소득월액 상한
    healthEmployee: 0.03595,      // 건강보험 근로자 3.595% (총 7.19%의 50%)
    healthMin: 10080,             // 보수월액보험료 하한 20,160원의 근로자 몫 (10,080원)
    healthMax: 4591740,           // 보수월액보험료 상한 9,183,480원의 근로자 몫
    ltcRatio: 0.9448 / 7.19,      // 장기요양보험료 = 건강보험료 × 0.9448% / 7.19% (약 13.14%)
    eiEmployee: 0.009,            // 고용보험(실업급여) 근로자 0.9% (총 1.8%)
    localRate: 0.1                // 지방소득세 = 소득세의 10%
  };
  var TABLE = window.SALARY_TAX_TABLE_2026 || null;
  var ROWS = null;

  function loadRows() {
    if (ROWS || !TABLE) return ROWS;
    var arr = TABLE.csv.split(',');
    var out = new Array(arr.length);
    for (var i = 0; i < arr.length; i++) out[i] = parseInt(arr[i], 10) || 0;
    ROWS = out;
    return ROWS;
  }
  // 10,000천원(월 1,000만원) 초과 구간 세액 (간이세액표 비고 6호)
  var TOP_ROW = [1507400, 1431570, 1200840, 1170840, 1140840, 1110840, 1080840, 1050840, 1020840, 990840, 960840];

  function bracketTax(fam, m) {
    var b = TOP_ROW[Math.min(fam, 11) - 1];
    var over = m - 10000000;
    var v;
    if (m <= 14000000) v = b + over * 0.98 * 0.35 + 25000;
    else if (m <= 28000000) v = b + 1397000 + (m - 14000000) * 0.98 * 0.38;
    else if (m <= 30000000) v = b + 6610600 + (m - 28000000) * 0.98 * 0.40;
    else if (m <= 45000000) v = b + 7394600 + (m - 30000000) * 0.40;
    else if (m <= 87000000) v = b + 13394600 + (m - 45000000) * 0.42;
    else v = b + 31034600 + (m - 87000000) * 0.45;
    return Math.floor(v / 10) * 10;
  }

  function familyTax(fam, m) {
    if (fam <= 11) return familyTax11(fam, m);
    var t11 = familyTax11(11, m), t10 = familyTax11(10, m);
    return Math.max(0, t11 - (t10 - t11) * (fam - 11));
  }

  function familyTax11(fam, m) {
    var rows = loadRows();
    if (!rows) return 0;
    var col = fam - 1;
    if (m < 770000) return 0;
    if (m > 10000000) return bracketTax(fam, m);
    if (m === 10000000) return TOP_ROW[Math.min(fam, 11) - 1];
    var k = Math.floor(m / 1000); // 천원 미만 절사
    var start, step, segBase;
    if (k < 1500) { start = 770; step = 5; segBase = 0; }
    else if (k < 3000) { start = 1500; step = 10; segBase = 146; }
    else { start = 3000; step = 20; segBase = 296; }
    var idx = segBase + Math.floor((k - start) / step);
    if (idx < 0) idx = 0;
    if (idx > 645) idx = 645;
    return rows[idx * 11 + col];
  }

  function childCredit(children) {
    if (children <= 0) return 0;
    if (children === 1) return 20830;
    if (children === 2) return 45830;
    return 45830 + 33330 * (children - 2);
  }

  // 월 소득세(원천징수세액) — 자녀 공제 반영, 8세 이상 20세 이하 자녀 기준
  function monthlyIncomeTax(taxableMonthly, family, children) {
    var fam = Math.max(1, Math.min(20, Math.round(family) || 1));
    var tax = familyTax(fam, taxableMonthly);
    if (children > 0) tax = Math.max(0, tax - childCredit(children));
    return Math.floor(tax);
  }

  // 부동소수점 오차(예: 2,800,000 × 0.009 = 25199.999…)로 10원이 덜 깎이지 않도록 아주 작은 값을 더합니다.
  function floor10(n) { return Math.floor((n + 1e-6) / 10) * 10; }

  /* 한 사람(월 급여 기준)의 공제 내역 */
  function compute(monthlyGross, nonTaxMonthly, family, children) {
    var taxable = Math.max(0, monthlyGross - nonTaxMonthly);

    // 국민연금: 기준소득월액(천원 미만 절사) × 4.75%, 상·하한 적용
    var npsBase = Math.floor(taxable / 1000) * 1000;
    if (npsBase < RATE.npsMinBase) npsBase = RATE.npsMinBase;
    if (npsBase > RATE.npsMaxBase) npsBase = RATE.npsMaxBase;
    var nps = floor10(npsBase * RATE.npsEmployee);

    // 건강보험: 보수월액 × 3.595%, 상·하한 적용
    var health = floor10(taxable * RATE.healthEmployee);
    if (health > RATE.healthMax) health = RATE.healthMax;
    if (health < RATE.healthMin) health = RATE.healthMin;

    // 장기요양: 건강보험료 × 0.9448% / 7.19%
    var ltc = floor10(health * RATE.ltcRatio);

    // 고용보험: 보수월액 × 0.9% (실업급여 근로자 몫)
    var ei = floor10(taxable * RATE.eiEmployee);

    // 소득세: 2026년 근로소득 간이세액표(비과세 제외 월급여 기준)
    var incomeTax = monthlyIncomeTax(taxable, family, children);
    // 지방소득세: 소득세의 10%
    var localTax = floor10(incomeTax * RATE.localRate);

    var total = nps + health + ltc + ei + incomeTax + localTax;
    return {
      monthlyGross: monthlyGross, nonTax: nonTaxMonthly, taxable: taxable,
      nps: nps, health: health, ltc: ltc, ei: ei, incomeTax: incomeTax, localTax: localTax,
      total: total, net: monthlyGross - total
    };
  }

  /* ---------- DOM ---------- */
  var modeInputs = doc.querySelectorAll('input[name="salMode"]');
  var salaryInput = doc.getElementById('salaryInput');
  var nonTaxInput = doc.getElementById('nonTaxInput');
  var familyInput = doc.getElementById('familyInput');
  var childInput = doc.getElementById('childInput');
  var salaryHint = doc.getElementById('salaryHint');
  var out = doc.getElementById('resultArea');
  var alertEl = doc.getElementById('alert');
  var actionsEl = doc.getElementById('resultActions');
  var copyBtn = doc.getElementById('copyResultBtn');
  var copyMsg = doc.getElementById('copyResultMsg');
  var resetBtn = doc.getElementById('resetInputsBtn');
  var lastSummary = '';
  var currentMode = 'annual';

  function L(ko, en) { return T.getLang() === 'en' ? en : ko; }
  function fmtWon(n) {
    var s = Math.round(n).toLocaleString('en-US');
    return T.getLang() === 'en' ? '₩' + s : s + '원';
  }
  function fmtMan(n) { return n.toLocaleString('en-US'); }

  function readMode() {
    for (var i = 0; i < modeInputs.length; i++) if (modeInputs[i].checked) return modeInputs[i].value;
    return 'annual';
  }

  function readValues() {
    var raw = parseFloat(String(salaryInput.value).replace(/,/g, ''));
    if (!isFinite(raw) || raw <= 0) raw = 0;
    var nonTaxMan = parseFloat(nonTaxInput.value);
    if (!isFinite(nonTaxMan) || nonTaxMan < 0) nonTaxMan = 0;
    if (nonTaxMan > 200) nonTaxMan = 200; // 월 비과세 상한(여러 항목 합계 기준 안전 상한)
    var family = parseInt(familyInput.value, 10);
    if (!isFinite(family) || family < 1) family = 1;
    if (family > 11) family = 11;
    var children = parseInt(childInput.value, 10);
    if (!isFinite(children) || children < 0) children = 0;
    if (children > family - 1) children = Math.max(0, family - 1);
    if (children > 10) children = 10;
    return { mode: readMode(), raw: raw, nonTaxMan: nonTaxMan, family: family, children: children };
  }

  function syncFamilyLimits(v) {
    familyInput.value = v.family;
    childInput.value = v.children;
    childInput.max = String(Math.max(0, v.family - 1));
  }

  function render() {
    var v = readValues();
    syncFamilyLimits(v);
    if (!v.raw) {
      out.innerHTML = '';
      lastSummary = '';
      if (actionsEl) actionsEl.hidden = true;
      salaryHint.textContent = '';
      T.showAlert(alertEl, '');
      return;
    }
    T.showAlert(alertEl, '');

    var won = v.raw * 10000;
    var monthlyGross = v.mode === 'annual' ? Math.round(won / 12) : Math.round(won);
    var annualGross = v.mode === 'annual' ? Math.round(won) : Math.round(won * 12);
    var nonTax = Math.round(v.nonTaxMan * 10000);

    salaryHint.textContent = v.mode === 'annual'
      ? L('월 환산 급여 ' + fmtWon(monthlyGross) + ' (연봉 ÷ 12)', 'Monthly before tax: ' + fmtWon(monthlyGross) + ' (annual ÷ 12)')
      : L('연 환산 급여 ' + fmtWon(annualGross) + ' (월급 × 12)', 'Annual before tax: ' + fmtWon(annualGross) + ' (monthly × 12)');

    if (nonTax >= monthlyGross) {
      T.showAlert(alertEl, L('비과세액이 월 급여보다 크거나 같습니다. 비과세액을 확인해 주세요.', 'Your tax-free allowance is equal to or larger than the monthly salary. Please check it.'));
      out.innerHTML = '';
      lastSummary = '';
      if (actionsEl) actionsEl.hidden = true;
      return;
    }

    var r = compute(monthlyGross, nonTax, v.family, v.children);
    var pct = monthlyGross > 0 ? (r.total / monthlyGross * 100) : 0;
    var annualNet = r.net * 12;
    var annualTotal = r.total * 12;

    var html = '';
    html += '<div class="big-result">';
    html += '<div class="big-label">' + L('예상 월 실수령액', 'Estimated monthly take-home pay') + '</div>';
    html += '<div class="big-value" id="netValue">' + fmtWon(r.net) + '</div>';
    html += '<div class="big-sub">' + L('세전 월급', 'Gross monthly') + ' <strong>' + fmtWon(r.monthlyGross) + '</strong> · ' +
      L('공제 합계', 'Total deductions') + ' <strong>' + fmtWon(r.total) + '</strong> (' + L('공제율', 'rate') + ' ' + pct.toFixed(1) + '%) · ' +
      L('연간 실수령', 'Yearly net') + ' <strong>' + fmtWon(annualNet) + '</strong></div>';
    html += '</div>';

    // 항목별 공제 내역
    var rows = [
      [L('국민연금', 'National Pension'), r.nps, L('기준소득월액의 4.75%', '4.75% of standard monthly income')],
      [L('건강보험', 'Health Insurance'), r.health, L('보수월액의 3.595%', '3.595% of monthly wage')],
      [L('장기요양보험', 'Long-term Care'), r.ltc, L('건강보험료의 13.14% (0.9448%÷7.19%)', '13.14% of health premium')],
      [L('고용보험', 'Employment Insurance'), r.ei, L('보수월액의 0.9% (실업급여)', '0.9% of monthly wage (unemployment)')],
      [L('소득세', 'Income Tax'), r.incomeTax, L('2026년 근로소득 간이세액표', '2026 simplified withholding table')],
      [L('지방소득세', 'Local Income Tax'), r.localTax, L('소득세의 10%', '10% of income tax')]
    ];
    html += '<div class="table-wrap"><table class="data-table" aria-label="' + L('공제 내역', 'Deduction breakdown') + '">';
    html += '<thead><tr><th>' + L('공제 항목', 'Deduction') + '</th><th>' + L('월 공제액', 'Per month') + '</th><th>' + L('연간', 'Per year') + '</th><th>' + L('적용 기준', 'Basis') + '</th></tr></thead><tbody>';
    for (var i = 0; i < rows.length; i++) {
      html += '<tr><td>' + rows[i][0] + '</td><td>' + fmtWon(rows[i][1]) + '</td><td>' + fmtWon(rows[i][1] * 12) + '</td><td class="rate">' + rows[i][2] + '</td></tr>';
    }
    html += '</tbody><tfoot><tr><td>' + L('공제 합계', 'Total deductions') + '</td><td>' + fmtWon(r.total) + '</td><td>' + fmtWon(annualTotal) + '</td><td></td></tr>';
    html += '<tr><td>' + L('실수령액', 'Take-home pay') + '</td><td>' + fmtWon(r.net) + '</td><td>' + fmtWon(annualNet) + '</td><td></td></tr></tfoot></table></div>';
    html += '<p class="table-caption">' + L('비과세액 월 ' + fmtMan(v.nonTaxMan) + '만원 반영 · 과세 월급여 ' + fmtWon(r.taxable) + ' · 공제대상가족 ' + v.family + '명(본인 포함) · 20세 이하 자녀 ' + v.children + '명',
      'Tax-free allowance ' + fmtMan(v.nonTaxMan) + ' × 10,000 KRW/month · taxable monthly wage ' + fmtWon(r.taxable) + ' · dependents (incl. self): ' + v.family + ' · children under 20: ' + v.children) + '</p>';

    // 연봉 구간별 비교 미니 표
    var tiers = [3000, 4000, 5000, 6000, 7000, 8000, 10000, 12000];
    var curAnnualMan = annualGross / 10000;
    var nearest = 0, best = Infinity;
    for (var t = 0; t < tiers.length; t++) {
      var d = Math.abs(tiers[t] - curAnnualMan);
      if (d < best) { best = d; nearest = t; }
    }
    html += '<h2 style="font-size:1.05rem;margin:22px 0 0">' + L('연봉 구간별 비교 (같은 조건)', 'Compare by salary (same settings)') + '</h2>';
    html += '<div class="table-wrap"><table class="data-table" aria-label="' + L('연봉 구간별 실수령액 비교', 'Take-home pay by salary bracket') + '">';
    html += '<thead><tr><th>' + L('연봉 (세전)', 'Annual salary (gross)') + '</th><th>' + L('월 실수령액', 'Monthly net') + '</th><th>' + L('연 실수령액', 'Yearly net') + '</th><th>' + L('공제율', 'Deduction rate') + '</th></tr></thead><tbody>';
    for (var j = 0; j < tiers.length; j++) {
      var m = Math.round(tiers[j] * 10000 / 12);
      if (nonTax >= m) continue;
      var rr = compute(m, nonTax, v.family, v.children);
      html += '<tr class="' + (j === nearest ? 'is-current' : '') + '">';
      html += '<td>' + L((tiers[j] / 10000 >= 1 ? (tiers[j] / 10000) + '억 원' : fmtMan(tiers[j]) + '만원'), '₩' + (tiers[j] * 10000).toLocaleString('en-US')) + '</td>';
      html += '<td>' + fmtWon(rr.net) + '</td><td>' + fmtWon(rr.net * 12) + '</td><td>' + (rr.total / m * 100).toFixed(1) + '%</td></tr>';
    }
    html += '</tbody></table></div>';
    html += '<p class="table-caption">' + L('비과세 월 ' + fmtMan(v.nonTaxMan) + '만원, 공제대상가족 ' + v.family + '명, 20세 이하 자녀 ' + v.children + '명 기준을 모든 구간에 똑같이 적용했습니다.', 'Every row uses the same assumptions: ' + fmtMan(v.nonTaxMan) + ' × 10,000 KRW tax-free per month, ' + v.family + ' dependents, ' + v.children + ' child(ren) under 20.') + '</p>';

    out.innerHTML = html;

    lastSummary = L(
      '[실수령액 계산기] ' + (v.mode === 'annual' ? '연봉 ' + fmtMan(v.raw) + '만 원' : '월급 ' + fmtMan(v.raw) + '만 원') + ' · 비과세 월 ' + fmtMan(v.nonTaxMan) + '만 원 · 가족 ' + v.family + '명 · 자녀 ' + v.children + '명 → 월 실수령 ' + fmtWon(r.net) + ' · 월 공제 ' + fmtWon(r.total) + ' (' + pct.toFixed(1) + '%) · 연 실수령 ' + fmtWon(annualNet) + ' | https://ohs575-lab.github.io/tools/salary-calculator.html',
      '[Take-Home Pay] ' + (v.mode === 'annual' ? 'annual ' + fmtMan(v.raw) + '×10k KRW' : 'monthly ' + fmtMan(v.raw) + '×10k KRW') + ' · tax-free ' + fmtMan(v.nonTaxMan) + '×10k/mo · ' + v.family + ' dependents · ' + v.children + ' children → monthly net ' + fmtWon(r.net) + ' · deductions ' + fmtWon(r.total) + ' (' + pct.toFixed(1) + '%) · yearly net ' + fmtWon(annualNet) + ' | https://ohs575-lab.github.io/tools/salary-calculator.html'
    );
    if (actionsEl) actionsEl.hidden = false;
  }

  /* ---------- Events ---------- */
  function onModeChange() {
    var next = readMode();
    if (next === currentMode) return;
    var raw = parseFloat(String(salaryInput.value).replace(/,/g, ''));
    if (isFinite(raw) && raw > 0) {
      var converted = next === 'monthly' ? raw / 12 : raw * 12;
      salaryInput.value = String(Math.round(converted * 10) / 10);
    }
    currentMode = next;
    updateLabels();
    render();
  }
  function updateLabels() {
    var isAnnual = readMode() === 'annual';
    var unitEl = doc.getElementById('salaryUnit');
    if (unitEl) {
      unitEl.setAttribute('data-ko', isAnnual ? '만원 / 연' : '만원 / 월');
      unitEl.setAttribute('data-en', isAnnual ? '10k KRW / year' : '10k KRW / month');
      unitEl.textContent = T.getLang() === 'en' ? unitEl.getAttribute('data-en') : unitEl.getAttribute('data-ko');
    }
  }

  for (var i = 0; i < modeInputs.length; i++) modeInputs[i].addEventListener('change', onModeChange);
  [salaryInput, nonTaxInput, familyInput, childInput].forEach(function (el) {
    if (!el) return;
    el.addEventListener('input', render);
    el.addEventListener('change', render);
  });
  doc.addEventListener('langchange', function () { updateLabels(); render(); });

  // 초기화
  if (salaryInput && !salaryInput.value) salaryInput.value = '4000';
  if (nonTaxInput && !nonTaxInput.value) nonTaxInput.value = '20';
  if (familyInput && !familyInput.value) familyInput.value = '1';
  if (childInput && !childInput.value) childInput.value = '0';
  T.rememberInputs('salary', doc.querySelector('.tool-card'), resetBtn, function () { currentMode = readMode(); updateLabels(); render(); });
  T.setupCopyButton(copyBtn, copyMsg, function () { return lastSummary; });
  currentMode = readMode();
  updateLabels();
  render();
})();
