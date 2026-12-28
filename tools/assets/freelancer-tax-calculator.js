/* 프리랜서 3.3% 원천징수·실수령 계산기 — 3.3%(소득세 3% + 지방소득세 0.3%) / 2027년 지급분 2.2% 선택, 5월 종합소득세 단순경비율 참고 (브라우저 로컬 계산) */
(function () {
  'use strict';
  var T = window.Tools;
  var doc = document;

  /* ---------- 세율 (소득세법 제129조 제1항 제3호, 지방세법 제103조의13) ---------- */
  var RATE_OPTIONS = {
    '33': { key: '33', incomePct: 3.0, localPct: 0.3, labelKo: '3.3% (2026년 지급분)', labelEn: '3.3% (paid in 2026)' },
    '22': { key: '22', incomePct: 2.0, localPct: 0.2, labelKo: '2.2% (2027년 지급분)', labelEn: '2.2% (paid from 2027)' }
  };

  /* ---------- 국세청 2025년 귀속 경비율 고시(국세청고시 제2026-14호) 인적용역 예시 ---------- */
  var INDUSTRIES = {
    '940909': { code: '940909', ko: '컴퓨터프로그래머 등 기타 인적용역', en: 'Computer programmer / other personal services', base: 64.1, excess: 49.7, standard: 17.4 },
    '940926': { code: '940926', ko: '소프트웨어프리랜서', en: 'Software freelancer', base: 64.4, excess: 50.2, standard: 20.9 },
    '940100': { code: '940100', ko: '작가', en: 'Writer', base: 58.7, excess: 42.2, standard: 7.2 },
    '940903': { code: '940903', ko: '재단사 및 학원강사', en: 'Tailor / academy instructor', base: 61.7, excess: 46.4, standard: 15.4 },
    '940306': { code: '940306', ko: '1인미디어콘텐츠창작자', en: 'Solo media content creator', base: 64.1, excess: 49.7, standard: 12.1 },
    '940918': { code: '940918', ko: '퀵서비스배달원', en: 'Quick-service delivery rider', base: 79.4, excess: 71.2, standard: 19.8 }
  };
  var SIMPLE_EXPENSE_LIMIT = 40000000;      // 인적용역 단순경비율 기본율 4,000만 원, 초과분은 초과율
  var SIMPLE_INCOME_LIMIT = 75000000;       // 단순경비율 적용 가능 올해 수입 7,500만 원 미만
  var BASIC_DEDUCTION = 1500000;            // 본인 기본공제
  var STANDARD_CREDIT = 70000;              // 표준세액공제(사업소득자)

  /* 소득세법 제55조 기본세율 */
  var BRACKETS = [
    [14000000, 0.06, 0],
    [50000000, 0.15, 1260000],
    [88000000, 0.24, 5760000],
    [150000000, 0.35, 15440000],
    [300000000, 0.38, 19940000],
    [500000000, 0.40, 25940000],
    [1000000000, 0.42, 35940000],
    [Infinity, 0.45, 65940000]
  ];

  function floor10(n) { return Math.floor((n + 1e-6) / 10) * 10; }

  function bracketTax(taxBase) {
    if (taxBase <= 0) return 0;
    for (var i = 0; i < BRACKETS.length; i++) {
      if (taxBase <= BRACKETS[i][0]) {
        return Math.max(0, Math.floor(taxBase * BRACKETS[i][1] - BRACKETS[i][2] + 1e-6));
      }
    }
    return 0;
  }

  /* 계약금(세전) → 원천징수·실수령 (소득세 원 미만 버림, 지방소득세는 소득세의 10% 버림) */
  function fromGross(gross, rateKey) {
    var opt = RATE_OPTIONS[rateKey] || RATE_OPTIONS['33'];
    gross = Math.max(0, Math.round(Number(gross) || 0));
    var incomeTax = Math.floor(gross * opt.incomePct / 100 + 1e-9);
    var localTax = Math.floor(incomeTax * 0.1 + 1e-9);
    var withholding = incomeTax + localTax;
    var net = gross - withholding;
    return {
      gross: gross, incomeTax: incomeTax, localTax: localTax, withholding: withholding,
      net: net, rateKey: opt.key, incomePct: opt.incomePct, localPct: opt.localPct,
      withholdingRate: gross > 0 ? (withholding / gross * 100) : 0
    };
  }

  /* 실수령액(세후) → 계약금 역산 (실수령액이 일치하는 가장 작은 계약금) */
  function fromNet(targetNet, rateKey) {
    var opt = RATE_OPTIONS[rateKey] || RATE_OPTIONS['33'];
    targetNet = Math.max(0, Math.round(Number(targetNet) || 0));
    if (targetNet <= 0) {
      var z = fromGross(0, rateKey);
      z.requestedNet = 0; z.exact = true; z.netDiff = 0;
      return z;
    }
    var ratio = 1 - (opt.incomePct + opt.localPct) / 100;
    var est = Math.round(targetNet / ratio);
    var best = null;
    for (var g = Math.max(0, est - 80); g <= est + 80; g++) {
      var r = fromGross(g, rateKey);
      var diff = Math.abs(r.net - targetNet);
      if (!best || diff < best.diff || (diff === best.diff && r.net >= targetNet && best.net < targetNet)) {
        best = { r: r, diff: diff };
        if (diff === 0 && r.net >= targetNet) break;
      }
    }
    var res = best.r;
    res.requestedNet = targetNet;
    res.exact = res.net === targetNet;
    res.netDiff = res.net - targetNet;
    return res;
  }

  /* 5월 종합소득세 참고: 인적용역 사업소득 + 단순경비율 + 본인 기본공제 + 표준세액공제 */
  function annualEstimate(annualIncome, code, rateKey) {
    var opt = RATE_OPTIONS[rateKey] || RATE_OPTIONS['33'];
    var ind = INDUSTRIES[code] || INDUSTRIES['940909'];
    var income = Math.max(0, Math.round(Number(annualIncome) || 0));
    if (income <= 0) return null;

    var basePart = Math.min(income, SIMPLE_EXPENSE_LIMIT);
    var excessPart = Math.max(0, income - SIMPLE_EXPENSE_LIMIT);
    var expense = Math.floor(basePart * ind.base / 100 + excessPart * ind.excess / 100 + 1e-6);
    var businessIncome = income - expense;
    var taxBase = Math.max(0, businessIncome - BASIC_DEDUCTION);
    var calcTax = bracketTax(taxBase);
    var standardCredit = Math.min(calcTax, STANDARD_CREDIT);
    var decidedTax = Math.max(0, calcTax - standardCredit);
    var localTax = floor10(decidedTax * 0.1);

    var prepaidIncomeTax = Math.floor(income * opt.incomePct / 100 + 1e-9);
    var prepaidLocalTax = Math.floor(prepaidIncomeTax * 0.1 + 1e-9);
    var prepaidTotal = prepaidIncomeTax + prepaidLocalTax;
    var totalTax = decidedTax + localTax;
    var settlement = prepaidTotal - totalTax;    // 양수 = 환급, 음수 = 추가 납부

    var eligibleSimple = income < SIMPLE_INCOME_LIMIT;

    return {
      income: income, code: ind.code, industryKo: ind.ko, industryEn: ind.en,
      baseRate: ind.base, excessRate: ind.excess, standardRate: ind.standard,
      expense: expense, businessIncome: businessIncome, basicDeduction: BASIC_DEDUCTION,
      taxBase: taxBase, calcTax: calcTax, standardCredit: standardCredit, decidedTax: decidedTax,
      localTax: localTax, totalTax: totalTax,
      prepaidIncomeTax: prepaidIncomeTax, prepaidLocalTax: prepaidLocalTax, prepaidTotal: prepaidTotal,
      settlement: settlement, effectiveRate: income > 0 ? (totalTax / income * 100) : 0,
      eligibleSimple: eligibleSimple
    };
  }

  /* ---------- DOM ---------- */
  var modeInputs = doc.querySelectorAll('input[name="flMode"]');
  var rateInputs = doc.querySelectorAll('input[name="flRate"]');
  var amountInput = doc.getElementById('flAmount');
  var amountLabel = doc.getElementById('flAmountLabel');
  var amountUnit = doc.getElementById('flAmountUnit');
  var annualInput = doc.getElementById('annualIncome');
  var industrySelect = doc.getElementById('industryCode');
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
  function fmtNum(n) { return Math.round(n).toLocaleString('en-US'); }

  function readRadio(list, fallback) {
    for (var i = 0; i < list.length; i++) if (list[i].checked) return list[i].value;
    return fallback;
  }

  function readValues() {
    var mode = readRadio(modeInputs, 'gross');
    var rateKey = readRadio(rateInputs, '33');
    var amount = Math.round(parseFloat(String(amountInput && amountInput.value || '').replace(/,/g, '')) || 0);
    if (amount < 0) amount = 0;
    if (amount > 1000000000) amount = 1000000000;
    var annualMan = parseFloat(String(annualInput && annualInput.value || '').replace(/,/g, ''));
    if (!isFinite(annualMan) || annualMan < 0) annualMan = 0;
    if (annualMan > 1000000) annualMan = 1000000;
    var code = industrySelect ? industrySelect.value : '940909';
    return { mode: mode, rateKey: rateKey, amount: amount, annualMan: annualMan, code: code };
  }

  function updateLabels() {
    if (!amountLabel || !amountUnit) return;
    var isGross = readRadio(modeInputs, 'gross') === 'gross';
    amountLabel.textContent = isGross ? L('계약금 (세전, 원)', 'Contract amount (gross, KRW)') : L('실수령액 (세후, 원)', 'Take-home amount (net, KRW)');
    amountUnit.textContent = L('원', 'KRW');
  }

  function render() {
    updateLabels();
    var v = readValues();
    T.showAlert(alertEl, '');

    if (!v.amount) {
      out.innerHTML = '';
      lastSummary = '';
      if (actionsEl) actionsEl.hidden = true;
      return;
    }

    var opt = RATE_OPTIONS[v.rateKey];
    var r = v.mode === 'gross' ? fromGross(v.amount, v.rateKey) : fromNet(v.amount, v.rateKey);
    if (v.mode === 'net' && !r.exact) {
      T.showAlert(alertEl, L('입력한 실수령액과 정확히 일치하는 계약금이 없어 가장 가까운 금액으로 계산했습니다(차이 ' + fmtWon(r.netDiff) + ').',
        'No gross amount matches that exact take-home figure, so the closest match is shown (difference ' + fmtWon(r.netDiff) + ').'));
    }

    var html = '';
    html += '<div class="big-result">';
    if (v.mode === 'gross') {
      html += '<div class="big-label">' + L('실수령액 (세후)', 'Take-home pay (after withholding)') + '</div>';
      html += '<div class="big-value" id="flNetValue">' + fmtWon(r.net) + '</div>';
      html += '<div class="big-sub">' + L('계약금(세전)', 'Gross contract') + ' <strong>' + fmtWon(r.gross) + '</strong> · ' +
        L('원천징수 합계', 'Total withheld') + ' <strong>' + fmtWon(r.withholding) + '</strong> (' + r.withholdingRate.toFixed(2) + '%) · ' +
        L('세율', 'Rate') + ' <strong>' + opt.incomePct + '% + ' + opt.localPct + '%</strong></div>';
    } else {
      html += '<div class="big-label">' + L('역산 계약금 (세전)', 'Gross contract (reverse-calculated)') + '</div>';
      html += '<div class="big-value" id="flGrossValue">' + fmtWon(r.gross) + '</div>';
      html += '<div class="big-sub">' + L('실수령액', 'Take-home') + ' <strong>' + fmtWon(r.net) + '</strong> · ' +
        L('원천징수 합계', 'Total withheld') + ' <strong>' + fmtWon(r.withholding) + '</strong> (' + r.withholdingRate.toFixed(2) + '%) · ' +
        L('세율', 'Rate') + ' <strong>' + opt.incomePct + '% + ' + opt.localPct + '%</strong></div>';
    }
    html += '</div>';

    var rows = [
      [L('계약금 (세전)', 'Contract amount (gross)'), fmtWon(r.gross), ''],
      [L('소득세 (' + opt.incomePct + '%)', 'Income tax (' + opt.incomePct + '%)'), '-' + fmtWon(r.incomeTax), L('계약금 × ' + opt.incomePct + '% (원 미만 버림)', 'gross × ' + opt.incomePct + '% (floor to won)')],
      [L('지방소득세 (' + opt.localPct + '%)', 'Local income tax (' + opt.localPct + '%)'), '-' + fmtWon(r.localTax), L('소득세의 10%', '10% of income tax')],
      [L('원천징수 합계', 'Total withheld'), '-' + fmtWon(r.withholding), L('실효 원천징수율 ' + r.withholdingRate.toFixed(2) + '%', 'effective rate ' + r.withholdingRate.toFixed(2) + '%')],
      [L('실수령액 (세후)', 'Take-home (net)'), fmtWon(r.net), L('계약금 − 원천징수', 'gross − withheld')]
    ];
    html += '<div class="table-wrap"><table class="data-table" aria-label="' + L('원천징수 계산 내역', 'Withholding breakdown') + '">';
    html += '<thead><tr><th>' + L('항목', 'Item') + '</th><th>' + L('금액', 'Amount') + '</th><th>' + L('계산 근거', 'Basis') + '</th></tr></thead><tbody>';
    for (var i = 0; i < rows.length; i++) {
      html += '<tr><td>' + rows[i][0] + '</td><td>' + rows[i][1] + '</td><td class="rate">' + rows[i][2] + '</td></tr>';
    }
    html += '</tbody></table></div>';

    // 금액별 참고 표
    var samples = [1000000, 2000000, 3000000, 5000000, 10000000];
    html += '<h2 style="font-size:1.05rem;margin:22px 0 0">' + L('계약금별 실수령 참고 (' + opt.labelKo + ')', 'Take-home by contract amount (' + opt.labelEn + ')') + '</h2>';
    html += '<div class="table-wrap"><table class="data-table" aria-label="' + L('계약금별 실수령 표', 'Take-home by contract amount') + '">';
    html += '<thead><tr><th>' + L('계약금 (세전)', 'Gross') + '</th><th>' + L('소득세', 'Income tax') + '</th><th>' + L('지방소득세', 'Local tax') + '</th><th>' + L('실수령액', 'Take-home') + '</th></tr></thead><tbody>';
    for (var s = 0; s < samples.length; s++) {
      var rs = fromGross(samples[s], v.rateKey);
      html += '<tr class="' + (rs.gross === r.gross ? 'is-current' : '') + '"><td>' + fmtWon(rs.gross) + '</td><td>' + fmtWon(rs.incomeTax) + '</td><td>' + fmtWon(rs.localTax) + '</td><td>' + fmtWon(rs.net) + '</td></tr>';
    }
    html += '</tbody></table></div>';

    // 5월 종합소득세 참고
    var annualWon = Math.round(v.annualMan * 10000);
    var est = annualEstimate(annualWon, v.code, v.rateKey);
    if (est) {
      html += '<h2 style="font-size:1.05rem;margin:22px 0 0">' + L('5월 종합소득세 참고 계산 — 단순경비율', 'May comprehensive income tax reference — simple expense rate') + '</h2>';
      html += '<div class="table-wrap"><table class="data-table" aria-label="' + L('종합소득세 참고 계산', 'Comprehensive income tax reference') + '">';
      html += '<thead><tr><th>' + L('단계', 'Step') + '</th><th>' + L('금액', 'Amount') + '</th><th>' + L('계산', 'Calculation') + '</th></tr></thead><tbody>';
      html += '<tr><td>' + L('연간 수입금액 (세전)', 'Annual gross income') + '</td><td>' + fmtWon(est.income) + '</td><td class="rate">' + L(est.industryKo + ' (' + est.code + ')', est.industryEn + ' (' + est.code + ')') + '</td></tr>';
      html += '<tr><td>' + L('필요경비 (단순경비율)', 'Expenses (simple rate)') + '</td><td>-' + fmtWon(est.expense) + '</td><td class="rate">' + L('4,000만 원까지 ' + est.baseRate + '%, 초과분 ' + est.excessRate + '%', est.baseRate + '% up to 40M KRW, ' + est.excessRate + '% above') + '</td></tr>';
      html += '<tr><td>' + L('사업소득금액', 'Business income') + '</td><td>' + fmtWon(est.businessIncome) + '</td><td class="rate">' + L('수입 − 필요경비', 'income − expenses') + '</td></tr>';
      html += '<tr><td>' + L('기본공제 (본인)', 'Basic deduction (self)') + '</td><td>-' + fmtWon(est.basicDeduction) + '</td><td class="rate">' + L('본인 1명 150만 원', '1,500,000 KRW for self') + '</td></tr>';
      html += '<tr><td>' + L('과세표준', 'Tax base') + '</td><td>' + fmtWon(est.taxBase) + '</td><td class="rate">' + L('사업소득금액 − 기본공제', 'business income − deduction') + '</td></tr>';
      html += '<tr><td>' + L('산출세액', 'Calculated tax') + '</td><td>' + fmtWon(est.calcTax) + '</td><td class="rate">' + L('기본세율 6~45% 누진', '6–45% progressive') + '</td></tr>';
      html += '<tr><td>' + L('표준세액공제', 'Standard tax credit') + '</td><td>-' + fmtWon(est.standardCredit) + '</td><td class="rate">' + L('사업소득자 7만 원', '70,000 KRW for business income') + '</td></tr>';
      html += '<tr><td>' + L('결정세액 (소득세)', 'Final income tax') + '</td><td>' + fmtWon(est.decidedTax) + '</td><td class="rate">' + L('산출세액 − 세액공제', 'calc. tax − credit') + '</td></tr>';
      html += '<tr><td>' + L('지방소득세', 'Local income tax') + '</td><td>' + fmtWon(est.localTax) + '</td><td class="rate">' + L('결정세액의 10%', '10% of final tax') + '</td></tr>';
      html += '<tr><td>' + L('납부할 세액 합계', 'Total tax due') + '</td><td>' + fmtWon(est.totalTax) + '</td><td class="rate">' + L('소득세 + 지방소득세', 'income tax + local tax') + '</td></tr>';
      html += '<tr><td>' + L('기납부 원천징수 (' + opt.incomePct + '% + ' + opt.localPct + '%)', 'Prepaid withholding') + '</td><td>-' + fmtWon(est.prepaidTotal) + '</td><td class="rate">' + L('수입 × ' + opt.incomePct + '% (소득세) + ' + opt.localPct + '%', 'income × ' + opt.incomePct + '% + ' + opt.localPct + '%') + '</td></tr>';
      html += '</tbody><tfoot><tr><td><strong>' + (est.settlement >= 0 ? L('예상 환급액', 'Estimated refund') : L('예상 추가 납부액', 'Estimated extra payment')) + '</strong></td><td><strong>' + fmtWon(Math.abs(est.settlement)) + '</strong></td><td>' + L('기납부 − 납부할 세액', 'prepaid − tax due') + '</td></tr>';
      html += '<tr><td>' + L('실효세율 (납부할 세액 ÷ 수입)', 'Effective tax rate') + '</td><td>' + est.effectiveRate.toFixed(2) + '%</td><td></td></tr></tfoot></table></div>';
      html += '<p class="table-caption">' + L(
        '2025년 귀속 경비율 고시(국세청고시 제2026-14호) 기준 참고용 추정입니다. 2026년 귀속 경비율은 2027년 3월에 고시되므로 2027년 5월 신고 때는 그 숫자로 다시 계산해야 합니다. 직전 연도 수입 3,600만 원 미만(신규 포함)이고 올해 수입 7,500만 원 미만일 때 단순경비율을 쓸 수 있고, 그 밖에는 기준경비율·장부 작성 대상이 됩니다. 부양가족·국민연금·연금계좌·노란우산·의료비 등 다른 소득공제와 세액공제는 반영하지 않았습니다.' + (est.eligibleSimple ? '' : ' 입력한 수입이 7,500만 원 이상이라 단순경비율 적용 대상이 아닐 수 있습니다.'),
        'Reference estimate using the 2025 income-year expense rates (NTS Notice 2026-14). The 2026 rates will be published in March 2027 — recalculate with those for the May 2027 filing. The simple rate is available when prior-year income is under 36M KRW (or the business is new) and this year\'s income is under 75M KRW; otherwise standard rates or bookkeeping apply. Other credits and deductions (dependents, pension, medical, etc.) are not included.' + (est.eligibleSimple ? '' : ' Your income is 75M KRW or more, so the simple expense rate may not apply.')) + '</p>';
    }

    out.innerHTML = html;

    lastSummary = L(
      '[프리랜서 원천징수 계산기] ' + opt.labelKo + ' · ' + (v.mode === 'gross' ? '계약금 ' + fmtWon(r.gross) : '실수령 ' + fmtWon(r.net)) + ' → 계약금 ' + fmtWon(r.gross) + ' · 소득세 ' + fmtWon(r.incomeTax) + ' · 지방소득세 ' + fmtWon(r.localTax) + ' · 원천징수 ' + fmtWon(r.withholding) + ' · 실수령 ' + fmtWon(r.net) + ' (' + r.withholdingRate.toFixed(2) + '%)' +
        (est ? ' · 연 수입 ' + fmtWon(est.income) + ' 단순경비율 참고 → 납부할 세액 ' + fmtWon(est.totalTax) + ' · 기납부 ' + fmtWon(est.prepaidTotal) + ' → ' + (est.settlement >= 0 ? '환급 ' + fmtWon(est.settlement) : '추가납부 ' + fmtWon(-est.settlement)) : '') +
        ' | https://ohs575-lab.github.io/tools/freelancer-tax-calculator.html',
      '[Freelancer Withholding Calculator] ' + opt.labelEn + ' · gross ' + fmtWon(r.gross) + ' · income tax ' + fmtWon(r.incomeTax) + ' · local tax ' + fmtWon(r.localTax) + ' · withheld ' + fmtWon(r.withholding) + ' · net ' + fmtWon(r.net) + ' (' + r.withholdingRate.toFixed(2) + '%)' +
        (est ? ' · annual ' + fmtWon(est.income) + ' simple-rate estimate → tax due ' + fmtWon(est.totalTax) + ' · prepaid ' + fmtWon(est.prepaidTotal) + ' → ' + (est.settlement >= 0 ? 'refund ' + fmtWon(est.settlement) : 'extra payment ' + fmtWon(-est.settlement)) : '') +
        ' | https://ohs575-lab.github.io/tools/freelancer-tax-calculator.html'
    );
    if (actionsEl) actionsEl.hidden = false;
  }

  for (var i = 0; i < modeInputs.length; i++) modeInputs[i].addEventListener('change', function () {
    // 모드를 바꿀 때는 금액 의미가 달라지므로 그대로 두고 라벨만 갱신
    render();
  });
  for (var j = 0; j < rateInputs.length; j++) rateInputs[j].addEventListener('change', render);
  [amountInput, annualInput].forEach(function (el) {
    if (!el) return;
    el.addEventListener('input', render);
    el.addEventListener('change', render);
  });
  if (industrySelect) industrySelect.addEventListener('change', render);
  doc.addEventListener('langchange', render);

  if (amountInput && !amountInput.value) amountInput.value = '3000000';
  if (annualInput && !annualInput.value) annualInput.value = '3600';
  T.rememberInputs('freelancer-tax', doc.querySelector('.tool-card'), resetBtn, function () { updateLabels(); render(); });
  T.setupCopyButton(copyBtn, copyMsg, function () { return lastSummary; });
  render();

  window.FreelancerTaxCalc = {
    RATE_OPTIONS: RATE_OPTIONS, INDUSTRIES: INDUSTRIES, bracketTax: bracketTax,
    fromGross: fromGross, fromNet: fromNet, annualEstimate: annualEstimate
  };
})();
