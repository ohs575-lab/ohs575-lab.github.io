/* 복리·적립식 투자 계산기 — 초기금 + 월 적립금, 연 수익률, 기간, 세전/배당소득세 15.4%/해외주식 양도세 22%(연 250만 원 공제) (브라우저 로컬 계산) */
(function (root) {
  'use strict';

  var PAGE_URL = 'https://ohs575-lab.github.io/tools/compound-calculator.html';
  var TAX = {
    pre: { key: 'pre', rate: 0, labelKo: '세금 미반영', labelEn: 'Pre-tax' },
    general: { key: 'general', rate: 0.154, labelKo: '배당소득세 15.4%', labelEn: '15.4% dividend tax' },
    overseas: { key: 'overseas', rate: 0.22, allowance: 2500000, labelKo: '해외주식 양도세 22% (연 250만 원 공제)', labelEn: '22% overseas gains (₩2.5M allowance)' }
  };

  function taxForGain(taxKey, gain) {
    if (!(gain > 0)) return 0;
    if (taxKey === 'general') return gain * TAX.general.rate;
    if (taxKey === 'overseas') return Math.max(0, gain - TAX.overseas.allowance) * TAX.overseas.rate;
    return 0;
  }

  /* 순수 모델. 금액 입력은 만원, 반환은 원 */
  function simulate(x) {
    var P0 = Math.max(0, x.initialAmount) * 10000;
    var pmt = Math.max(0, x.monthlyAmount) * 10000;
    var annualPct = Math.max(0, x.annualRate);
    var i = annualPct / 100 / 12;
    var years = Math.max(1, Math.min(50, Math.round(x.years || 1)));
    var begin = x.timing === 'begin';
    var taxKey = TAX[x.taxMode] ? x.taxMode : 'pre';

    var balPre = P0, balAfter = P0, contrib = P0, taxCum = 0;
    var rows = [{ year: 0, contributed: P0, preTax: P0, taxCum: 0, afterTax: P0, gainAfter: 0 }];

    for (var y = 1; y <= years; y++) {
      var startAfter = balAfter;
      var yearPmt = 0;
      for (var m = 1; m <= 12; m++) {
        if (i > 0) {
          if (begin) {
            balPre = (balPre + pmt) * (1 + i);
            balAfter = (balAfter + pmt) * (1 + i);
          } else {
            balPre = balPre * (1 + i) + pmt;
            balAfter = balAfter * (1 + i) + pmt;
          }
        } else {
          balPre += pmt;
          balAfter += pmt;
        }
        yearPmt += pmt;
        contrib += pmt;
      }
      var gain = balAfter - startAfter - yearPmt; // 이번 해 운용 성과(세전)
      var tax = taxForGain(taxKey, gain);
      balAfter -= tax;
      taxCum += tax;
      rows.push({
        year: y, contributed: contrib, preTax: balPre, taxCum: taxCum,
        afterTax: balAfter, gainAfter: balAfter - contrib
      });
    }

    var finalPre = balPre;
    var finalAfter = balAfter;
    var totalContrib = contrib;
    var gainPre = finalPre - totalContrib;
    var returnPct = totalContrib > 0 ? (finalAfter - totalContrib) / totalContrib * 100 : 0;
    var doubleRule = annualPct > 0 ? 72 / annualPct : null;
    var doubleExact = annualPct > 0 ? Math.log(2) / Math.log(1 + annualPct / 100) : null;
    var inflation = Math.max(0, x.inflation || 0);
    var realValue = finalAfter / Math.pow(1 + inflation / 100, years);

    return {
      P0: P0, pmt: pmt, annualPct: annualPct, monthlyRate: i, years: years, begin: begin, taxKey: taxKey,
      rows: rows, totalContrib: totalContrib, finalPre: finalPre, finalAfter: finalAfter,
      gainPre: gainPre, taxTotal: taxCum, gainAfter: finalAfter - totalContrib,
      returnPct: returnPct, doubleRule: doubleRule, doubleExact: doubleExact,
      inflation: inflation, realValue: realValue
    };
  }

  root.CompoundModel = { simulate: simulate, taxForGain: taxForGain, TAX: TAX };
  if (typeof document === 'undefined') return;

  var T = root.Tools;
  var doc = document;

  var card = doc.getElementById('calcCard');
  var out = doc.getElementById('resultArea');
  var alertEl = doc.getElementById('alert');
  var actionsEl = doc.getElementById('resultActions');
  var copyBtn = doc.getElementById('copyResultBtn');
  var copyMsg = doc.getElementById('copyResultMsg');
  var resetBtn = doc.getElementById('resetInputsBtn');

  var el = {
    initialAmount: doc.getElementById('initialAmount'),
    monthlyAmount: doc.getElementById('monthlyAmount'),
    annualRate: doc.getElementById('annualRate'),
    years: doc.getElementById('years'),
    inflation: doc.getElementById('inflation')
  };
  var timingInputs = doc.querySelectorAll('input[name="contribTiming"]');
  var taxInputs = doc.querySelectorAll('input[name="taxMode"]');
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
  function readRadio(list, dflt) {
    for (var i = 0; i < list.length; i++) if (list[i].checked) return list[i].value;
    return dflt;
  }

  function compactWon(n) {
    var en = T.getLang() === 'en';
    if (n >= 1e8) return en ? '₩' + (n / 1e8).toFixed(1) + 'e8' : (n / 1e8).toFixed(1) + '억';
    if (n >= 1e4) {
      if (en) return '₩' + (n >= 1e6 ? (n / 1e6).toFixed(1) + 'M' : Math.round(n / 1e3).toLocaleString('en-US') + 'k');
      return Math.round(n / 1e4).toLocaleString('en-US') + '만';
    }
    return fmtWon(n);
  }

  function niceCeil(v) {
    if (!(v > 0)) return 1;
    var exp = Math.pow(10, Math.floor(Math.log(v) / Math.LN10));
    var f = v / exp;
    var nice;
    if (f <= 1) nice = 1;
    else if (f <= 2) nice = 2;
    else if (f <= 2.5) nice = 2.5;
    else if (f <= 5) nice = 5;
    else nice = 10;
    return nice * exp;
  }

  function buildChart(rows, r) {
    var W = 640, H = 270, Lm = 62, Rm = 16, Tm = 16, Bm = 34;
    var pw = W - Lm - Rm, ph = H - Tm - Bm;
    var years = r.years;
    var maxVal = 0;
    for (var k = 0; k < rows.length; k++) {
      if (rows[k].preTax > maxVal) maxVal = rows[k].preTax;
      if (rows[k].afterTax > maxVal) maxVal = rows[k].afterTax;
    }
    var top = niceCeil(maxVal);
    function X(yr) { return Lm + (yr / years) * pw; }
    function Y(v) { return Tm + ph - (v / top) * ph; }

    function pathOf(key) {
      var pts = [];
      for (var k = 0; k < rows.length; k++) pts.push(X(rows[k].year).toFixed(1) + ',' + Y(rows[k][key]).toFixed(1));
      return pts.join(' ');
    }
    var contribPts = pathOf('contributed');
    var afterPts = pathOf('afterTax');
    var prePts = pathOf('preTax');

    // 납입원금 영역
    var area = 'M' + X(0).toFixed(1) + ',' + Y(0).toFixed(1) + ' L' + contribPts.replace(/ /g, ' L') + ' L' + X(years).toFixed(1) + ',' + Y(0).toFixed(1) + ' Z';

    var svg = '';
    svg += '<svg class="chart-svg" viewBox="0 0 ' + W + ' ' + H + '" role="img" aria-label="' + L('연도별 납입원금·세후 평가액 성장 차트', 'Yearly contributions and after-tax value chart') + '">';
    // 그리드
    for (var g = 0; g <= 4; g++) {
      var gv = top * g / 4;
      var gy = Y(gv);
      svg += '<line x1="' + Lm + '" y1="' + gy.toFixed(1) + '" x2="' + (W - Rm) + '" y2="' + gy.toFixed(1) + '" stroke="var(--border)" stroke-width="1"/>';
      svg += '<text x="' + (Lm - 8) + '" y="' + (gy + 4).toFixed(1) + '" text-anchor="end" font-size="11" fill="var(--muted)">' + compactWon(gv) + '</text>';
    }
    // x 축 눈금
    var tickCount = years <= 4 ? years : 4;
    var seen = {};
    for (var t = 0; t <= tickCount; t++) {
      var yr = Math.round(years * t / tickCount);
      if (seen[yr]) continue;
      seen[yr] = 1;
      var tx = X(yr);
      svg += '<line x1="' + tx.toFixed(1) + '" y1="' + (Tm + ph) + '" x2="' + tx.toFixed(1) + '" y2="' + (Tm + ph + 4) + '" stroke="var(--border-strong)" stroke-width="1"/>';
      svg += '<text x="' + tx.toFixed(1) + '" y="' + (Tm + ph + 19) + '" text-anchor="middle" font-size="11" fill="var(--muted)">' + yr + L('년', 'y') + '</text>';
    }
    svg += '<path d="' + area + '" fill="var(--accent)" opacity="0.16"/>';
    if (r.taxKey !== 'pre') {
      svg += '<polyline points="' + prePts + '" fill="none" stroke="var(--muted)" stroke-width="1.8" stroke-dasharray="5 4"/>';
    }
    svg += '<polyline points="' + afterPts + '" fill="none" stroke="var(--accent)" stroke-width="2.8" stroke-linejoin="round" stroke-linecap="round"/>';
    var lx = X(years).toFixed(1), ly = Y(r.finalAfter).toFixed(1);
    svg += '<circle cx="' + lx + '" cy="' + ly + '" r="4" fill="var(--accent)"/>';
    svg += '</svg>';

    var legend = '<div class="chart-legend">' +
      '<span><i class="area"></i>' + L('납입원금 누계', 'Cumulative contributions') + '</span>' +
      '<span><i></i>' + L('세후 평가액', 'After-tax value') + '</span>' +
      (r.taxKey !== 'pre' ? '<span><i class="dash"></i>' + L('세전 평가액', 'Pre-tax value') + '</span>' : '') +
      '</div>';

    return '<div class="chart-wrap"><p class="chart-title">' + L('연도별 성장 추이', 'Growth over time') + '</p>' + legend + svg + '</div>';
  }

  function stat(label, value, sub, hi) {
    return '<div class="stat' + (hi ? ' highlight' : '') + '"><div class="stat-label">' + label + '</div><div class="stat-value">' + value + '</div><div class="stat-sub">' + (sub || '') + '</div></div>';
  }

  function render() {
    var x = {
      initialAmount: readVal(el.initialAmount, 0, 10000000, 0),
      monthlyAmount: readVal(el.monthlyAmount, 0, 100000, 0),
      annualRate: readVal(el.annualRate, 0, 50, 0),
      years: Math.round(readVal(el.years, 1, 50, 20)),
      inflation: readVal(el.inflation, 0, 20, 0),
      timing: readRadio(timingInputs, 'begin'),
      taxMode: readRadio(taxInputs, 'pre')
    };

    if (!x.initialAmount && !x.monthlyAmount) {
      out.innerHTML = '';
      lastSummary = '';
      if (actionsEl) actionsEl.hidden = true;
      T.showAlert(alertEl, L('초기 투자금 또는 월 적립금을 입력해 주세요.', 'Enter an initial amount or a monthly contribution.'));
      return;
    }
    T.showAlert(alertEl, '');

    var r = simulate(x);
    var tax = TAX[r.taxKey];
    var html = '';

    html += '<div class="big-result">';
    html += '<div class="big-label">' + L('최종 평가액 (세후)', 'Final value (after tax)') + '</div>';
    html += '<div class="big-value" id="finalValue">' + fmtWon(r.finalAfter) + '</div>';
    html += '<div class="big-sub">' +
      L('납입원금', 'Contributions') + ' <strong>' + fmtWon(r.totalContrib) + '</strong> · ' +
      L('세전 수익', 'Gain before tax') + ' <strong>' + fmtWon(r.gainPre) + '</strong> · ' +
      L('세금', 'Tax') + ' <strong>' + fmtWon(r.taxTotal) + '</strong> · ' +
      L('세후 수익', 'Gain after tax') + ' <strong>' + fmtWon(r.gainAfter) + '</strong> (' + fmtPct(r.returnPct) + ')' +
      '</div>';
    html += '</div>';

    html += '<div class="stat-grid">';
    html += stat(L('납입원금 합계', 'Total contributions'), fmtWon(r.totalContrib),
      L('초기 ' + fmtMan(x.initialAmount) + '만 원 + 월 ' + fmtMan(x.monthlyAmount) + '만 원 × ' + r.years * 12 + '개월', 'Initial ' + fmtWon(r.P0) + ' + ' + fmtWon(r.pmt) + ' × ' + r.years * 12 + ' mo'));
    html += stat(L('세전 평가액', 'Pre-tax value'), fmtWon(r.finalPre),
      L('연 ' + fmtPct(r.annualPct) + ' · ' + r.years + '년 · ' + (r.begin ? '월초' : '월말') + ' 적립', fmtPct(r.annualPct) + ' p.a. · ' + r.years + ' yr · ' + (r.begin ? 'start' : 'end') + ' of month'));
    html += stat(L('세금 합계', 'Total tax'), fmtWon(r.taxTotal),
      tax.key === 'pre' ? L('세금 미반영', 'Pre-tax') : (L('세전 대비 세후 차이 ', 'Pre-tax vs after-tax gap ') + fmtWon(r.finalPre - r.finalAfter)), false);
    html += stat(L('세후 수익', 'Gain after tax'), fmtWon(r.gainAfter),
      L('납입원금 대비 수익률 ' + fmtPct(r.returnPct), 'Return on contributions ' + fmtPct(r.returnPct)), true);
    html += stat(L('72법칙 두 배 기간', 'Rule of 72 doubling time'), r.doubleRule ? L('약 ' + r.doubleRule.toFixed(1) + '년', '≈ ' + r.doubleRule.toFixed(1) + ' yr') : '—',
      r.doubleExact ? L('정확히 ' + r.doubleExact.toFixed(2) + '년 · 72 ÷ ' + fmtPct(r.annualPct, 1), 'Exact ' + r.doubleExact.toFixed(2) + ' yr · 72 ÷ ' + fmtPct(r.annualPct, 1)) : L('수익률 0%', '0% return'));
    html += stat(L('실질 구매력 (물가 반영)', 'Real value (inflation-adjusted)'), fmtWon(r.realValue),
      L('물가 ' + fmtPct(r.inflation, 1) + ' 가정 · ' + r.years + '년 뒤 기준', 'Assumes ' + fmtPct(r.inflation, 1) + ' inflation over ' + r.years + ' yr'));
    html += '</div>';

    html += buildChart(r.rows, r);

    // 연도별 성장 표 (접기/펼치기)
    html += '<details class="schedule-details" id="yearTable"><summary>' + L('연도별 성장 표 보기 (' + r.years + '년)', 'View year-by-year table (' + r.years + ' years)') + '</summary>';
    html += '<div class="table-wrap schedule-wrap"><table class="data-table" aria-label="' + L('연도별 성장 표', 'Year-by-year growth') + '">';
    html += '<thead><tr><th>' + L('연차', 'Year') + '</th><th>' + L('납입원금 누계', 'Contributions') + '</th><th>' + L('세전 평가액', 'Pre-tax value') + '</th><th>' + L('세금 누계', 'Tax paid') + '</th><th>' + L('세후 평가액', 'After-tax value') + '</th><th>' + L('세후 수익 누계', 'Gain after tax') + '</th></tr></thead><tbody>';
    for (var j = 0; j < r.rows.length; j++) {
      var row = r.rows[j];
      html += '<tr class="' + (row.year === r.years ? 'is-current' : '') + '"><td>' + row.year + L('년', '') + '</td><td>' + fmtWon(row.contributed) + '</td><td>' + fmtWon(row.preTax) + '</td><td>' + fmtWon(row.taxCum) + '</td><td>' + fmtWon(row.afterTax) + '</td><td>' + fmtWon(row.gainAfter) + '</td></tr>';
    }
    html += '</tbody></table></div></details>';
    html += '<p class="table-caption">' + L('가정: 연 수익률을 12로 나눈 월 이자율로 매달 복리, 세금은 매년 말 양의 수익에만 과세해 차감 후 재투자. 실제 세금은 매도·분배 시점에 부과될 수 있습니다.', 'Assumptions: monthly compounding at annual return ÷ 12; tax is applied each year-end only to positive gains and the rest is reinvested. Real tax may be due on sale or distribution.') + '</p>';

    out.innerHTML = html;

    lastSummary = L(
      '[복리 계산기] 초기 ' + fmtMan(x.initialAmount) + '만 원 + 월 ' + fmtMan(x.monthlyAmount) + '만 원(' + (r.begin ? '월초' : '월말') + ') × ' + r.years + '년 · 연 ' + fmtPct(r.annualPct) + ' · ' + tax.labelKo + ' → 세후 ' + fmtWon(r.finalAfter) + ' · 납입원금 ' + fmtWon(r.totalContrib) + ' · 세금 ' + fmtWon(r.taxTotal) + ' · 세후 수익률 ' + fmtPct(r.returnPct) + (r.doubleRule ? ' · 2배 약 ' + r.doubleRule.toFixed(1) + '년' : '') + ' | ' + PAGE_URL,
      '[Compound Calculator] Initial ' + fmtMan(x.initialAmount) + '×10k + ' + fmtMan(x.monthlyAmount) + '×10k/mo × ' + r.years + ' yr @ ' + fmtPct(r.annualPct) + ' · ' + tax.labelEn + ' → ' + fmtWon(r.finalAfter) + ' after tax · contributions ' + fmtWon(r.totalContrib) + ' · tax ' + fmtWon(r.taxTotal) + ' | ' + PAGE_URL
    );
    if (actionsEl) actionsEl.hidden = false;
  }

  if (card) T.rememberInputs('compound', card, resetBtn, render);

  Object.keys(el).forEach(function (k) {
    var node = el[k];
    if (!node) return;
    node.addEventListener('input', render);
    node.addEventListener('change', render);
  });
  for (var i = 0; i < timingInputs.length; i++) timingInputs[i].addEventListener('change', render);
  for (var j = 0; j < taxInputs.length; j++) taxInputs[j].addEventListener('change', render);
  doc.addEventListener('langchange', render);
  T.setupCopyButton(copyBtn, copyMsg, function () { return lastSummary; });

  render();
})(typeof window !== 'undefined' ? window : this);
