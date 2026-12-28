/* 자동차세 연납 할인 계산기 — 2027년 기준 (지방세법 제127조·제128조, 시행령 제125조·제126조, 브라우저 로컬 계산) */
(function () {
  'use strict';
  var T = window.Tools;
  var doc = document;

  /* ---------- 2027년 법정 기준 ---------- */
  var YEAR = 2027;
  var DAYS_IN_YEAR = 365;                 // 2027년은 평년(365일)
  var DISCOUNT_RATE = 0.05;               // 지방세법 시행령 제125조 제6항: 연납 공제 이자율 5%
  var DISCOUNT_CAP = 0.10;                // 지방세법 제128조 제3항: 100분의 10 범위
  var EDU_RATE = 0.30;                    // 지방세법 제151조 제1항 제7호: 지방교육세 = 자동차세액의 30%
  var EV_ANNUAL = 100000;                 // 지방세법 제127조 제1항 제3호: 비영업용 전기·태양열·알코올 승용차 정액 100,000원

  /* 연납 시기별 공제 대상 일수 (2027년) */
  var PERIOD = {
    jan: { key: 'jan', labelKo: '1월 연납', labelEn: 'January prepayment', from: '2월 1일', to: '12월 31일', days: 334, mode: 'annual' },
    mar: { key: 'mar', labelKo: '3월 연납', labelEn: 'March prepayment', from: '4월 1일', to: '12월 31일', days: 275, mode: 'annual' },
    jun: { key: 'jun', labelKo: '6월 연납', labelEn: 'June prepayment', from: '7월 1일', to: '12월 31일', days: 184, mode: 'second' },
    sep: { key: 'sep', labelKo: '9월 연납', labelEn: 'September prepayment', from: '10월 1일', to: '12월 31일', days: 92, mode: 'secondPart' },
    none: { key: 'none', labelKo: '연납 안 함 (정기분)', labelEn: 'No prepayment (regular bills)', from: '', to: '', days: 0, mode: 'none' }
  };
  var WHEN_ORDER = ['jan', 'mar', 'jun', 'sep', 'none'];

  function floor10(n) { return Math.floor((n + 1e-6) / 10) * 10; }

  /* 비영업용 승용차 cc당 세율: 1,000cc 이하 80원 / 1,600cc 이하 140원 / 1,600cc 초과 200원 */
  function ccRate(cc) {
    if (cc <= 1000) return 80;
    if (cc <= 1600) return 140;
    return 200;
  }

  /* 차령 경감률: 차령 3년부터 5%씩, 12년 이상은 50% (지방세법 제127조 제1항 제2호) */
  function ageReduction(age) {
    var n = Math.max(0, Math.floor(age || 0));
    if (n < 3) return 0;
    if (n > 12) n = 12;
    return Math.min(0.5, 0.05 * (n - 2));
  }

  /**
   * opts: { type: 'ice'|'ev', cc: number, age: number, when: 'jan'|'mar'|'jun'|'sep'|'none' }
   * 반환: 자동차세 본세(연세액·차령 경감 후), 연납 공제, 지방교육세, 총 납부액, 절감액 등
   */
  function compute(opts) {
    var type = opts.type === 'ev' ? 'ev' : 'ice';
    var cc = Math.max(0, Math.round(Number(opts.cc) || 0));
    var age = Math.max(0, Math.round(Number(opts.age) || 0));
    var when = PERIOD[opts.when] ? opts.when : 'jan';

    var rawAnnual = type === 'ev' ? EV_ANNUAL : floor10(cc * ccRate(cc));
    var ageRate = type === 'ev' ? 0 : ageReduction(age);
    var annualTax = floor10(rawAnnual * (1 - ageRate));       // 차령 경감 후 연세액(본세)

    var firstHalf = floor10(annualTax / 2);
    var secondHalf = annualTax - firstHalf;

    var discount = 0;
    var discountBase = '';
    if (when === 'jan') {
      discount = floor10(annualTax * PERIOD.jan.days / DAYS_IN_YEAR * DISCOUNT_RATE);
      discountBase = 'annual';
    } else if (when === 'mar') {
      discount = floor10(annualTax * PERIOD.mar.days / DAYS_IN_YEAR * DISCOUNT_RATE);
      discountBase = 'annual';
    } else if (when === 'jun') {
      discount = floor10(secondHalf * DISCOUNT_RATE);
      discountBase = 'second';
    } else if (when === 'sep') {
      discount = floor10(secondHalf * 92 / 184 * DISCOUNT_RATE);
      discountBase = 'secondPart';
    }
    if (discount > floor10(annualTax * DISCOUNT_CAP)) discount = floor10(annualTax * DISCOUNT_CAP);

    var paidTax;
    if (when === 'jan' || when === 'mar' || when === 'none') paidTax = annualTax - discount;
    else paidTax = firstHalf + (secondHalf - discount);     // 6월·9월은 제2기분만 공제 → 제1기분은 정기분대로

    var eduTax = floor10(paidTax * EDU_RATE);
    var total = paidTax + eduTax;

    var regularEdu = floor10(annualTax * EDU_RATE);
    var regularTotal = annualTax + regularEdu;
    var saving = regularTotal - total;

    var effectiveRate = annualTax > 0 ? (discount / annualTax * 100) : 0;

    return {
      type: type, cc: cc, age: age, when: when,
      rawAnnual: rawAnnual, ageRate: ageRate, annualTax: annualTax,
      firstHalf: firstHalf, secondHalf: secondHalf,
      discount: discount, discountBase: discountBase,
      paidTax: paidTax, eduTax: eduTax, total: total,
      regularEdu: regularEdu, regularTotal: regularTotal,
      saving: saving, effectiveRate: effectiveRate,
      discountDays: PERIOD[when].days
    };
  }

  /* ---------- DOM ---------- */
  var typeInputs = doc.querySelectorAll('input[name="carType"]');
  var whenInputs = doc.querySelectorAll('input[name="payWhen"]');
  var ccInput = doc.getElementById('ccInput');
  var ageInput = doc.getElementById('ageInput');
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
  function fmtPct(n, digits) { return n.toFixed(digits == null ? 2 : digits) + '%'; }

  function readRadio(list, fallback) {
    for (var i = 0; i < list.length; i++) if (list[i].checked) return list[i].value;
    return fallback;
  }

  function readValues() {
    var type = readRadio(typeInputs, 'ice');
    var when = readRadio(whenInputs, 'jan');
    var cc = parseFloat(String(ccInput && ccInput.value || '').replace(/,/g, ''));
    if (!isFinite(cc) || cc < 0) cc = 0;
    if (cc > 10000) cc = 10000;
    var age = parseInt(ageInput && ageInput.value, 10);
    if (!isFinite(age) || age < 0) age = 0;
    if (age > 30) age = 30;
    return { type: type, cc: cc, age: age, when: when };
  }

  function syncFields(v) {
    var isEv = v.type === 'ev';
    if (ccInput) ccInput.disabled = isEv;
    if (ageInput) ageInput.disabled = isEv;
  }

  function render() {
    var v = readValues();
    syncFields(v);
    T.showAlert(alertEl, '');

    var hasIce = v.type === 'ice' && v.cc <= 0;
    if (hasIce) {
      out.innerHTML = '';
      lastSummary = '';
      if (actionsEl) actionsEl.hidden = true;
      T.showAlert(alertEl, L('배기량(cc)을 1 이상 입력해 주세요.', 'Enter an engine displacement (cc) of at least 1.'));
      return;
    }

    var r = compute(v);
    var p = PERIOD[r.when];

    var html = '';
    html += '<div class="big-result">';
    if (r.when === 'none') {
      html += '<div class="big-label">' + L('2027년 자동차세 총 납부액 (정기분·지방교육세 포함)', '2027 total car tax (regular bills, incl. local education tax)') + '</div>';
    } else {
      html += '<div class="big-label">' + L('2027년 ' + p.labelKo + ' 납부액 (지방교육세 포함)', '2027 ' + p.labelEn + ' total (incl. local education tax)') + '</div>';
    }
    html += '<div class="big-value" id="totalValue">' + fmtWon(r.total) + '</div>';
    html += '<div class="big-sub">' +
      L('자동차세 본세', 'Car tax') + ' <strong>' + fmtWon(r.paidTax) + '</strong> · ' +
      L('지방교육세', 'Local education tax') + ' <strong>' + fmtWon(r.eduTax) + '</strong>';
    if (r.when !== 'none') {
      html += ' · ' + L('연납 공제', 'Prepayment discount') + ' <strong>' + fmtWon(r.discount) + '</strong> (' + fmtPct(r.effectiveRate) + ')' +
        ' · ' + L('정기분 대비 절약', 'Saved vs regular') + ' <strong>' + fmtWon(r.saving) + '</strong>';
    }
    html += '</div></div>';

    if (r.type === 'ev' && (r.when === 'jun' || r.when === 'sep')) {
      html += '<p class="alert" role="note" style="margin-top:12px">' +
        L('전기차 등 연세액 10만 원 이하 차량은 지자체가 6월에 1년분을 일괄 고지하거나 6·9월 연납 신청을 제한할 수 있습니다. 1월·3월 연납이 가장 확실합니다.',
          'For electric cars with an annual tax of 100,000 KRW or less, local governments may bill the full year in June or restrict June/September prepayment. January or March prepayment is the safest option.') +
        '</p>';
    }

    // 계산 내역
    var rows = [];
    if (r.type === 'ev') {
      rows.push([L('자동차세 정액 (전기차)', 'Flat car tax (electric)'), fmtWon(r.rawAnnual), L('배기량·차령과 무관한 연 10만 원', 'Flat 100,000 KRW/year, regardless of cc or age')]);
    } else {
      rows.push([L('자동차세 연세액 (표준세율)', 'Annual car tax (standard rate)'), fmtWon(r.rawAnnual), L(fmtNum(r.cc) + 'cc × ' + ccRate(r.cc) + '원', fmtNum(r.cc) + 'cc × ' + ccRate(r.cc) + ' KRW')]);
      rows.push([L('차령 경감 (차령 ' + r.age + '년)', 'Age reduction (' + r.age + ' yr)'), '-' + fmtWon(r.rawAnnual - r.annualTax), L('경감률 ' + (r.ageRate * 100).toFixed(0) + '% (3년차부터 5%씩, 최대 50%)', (r.ageRate * 100).toFixed(0) + '% (5%/yr from yr 3, max 50%)')]);
    }
    rows.push([L('경감 후 연세액 (본세)', 'Annual tax after reduction'), fmtWon(r.annualTax), L('제1기분 ' + fmtWon(r.firstHalf) + ' + 제2기분 ' + fmtWon(r.secondHalf), '1st half ' + fmtWon(r.firstHalf) + ' + 2nd half ' + fmtWon(r.secondHalf))]);
    if (r.when === 'jan' || r.when === 'mar') {
      rows.push([L('연납 공제 (본세)', 'Prepayment discount'), '-' + fmtWon(r.discount), L(p.from + '~' + p.to + ' ' + p.days + '일분 × 5%', p.days + ' days (' + p.from + '–' + p.to + ') × 5%')]);
    } else if (r.when === 'jun') {
      rows.push([L('연납 공제 (제2기분의 5%)', 'Prepayment discount (5% of 2nd half)'), '-' + fmtWon(r.discount), L('제2기분 ' + fmtWon(r.secondHalf) + ' × 5%', '2nd half ' + fmtWon(r.secondHalf) + ' × 5%')]);
    } else if (r.when === 'sep') {
      rows.push([L('연납 공제 (제2기분의 92/184 × 5%)', 'Prepayment discount (92/184 of 2nd half × 5%)'), '-' + fmtWon(r.discount), L('10월 1일~12월 31일 92일분 × 5%', '92 days (Oct 1–Dec 31) × 5%')]);
    }
    rows.push([L('납부할 자동차세 (본세)', 'Car tax payable'), fmtWon(r.paidTax), r.when === 'none' ? L('정기분 그대로', 'Regular bill') : L('연납 신고납부', 'Prepaid in ' + p.labelKo.replace(' 연납', ''))]);
    rows.push([L('지방교육세', 'Local education tax'), fmtWon(r.eduTax), L('납부할 자동차세의 30%', '30% of car tax payable')]);
    rows.push([L('정기분 총액 (비교)', 'Regular annual total (for reference)'), fmtWon(r.regularTotal), L('본세 ' + fmtWon(r.annualTax) + ' + 교육세 ' + fmtWon(r.regularEdu), 'tax ' + fmtWon(r.annualTax) + ' + education ' + fmtWon(r.regularEdu))]);

    html += '<div class="table-wrap"><table class="data-table" aria-label="' + L('자동차세 계산 내역', 'Car tax breakdown') + '">';
    html += '<thead><tr><th>' + L('항목', 'Item') + '</th><th>' + L('금액', 'Amount') + '</th><th>' + L('계산 근거', 'Basis') + '</th></tr></thead><tbody>';
    for (var i = 0; i < rows.length; i++) {
      html += '<tr><td>' + rows[i][0] + '</td><td>' + rows[i][1] + '</td><td class="rate">' + rows[i][2] + '</td></tr>';
    }
    html += '</tbody><tfoot><tr><td><strong>' + L('총 납부액 (지방교육세 포함)', 'Total payable (incl. education tax)') + '</strong></td><td><strong>' + fmtWon(r.total) + '</strong></td><td>' +
      (r.when === 'none' ? L('연납 공제 없음', 'No discount') : L('정기분보다 ' + fmtWon(r.saving) + ' 절약', 'Save ' + fmtWon(r.saving) + ' vs regular')) + '</td></tr></tfoot></table></div>';

    // 시기별 비교 표
    html += '<h2 style="font-size:1.05rem;margin:22px 0 0">' + L('2027년 납부 시기별 비교 (같은 차량 기준)', '2027 comparison by payment timing (same vehicle)') + '</h2>';
    html += '<div class="table-wrap"><table class="data-table" aria-label="' + L('납부 시기별 자동차세 비교', 'Car tax by payment timing') + '">';
    html += '<thead><tr><th>' + L('납부 시기', 'Timing') + '</th><th>' + L('공제 대상', 'Discount basis') + '</th><th>' + L('실효 공제율', 'Effective rate') + '</th><th>' + L('공제액', 'Discount') + '</th><th>' + L('총 납부액', 'Total') + '</th><th>' + L('절약', 'Saving') + '</th></tr></thead><tbody>';
    for (var w = 0; w < WHEN_ORDER.length; w++) {
      var key = WHEN_ORDER[w];
      var rr = compute({ type: v.type, cc: v.cc, age: v.age, when: key });
      var pp = PERIOD[key];
      var basis = key === 'none' ? '—'
        : (key === 'jan' || key === 'mar') ? (pp.days + L('일분 × 5%', ' days × 5%'))
        : (key === 'jun') ? L('제2기분 × 5%', '2nd half × 5%')
        : L('92일분(2기분) × 5%', '92 days × 5%');
      html += '<tr class="' + (key === r.when ? 'is-current' : '') + '">';
      html += '<td>' + L(pp.labelKo, pp.labelEn) + '</td><td class="rate">' + basis + '</td><td>' + fmtPct(rr.effectiveRate) + '</td><td>' + fmtWon(rr.discount) + '</td><td>' + fmtWon(rr.total) + '</td><td>' + fmtWon(rr.saving) + '</td></tr>';
    }
    html += '</tbody></table></div>';
    html += '<p class="table-caption">' + L(
      '2027년 표준세율, 비영업용 승용차, 지방교육세 30% 포함 기준입니다. 공제 이자율은 지방세법 시행령 제125조 제6항의 연 5%이며, 1월·3월은 연세액 중 남은 일수분에만, 6월·9월은 제2기분에만 적용합니다. 실제 고지액은 지자체 조례·단수 처리·부과 방식에 따라 달라질 수 있으니 위택스·이택스 고지 화면을 기준으로 확인하세요.',
      'Standard rates for 2027, non-business passenger cars, including the 30% local education tax. The statutory rate is 5% per year (Enforcement Decree Art. 125(6)); January/March apply it to the remaining days of the annual tax, June/September to the second-half tax only. Actual bills may differ by local ordinance and rounding — check Wetax / ETax.') + '</p>';

    out.innerHTML = html;

    var typeLabel = r.type === 'ev' ? L('전기차', 'EV') : L(fmtNum(r.cc) + 'cc (' + r.age + '년차)', fmtNum(r.cc) + 'cc (' + r.age + ' yr)');
    lastSummary = L(
      '[자동차세 연납 계산기] ' + typeLabel + ' · ' + (r.when === 'none' ? '정기분' : p.labelKo) + ' → 총 납부 ' + fmtWon(r.total) + ' (본세 ' + fmtWon(r.paidTax) + ' + 지방교육세 ' + fmtWon(r.eduTax) + ') · 공제 ' + fmtWon(r.discount) + ' (' + fmtPct(r.effectiveRate) + ') · 정기분 ' + fmtWon(r.regularTotal) + ' 대비 ' + fmtWon(r.saving) + ' 절약 | https://ohs575-lab.github.io/tools/car-tax-calculator.html',
      '[Car Tax Prepayment Calculator] ' + typeLabel + ' · ' + (r.when === 'none' ? 'regular bills' : p.labelEn) + ' → total ' + fmtWon(r.total) + ' (tax ' + fmtWon(r.paidTax) + ' + education tax ' + fmtWon(r.eduTax) + ') · discount ' + fmtWon(r.discount) + ' (' + fmtPct(r.effectiveRate) + ') · regular ' + fmtWon(r.regularTotal) + ' → save ' + fmtWon(r.saving) + ' | https://ohs575-lab.github.io/tools/car-tax-calculator.html'
    );
    if (actionsEl) actionsEl.hidden = false;
  }

  for (var i = 0; i < typeInputs.length; i++) typeInputs[i].addEventListener('change', render);
  for (var j = 0; j < whenInputs.length; j++) whenInputs[j].addEventListener('change', render);
  [ccInput, ageInput].forEach(function (el) {
    if (!el) return;
    el.addEventListener('input', render);
    el.addEventListener('change', render);
  });
  doc.addEventListener('langchange', render);

  if (ccInput && !ccInput.value) ccInput.value = '1998';
  if (ageInput && !ageInput.value) ageInput.value = '0';
  T.rememberInputs('car-tax', doc.querySelector('.tool-card'), resetBtn, function () { render(); });
  T.setupCopyButton(copyBtn, copyMsg, function () { return lastSummary; });
  render();

  window.CarTaxCalc = {
    YEAR: YEAR, PERIOD: PERIOD, DISCOUNT_RATE: DISCOUNT_RATE, EV_ANNUAL: EV_ANNUAL,
    ccRate: ccRate, ageReduction: ageReduction, compute: compute
  };
})();
