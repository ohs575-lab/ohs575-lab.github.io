/* 대출이자 계산기 — 원리금균등·원금균등·만기일시, 거치기간, 회차별 상환 스케줄 (브라우저 로컬 계산) */
(function () {
  'use strict';
  var T = window.Tools;
  var doc = document;

  /* 월 단위 상환 스케줄 계산
   * P: 원금(원), annualRatePct: 연 이자율(%), months: 총 기간(개월), grace: 거치기간(개월), mode: 'equal' | 'principal' | 'bullet'
   * 반환: { rows: [{no, payment, interest, principal, balance}], totalInterest, totalPayment, firstPayment, maxPayment, lastPayment } */
  function buildSchedule(P, annualRatePct, months, grace, mode) {
    months = Math.max(1, Math.round(months) || 0);
    var i = Math.max(0, annualRatePct) / 1200;
    var g = Math.max(0, Math.min(months - 1, Math.round(grace) || 0));
    if (mode === 'bullet') g = 0;
    var rows = [];
    var bal = P;
    var totalInterest = 0, totalPayment = 0;
    var repayMonths = months - g;
    var equalPay = 0;
    if (mode === 'equal') {
      equalPay = i > 0 ? (P * i) / (1 - Math.pow(1 + i, -repayMonths)) : P / repayMonths;
    }
    var equalPrinc = repayMonths > 0 ? P / repayMonths : 0;

    for (var k = 1; k <= months; k++) {
      var interest = bal * i;
      var principal = 0;
      if (mode === 'bullet') {
        principal = k === months ? bal : 0;
      } else if (k <= g) {
        principal = 0; // 거치기간: 이자만 납부
      } else if (mode === 'equal') {
        principal = equalPay - interest;
        if (k === months) principal = bal;
      } else { // principal (원금균등)
        principal = k === months ? bal : equalPrinc;
      }
      if (principal < 0) principal = 0;
      if (principal > bal) principal = bal;
      var payment = principal + interest;
      bal = bal - principal;
      if (bal < 0.5) bal = 0;

      var rInterest = Math.round(interest);
      var rPrincipal = Math.round(principal);
      var rPayment = rInterest + rPrincipal;
      var rBalance = Math.max(0, Math.round(bal));
      rows.push({ no: k, payment: rPayment, interest: rInterest, principal: rPrincipal, balance: rBalance });
      totalInterest += rInterest;
      totalPayment += rPayment;
    }

    var firstPayment = rows.length ? rows[0].payment : 0;
    var maxPayment = 0, lastPayment = rows.length ? rows[rows.length - 1].payment : 0;
    for (var j = 0; j < rows.length; j++) if (rows[j].payment > maxPayment) maxPayment = rows[j].payment;
    // 원리금균등의 월 상환액(거치 후): 첫 상환이 아닌 거치 종료 후 첫 회차
    var regularPayment = 0;
    if (mode === 'equal') {
      var idx = Math.min(rows.length - 1, g);
      regularPayment = rows[idx] ? rows[idx].payment : 0;
    } else if (mode === 'principal') {
      regularPayment = rows[Math.min(rows.length - 1, g)] ? rows[Math.min(rows.length - 1, g)].payment : 0;
    } else {
      regularPayment = rows[0] ? rows[0].payment : 0;
    }

    return {
      rows: rows, totalInterest: totalInterest, totalPayment: totalPayment,
      firstPayment: firstPayment, maxPayment: maxPayment, lastPayment: lastPayment,
      regularPayment: regularPayment, months: months, grace: g
    };
  }

  /* ---------- DOM ---------- */
  var amountInput = doc.getElementById('loanAmount');
  var rateInput = doc.getElementById('loanRate');
  var termInput = doc.getElementById('loanTerm');
  var graceInput = doc.getElementById('loanGrace');
  var modeInputs = doc.querySelectorAll('input[name="repayMode"]');
  var out = doc.getElementById('resultArea');
  var alertEl = doc.getElementById('alert');
  var actionsEl = doc.getElementById('resultActions');
  var copyBtn = doc.getElementById('copyResultBtn');
  var copyMsg = doc.getElementById('copyResultMsg');
  var resetBtn = doc.getElementById('resetInputsBtn');
  var lastSummary = '';
  var MODES = ['equal', 'principal', 'bullet'];

  function L(ko, en) { return T.getLang() === 'en' ? en : ko; }
  function fmtWon(n) {
    var s = Math.round(Math.abs(n)).toLocaleString('en-US');
    return T.getLang() === 'en' ? (n < 0 ? '-' : '') + '₩' + s : (n < 0 ? '-' : '') + s + '원';
  }
  function fmtMan(n) {
    return (Math.round(n * 10) / 10).toLocaleString('en-US');
  }
  function fmtNum(n, d) {
    var fixed = (Math.round(n * Math.pow(10, d || 0)) / Math.pow(10, d || 0));
    return fixed.toLocaleString('en-US', { minimumFractionDigits: d || 0, maximumFractionDigits: d || 0 });
  }
  function modeName(m) {
    if (m === 'equal') return L('원리금균등상환', 'Equal instalment');
    if (m === 'principal') return L('원금균등상환', 'Equal principal');
    return L('만기일시상환', 'Interest-only, bullet');
  }

  function readMode() {
    for (var i = 0; i < modeInputs.length; i++) if (modeInputs[i].checked) return modeInputs[i].value;
    return 'equal';
  }
  function readVal(input, min, max, dflt) {
    var x = parseFloat(String(input && input.value).replace(/,/g, ''));
    if (!isFinite(x)) x = dflt;
    if (x < min) x = min;
    if (x > max) x = max;
    return x;
  }

  function render() {
    var amountMan = readVal(amountInput, 0, 1000000, 0);
    var ratePct = readVal(rateInput, 0, 100, 0);
    var years = readVal(termInput, 0, 60, 0);
    var grace = readVal(graceInput, 0, 600, 0);
    var mode = readMode();
    var P = amountMan * 10000;
    var months = Math.round(years * 12);

    if (!P || !months) {
      out.innerHTML = '';
      lastSummary = '';
      if (actionsEl) actionsEl.hidden = true;
      T.showAlert(alertEl, '');
      return;
    }
    T.showAlert(alertEl, '');

    if (grace >= months) {
      grace = Math.max(0, months - 1);
      graceInput.value = String(grace);
    }

    var r = buildSchedule(P, ratePct, months, grace, mode);
    var usedGrace = r.grace;
    var interestShare = r.totalPayment > 0 ? r.totalInterest / r.totalPayment * 100 : 0;

    var html = '';
    html += '<div class="big-result">';
    html += '<div class="big-label">' + L('총 이자 (세전)', 'Total interest (before tax)') + '</div>';
    html += '<div class="big-value" id="totalInterestValue">' + fmtWon(r.totalInterest) + '</div>';
    html += '<div class="big-sub">' + L('대출원금', 'Principal') + ' <strong>' + fmtWon(P) + '</strong> · ' +
      L('총 상환액', 'Total repayment') + ' <strong>' + fmtWon(r.totalPayment) + '</strong> · ' +
      L('이자 비중', 'Interest share') + ' <strong>' + interestShare.toFixed(1) + '%</strong> · ' +
      L('기간', 'Term') + ' <strong>' + months + L('개월', ' months') + '</strong>' +
      (usedGrace ? ' (' + L('거치 ' + usedGrace + '개월 포함', 'incl. ' + usedGrace + '-month grace') + ')' : '') + '</div>';
    html += '</div>';

    html += '<div class="stat-grid">';
    function stat(label, value, sub, hi) {
      return '<div class="stat' + (hi ? ' highlight' : '') + '"><div class="stat-label">' + label + '</div><div class="stat-value">' + value + '</div><div class="stat-sub">' + (sub || '') + '</div></div>';
    }
    html += stat(L('월 상환액 (첫 회차)', 'Monthly payment (first)'), fmtWon(r.firstPayment), mode === 'equal' && usedGrace ? L('거치기간은 이자만', 'Interest only during grace') : L(modeName(mode), ''));
    html += stat(L('월 상환액 (최대)', 'Largest monthly payment'), fmtWon(r.maxPayment), L('상환 기간 중 가장 많은 회차', 'Highest instalment'));
    html += stat(L('총 상환액', 'Total repayment'), fmtWon(r.totalPayment), L('원금 + 이자', 'Principal + interest'), true);
    html += stat(L('총 이자', 'Total interest'), fmtWon(r.totalInterest), L('연 ' + fmtNum(ratePct, 2) + '% · ' + months + '개월', fmtNum(ratePct, 2) + '% p.a. · ' + months + ' months'));
    html += stat(L('이자 비중', 'Interest share'), interestShare.toFixed(1) + '%', L('총 상환액 중 이자', 'Of total repayment'));
    html += '</div>';

    // 3가지 상환 방식 비교
    html += '<h2 style="font-size:1.05rem;margin:22px 0 0">' + L('상환 방식 비교 (같은 조건)', 'Compare repayment methods (same terms)') + '</h2>';
    html += '<div class="table-wrap"><table class="data-table" aria-label="' + L('상환 방식 비교', 'Repayment comparison') + '">';
    html += '<thead><tr><th>' + L('상환 방식', 'Method') + '</th><th>' + L('첫 회차', 'First month') + '</th><th>' + L('최대 월 상환액', 'Max monthly') + '</th><th>' + L('총 이자', 'Total interest') + '</th><th>' + L('총 상환액', 'Total repayment') + '</th><th>' + L('원리금균등 대비 이자', 'Interest vs equal') + '</th></tr></thead><tbody>';
    var cmp = {};
    for (var m = 0; m < MODES.length; m++) cmp[MODES[m]] = buildSchedule(P, ratePct, months, usedGrace, MODES[m]);
    for (var m2 = 0; m2 < MODES.length; m2++) {
      var key = MODES[m2];
      var cc = cmp[key];
      var diff = cc.totalInterest - cmp.equal.totalInterest;
      html += '<tr class="' + (key === mode ? 'is-current' : '') + '"><td>' + modeName(key) + '</td><td>' + fmtWon(cc.firstPayment) + '</td><td>' + fmtWon(cc.maxPayment) + '</td><td>' + fmtWon(cc.totalInterest) + '</td><td>' + fmtWon(cc.totalPayment) + '</td><td>' + (diff === 0 ? '—' : (diff > 0 ? '+' : '') + fmtWon(diff)) + '</td></tr>';
    }
    html += '</tbody></table></div>';
    html += '<p class="table-caption">' + L('거치기간 ' + usedGrace + '개월을 세 방식에 똑같이 적용했습니다(만기일시는 거치기간 구분 없이 만기에 원금을 상환). 원금균등은 월 원금이 일정해 상환액이 매달 줄어듭니다.', 'The same ' + usedGrace + '-month grace period is applied to all three methods (bullet repays principal at maturity).') + '</p>';

    // 회차별 스케줄 (접기/펼치기)
    html += '<details class="schedule-details" id="scheduleDetails"><summary>' + L('회차별 상환 스케줄 보기 (' + r.rows.length + '회차)', 'View full repayment schedule (' + r.rows.length + ' payments)') + '</summary>';
    html += '<div class="table-wrap schedule-wrap"><table class="data-table" aria-label="' + L('회차별 상환 스케줄', 'Repayment schedule') + '">';
    html += '<thead><tr><th>' + L('회차', 'No.') + '</th><th>' + L('상환액', 'Payment') + '</th><th>' + L('이자', 'Interest') + '</th><th>' + L('원금', 'Principal') + '</th><th>' + L('남은 원금', 'Balance') + '</th></tr></thead><tbody>';
    for (var j = 0; j < r.rows.length; j++) {
      var row = r.rows[j];
      html += '<tr><td>' + row.no + '</td><td>' + fmtWon(row.payment) + '</td><td>' + fmtWon(row.interest) + '</td><td>' + fmtWon(row.principal) + '</td><td>' + fmtWon(row.balance) + '</td></tr>';
    }
    html += '</tbody></table></div></details>';

    out.innerHTML = html;

    lastSummary = L(
      '[대출이자 계산기] 대출 ' + fmtMan(amountMan) + '만 원 · 연 ' + fmtNum(ratePct, 2) + '% · ' + years + '년' + (usedGrace ? ' (거치 ' + usedGrace + '개월)' : '') + ' · ' + modeName(mode) + ' → 월 상환액 ' + fmtWon(r.firstPayment) + ' · 총 이자 ' + fmtWon(r.totalInterest) + ' · 총 상환액 ' + fmtWon(r.totalPayment) + ' | https://ohs575-lab.github.io/tools/loan-calculator.html',
      '[Loan Calculator] ' + fmtMan(amountMan) + '×10k KRW · ' + fmtNum(ratePct, 2) + '% p.a. · ' + years + ' yr · ' + modeName(mode) + ' → monthly ' + fmtWon(r.firstPayment) + ' · total interest ' + fmtWon(r.totalInterest) + ' · total ' + fmtWon(r.totalPayment) + ' | https://ohs575-lab.github.io/tools/loan-calculator.html'
    );
    if (actionsEl) actionsEl.hidden = false;
  }

  if (amountInput) { amountInput.addEventListener('input', render); amountInput.addEventListener('change', render); }
  if (rateInput) { rateInput.addEventListener('input', render); rateInput.addEventListener('change', render); }
  if (termInput) { termInput.addEventListener('input', render); termInput.addEventListener('change', render); }
  if (graceInput) { graceInput.addEventListener('input', render); graceInput.addEventListener('change', render); }
  for (var i = 0; i < modeInputs.length; i++) modeInputs[i].addEventListener('change', render);
  doc.addEventListener('langchange', render);

  T.rememberInputs('loan', doc.querySelector('.tool-card'), resetBtn, render);
  T.setupCopyButton(copyBtn, copyMsg, function () { return lastSummary; });

  render();

  window.LoanCalc = { buildSchedule: buildSchedule };
})();
