/* 예금·적금 이자 계산기 — 정기예금·정기적금, 단리/복리, 일반과세 15.4%·세금우대 9.5%·비과세 0% (브라우저 로컬 계산) */
(function () {
  'use strict';
  var T = window.Tools;
  var doc = document;

  var TAX = {
    general: { rate: 0.154, ko: '일반과세 (15.4%)', en: 'General (15.4%)' },
    favored: { rate: 0.095, ko: '세금우대 (9.5%)', en: 'Tax-favoured (9.5%)' },
    exempt: { rate: 0, ko: '비과세 (0%)', en: 'Tax-free (0%)' }
  };
  var TAX_ORDER = ['general', 'favored', 'exempt'];

  function floor10(n) { return Math.floor((n + 1e-6) / 10) * 10; }

  /* 정기예금 이자: P × (단리 r×월/12 | 월복리 (1+r/12)^월 − 1) */
  function depositInterest(P, ratePct, months, compound) {
    var r = Math.max(0, ratePct) / 100;
    if (!compound) return P * r * months / 12;
    var i = r / 12;
    return P * (Math.pow(1 + i, months) - 1);
  }

  /* 정기적금 이자: 매월 초 납입, 첫 회차가 가장 오래 예치(월 수 기준) */
  function installmentInterest(A, ratePct, months, compound) {
    var r = Math.max(0, ratePct) / 100;
    var i = r / 12;
    var sum = 0;
    if (!compound) {
      return A * i * months * (months + 1) / 2;
    }
    for (var k = 1; k <= months; k++) sum += A * (Math.pow(1 + i, k) - 1);
    return sum;
  }

  function compute(kind, amount, ratePct, months, compound, taxKey) {
    var principalTotal = kind === 'deposit' ? amount : amount * months;
    var beforeTax = kind === 'deposit'
      ? depositInterest(amount, ratePct, months, compound)
      : installmentInterest(amount, ratePct, months, compound);
    var taxRate = (TAX[taxKey] || TAX.general).rate;
    var tax = floor10(beforeTax * taxRate);
    var afterTax = Math.floor(beforeTax) - tax;
    return {
      kind: kind, principalTotal: principalTotal, beforeTax: Math.floor(beforeTax), tax: tax,
      afterTax: afterTax, afterTotal: principalTotal + afterTax, taxRate: taxRate
    };
  }

  /* ---------- DOM ---------- */
  var tabs = doc.querySelectorAll('.tabbar [data-stab]');
  var panels = doc.querySelectorAll('[data-spanel]');
  var principalInput = doc.getElementById('depositPrincipal');
  var depositRateInput = doc.getElementById('depositRate');
  var depositMonthsInput = doc.getElementById('depositMonths');
  var monthlyInput = doc.getElementById('savingMonthly');
  var savingRateInput = doc.getElementById('savingRate');
  var savingMonthsInput = doc.getElementById('savingMonths');
  var intModeInputs = doc.querySelectorAll('input[name="intMode"]');
  var taxModeInputs = doc.querySelectorAll('input[name="taxMode"]');
  var out = doc.getElementById('resultArea');
  var alertEl = doc.getElementById('alert');
  var actionsEl = doc.getElementById('resultActions');
  var copyBtn = doc.getElementById('copyResultBtn');
  var copyMsg = doc.getElementById('copyResultMsg');
  var resetBtn = doc.getElementById('resetInputsBtn');
  var lastSummary = '';
  var currentTab = 'deposit';

  function L(ko, en) { return T.getLang() === 'en' ? en : ko; }
  function fmtWon(n) {
    var s = Math.round(Math.abs(n)).toLocaleString('en-US');
    return T.getLang() === 'en' ? (n < 0 ? '-' : '') + '₩' + s : (n < 0 ? '-' : '') + s + '원';
  }
  function fmtMan(n) { return (Math.round(n * 10) / 10).toLocaleString('en-US'); }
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

  function setTab(tab) {
    currentTab = tab;
    for (var i = 0; i < tabs.length; i++) {
      tabs[i].setAttribute('aria-selected', String(tabs[i].getAttribute('data-stab') === tab));
    }
    for (var j = 0; j < panels.length; j++) {
      panels[j].hidden = panels[j].getAttribute('data-spanel') !== tab;
    }
  }

  function render() {
    var kind = currentTab;
    var amountMan, ratePct, months;
    if (kind === 'deposit') {
      amountMan = readVal(principalInput, 0, 1000000, 0);
      ratePct = readVal(depositRateInput, 0, 100, 0);
      months = Math.round(readVal(depositMonthsInput, 1, 600, 0));
    } else {
      amountMan = readVal(monthlyInput, 0, 100000, 0);
      ratePct = readVal(savingRateInput, 0, 100, 0);
      months = Math.round(readVal(savingMonthsInput, 1, 600, 0));
    }
    var compound = readRadio(intModeInputs, 'simple') === 'compound';
    var taxKey = readRadio(taxModeInputs, 'general');

    if (!amountMan || !months) { out.innerHTML = ''; lastSummary = ''; if (actionsEl) actionsEl.hidden = true; T.showAlert(alertEl, ''); return; }
    T.showAlert(alertEl, '');

    var amount = amountMan * 10000;
    var r = compute(kind, amount, ratePct, months, compound, taxKey);
    var all = {};
    for (var t = 0; t < TAX_ORDER.length; t++) all[TAX_ORDER[t]] = compute(kind, amount, ratePct, months, compound, TAX_ORDER[t]);

    var html = '';
    html += '<div class="big-result">';
    html += '<div class="big-label">' + L('세후 이자 (만기 수령)', 'Interest after tax (at maturity)') + '</div>';
    html += '<div class="big-value" id="afterTaxInterest">' + fmtWon(r.afterTax) + '</div>';
    html += '<div class="big-sub">' + L('세전 이자', 'Interest before tax') + ' <strong>' + fmtWon(r.beforeTax) + '</strong> · ' +
      L('세금', 'Tax') + ' <strong>' + fmtWon(r.tax) + '</strong> (' + (r.taxRate * 100).toFixed(1) + '%) · ' +
      L('세후 수령액', 'Payout after tax') + ' <strong>' + fmtWon(r.afterTotal) + '</strong> · ' +
      L('납입원금', 'Principal paid') + ' <strong>' + fmtWon(r.principalTotal) + '</strong></div>';
    html += '</div>';

    html += '<div class="stat-grid">';
    function stat(label, value, sub, hi) {
      return '<div class="stat' + (hi ? ' highlight' : '') + '"><div class="stat-label">' + label + '</div><div class="stat-value">' + value + '</div><div class="stat-sub">' + (sub || '') + '</div></div>';
    }
    html += stat(L('납입원금', 'Principal paid'), fmtWon(r.principalTotal), kind === 'deposit' ? L('예치금 ' + fmtMan(amountMan) + '만 원', fmtMan(amountMan) + ' × 10,000 KRW') : L('월 ' + fmtMan(amountMan) + '만 원 × ' + months + '개월', fmtMan(amountMan) + ' × 10,000 KRW × ' + months + ' months'));
    html += stat(L('세전 이자', 'Interest before tax'), fmtWon(r.beforeTax), (compound ? L('복리(월 단위)', 'Compounded monthly') : L('단리', 'Simple')) + ' · ' + fmtMan(ratePct) + '% · ' + months + L('개월', ' months'));
    html += stat(L('세금', 'Tax'), fmtWon(r.tax), (TAX[taxKey] ? (T.getLang() === 'en' ? TAX[taxKey].en : TAX[taxKey].ko) : ''), false);
    html += stat(L('세후 이자', 'Interest after tax'), fmtWon(r.afterTax), L('만기에 받는 이자', 'Received at maturity'), true);
    html += stat(L('세후 수령액', 'Payout after tax'), fmtWon(r.afterTotal), L('납입원금 + 세후 이자', 'Principal + net interest'), true);
    html += '</div>';

    // 과세 유형별 비교
    html += '<h2 style="font-size:1.05rem;margin:22px 0 0">' + L('과세 유형별 세전·세후 수령액 비교', 'Compare by tax treatment') + '</h2>';
    html += '<div class="table-wrap"><table class="data-table" aria-label="' + L('과세 유형별 비교', 'Tax treatment comparison') + '">';
    html += '<thead><tr><th>' + L('과세 유형', 'Tax treatment') + '</th><th>' + L('세율', 'Rate') + '</th><th>' + L('세금', 'Tax') + '</th><th>' + L('세후 이자', 'Net interest') + '</th><th>' + L('세후 수령액', 'Net payout') + '</th><th>' + L('일반과세 대비', 'vs general') + '</th></tr></thead><tbody>';
    for (var k = 0; k < TAX_ORDER.length; k++) {
      var key = TAX_ORDER[k];
      var rr = all[key];
      var diff = rr.afterTax - all.general.afterTax;
      html += '<tr class="' + (key === taxKey ? 'is-current' : '') + '"><td>' + (T.getLang() === 'en' ? TAX[key].en : TAX[key].ko) + '</td><td>' + (rr.taxRate * 100).toFixed(1) + '%</td><td>' + fmtWon(rr.tax) + '</td><td>' + fmtWon(rr.afterTax) + '</td><td>' + fmtWon(rr.afterTotal) + '</td><td>' + (diff === 0 ? '—' : '+' + fmtWon(diff)) + '</td></tr>';
    }
    html += '</tbody></table></div>';
    html += '<p class="table-caption">' + L(
      kind === 'deposit'
        ? '정기예금: 원금 ' + fmtMan(amountMan) + '만 원을 ' + months + '개월 예치하고 만기에 이자를 받는 기준입니다. ' + (compound ? '복리는 월 단위 복리(매월 이자에 이자)로 계산했습니다.' : '단리는 원금에만 이자가 붙습니다.')
        : '정기적금: 매월 ' + fmtMan(amountMan) + '만 원을 매월 초에 납입하고 만기에 원금과 이자를 함께 받는 기준입니다. 첫 회차가 ' + months + '개월, 마지막 회차가 1개월 이자를 받습니다. ' + (compound ? '복리는 매월 이자를 원금에 더하는 월복리 기준입니다.' : '단리는 회차별 예치 기간에 비례해 이자가 붙습니다.'),
      kind === 'deposit'
        ? 'Time deposit: ' + fmtMan(amountMan) + ' × 10,000 KRW for ' + months + ' months, interest paid at maturity. ' + (compound ? 'Monthly compounding.' : 'Simple interest.')
        : 'Savings plan: ' + fmtMan(amountMan) + ' × 10,000 KRW deposited at the start of each month for ' + months + ' months. ' + (compound ? 'Monthly compounding.' : 'Simple interest pro-rated by months on deposit.')) + '</p>';

    // 세전·세후 요약 표 (단리/복리 비교가 아니라 선택 결과의 상세)
    html += '<h2 style="font-size:1.05rem;margin:22px 0 0">' + L('계산 내역', 'Calculation detail') + '</h2>';
    html += '<div class="table-wrap"><table class="data-table" aria-label="' + L('계산 내역', 'Calculation detail') + '">';
    html += '<thead><tr><th>' + L('구분', 'Item') + '</th><th>' + L('금액', 'Amount') + '</th><th>' + L('비고', 'Note') + '</th></tr></thead><tbody>';
    html += '<tr><td>' + L('납입원금', 'Principal paid') + '</td><td>' + fmtWon(r.principalTotal) + '</td><td class="rate">' + (kind === 'deposit' ? L('예치금', 'Deposit') : L('월 납입액 × ' + months + '개월', 'Monthly × ' + months)) + '</td></tr>';
    html += '<tr><td>' + L('세전 이자', 'Interest before tax') + '</td><td>' + fmtWon(r.beforeTax) + '</td><td class="rate">' + fmtMan(ratePct) + '% · ' + months + L('개월 · ', ' months · ') + (compound ? L('월복리', 'monthly compound') : L('단리', 'simple')) + '</td></tr>';
    html += '<tr><td>' + L('과세 (세금)', 'Tax') + '</td><td>' + fmtWon(r.tax) + '</td><td class="rate">' + L('이자소득세 + 지방소득세 = ' + (r.taxRate * 100).toFixed(1) + '% (10원 미만 절사)', 'Withholding ' + (r.taxRate * 100).toFixed(1) + '% (rounded down to 10 KRW)') + '</td></tr>';
    html += '</tbody><tfoot><tr><td>' + L('세후 이자', 'Interest after tax') + '</td><td>' + fmtWon(r.afterTax) + '</td><td></td></tr>';
    html += '<tr><td>' + L('세후 수령액', 'Payout after tax') + '</td><td>' + fmtWon(r.afterTotal) + '</td><td></td></tr></tfoot></table></div>';

    out.innerHTML = html;

    var taxName = TAX[taxKey] ? (T.getLang() === 'en' ? TAX[taxKey].en : TAX[taxKey].ko) : '';
    lastSummary = L(
      '[예금·적금 이자 계산기] ' + (kind === 'deposit' ? '정기예금 ' + fmtMan(amountMan) + '만 원' : '정기적금 월 ' + fmtMan(amountMan) + '만 원') + ' · 연 ' + fmtMan(ratePct) + '% · ' + months + '개월 · ' + (compound ? '월복리' : '단리') + ' · ' + taxName + ' → 세전 이자 ' + fmtWon(r.beforeTax) + ' · 세금 ' + fmtWon(r.tax) + ' · 세후 이자 ' + fmtWon(r.afterTax) + ' · 세후 수령액 ' + fmtWon(r.afterTotal) + ' | https://ohs575-lab.github.io/tools/savings-calculator.html',
      '[Savings Calculator] ' + (kind === 'deposit' ? 'deposit ' + fmtMan(amountMan) + '×10k' : 'monthly ' + fmtMan(amountMan) + '×10k') + ' · ' + fmtMan(ratePct) + '% · ' + months + ' mo · ' + (compound ? 'monthly compound' : 'simple') + ' · ' + taxName + ' → interest before tax ' + fmtWon(r.beforeTax) + ' · tax ' + fmtWon(r.tax) + ' · net interest ' + fmtWon(r.afterTax) + ' · payout ' + fmtWon(r.afterTotal) + ' | https://ohs575-lab.github.io/tools/savings-calculator.html'
    );
    if (actionsEl) actionsEl.hidden = false;
  }

  for (var i = 0; i < tabs.length; i++) {
    tabs[i].addEventListener('click', function () { setTab(this.getAttribute('data-stab')); render(); });
  }
  [principalInput, depositRateInput, depositMonthsInput, monthlyInput, savingRateInput, savingMonthsInput].forEach(function (el) {
    if (!el) return;
    el.addEventListener('input', render);
    el.addEventListener('change', render);
  });
  for (var j = 0; j < intModeInputs.length; j++) intModeInputs[j].addEventListener('change', render);
  for (var k = 0; k < taxModeInputs.length; k++) taxModeInputs[k].addEventListener('change', render);
  doc.addEventListener('langchange', render);

  T.rememberInputs('savings', doc.querySelector('.tool-card'), resetBtn, render);
  T.setupCopyButton(copyBtn, copyMsg, function () { return lastSummary; });

  setTab('deposit');
  render();

  window.SavingsCalc = {
    TAX: TAX, depositInterest: depositInterest, installmentInterest: installmentInterest, compute: compute
  };
})();
