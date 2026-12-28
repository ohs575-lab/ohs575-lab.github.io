/* 전세 vs 월세 비교 계산기 — 전세대출 이자·자기자금 기회비용·관리비 vs 월세·관리비−월세 세액공제, 전월세 전환율 (브라우저 로컬 계산) */
(function (root) {
  'use strict';

  var PAGE_URL = 'https://ohs575-lab.github.io/tools/rent-vs-jeonse-calculator.html';
  var RENT_CREDIT_CAP = 10000000; // 월세 세액공제 대상 월세액 연 1,000만 원 한도

  /* 순수 계산 모델. 단위: input은 만원·%, 반환은 원 */
  function computeModel(x) {
    var deposit = Math.max(0, x.jeonseDeposit) * 10000;
    var loan = Math.min(Math.max(0, x.jeonseLoan) * 10000, deposit);
    var own = deposit - loan;
    var loanRate = Math.max(0, x.jeonseRate);
    var oppRate = Math.max(0, x.jeonseOpp);
    var jFee = Math.max(0, x.jeonseFee) * 10000;

    var loanIntM = loan * loanRate / 100 / 12;
    var oppM = own * oppRate / 100 / 12;
    var jeonseM = loanIntM + oppM + jFee;
    var jeonseFinanceM = loanIntM + oppM;

    var wDeposit = Math.max(0, x.wolseDeposit) * 10000;
    var wRentM = Math.max(0, x.wolseRent) * 10000;
    var wFeeM = Math.max(0, x.wolseFee) * 10000;
    var taxRate = Math.max(0, Math.min(1, x.rentTaxRate || 0));
    var annualRent = wRentM * 12;
    var taxBase = Math.min(annualRent, RENT_CREDIT_CAP);
    var taxAnnual = taxBase * taxRate;
    var taxM = taxAnnual / 12;
    var wolseM = wRentM + wFeeM - taxM;

    var diffM = wolseM - jeonseM; // > 0: 전세가 유리(월 비용이 적음)
    var years = Math.max(1, Math.round(x.compareYears || 1));
    var jeonseTotal = jeonseM * 12 * years;
    var wolseTotal = wolseM * 12 * years;
    var diffTotal = wolseTotal - jeonseTotal;

    var baseRate = Math.max(0, x.baseRate);
    var legalPct = Math.min(baseRate + 2, 10);
    var gap = Math.max(0, deposit - wDeposit);
    var legalMonthly = gap * legalPct / 100 / 12;
    var effectivePct = gap > 0 ? (annualRent - taxAnnual) / gap * 100 : null; // 월세 실효 전환율(세액공제 후)
    var breakEvenPct = gap > 0 ? (jeonseFinanceM * 12) / gap * 100 : null; // 전세 자금 조달 비용률 = 손익분기 전환율(관리비 제외)
    var legalRatioPct = legalMonthly > 0 ? wRentM / legalMonthly * 100 : null;

    return {
      deposit: deposit, loan: loan, own: own, loanRate: loanRate, oppRate: oppRate,
      loanIntM: loanIntM, oppM: oppM, jFee: jFee, jeonseFinanceM: jeonseFinanceM, jeonseM: jeonseM,
      wDeposit: wDeposit, wRentM: wRentM, wFeeM: wFeeM, taxRate: taxRate, annualRent: annualRent,
      taxAnnual: taxAnnual, taxM: taxM, wolseM: wolseM,
      diffM: diffM, years: years, jeonseTotal: jeonseTotal, wolseTotal: wolseTotal, diffTotal: diffTotal,
      baseRate: baseRate, legalPct: legalPct, gap: gap, legalMonthly: legalMonthly,
      effectivePct: effectivePct, breakEvenPct: breakEvenPct, legalRatioPct: legalRatioPct,
      jeonseWins: diffM > 0
    };
  }

  root.RentVsJeonseModel = computeModel;
  if (typeof document === 'undefined') return;

  var T = root.Tools;
  var doc = document;

  /* ---------- DOM ---------- */
  var card = doc.getElementById('calcCard');
  var out = doc.getElementById('resultArea');
  var alertEl = doc.getElementById('alert');
  var actionsEl = doc.getElementById('resultActions');
  var copyBtn = doc.getElementById('copyResultBtn');
  var copyMsg = doc.getElementById('copyResultMsg');
  var resetBtn = doc.getElementById('resetInputsBtn');

  var el = {
    jeonseDeposit: doc.getElementById('jeonseDeposit'),
    jeonseLoan: doc.getElementById('jeonseLoan'),
    jeonseRate: doc.getElementById('jeonseRate'),
    jeonseOpp: doc.getElementById('jeonseOpp'),
    jeonseFee: doc.getElementById('jeonseFee'),
    wolseDeposit: doc.getElementById('wolseDeposit'),
    wolseRent: doc.getElementById('wolseRent'),
    wolseFee: doc.getElementById('wolseFee'),
    rentTaxRate: doc.getElementById('rentTaxRate'),
    compareYears: doc.getElementById('compareYears'),
    baseRate: doc.getElementById('baseRate')
  };

  var lastSummary = '';

  function L(ko, en) { return T.getLang() === 'en' ? en : ko; }
  function fmtWon(n) {
    var s = Math.round(Math.abs(n)).toLocaleString('en-US');
    return T.getLang() === 'en' ? (n < 0 ? '-' : '') + '₩' + s : (n < 0 ? '-' : '') + s + '원';
  }
  function fmtMan(n) {
    var v = Math.round(n * 100) / 100;
    return v.toLocaleString('en-US');
  }
  /* 만원 단위 금액을 1억 이상은 '억 원', 미만은 '만 원'으로 읽기 쉽게 */
  function fmtKrw(man) {
    if (T.getLang() === 'en') return '₩' + Math.round(man * 10000).toLocaleString('en-US');
    if (man >= 10000) return (Math.round(man / 100) / 100).toLocaleString('en-US') + '억 원';
    return fmtMan(man) + '만 원';
  }
  function fmtPct(n, d) {
    return (n == null || !isFinite(n)) ? '—' : n.toFixed(d == null ? 2 : d) + '%';
  }
  function readVal(input, min, max, dflt) {
    var v = parseFloat(String(input && input.value).replace(/,/g, ''));
    if (!isFinite(v)) v = dflt;
    if (v < min) v = min;
    if (v > max) v = max;
    return v;
  }

  function readModel() {
    return {
      jeonseDeposit: readVal(el.jeonseDeposit, 0, 1000000, 0),
      jeonseLoan: readVal(el.jeonseLoan, 0, 1000000, 0),
      jeonseRate: readVal(el.jeonseRate, 0, 20, 0),
      jeonseOpp: readVal(el.jeonseOpp, 0, 20, 0),
      jeonseFee: readVal(el.jeonseFee, 0, 500, 0),
      wolseDeposit: readVal(el.wolseDeposit, 0, 1000000, 0),
      wolseRent: readVal(el.wolseRent, 0, 5000, 0),
      wolseFee: readVal(el.wolseFee, 0, 500, 0),
      rentTaxRate: parseFloat(el.rentTaxRate && el.rentTaxRate.value) || 0,
      compareYears: Math.round(readVal(el.compareYears, 1, 10, 2)),
      baseRate: readVal(el.baseRate, 0, 10, 3.25)
    };
  }

  function stat(label, value, sub, hi) {
    return '<div class="stat' + (hi ? ' highlight' : '') + '"><div class="stat-label">' + label + '</div><div class="stat-value">' + value + '</div><div class="stat-sub">' + (sub || '') + '</div></div>';
  }

  function render() {
    var x = readModel();
    if (!x.jeonseDeposit || (!x.wolseRent && !x.wolseDeposit)) {
      out.innerHTML = '';
      lastSummary = '';
      if (actionsEl) actionsEl.hidden = true;
      T.showAlert(alertEl, L('전세 보증금과 월세(또는 월세 보증금)를 입력해 주세요.', 'Enter the jeonse deposit and the monthly rent (or its deposit).'));
      return;
    }
    T.showAlert(alertEl, '');

    // 대출금액이 보증금을 넘으면 보증금 상한으로 맞춘다.
    var loanWon = x.jeonseLoan * 10000;
    if (loanWon > x.jeonseDeposit * 10000) {
      x.jeonseLoan = x.jeonseDeposit;
      if (el.jeonseLoan) el.jeonseLoan.value = String(x.jeonseDeposit);
    }

    var r = computeModel(x);
    var years = r.years;
    var gapTxt = L('보증금 차액 ' + fmtKrw(r.gap / 10000), 'deposit gap ' + fmtWon(r.gap));

    var html = '';
    html += '<div class="big-result">';
    if (Math.abs(r.diffM) < 1) {
      html += '<div class="big-label">' + L('월 환산 비용 차이', 'Monthly cost difference') + '</div>';
      html += '<div class="big-value" id="winnerValue">' + L('전세와 월세 비용이 거의 같습니다', 'Jeonse and monthly rent cost about the same') + '</div>';
    } else if (r.jeonseWins) {
      html += '<div class="big-label">' + L('월 환산 비용 차이', 'Monthly cost difference') + '</div>';
      html += '<div class="big-value" id="winnerValue">' + L('전세가 월 ' + fmtWon(r.diffM) + ' 저렴', 'Jeonse is cheaper by ' + fmtWon(r.diffM) + ' / month') + '</div>';
    } else {
      html += '<div class="big-label">' + L('월 환산 비용 차이', 'Monthly cost difference') + '</div>';
      html += '<div class="big-value" id="winnerValue">' + L('월세가 월 ' + fmtWon(-r.diffM) + ' 저렴', 'Monthly rent is cheaper by ' + fmtWon(-r.diffM) + ' / month') + '</div>';
    }
    html += '<div class="big-sub">' +
      L('전세', 'Jeonse') + ' <strong>' + fmtWon(r.jeonseM) + '</strong>/' + L('월', 'mo') + ' · ' +
      L('월세', 'Rent') + ' <strong>' + fmtWon(r.wolseM) + '</strong>/' + L('월', 'mo') + ' (' + L('세액공제 후', 'after tax credit') + ') · ' +
      years + L('년 총 차이', ' yr total gap') + ' <strong>' + fmtWon(Math.abs(r.diffTotal)) + '</strong> ' + (r.jeonseWins ? L('(전세 유리)', '(jeonse cheaper)') : L('(월세 유리)', '(rent cheaper)')) +
      '</div>';
    html += '</div>';

    html += '<div class="stat-grid">';
    html += stat(L('전세 월 환산 비용', 'Jeonse monthly cost'), fmtWon(r.jeonseM),
      L('대출이자 ' + fmtWon(r.loanIntM) + ' + 기회비용 ' + fmtWon(r.oppM) + ' + 관리비 ' + fmtWon(r.jFee), 'Interest ' + fmtWon(r.loanIntM) + ' + opportunity ' + fmtWon(r.oppM) + ' + fee ' + fmtWon(r.jFee)), true);
    html += stat(L('월세 월 환산 비용', 'Rent monthly cost'), fmtWon(r.wolseM),
      L('월세 ' + fmtWon(r.wRentM) + ' + 관리비 ' + fmtWon(r.wFeeM) + ' − 세액공제 ' + fmtWon(r.taxM), 'Rent ' + fmtWon(r.wRentM) + ' + fee ' + fmtWon(r.wFeeM) + ' − credit ' + fmtWon(r.taxM)));
    html += stat(L('연간 비용 차이', 'Annual cost gap'), fmtWon(Math.abs(r.diffM) * 12),
      r.jeonseWins ? L('전세가 연간 저렴', 'Jeonse cheaper per year') : L('월세가 연간 저렴', 'Rent cheaper per year'));
    html += stat(years + L('년 총비용 차이', ' yr total gap'), fmtWon(Math.abs(r.diffTotal)),
      L('전세 ' + fmtWon(r.jeonseTotal) + ' vs 월세 ' + fmtWon(r.wolseTotal), 'Jeonse ' + fmtWon(r.jeonseTotal) + ' vs rent ' + fmtWon(r.wolseTotal)), true);
    html += stat(L('월세 세액공제', 'Rent tax credit'), fmtWon(r.taxAnnual) + L('/년', '/yr'),
      L('월 환산 ' + fmtWon(r.taxM) + ' · 공제율 ' + (r.taxRate * 100).toFixed(0) + '% · 연 1,000만 원 한도', 'Monthly ' + fmtWon(r.taxM) + ' · ' + (r.taxRate * 100).toFixed(0) + '% · ₩10M annual cap'));
    html += stat(L('손익분기 전환율 (관리비 제외)', 'Break-even conversion rate'), fmtPct(r.breakEvenPct),
      r.effectivePct == null ? L('보증금 차액이 없습니다', 'No deposit gap') :
        (r.effectivePct <= r.breakEvenPct ? L('월세 실효 ' + fmtPct(r.effectivePct) + ' → 월세가 유리', 'Effective rent ' + fmtPct(r.effectivePct) + ' → rent wins')
          : L('월세 실효 ' + fmtPct(r.effectivePct) + ' → 전세가 유리', 'Effective rent ' + fmtPct(r.effectivePct) + ' → jeonse wins')));
    html += stat(L('법정 전환율 상한', 'Legal conversion cap'), fmtPct(r.legalPct),
      L('기준금리 ' + fmtPct(r.baseRate) + ' + 2%p · 환산 월세 ' + fmtWon(r.legalMonthly) + ' (' + (r.legalRatioPct == null ? '—' : L('제시 월세의 ' + r.legalRatioPct.toFixed(0) + '%', r.legalRatioPct.toFixed(0) + '% of offered rent')) + ')',
        'Base ' + fmtPct(r.baseRate) + ' + 2%p · reference rent ' + fmtWon(r.legalMonthly)));
    html += '</div>';

    // 월 비용 구성
    html += '<h2 style="font-size:1.05rem;margin:22px 0 0">' + L('월 비용 구성', 'Monthly cost breakdown') + '</h2>';
    html += '<div class="table-wrap"><table class="data-table" aria-label="' + L('월 비용 구성', 'Monthly cost breakdown') + '">';
    html += '<thead><tr><th>' + L('구분', 'Item') + '</th><th>' + L('월 금액', 'Per month') + '</th><th>' + L('연간', 'Per year') + '</th><th>' + L('비고', 'Note') + '</th></tr></thead><tbody>';
    html += '<tr><td>' + L('전세 · 전세대출 이자', 'Jeonse · loan interest') + '</td><td>' + fmtWon(r.loanIntM) + '</td><td>' + fmtWon(r.loanIntM * 12) + '</td><td class="rate">' + L('대출 ' + fmtKrw(r.loan / 10000) + ' × ' + fmtPct(r.loanRate) + ' ÷ 12', 'Loan ' + fmtKrw(r.loan / 10000) + ' × ' + fmtPct(r.loanRate) + ' ÷ 12') + '</td></tr>';
    html += '<tr><td>' + L('전세 · 자기자금 기회비용', 'Jeonse · opportunity cost') + '</td><td>' + fmtWon(r.oppM) + '</td><td>' + fmtWon(r.oppM * 12) + '</td><td class="rate">' + L('자기자금 ' + fmtKrw(r.own / 10000) + ' × ' + fmtPct(r.oppRate) + ' ÷ 12', 'Own cash ' + fmtKrw(r.own / 10000) + ' × ' + fmtPct(r.oppRate) + ' ÷ 12') + '</td></tr>';
    html += '<tr><td>' + L('전세 · 관리비', 'Jeonse · maintenance fee') + '</td><td>' + fmtWon(r.jFee) + '</td><td>' + fmtWon(r.jFee * 12) + '</td><td class="rate">' + L('입력값', 'Input') + '</td></tr>';
    html += '<tr class="is-current"><td><strong>' + L('전세 합계', 'Jeonse total') + '</strong></td><td><strong>' + fmtWon(r.jeonseM) + '</strong></td><td><strong>' + fmtWon(r.jeonseM * 12) + '</strong></td><td></td></tr>';
    html += '<tr><td>' + L('월세 · 월세', 'Rent · monthly rent') + '</td><td>' + fmtWon(r.wRentM) + '</td><td>' + fmtWon(r.wRentM * 12) + '</td><td class="rate">' + L('보증금 ' + fmtKrw(r.wDeposit / 10000), 'Deposit ' + fmtKrw(r.wDeposit / 10000)) + '</td></tr>';
    html += '<tr><td>' + L('월세 · 관리비', 'Rent · maintenance fee') + '</td><td>' + fmtWon(r.wFeeM) + '</td><td>' + fmtWon(r.wFeeM * 12) + '</td><td class="rate">' + L('입력값', 'Input') + '</td></tr>';
    html += '<tr><td>' + L('월세 · 세액공제', 'Rent · tax credit') + '</td><td>− ' + fmtWon(r.taxM) + '</td><td>− ' + fmtWon(r.taxAnnual) + '</td><td class="rate">' + L('연 월세 ' + fmtMan(r.annualRent / 10000) + '만 원 중 1,000만 원 한도 × ' + (r.taxRate * 100).toFixed(0) + '%', 'Cap ₩10M × ' + (r.taxRate * 100).toFixed(0) + '%') + '</td></tr>';
    html += '<tr class="is-current"><td><strong>' + L('월세 합계', 'Rent total') + '</strong></td><td><strong>' + fmtWon(r.wolseM) + '</strong></td><td><strong>' + fmtWon(r.wolseM * 12) + '</strong></td><td></td></tr>';
    html += '</tbody></table></div>';

    // 전환율 비교
    html += '<h2 style="font-size:1.05rem;margin:22px 0 0">' + L('전환율 비교 (' + gapTxt + ')', 'Conversion rate comparison (' + gapTxt + ')') + '</h2>';
    html += '<div class="table-wrap"><table class="data-table" aria-label="' + L('전환율 비교', 'Conversion rate comparison') + '">';
    html += '<thead><tr><th>' + L('구분', 'Rate') + '</th><th>' + L('연 전환율', 'Annual rate') + '</th><th>' + L('월 환산 금액', 'Monthly equivalent') + '</th><th>' + L('의미', 'Meaning') + '</th></tr></thead><tbody>';
    html += '<tr><td>' + L('법정 전환율 상한', 'Legal cap') + '</td><td>' + fmtPct(r.legalPct) + '</td><td>' + fmtWon(r.legalMonthly) + '</td><td class="rate">' + L('기준금리 ' + fmtPct(r.baseRate) + ' + 2%p · 보증금→월세 전환 시 상한', 'Base ' + fmtPct(r.baseRate) + ' + 2%p · cap for converting deposit to rent') + '</td></tr>';
    html += '<tr><td>' + L('손익분기 전환율', 'Break-even rate') + '</td><td>' + fmtPct(r.breakEvenPct) + '</td><td>' + fmtWon(r.jeonseFinanceM) + '</td><td class="rate">' + L('전세 금융비용(이자+기회비용) ÷ 보증금 차액 · 이보다 월세 실효율이 낮으면 월세 유리', 'Jeonse financing cost ÷ deposit gap') + '</td></tr>';
    html += '<tr class="is-current"><td>' + L('월세 실효 전환율', 'Effective rent rate') + '</td><td>' + fmtPct(r.effectivePct) + '</td><td>' + fmtWon(r.wRentM - r.taxM) + '</td><td class="rate">' + L('(연 월세 − 세액공제) ÷ 보증금 차액', '(Annual rent − credit) ÷ deposit gap') + '</td></tr>';
    html += '</tbody></table></div>';
    html += '<p class="table-caption">' + L('법정 전환율은 임대인이 기존 보증금을 월세로 바꿀 때 적용되는 상한입니다. 다른 매물의 월세와 비교할 때는 참고 기준으로만 쓰세요. 손익분기·실효 전환율은 관리비 차이를 제외한 금융비용 기준이며, 아래 최종 비교에는 관리비가 모두 반영됩니다.', 'The legal rate caps deposit-to-rent conversion by the same landlord; use it as a reference across listings. The break-even and effective rates compare financing costs only; the headline result includes maintenance fees.') + '</p>';

    out.innerHTML = html;

    var diffWord = Math.abs(r.diffM) < 1 ? L('거의 동일', 'about equal') : (r.jeonseWins ? L('전세가 월 ' + fmtWon(r.diffM) + ' 저렴', 'jeonse cheaper by ' + fmtWon(r.diffM) + '/mo') : L('월세가 월 ' + fmtWon(-r.diffM) + ' 저렴', 'rent cheaper by ' + fmtWon(-r.diffM) + '/mo'));
    lastSummary = L(
      '[전세 vs 월세 비교] 전세 ' + fmtKrw(x.jeonseDeposit) + '(대출 ' + fmtKrw(r.loan / 10000) + ' @' + fmtPct(r.loanRate) + ', 기회비용 ' + fmtPct(r.oppRate) + ') vs 월세 보증금 ' + fmtKrw(r.wDeposit / 10000) + '·월 ' + fmtKrw(r.wRentM / 10000) + '(세액공제 ' + (r.taxRate * 100).toFixed(0) + '%) → ' + diffWord + ' · ' + years + '년 차이 ' + fmtWon(Math.abs(r.diffTotal)) + ' · 법정 전환율 ' + fmtPct(r.legalPct) + ' | ' + PAGE_URL,
      '[Rent vs Jeonse] Jeonse ' + fmtKrw(r.deposit / 10000) + ' (loan ' + fmtKrw(r.loan / 10000) + ' @' + fmtPct(r.loanRate) + ') vs rent deposit ' + fmtKrw(r.wDeposit / 10000) + ' + ' + fmtKrw(r.wRentM / 10000) + '/mo → ' + diffWord + ' · ' + years + '-yr gap ' + fmtWon(Math.abs(r.diffTotal)) + ' | ' + PAGE_URL
    );
    if (actionsEl) actionsEl.hidden = false;
  }

  if (card) T.rememberInputs('rent-vs-jeonse', card, resetBtn, render);

  Object.keys(el).forEach(function (k) {
    var node = el[k];
    if (!node) return;
    node.addEventListener('input', render);
    node.addEventListener('change', render);
  });
  doc.addEventListener('langchange', render);
  T.setupCopyButton(copyBtn, copyMsg, function () { return lastSummary; });

  render();
})(typeof window !== 'undefined' ? window : this);
