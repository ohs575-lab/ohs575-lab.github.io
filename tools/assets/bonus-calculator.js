/* 성과급·상여금 실수령액 계산기 — 2026년 요율·2026.3.1. 이후 근로소득 간이세액표, 소득세법 제136조 지급대상기간 방식 (브라우저 로컬 계산) */
(function () {
  'use strict';
  var T = window.Tools;
  var doc = document;

  /* ---------- 2026년 대한민국 공제 기준 (기준일 2026-12) ---------- */
  var RATE = {
    npsEmployee: 0.0475,          // 국민연금 근로자 4.75% (총 9.5%, 2026년)
    npsMinBase: 410000,           // 기준소득월액 하한 (2026.7.1~2027.6.30)
    npsMaxBase: 6590000,          // 기준소득월액 상한
    healthEmployee: 0.03595,      // 건강보험 근로자 3.595% (총 7.19%)
    healthMin: 10080,             // 보수월액보험료 하한 20,160원의 근로자 몫
    healthMax: 4591740,           // 보수월액보험료 상한 9,183,480원의 근로자 몫
    ltcRatio: 0.9448 / 7.19,      // 장기요양보험료 = 건강보험료 × 0.9448% / 7.19% (약 13.14%)
    eiEmployee: 0.009,            // 고용보험(실업급여) 근로자 0.9%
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

  // 월 소득세(원천징수세액) — 자녀 공제 반영 (8세 이상 20세 이하 자녀)
  function monthlyIncomeTax(taxableMonthly, family, children) {
    var fam = Math.max(1, Math.min(20, Math.round(family) || 1));
    var tax = familyTax(fam, taxableMonthly);
    if (children > 0) tax = Math.max(0, tax - childCredit(children));
    return Math.floor(tax);
  }

  function floor10(n) { return Math.floor((n + 1e-6) / 10) * 10; }
  function clampBase(b) {
    if (b < RATE.npsMinBase) return RATE.npsMinBase;
    if (b > RATE.npsMaxBase) return RATE.npsMaxBase;
    return b;
  }

  /* 월급 한 사람의 월 공제 내역 (4대보험 + 월급 소득세) */
  function monthlyDeductions(monthlyGross, nonTax, family, children) {
    var taxable = Math.max(0, monthlyGross - nonTax);
    var npsBase = clampBase(Math.floor(taxable / 1000) * 1000);
    var nps = floor10(npsBase * RATE.npsEmployee);
    var health = floor10(taxable * RATE.healthEmployee);
    if (health > RATE.healthMax) health = RATE.healthMax;
    if (health < RATE.healthMin) health = RATE.healthMin;
    var ltc = floor10(health * RATE.ltcRatio);
    var ei = floor10(taxable * RATE.eiEmployee);
    var incomeTax = monthlyIncomeTax(taxable, family, children);
    var localTax = floor10(incomeTax * RATE.localRate);
    var total = nps + health + ltc + ei + incomeTax + localTax;
    return { taxable: taxable, nps: nps, health: health, ltc: ltc, ei: ei, incomeTax: incomeTax, localTax: localTax, total: total };
  }

  /**
   * opts: { monthlyGross, bonus, months, nonTax, family, children }  (금액은 원 단위)
   * 상여 등 원천징수 소득세 = (월평균급여 간이세액 − 월급 간이세액) × 지급대상기간 월수  (소득세법 제136조 제1항)
   */
  function compute(opts) {
    var monthlyGross = Math.max(0, Math.round(Number(opts.monthlyGross) || 0));
    var bonus = Math.max(0, Math.round(Number(opts.bonus) || 0));
    var months = Math.max(1, Math.min(12, Math.round(Number(opts.months) || 12)));
    var nonTax = Math.max(0, Math.min(monthlyGross, Math.round(Number(opts.nonTax) || 0)));
    var family = Math.max(1, Math.min(11, Math.round(Number(opts.family) || 1)));
    var children = Math.max(0, Math.min(10, Math.round(Number(opts.children) || 0)));
    if (children > family - 1) children = Math.max(0, family - 1);

    var md = monthlyDeductions(monthlyGross, nonTax, family, children);
    var taxableMonthly = md.taxable;

    // 지급대상기간 월평균 급여 = 과세 월급 + (상여 ÷ 지급대상기간 월수)
    var avgMonthly = taxableMonthly + bonus / months;
    var avgTax = monthlyIncomeTax(avgMonthly, family, children);
    var salaryTax = md.incomeTax;

    var bonusIncomeTax = floor10(Math.max(0, (avgTax - salaryTax) * months));
    var bonusLocalTax = floor10(bonusIncomeTax * RATE.localRate);
    var bonusEI = floor10(bonus * RATE.eiEmployee);

    var totalDeduction = bonusIncomeTax + bonusLocalTax + bonusEI;
    var netBonus = bonus - totalDeduction;
    var deductionRate = bonus > 0 ? (totalDeduction / bonus * 100) : 0;

    // 이번 달(월급 + 상여) 총 실수령 참고
    var thisMonthGross = monthlyGross + bonus;
    var thisMonthNet = thisMonthGross - md.total - totalDeduction;
    var thisMonthRate = thisMonthGross > 0 ? ((md.total + totalDeduction) / thisMonthGross * 100) : 0;

    // 4대보험 정산·재산정 반영 예상 (연간 기준)
    // 국민연금: 전년도 소득총액 기준 기준소득월액 ≈ (과세 월급×12 + 상여) ÷ 12 → 다음 해 7월부터 12개월
    var curNpsBase = clampBase(Math.floor(taxableMonthly / 1000) * 1000);
    var newNpsBase = clampBase(Math.floor((taxableMonthly + bonus / 12) / 1000) * 1000);
    var npsMonthlyDelta = floor10(Math.max(0, newNpsBase - curNpsBase) * RATE.npsEmployee);
    var annualNpsDelta = npsMonthlyDelta * 12;

    // 건강보험·장기요양: 보수월액 증가분(상여 ÷ 12)에 3.595% + 장기요양 → 다음 해 4월 보수총액 정산
    var newTaxableMonthly = taxableMonthly + bonus / 12;
    var healthCur = Math.min(RATE.healthMax, Math.max(RATE.healthMin, floor10(taxableMonthly * RATE.healthEmployee)));
    var healthNew = Math.min(RATE.healthMax, Math.max(RATE.healthMin, floor10(newTaxableMonthly * RATE.healthEmployee)));
    var ltcCur = floor10(healthCur * RATE.ltcRatio);
    var ltcNew = floor10(healthNew * RATE.ltcRatio);
    var healthMonthlyDelta = Math.max(0, healthNew - healthCur);
    var ltcMonthlyDelta = Math.max(0, ltcNew - ltcCur);
    var annualHealthLtcDelta = (healthMonthlyDelta + ltcMonthlyDelta) * 12;

    var annualExtra = annualNpsDelta + annualHealthLtcDelta;
    var annualBurden = totalDeduction + annualExtra;
    var annualBurdenRate = bonus > 0 ? (annualBurden / bonus * 100) : 0;

    return {
      monthlyGross: monthlyGross, bonus: bonus, months: months, nonTax: nonTax, family: family, children: children,
      taxableMonthly: taxableMonthly, salaryTax: salaryTax,
      avgMonthly: avgMonthly, avgTax: avgTax,
      bonusIncomeTax: bonusIncomeTax, bonusLocalTax: bonusLocalTax, bonusEI: bonusEI,
      totalDeduction: totalDeduction, netBonus: netBonus, deductionRate: deductionRate,
      monthly: md, thisMonthGross: thisMonthGross, thisMonthNet: thisMonthNet, thisMonthRate: thisMonthRate,
      npsMonthlyDelta: npsMonthlyDelta, annualNpsDelta: annualNpsDelta,
      healthMonthlyDelta: healthMonthlyDelta, ltcMonthlyDelta: ltcMonthlyDelta, annualHealthLtcDelta: annualHealthLtcDelta,
      annualExtra: annualExtra, annualBurden: annualBurden, annualBurdenRate: annualBurdenRate
    };
  }

  /* ---------- DOM ---------- */
  var monthlyInput = doc.getElementById('monthlyInput');
  var bonusInput = doc.getElementById('bonusInput');
  var monthsInput = doc.getElementById('monthsInput');
  var nonTaxInput = doc.getElementById('nonTaxInput');
  var familyInput = doc.getElementById('familyInput');
  var childInput = doc.getElementById('childInput');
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
  function fmtMan(n) { return Number(n).toLocaleString('en-US'); }

  function readValues() {
    var monthlyMan = parseFloat(String(monthlyInput.value).replace(/,/g, ''));
    if (!isFinite(monthlyMan) || monthlyMan < 0) monthlyMan = 0;
    var bonusMan = parseFloat(String(bonusInput.value).replace(/,/g, ''));
    if (!isFinite(bonusMan) || bonusMan < 0) bonusMan = 0;
    var months = parseInt(monthsInput.value, 10);
    if (!isFinite(months) || months < 1) months = 1;
    if (months > 12) months = 12;
    var nonTaxMan = parseFloat(nonTaxInput.value);
    if (!isFinite(nonTaxMan) || nonTaxMan < 0) nonTaxMan = 0;
    if (nonTaxMan > 200) nonTaxMan = 200;
    var family = parseInt(familyInput.value, 10);
    if (!isFinite(family) || family < 1) family = 1;
    if (family > 11) family = 11;
    var children = parseInt(childInput.value, 10);
    if (!isFinite(children) || children < 0) children = 0;
    if (children > family - 1) children = Math.max(0, family - 1);
    if (children > 10) children = 10;
    return { monthlyMan: monthlyMan, bonusMan: bonusMan, months: months, nonTaxMan: nonTaxMan, family: family, children: children };
  }

  function render() {
    var v = readValues();
    familyInput.value = v.family;
    childInput.value = v.children;
    childInput.max = String(Math.max(0, v.family - 1));

    if (!v.monthlyMan && !v.bonusMan) {
      out.innerHTML = '';
      lastSummary = '';
      if (actionsEl) actionsEl.hidden = true;
      T.showAlert(alertEl, '');
      return;
    }
    if (!v.bonusMan) {
      out.innerHTML = '';
      lastSummary = '';
      if (actionsEl) actionsEl.hidden = true;
      T.showAlert(alertEl, L('상여금·성과급 금액을 입력해 주세요.', 'Enter a bonus amount.'));
      return;
    }
    var monthlyWon = Math.round(v.monthlyMan * 10000);
    var bonusWon = Math.round(v.bonusMan * 10000);
    var nonTax = Math.round(v.nonTaxMan * 10000);
    if (monthlyWon > 0 && nonTax >= monthlyWon) {
      out.innerHTML = '';
      lastSummary = '';
      if (actionsEl) actionsEl.hidden = true;
      T.showAlert(alertEl, L('비과세액이 월급보다 크거나 같습니다. 비과세액을 확인해 주세요.', 'Your tax-free allowance is equal to or larger than the monthly salary. Please check it.'));
      return;
    }
    T.showAlert(alertEl, '');

    var r = compute({ monthlyGross: monthlyWon, bonus: bonusWon, months: v.months, nonTax: nonTax, family: v.family, children: v.children });

    var html = '';
    html += '<div class="big-result">';
    html += '<div class="big-label">' + L('상여금·성과급 실수령액 (세후)', 'Bonus take-home pay (after tax)') + '</div>';
    html += '<div class="big-value" id="netBonusValue">' + fmtWon(r.netBonus) + '</div>';
    html += '<div class="big-sub">' + L('세전 상여금', 'Gross bonus') + ' <strong>' + fmtWon(r.bonus) + '</strong> · ' +
      L('공제 합계', 'Total deductions') + ' <strong>' + fmtWon(r.totalDeduction) + '</strong> (' + L('공제율', 'rate') + ' ' + r.deductionRate.toFixed(1) + '%) · ' +
      L('지급대상기간', 'Reference period') + ' <strong>' + r.months + L('개월', ' mo') + '</strong></div>';
    html += '</div>';

    // 지급 달 공제 내역
    var rows = [
      [L('소득세 (원천징수)', 'Income tax (withholding)'), r.bonusIncomeTax,
        L('월평균 ' + fmtWon(r.avgMonthly) + ' 간이세액 ' + fmtWon(r.avgTax) + ' − 월급 ' + fmtWon(r.salaryTax) + ' × ' + r.months + '개월', 'avg ' + fmtWon(r.avgMonthly) + ' tax ' + fmtWon(r.avgTax) + ' − salary tax ' + fmtWon(r.salaryTax) + ' × ' + r.months)],
      [L('지방소득세', 'Local income tax'), r.bonusLocalTax, L('소득세의 10%', '10% of income tax')],
      [L('고용보험 (0.9%)', 'Employment insurance (0.9%)'), r.bonusEI, L('상여금 보수 × 0.9% · 지급 달 반영', 'Bonus × 0.9% · deducted in the payment month')],
      [L('국민연금', 'National Pension'), 0, L('지급 달 추가 공제 없음 · 다음 해 7월 기준소득월액에 반영', 'No extra deduction now · reflected in the July base update')],
      [L('건강보험·장기요양', 'Health & long-term care'), 0, L('지급 달 추가 공제 없음 · 다음 해 4월 보수총액 정산', 'No extra deduction now · settled with April reconciliation')]
    ];
    html += '<div class="table-wrap"><table class="data-table" aria-label="' + L('상여금 공제 내역', 'Bonus deduction breakdown') + '">';
    html += '<thead><tr><th>' + L('공제 항목', 'Deduction') + '</th><th>' + L('공제액', 'Amount') + '</th><th>' + L('적용 기준', 'Basis') + '</th></tr></thead><tbody>';
    for (var i = 0; i < rows.length; i++) {
      html += '<tr><td>' + rows[i][0] + '</td><td>' + (rows[i][1] === 0 ? L('0원 (지급 달)', '0 (this month)') : fmtWon(rows[i][1])) + '</td><td class="rate">' + rows[i][2] + '</td></tr>';
    }
    html += '</tbody><tfoot><tr><td>' + L('공제 합계 (지급 달)', 'Total deducted now') + '</td><td>' + fmtWon(r.totalDeduction) + '</td><td>' + L('상여금의 ' + r.deductionRate.toFixed(1) + '%', r.deductionRate.toFixed(1) + '% of bonus') + '</td></tr>';
    html += '<tr><td>' + L('상여금 실수령액', 'Bonus take-home') + '</td><td>' + fmtWon(r.netBonus) + '</td><td>' + L('세전 ' + fmtWon(r.bonus), 'gross ' + fmtWon(r.bonus)) + '</td></tr></tfoot></table></div>';
    html += '<p class="table-caption">' + L('월급 ' + fmtMan(v.monthlyMan) + '만 원(비과세 월 ' + fmtMan(v.nonTaxMan) + '만 원) · 공제대상가족 ' + v.family + '명(본인 포함) · 20세 이하 자녀 ' + v.children + '명 · 과세 월급여 ' + fmtWon(r.taxableMonthly) + ' 기준.', 'Monthly salary ' + fmtWon(monthlyWon) + ' (tax-free ' + fmtWon(nonTax) + '/month) · ' + v.family + ' dependents incl. self · ' + v.children + ' children under 20 · taxable monthly ' + fmtWon(r.taxableMonthly) + '.') + '</p>';

    html += '<p class="note" style="margin-top:12px">' + L(
      '월급까지 합친 이번 달(월급 + 상여) 실수령액은 <strong>' + fmtWon(r.thisMonthNet) + '</strong>입니다. 세전 ' + fmtWon(r.thisMonthGross) + ' 대비 공제율 ' + r.thisMonthRate.toFixed(1) + '% (월급 공제 ' + fmtWon(r.monthly.total) + ' + 상여 공제 ' + fmtWon(r.totalDeduction) + ').',
      'Your total take-home for the payment month (salary + bonus) is <strong>' + fmtWon(r.thisMonthNet) + '</strong>, a deduction rate of ' + r.thisMonthRate.toFixed(1) + '% on ' + fmtWon(r.thisMonthGross) + ' (salary deductions ' + fmtWon(r.monthly.total) + ' + bonus deductions ' + fmtWon(r.totalDeduction) + ').') + '</p>';

    // 4대보험 정산 반영(연간) 참고
    html += '<h2 style="font-size:1.05rem;margin:22px 0 0">' + L('4대보험 정산까지 반영한 연간 부담 (참고)', 'Annual burden incl. later 4-insurance adjustments (reference)') + '</h2>';
    html += '<div class="table-wrap"><table class="data-table" aria-label="' + L('4대보험 반영 연간 부담', 'Annual 4-insurance impact') + '">';
    html += '<thead><tr><th>' + L('항목', 'Item') + '</th><th>' + L('반영 시점', 'When') + '</th><th>' + L('월 증가', 'Per month') + '</th><th>' + L('연간', 'Per year') + '</th></tr></thead><tbody>';
    html += '<tr><td>' + L('국민연금', 'National Pension') + '</td><td>' + L('다음 해 7월 기준소득월액', 'July base update next year') + '</td><td>' + fmtWon(r.npsMonthlyDelta) + '</td><td>' + fmtWon(r.annualNpsDelta) + '</td></tr>';
    html += '<tr><td>' + L('건강보험 + 장기요양', 'Health + long-term care') + '</td><td>' + L('다음 해 4월 보수총액 정산', 'April reconciliation next year') + '</td><td>' + fmtWon(r.healthMonthlyDelta + r.ltcMonthlyDelta) + '</td><td>' + fmtWon(r.annualHealthLtcDelta) + '</td></tr>';
    html += '<tr><td>' + L('고용보험', 'Employment insurance') + '</td><td>' + L('지급 달', 'Payment month') + '</td><td>' + fmtWon(r.bonusEI) + '</td><td>' + fmtWon(r.bonusEI) + '</td></tr>';
    html += '</tbody><tfoot><tr><td>' + L('4대보험 합계', 'Total 4-insurance impact') + '</td><td></td><td>' + fmtWon(r.npsMonthlyDelta + r.healthMonthlyDelta + r.ltcMonthlyDelta) + '</td><td>' + fmtWon(r.bonusEI + r.annualExtra) + '</td></tr>';
    html += '<tr><td>' + L('소득세·지방세 + 4대보험 합계', 'Taxes + 4-insurance total') + '</td><td></td><td></td><td>' + fmtWon(r.annualBurden) + ' (' + L('상여금의 ', '') + r.annualBurdenRate.toFixed(1) + '%)</td></tr></tfoot></table></div>';
    html += '<p class="table-caption">' + L('국민연금은 지급 달에 더 떼지 않고 전년도 소득총액으로 정한 기준소득월액(상한 659만 원)으로 다음 해 7월부터 반영하며, 건강보험·장기요양은 다음 해 4월 보수총액 정산에서 반영합니다(상한 4,591,740원). 회사가 지급 달에 함께 공제하는 경우에는 그 금액이 달라집니다.', 'National Pension is not deducted in the payment month: it reflects the annual income base from July next year (cap 6.59M KRW). Health and long-term care are settled in April next year (employee cap 4,591,740 KRW/month). Some employers deduct them in the payment month instead.') + '</p>';

    // 지급대상기간별 비교
    var periods = [1, 3, 6, 12];
    html += '<h2 style="font-size:1.05rem;margin:22px 0 0">' + L('지급대상기간별 공제율 비교', 'Comparison by reference period') + '</h2>';
    html += '<div class="table-wrap"><table class="data-table" aria-label="' + L('지급대상기간별 비교', 'Comparison by reference period') + '">';
    html += '<thead><tr><th>' + L('지급대상기간', 'Period') + '</th><th>' + L('월평균 급여', 'Avg. monthly pay') + '</th><th>' + L('상여 소득세', 'Income tax') + '</th><th>' + L('지방소득세', 'Local tax') + '</th><th>' + L('고용보험', 'Employment ins.') + '</th><th>' + L('상여 실수령', 'Net bonus') + '</th><th>' + L('공제율', 'Rate') + '</th></tr></thead><tbody>';
    for (var p = 0; p < periods.length; p++) {
      var rr = compute({ monthlyGross: monthlyWon, bonus: bonusWon, months: periods[p], nonTax: nonTax, family: v.family, children: v.children });
      html += '<tr class="' + (periods[p] === r.months ? 'is-current' : '') + '">';
      html += '<td>' + periods[p] + L('개월', ' mo') + '</td><td>' + fmtWon(rr.avgMonthly) + '</td><td>' + fmtWon(rr.bonusIncomeTax) + '</td><td>' + fmtWon(rr.bonusLocalTax) + '</td><td>' + fmtWon(rr.bonusEI) + '</td><td>' + fmtWon(rr.netBonus) + '</td><td>' + rr.deductionRate.toFixed(1) + '%</td></tr>';
    }
    html += '</tbody></table></div>';
    html += '<p class="table-caption">' + L('지급대상기간이 길수록 상여금을 여러 달에 나눠 받은 것으로 보고 낮은 세율 구간을 적용받아 소득세가 줄어듭니다. 원천징수는 미리 내는 세금이라 다음 해 2월 연말정산에서 1년 총급여 기준으로 다시 정산됩니다.', 'A longer reference period spreads the bonus across more months and lowers the withholding tax bracket. Withholding is prepaid tax — it is recalculated on the full-year salary in the February year-end settlement.') + '</p>';

    out.innerHTML = html;

    lastSummary = L(
      '[성과급·상여금 실수령 계산기] 월급 ' + fmtMan(v.monthlyMan) + '만 원 · 상여금 ' + fmtMan(v.bonusMan) + '만 원 · 지급대상기간 ' + r.months + '개월 · 가족 ' + v.family + '명 · 자녀 ' + v.children + '명 → 상여 실수령 ' + fmtWon(r.netBonus) + ' · 소득세 ' + fmtWon(r.bonusIncomeTax) + ' · 지방소득세 ' + fmtWon(r.bonusLocalTax) + ' · 고용보험 ' + fmtWon(r.bonusEI) + ' (공제율 ' + r.deductionRate.toFixed(1) + '%) | https://ohs575-lab.github.io/tools/bonus-calculator.html',
      '[Bonus Take-Home Calculator] salary ' + fmtMan(v.monthlyMan) + '×10k KRW · bonus ' + fmtMan(v.bonusMan) + '×10k KRW · period ' + r.months + ' mo · ' + v.family + ' dependents · ' + v.children + ' children → net ' + fmtWon(r.netBonus) + ' · income tax ' + fmtWon(r.bonusIncomeTax) + ' · local tax ' + fmtWon(r.bonusLocalTax) + ' · employment insurance ' + fmtWon(r.bonusEI) + ' (rate ' + r.deductionRate.toFixed(1) + '%) | https://ohs575-lab.github.io/tools/bonus-calculator.html'
    );
    if (actionsEl) actionsEl.hidden = false;
  }

  [monthlyInput, bonusInput, monthsInput, nonTaxInput, familyInput, childInput].forEach(function (el) {
    if (!el) return;
    el.addEventListener('input', render);
    el.addEventListener('change', render);
  });
  doc.addEventListener('langchange', render);

  if (monthlyInput && !monthlyInput.value) monthlyInput.value = '400';
  if (bonusInput && !bonusInput.value) bonusInput.value = '600';
  if (monthsInput && !monthsInput.value) monthsInput.value = '12';
  if (nonTaxInput && !nonTaxInput.value) nonTaxInput.value = '20';
  if (familyInput && !familyInput.value) familyInput.value = '1';
  if (childInput && !childInput.value) childInput.value = '0';
  T.rememberInputs('bonus', doc.querySelector('.tool-card'), resetBtn, function () { render(); });
  T.setupCopyButton(copyBtn, copyMsg, function () { return lastSummary; });
  render();

  window.BonusCalc = {
    RATE: RATE, monthlyIncomeTax: monthlyIncomeTax, monthlyDeductions: monthlyDeductions, compute: compute
  };
})();
