/* 판매·리셀 마진 계산기 — 매입가·판매가·플랫폼 수수료·배송비·포장비·광고비 → 순이익·마진율·ROI·손익분기 판매가·ROAS (브라우저 로컬 계산) */
(function (root) {
  'use strict';

  var PAGE_URL = 'https://ohs575-lab.github.io/tools/margin-calculator.html';

  /* 플랫폼 프리셋 — 2026-12-27 확인 기준. 수수료율·고정수수료는 VAT 포함 실효값.
     실제 요율은 판매자센터에서 확인 후 직접 수정하세요. */
  var PRESETS = {
    smart_small: {
      fee: 4.947, fixed: 0,
      nameKo: '스마트스토어 · 네이버 유입 · 영세 등급', nameEn: 'SmartStore · Naver traffic · small tier',
      noteKo: '판매수수료 3%(부가세 포함, 네이버 유입) + Npay 주문관리수수료 영세 등급 1.947% = 4.947%. 연 매출 3억 원 미만 영세 등급 기준(2025.10.1 이후).',
      noteEn: '3% sales fee (incl. VAT, Naver traffic) + 1.947% Npay fee (small tier) = 4.947%. Small tier = annual revenue under ₩300M (since 1 Oct 2025).'
    },
    smart_general: {
      fee: 6.63, fixed: 0,
      nameKo: '스마트스토어 · 네이버 유입 · 일반 등급', nameEn: 'SmartStore · Naver traffic · general tier',
      noteKo: '판매수수료 3% + Npay 주문관리수수료 일반 등급 3.63% = 6.63%. 신규 사업자·연 매출 30억 원 이상 일반 등급 기준.',
      noteEn: '3% sales fee + 3.63% Npay fee (general tier) = 6.63%. New sellers start at the general tier (revenue ₩3B+).'
    },
    smart_link_small: {
      fee: 2.947, fixed: 0,
      nameKo: '스마트스토어 · 마케팅 링크 유입 · 영세 등급', nameEn: 'SmartStore · marketing link · small tier',
      noteKo: '셀러 마케팅 링크(파워링크·쇼핑검색광고 포함) 유입 판매수수료 1% + Npay 영세 1.947% = 2.947%.',
      noteEn: '1% seller-marketing-link sales fee + 1.947% Npay fee (small tier) = 2.947%.'
    },
    coupang_digital: {
      fee: 5.5, fixed: 0,
      nameKo: '쿠팡 · 가전/디지털 5%', nameEn: 'Coupang · electronics 5%',
      noteKo: '가전·디지털 기본 판매수수료 5%(부가세 별도) × 1.1 = 5.5%. 유료배송이면 배송비에 3%(부가세 별도) 추가, 배송비 제외 월 매출 100만 원 이상이면 월 서비스 이용료 55,000원(부가세 포함)이 따로 붙습니다.',
      noteEn: 'Electronics base fee 5% (VAT excl.) × 1.1 = 5.5%. Paid shipping adds 3% (VAT excl.) on the shipping charge; a ₩55,000 monthly service fee applies when monthly product sales reach ₩1M.'
    },
    coupang_living: {
      fee: 8.58, fixed: 0,
      nameKo: '쿠팡 · 생활용품 7.8%', nameEn: 'Coupang · living goods 7.8%',
      noteKo: '생활용품 판매수수료 7.8%(부가세 별도) × 1.1 = 8.58%. 유료배송 시 배송비 수수료 3%(부가세 별도) 별도.',
      noteEn: 'Living goods fee 7.8% (VAT excl.) × 1.1 = 8.58%. Paid shipping adds a 3% shipping fee (VAT excl.).'
    },
    coupang_beauty: {
      fee: 10.56, fixed: 0,
      nameKo: '쿠팡 · 뷰티 9.6%', nameEn: 'Coupang · beauty 9.6%',
      noteKo: '뷰티 판매수수료 9.6%(부가세 별도) × 1.1 = 10.56%.',
      noteEn: 'Beauty fee 9.6% (VAT excl.) × 1.1 = 10.56%.'
    },
    coupang_fashion: {
      fee: 11.55, fixed: 0,
      nameKo: '쿠팡 · 패션 10.5%', nameEn: 'Coupang · fashion 10.5%',
      noteKo: '패션의류·잡화 판매수수료 10.5%(부가세 별도) × 1.1 = 11.55%.',
      noteEn: 'Fashion fee 10.5% (VAT excl.) × 1.1 = 11.55%.'
    },
    coupang_etc: {
      fee: 11.88, fixed: 0,
      nameKo: '쿠팡 · 가구/주방/도서 등 10.8%', nameEn: 'Coupang · home/kitchen/books etc. 10.8%',
      noteKo: '가구·주방·도서·문구·완구·스포츠·반려동물 등 기본 판매수수료 10.8%(부가세 별도) × 1.1 = 11.88%.',
      noteEn: 'Home, kitchen, books, stationery, toys, sports and pet supplies base fee 10.8% (VAT excl.) × 1.1 = 11.88%.'
    },
    kream_l1: {
      fee: 6.6, fixed: 2750,
      nameKo: '크림 · 일반 Level 1', nameEn: 'KREAM · general Level 1',
      noteKo: '2026.12.2 기준 일반 카테고리 Level 1(월 정산 150만 원 미만): 등급 수수료 6% + 기본수수료 2,500원(부가세 별도) → VAT 포함 6.6% + 2,750원. 판매자→검수센터 배송비는 \'배송비\' 칸에 넣으세요. 수수료 합계 최대 30만 원(VAT 포함).',
      noteEn: 'From 2 Dec 2026, general Level 1 (under ₩1.5M monthly settlements): 6% + ₩2,500 base fee (VAT excl.) → 6.6% + ₩2,750 incl. VAT. Add the shipping fee to KREAM\'s inspection centre in the shipping field. Total fee capped at ₩300,000 incl. VAT.'
    },
    kream_l5: {
      fee: 6.05, fixed: 2750,
      nameKo: '크림 · 일반 Level 5', nameEn: 'KREAM · general Level 5',
      noteKo: '2026.12.2 기준 일반 카테고리 Level 5(월 정산 6,000만 원 이상): 등급 수수료 5.5% + 기본수수료 2,500원(부가세 별도) → VAT 포함 6.05% + 2,750원.',
      noteEn: 'From 2 Dec 2026, general Level 5 (₩60M+ monthly settlements): 5.5% + ₩2,500 base fee (VAT excl.) → 6.05% + ₩2,750 incl. VAT.'
    },
    bunjang: {
      fee: 6, fixed: 0,
      nameKo: '번개장터 · 일반상점', nameEn: 'Bunjang · standard shop',
      noteKo: '일반상점 판매수수료 6%(2025.9.17 이후 결제분, 계좌 정산 기준). 모든 거래에 안전결제가 적용됩니다.',
      noteEn: 'Standard shop fee 6% (payments from 17 Sep 2025, bank payout). Escrow applies to every trade.'
    },
    bunjang_money: {
      fee: 3.5, fixed: 0,
      nameKo: '번개장터 · 번개머니 정산', nameEn: 'Bunjang · Bunjang Money payout',
      noteKo: '수수료 6% 차감 후 번개머니 정산 시 상품금액의 2.5% 추가 적립 → 실질 약 3.5%. 현금으로 인출하면 추가 적립분은 소멸합니다.',
      noteEn: '6% fee is deducted, then a 2.5% bonus is added when paid in Bunjang Money → about 3.5% effective. The bonus disappears if withdrawn as cash.'
    },
    danggeun: {
      fee: 0, fixed: 0,
      nameKo: '당근 · 동네 직거래', nameEn: 'Danggeun · local meet-up',
      noteKo: '동네 직거래(현금·계좌이체)는 판매자 수수료 0%. 당근페이 안심결제·바로구매 수수료 3.3%는 구매자 부담입니다.',
      noteEn: 'No seller fee on local cash/bank meet-ups. The 3.3% Danggeun Pay escrow fee is paid by the buyer.'
    },
    joonggonara: {
      fee: 2.5, fixed: 0,
      nameKo: '중고나라 · 안전결제 판매자', nameEn: 'Joonggonara · escrow seller',
      noteKo: '안전결제 판매 수수료 2.5%(2026.7.28 이후 결제분, 2만 원 이하 면제). 구매자 수수료 3.5%는 별도입니다.',
      noteEn: 'Escrow seller fee 2.5% (payments from 28 Jul 2026; waived under ₩20,000). Buyer fee 3.5% is separate.'
    },
    custom: {
      fee: null, fixed: null,
      nameKo: '직접 입력', nameEn: 'Custom',
      noteKo: '수수료율과 고정 수수료를 직접 입력하세요. 판매자센터 정산 내역의 실제 요율을 넣는 것이 가장 정확합니다.',
      noteEn: 'Enter the fee rate and fixed fee yourself — your seller centre\'s actual rates are the most accurate.'
    }
  };
  var PRESET_ORDER = ['smart_small', 'smart_general', 'smart_link_small', 'coupang_digital', 'coupang_living', 'coupang_beauty', 'coupang_fashion', 'coupang_etc', 'kream_l1', 'kream_l5', 'bunjang', 'bunjang_money', 'danggeun', 'joonggonara'];

  /* 순수 계산 모델. 금액 단위: 원 */
  function computeModel(x) {
    var sale = Math.max(0, x.salePrice);
    var purchase = Math.max(0, x.purchaseCost);
    var feeRate = Math.max(0, Math.min(95, x.feeRate));
    var fixedFee = Math.max(0, x.fixedFee);
    var shipping = Math.max(0, x.shippingCost);
    var packaging = Math.max(0, x.packagingCost);
    var ad = Math.max(0, x.adCost);
    var other = Math.max(0, x.otherCost);
    var target = Math.max(0, Math.min(90, x.targetMargin));
    var qty = Math.max(0, x.monthlyQty || 0);

    var fee = sale * feeRate / 100;
    var nonFeeCosts = purchase + fixedFee + shipping + packaging + ad + other;
    var totalCost = nonFeeCosts + fee;
    var profit = sale - totalCost;
    var marginPct = sale > 0 ? profit / sale * 100 : 0;
    var roiPct = purchase > 0 ? profit / purchase * 100 : null;
    var breakEvenRaw = feeRate < 100 ? nonFeeCosts / (1 - feeRate / 100) : null;
    var breakEvenPrice = breakEvenRaw == null ? null : Math.ceil(breakEvenRaw / 10) * 10;
    var targetDenom = 1 - (feeRate + target) / 100;
    var targetRaw = targetDenom > 0 ? nonFeeCosts / targetDenom : null;
    var targetPrice = targetRaw == null ? null : Math.ceil(targetRaw / 10) * 10;
    var contributionBeforeAd = profit + ad; // 광고비 제외 마진
    var breakEvenRoas = contributionBeforeAd > 0 ? sale / contributionBeforeAd : null;
    var roas = ad > 0 ? sale / ad : null;
    var adCeiling = contributionBeforeAd;
    var monthlyProfit = profit * qty;

    return {
      sale: sale, purchase: purchase, feeRate: feeRate, fixedFee: fixedFee, shipping: shipping,
      packaging: packaging, ad: ad, other: other, target: target, qty: qty,
      fee: fee, nonFeeCosts: nonFeeCosts, totalCost: totalCost, profit: profit,
      marginPct: marginPct, roiPct: roiPct, breakEvenPrice: breakEvenPrice, targetPrice: targetPrice,
      contributionBeforeAd: contributionBeforeAd, breakEvenRoas: breakEvenRoas, roas: roas,
      adCeiling: adCeiling, monthlyProfit: monthlyProfit
    };
  }

  root.MarginModel = { compute: computeModel, PRESETS: PRESETS, PRESET_ORDER: PRESET_ORDER };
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
  var presetEl = doc.getElementById('platformPreset');
  var presetNote = doc.getElementById('presetNote');

  var el = {
    purchaseCost: doc.getElementById('purchaseCost'),
    salePrice: doc.getElementById('salePrice'),
    monthlyQty: doc.getElementById('monthlyQty'),
    feeRate: doc.getElementById('feeRate'),
    fixedFee: doc.getElementById('fixedFee'),
    shippingCost: doc.getElementById('shippingCost'),
    packagingCost: doc.getElementById('packagingCost'),
    adCost: doc.getElementById('adCost'),
    otherCost: doc.getElementById('otherCost'),
    targetMargin: doc.getElementById('targetMargin')
  };
  var lastSummary = '';

  function L(ko, en) { return T.getLang() === 'en' ? en : ko; }
  function fmtWon(n) {
    var s = Math.round(Math.abs(n)).toLocaleString('en-US');
    return T.getLang() === 'en' ? (n < 0 ? '-' : '') + '₩' + s : (n < 0 ? '-' : '') + s + '원';
  }
  function fmtPct(n, d) {
    return (n == null || !isFinite(n)) ? '—' : n.toFixed(d == null ? 1 : d) + '%';
  }
  function readVal(input, min, max, dflt) {
    var v = parseFloat(String(input && input.value).replace(/,/g, ''));
    if (!isFinite(v)) v = dflt;
    if (v < min) v = min;
    if (v > max) v = max;
    return v;
  }

  function readModel() {
    var preset = presetEl ? presetEl.value : 'custom';
    return {
      preset: preset,
      purchaseCost: readVal(el.purchaseCost, 0, 100000000, 0),
      salePrice: readVal(el.salePrice, 0, 100000000, 0),
      monthlyQty: Math.round(readVal(el.monthlyQty, 0, 1000000, 0)),
      feeRate: readVal(el.feeRate, 0, 95, 0),
      fixedFee: readVal(el.fixedFee, 0, 10000000, 0),
      shippingCost: readVal(el.shippingCost, 0, 10000000, 0),
      packagingCost: readVal(el.packagingCost, 0, 10000000, 0),
      adCost: readVal(el.adCost, 0, 10000000, 0),
      otherCost: readVal(el.otherCost, 0, 10000000, 0),
      targetMargin: readVal(el.targetMargin, 0, 90, 0)
    };
  }

  function presetLabel(key) {
    var p = PRESETS[key];
    return p ? (T.getLang() === 'en' ? p.nameEn : p.nameKo) : key;
  }

  function updatePresetNote(presetKey) {
    if (!presetNote) return;
    var p = PRESETS[presetKey] || PRESETS.custom;
    presetNote.innerHTML = '<strong>' + L('프리셋 메모', 'Preset note') + ':</strong> ' + (T.getLang() === 'en' ? p.noteEn : p.noteKo);
  }

  function stat(label, value, sub, hi) {
    return '<div class="stat' + (hi ? ' highlight' : '') + '"><div class="stat-label">' + label + '</div><div class="stat-value">' + value + '</div><div class="stat-sub">' + (sub || '') + '</div></div>';
  }

  function render() {
    var x = readModel();
    updatePresetNote(x.preset);
    if (!x.salePrice) {
      out.innerHTML = '';
      lastSummary = '';
      if (actionsEl) actionsEl.hidden = true;
      T.showAlert(alertEl, L('판매가를 입력해 주세요.', 'Enter a selling price.'));
      return;
    }
    T.showAlert(alertEl, '');

    var r = computeModel(x);
    var profitClass = r.profit >= 0 ? '' : ' style="color:var(--danger)"';
    var html = '';

    html += '<div class="big-result">';
    html += '<div class="big-label">' + L('건당 순이익', 'Profit per unit') + '</div>';
    html += '<div class="big-value" id="profitValue"' + profitClass + '>' + fmtWon(r.profit) + '</div>';
    html += '<div class="big-sub">' +
      L('판매가', 'Selling price') + ' <strong>' + fmtWon(r.sale) + '</strong> · ' +
      L('총비용', 'Total cost') + ' <strong>' + fmtWon(r.totalCost) + '</strong> · ' +
      L('마진율', 'Margin') + ' <strong>' + fmtPct(r.marginPct) + '</strong>' + (r.roiPct == null ? '' : ' · ' + L('매입가 대비 수익률', 'ROI on cost') + ' <strong>' + fmtPct(r.roiPct) + '</strong>') +
      '</div>';
    html += '</div>';

    html += '<div class="stat-grid">';
    html += stat(L('건당 순이익', 'Profit per unit'), fmtWon(r.profit), L('마진율 ' + fmtPct(r.marginPct), 'Margin ' + fmtPct(r.marginPct)), true);
    html += stat(L('매입가 대비 수익률 (ROI)', 'ROI on purchase cost'), r.roiPct == null ? '—' : fmtPct(r.roiPct), L('순이익 ÷ 매입가', 'Profit ÷ purchase cost'));
    html += stat(L('플랫폼 수수료', 'Platform fee'), fmtWon(r.fee + r.fixedFee), L(fmtPct(r.feeRate, 3) + ' + 고정 ' + fmtWon(r.fixedFee), fmtPct(r.feeRate, 3) + ' + fixed ' + fmtWon(r.fixedFee)));
    html += stat(L('손익분기 판매가', 'Break-even price'), r.breakEvenPrice == null ? '—' : fmtWon(r.breakEvenPrice), L('이 가격 이상이면 손실 없음', 'No loss at or above this price'), true);
    html += stat(L('목표 마진 판매가 (' + fmtPct(r.target, 0) + ')', 'Target-margin price (' + fmtPct(r.target, 0) + ')'), r.targetPrice == null ? '—' : fmtWon(r.targetPrice), L('목표 마진율을 남기는 최소 판매가', 'Minimum price for the target margin'));
    html += stat(L('광고비 상한 (건당)', 'Max ad spend per unit'), fmtWon(r.adCeiling), L('이보다 많이 쓰면 손실 · 손익분기 ROAS ' + (r.breakEvenRoas == null ? '—' : r.breakEvenRoas.toFixed(2)), 'Spend more and you lose · break-even ROAS ' + (r.breakEvenRoas == null ? '—' : r.breakEvenRoas.toFixed(2))));
    html += stat(L('실제 ROAS', 'Actual ROAS'), r.roas == null ? '—' : r.roas.toFixed(2), r.roas == null ? L('광고비 0원', 'No ad spend') : (r.breakEvenRoas != null && r.roas >= r.breakEvenRoas ? L('손익분기 이상 → 광고 이익', 'Above break-even → ads profitable') : L('손익분기 미만 → 광고 손실', 'Below break-even → ads losing')));
    html += stat(L('월 예상 순이익', 'Monthly profit'), fmtWon(r.monthlyProfit), L(r.qty + '건 × ' + fmtWon(r.profit) + ' · 연 ' + fmtWon(r.monthlyProfit * 12), r.qty + ' units × ' + fmtWon(r.profit) + ' · ' + fmtWon(r.monthlyProfit * 12) + '/yr'), true);
    html += '</div>';

    // 비용 내역
    html += '<h2 style="font-size:1.05rem;margin:22px 0 0">' + L('건당 비용 내역', 'Cost breakdown per unit') + '</h2>';
    html += '<div class="table-wrap"><table class="data-table" aria-label="' + L('건당 비용 내역', 'Cost breakdown per unit') + '">';
    html += '<thead><tr><th>' + L('항목', 'Item') + '</th><th>' + L('금액', 'Amount') + '</th><th>' + L('판매가 대비', 'Share of price') + '</th></tr></thead><tbody>';
    var share = function (v) { return r.sale > 0 ? (v / r.sale * 100).toFixed(1) + '%' : '—'; };
    html += '<tr><td>' + L('판매가', 'Selling price') + '</td><td>' + fmtWon(r.sale) + '</td><td class="rate">100.0%</td></tr>';
    html += '<tr><td>' + L('매입가', 'Purchase cost') + '</td><td>' + fmtWon(r.purchase) + '</td><td class="rate">' + share(r.purchase) + '</td></tr>';
    html += '<tr><td>' + L('플랫폼 수수료 (' + fmtPct(r.feeRate, 3) + ')', 'Platform fee (' + fmtPct(r.feeRate, 3) + ')') + '</td><td>' + fmtWon(r.fee) + '</td><td class="rate">' + share(r.fee) + '</td></tr>';
    html += '<tr><td>' + L('고정 수수료', 'Fixed fee') + '</td><td>' + fmtWon(r.fixedFee) + '</td><td class="rate">' + share(r.fixedFee) + '</td></tr>';
    html += '<tr><td>' + L('배송비', 'Shipping') + '</td><td>' + fmtWon(r.shipping) + '</td><td class="rate">' + share(r.shipping) + '</td></tr>';
    html += '<tr><td>' + L('포장비', 'Packaging') + '</td><td>' + fmtWon(r.packaging) + '</td><td class="rate">' + share(r.packaging) + '</td></tr>';
    html += '<tr><td>' + L('광고비', 'Ad spend') + '</td><td>' + fmtWon(r.ad) + '</td><td class="rate">' + share(r.ad) + '</td></tr>';
    html += '<tr><td>' + L('기타 비용', 'Other cost') + '</td><td>' + fmtWon(r.other) + '</td><td class="rate">' + share(r.other) + '</td></tr>';
    html += '<tr class="is-current"><td><strong>' + L('순이익', 'Profit') + '</strong></td><td><strong>' + fmtWon(r.profit) + '</strong></td><td><strong>' + share(r.profit) + '</strong></td></tr>';
    html += '</tbody></table></div>';

    // 플랫폼별 비교 (현재 입력값을 공통 조건으로, 수수료만 교체)
    var rows = [];
    for (var i = 0; i < PRESET_ORDER.length; i++) {
      var key = PRESET_ORDER[i];
      var p = PRESETS[key];
      var xx = {
        salePrice: x.salePrice, purchaseCost: x.purchaseCost, feeRate: p.fee, fixedFee: p.fixed,
        shippingCost: x.shippingCost, packagingCost: x.packagingCost, adCost: x.adCost,
        otherCost: x.otherCost, targetMargin: x.targetMargin, monthlyQty: x.monthlyQty
      };
      var rr = computeModel(xx);
      rows.push({ key: key, name: presetLabel(key), fee: p.fee, fixed: p.fixed, profit: rr.profit, margin: rr.marginPct, breakEven: rr.breakEvenPrice });
    }
    rows.sort(function (a, b) { return b.profit - a.profit; });
    html += '<h2 style="font-size:1.05rem;margin:22px 0 0">' + L('플랫폼별 비교 (같은 매입가·판매가·비용, 순이익 높은 순)', 'Compare platforms (same costs, highest profit first)') + '</h2>';
    html += '<div class="table-wrap"><table class="data-table" aria-label="' + L('플랫폼별 수수료·순이익 비교', 'Platform fee and profit comparison') + '">';
    html += '<thead><tr><th>' + L('플랫폼 (프리셋)', 'Platform (preset)') + '</th><th>' + L('수수료율', 'Fee rate') + '</th><th>' + L('고정 수수료', 'Fixed fee') + '</th><th>' + L('건당 순이익', 'Profit per unit') + '</th><th>' + L('마진율', 'Margin') + '</th><th>' + L('손익분기 판매가', 'Break-even price') + '</th></tr></thead><tbody>';
    for (var j = 0; j < rows.length; j++) {
      var row = rows[j];
      html += '<tr class="' + (row.key === x.preset ? 'is-current' : '') + '"><td>' + row.name + '</td><td>' + fmtPct(row.fee, 3) + '</td><td>' + fmtWon(row.fixed) + '</td><td>' + fmtWon(row.profit) + '</td><td>' + fmtPct(row.margin) + '</td><td>' + (row.breakEven == null ? '—' : fmtWon(row.breakEven)) + '</td></tr>';
    }
    html += '</tbody></table></div>';
    html += '<p class="table-caption">' + L('쿠팡은 부가세 포함 실효율만 반영했고 유료배송 3%·월 서비스 이용료 55,000원은 별도입니다. 크림은 검수센터 발송비를 입력한 배송비로 계산했습니다. 수수료율은 2026-12-27 확인 기준이며 바뀔 수 있습니다.', 'Coupang rows include VAT but exclude its 3% paid-shipping fee and ₩55,000 monthly service fee; KREAM rows use the shipping you entered to the inspection centre. Fees confirmed 2026-12-27 may change.') + '</p>';

    out.innerHTML = html;

    lastSummary = L(
      '[마진 계산기] ' + presetLabel(x.preset) + ' · 판매가 ' + fmtWon(r.sale) + ' − 매입가 ' + fmtWon(r.purchase) + ' − 수수료 ' + fmtWon(r.fee + r.fixedFee) + ' − 배송·포장·광고·기타 ' + fmtWon(r.shipping + r.packaging + r.ad + r.other) + ' → 순이익 ' + fmtWon(r.profit) + ' · 마진율 ' + fmtPct(r.marginPct) + ' · 손익분기 판매가 ' + (r.breakEvenPrice == null ? '—' : fmtWon(r.breakEvenPrice)) + ' · 목표 마진 판매가 ' + (r.targetPrice == null ? '—' : fmtWon(r.targetPrice)) + ' | ' + PAGE_URL,
      '[Margin Calculator] ' + presetLabel(x.preset) + ' · sale ' + fmtWon(r.sale) + ' − purchase ' + fmtWon(r.purchase) + ' − fees ' + fmtWon(r.fee + r.fixedFee) + ' − other ' + fmtWon(r.shipping + r.packaging + r.ad + r.other) + ' → profit ' + fmtWon(r.profit) + ' · margin ' + fmtPct(r.marginPct) + ' · break-even ' + (r.breakEvenPrice == null ? '—' : fmtWon(r.breakEvenPrice)) + ' | ' + PAGE_URL
    );
    if (actionsEl) actionsEl.hidden = false;
  }

  if (presetEl) {
    presetEl.addEventListener('change', function () {
      var p = PRESETS[presetEl.value];
      if (p && p.fee != null) {
        if (el.feeRate) el.feeRate.value = String(p.fee);
        if (el.fixedFee) el.fixedFee.value = String(p.fixed);
      }
      render();
    });
  }
  // Manual edits to fee fields mean the preset no longer applies.
  [el.feeRate, el.fixedFee].forEach(function (node) {
    if (!node) return;
    node.addEventListener('input', function () {
      if (presetEl && presetEl.value !== 'custom') presetEl.value = 'custom';
    });
  });

  if (card) T.rememberInputs('margin', card, resetBtn, function () { if (presetEl) { var opt = presetEl.querySelector('option[selected]'); presetEl.value = opt ? opt.value : 'smart_small'; } render(); });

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
