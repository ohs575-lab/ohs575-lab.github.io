/* 연말정산 절세·환급 미리계산기 — 2026년 귀속 기준, 브라우저 로컬 계산 (서버 전송 없음)
 * 기준: 소득세법 §47·§50·§55·§59·§59의2·§59의3·§59의4, 조세특례제한법 §58·§95의2·§126의2,
 *       국세청 「2026년 귀속 근로자를 위한 연말정산 안내」.
 * 단순화한 추정 모델입니다(의료비·교육비·보장성보험료·주택자금 등은 제외). */
(function () {
  'use strict';
  var T = window.Tools;
  var doc = document;
  var W = 10000; // 만원

  var RATE = {
    npsEmployee: 0.0475,
    npsMinBase: 410000,
    npsMaxBase: 6590000,
    healthEmployee: 0.03595,
    healthMin: 10080,
    healthMax: 4591740,
    ltcRatio: 0.9448 / 7.19,
    eiEmployee: 0.009,
    localRate: 0.10
  };

  var LIMIT = {
    basicPerPerson: 150 * W,
    cardBaseLow: 300 * W, cardBaseHigh: 250 * W,
    cardExtraLow: 300 * W, cardExtraHigh: 200 * W,
    cardChildAdd: [0, 50 * W, 100 * W],       // 자녀 1명 50만·2명 이상 100만 (2026년 사용분)
    pensionSavingsCap: 600 * W,               // 연금저축 단독 한도
    pensionTotalCap: 900 * W,                 // 연금저축 + IRP·퇴직연금 합산 한도
    pensionRateLow: 0.15, pensionRateHigh: 0.12, // 총급여 5,500만 원 이하 15% / 초과 12%
    rentCap: 1000 * W,                        // 월세액 연 1,000만 원 한도
    rentRateLow: 0.17, rentRateHigh: 0.15,    // 총급여 5,500만 이하 17% / 8,000만 이하 15%
    standardCredit: 13 * W,
    donationThreshold: 1000 * W, donationRateLow: 0.15, donationRateHigh: 0.30,
    donationLimitRatio: 0.30,                 // 일반기부금 한도: 근로소득금액의 30%
    hometownCap: 2000 * W
  };

  var BRACKETS = [
    { up: 1400 * W, rate: 0.06, ded: 0 },
    { up: 5000 * W, rate: 0.15, ded: 126 * W },
    { up: 8800 * W, rate: 0.24, ded: 576 * W },
    { up: 15000 * W, rate: 0.35, ded: 1544 * W },
    { up: 30000 * W, rate: 0.38, ded: 1994 * W },
    { up: 50000 * W, rate: 0.40, ded: 2594 * W },
    { up: 100000 * W, rate: 0.42, ded: 3594 * W },
    { up: Infinity, rate: 0.45, ded: 6594 * W }
  ];

  function floor10(n) { return Math.floor((n + 1e-6) / 10) * 10; }

  function earnedIncomeDeduction(g) {
    if (g <= 0) return 0;
    var d;
    if (g <= 500 * W) d = g * 0.70;
    else if (g <= 1500 * W) d = 350 * W + (g - 500 * W) * 0.40;
    else if (g <= 4500 * W) d = 750 * W + (g - 1500 * W) * 0.15;
    else if (g <= 10000 * W) d = 1200 * W + (g - 4500 * W) * 0.05;
    else d = 1475 * W + (g - 10000 * W) * 0.02;
    return Math.min(2000 * W, Math.min(g, d));
  }

  function bracketTax(taxBase) {
    if (taxBase <= 0) return 0;
    for (var i = 0; i < BRACKETS.length; i++) {
      if (taxBase <= BRACKETS[i].up) {
        return Math.max(0, Math.floor(taxBase * BRACKETS[i].rate - BRACKETS[i].ded + 1e-6));
      }
    }
    return 0;
  }

  function earnedTaxCredit(calcTax, gross) {
    if (calcTax <= 0) return 0;
    var c = calcTax <= 130 * W ? calcTax * 0.55 : 71.5 * W + (calcTax - 130 * W) * 0.30;
    var cap = gross <= 3300 * W ? 74 * W : gross <= 7000 * W ? 66 * W : gross <= 12000 * W ? 50 * W : 20 * W;
    return Math.floor(Math.min(c, cap));
  }

  function socialInsurance(gross) {
    var monthly = gross / 12;
    var npsBase = Math.floor(monthly / 1000) * 1000;
    if (npsBase < RATE.npsMinBase) npsBase = RATE.npsMinBase;
    if (npsBase > RATE.npsMaxBase) npsBase = RATE.npsMaxBase;
    var nps = floor10(npsBase * RATE.npsEmployee) * 12;
    var health = floor10(monthly * RATE.healthEmployee);
    if (health > RATE.healthMax) health = RATE.healthMax;
    if (health < RATE.healthMin) health = RATE.healthMin;
    var ltc = floor10(health * RATE.ltcRatio);
    var ei = floor10(monthly * RATE.eiEmployee);
    return { nps: nps, health: health * 12, ltc: ltc * 12, ei: ei * 12, healthEi: (health + ltc + ei) * 12 };
  }

  /* 신용카드 등 사용금액 소득공제 (조특법 §126의2, 2026년 사용분)
   * 총급여 25% 문턱금액은 공제율이 가장 낮은 신용카드 사용분부터 차감합니다. */
  function cardDeduction(g, credit, check, market, children) {
    var used = credit + check + market;
    var threshold = g * 0.25;
    var tRem = threshold;
    var cLeft = credit - Math.min(credit, tRem); tRem -= Math.min(credit, tRem);
    var kLeft = check - Math.min(check, tRem); tRem -= Math.min(check, tRem);
    var mLeft = market - Math.min(market, tRem);
    var uCredit = Math.max(0, cLeft), uCheck = Math.max(0, kLeft), uMarket = Math.max(0, mLeft);
    var baseCredit = uCredit * 0.15 + uCheck * 0.30;
    var extra = uMarket * 0.40;
    var low = g <= 7000 * W;
    var childAdd = LIMIT.cardChildAdd[Math.min(2, Math.max(0, children || 0))];
    var baseLimit = (low ? LIMIT.cardBaseLow : LIMIT.cardBaseHigh) + childAdd;
    var extraLimit = low ? LIMIT.cardExtraLow : LIMIT.cardExtraHigh;
    var totalLimit = baseLimit + Math.min(extra, extraLimit);
    var amount = Math.floor(Math.min(baseCredit + extra, totalLimit));
    return {
      used: used, threshold: threshold, over: Math.max(0, used - threshold), gap: Math.max(0, threshold - used),
      baseCredit: Math.floor(baseCredit), extra: Math.floor(extra), baseLimit: baseLimit, extraLimit: extraLimit,
      totalLimit: totalLimit, amount: amount, childAdd: childAdd
    };
  }

  function pensionCredit(g, savings, irp) {
    var eligSavings = Math.min(Math.max(0, savings), LIMIT.pensionSavingsCap);
    var eligIrp = Math.max(0, irp);
    var eligible = Math.min(eligSavings + eligIrp, LIMIT.pensionTotalCap);
    var rate = g <= 5500 * W ? LIMIT.pensionRateLow : LIMIT.pensionRateHigh;
    return { eligible: eligible, rate: rate, amount: Math.floor(eligible * rate), savingsEligible: eligSavings, irpEligible: Math.min(eligIrp, Math.max(0, LIMIT.pensionTotalCap - eligSavings)) };
  }

  function rentCredit(g, monthlyRent) {
    if (g > 8000 * W) return { eligible: 0, rate: 0, amount: 0, annual: Math.max(0, monthlyRent) * 12 };
    var rate = g <= 5500 * W ? LIMIT.rentRateLow : LIMIT.rentRateHigh;
    var annual = Math.max(0, monthlyRent) * 12;
    var eligible = Math.min(annual, LIMIT.rentCap);
    return { eligible: eligible, rate: rate, amount: Math.floor(eligible * rate), annual: annual };
  }

  /* 고향사랑기부금 세액공제 (조특법 §58, 2026.1.1. 이후 기부분) */
  function hometownCredit(d) {
    if (d <= 0) return 0;
    var capped = Math.min(d, LIMIT.hometownCap);
    var a = Math.min(capped, 100000);
    var b = Math.min(Math.max(capped - 100000, 0), 100000);
    var c = Math.max(capped - 200000, 0);
    return Math.floor(a * 100 / 110 + b * 0.40 + c * 0.15);
  }

  /* 일반 기부금 세액공제 (소득세법 §59의4) — 공제한도 근로소득금액의 30%, 1,000만 원 이하 15% / 초과 30% */
  function generalDonationCredit(d, earnedIncome) {
    if (d <= 0) return 0;
    var eligible = Math.min(d, Math.max(0, earnedIncome) * LIMIT.donationLimitRatio);
    if (eligible <= LIMIT.donationThreshold) return Math.floor(eligible * LIMIT.donationRateLow);
    return Math.floor(LIMIT.donationThreshold * LIMIT.donationRateLow + (eligible - LIMIT.donationThreshold) * LIMIT.donationRateHigh);
  }

  /* 자녀세액공제 (소득세법 §59의2, 2026년 귀속: 9세 이상 자녀 기준) */
  function childCredit(n) {
    n = Math.max(0, Math.round(n) || 0);
    if (n === 0) return 0;
    if (n === 1) return 25 * W;
    if (n === 2) return 55 * W;
    return 55 * W + 40 * W * (n - 2);
  }

  function zeroItems() {
    return { credit: 0, check: 0, market: 0, savings: 0, irp: 0, rentMonthly: 0, hometown: 0, donation: 0 };
  }

  /* method: 'itemized' (항목별) | 'standard' (표준세액공제 13만 원) */
  function runScenario(v, items, method) {
    var gross = v.gross;
    var earnedDed = earnedIncomeDeduction(gross);
    var earnedIncome = gross - earnedDed;
    var personal = LIMIT.basicPerPerson * v.family;
    var ins = socialInsurance(gross);
    var card = cardDeduction(gross, items.credit, items.check, items.market, v.children);
    var special = method === 'itemized' ? ins.healthEi : 0;
    var taxBase = Math.max(0, earnedIncome - personal - ins.nps - special - card.amount);
    var calcTax = bracketTax(taxBase);

    var earnedCredit = Math.min(calcTax, earnedTaxCredit(calcTax, gross));
    var child = v.children > 0 ? childCredit(v.children) : 0;
    var pension = pensionCredit(gross, items.savings, items.irp);
    var rent = method === 'itemized' ? rentCredit(gross, items.rentMonthly) : { eligible: 0, rate: 0, amount: 0, annual: items.rentMonthly * 12 };
    var hometown = hometownCredit(items.hometown);
    var donation = method === 'itemized' ? generalDonationCredit(items.donation, earnedIncome) : 0;
    var standard = method === 'standard' ? LIMIT.standardCredit : 0;

    var credits = {
      earned: earnedCredit, child: child, pension: pension.amount, rent: rent.amount,
      hometown: hometown, donation: donation, standard: standard
    };
    var creditSum = earnedCredit + child + pension.amount + rent.amount + hometown + donation + standard;
    var creditApplied = Math.min(calcTax, creditSum);
    var decided = Math.max(0, calcTax - creditApplied);
    var local = floor10(decided * RATE.localRate);
    var totalTax = decided + local;

    return {
      method: method, gross: gross, earnedDed: earnedDed, earnedIncome: earnedIncome, personal: personal,
      ins: ins, special: special, card: card, taxBase: taxBase, calcTax: calcTax, credits: credits,
      creditSum: creditSum, creditApplied: creditApplied, decided: decided, local: local, totalTax: totalTax,
      pension: pension, rent: rent, hometown: hometown, donation: donation,
      effectiveRate: gross > 0 ? decided / gross : 0
    };
  }

  function bestScenario(v, items) {
    var a = runScenario(v, items, 'itemized');
    var b = runScenario(v, items, 'standard');
    return a.totalTax <= b.totalTax ? a : b;
  }

  function computeScenario(v) {
    var items = {
      credit: v.credit, check: v.check, market: v.market,
      savings: v.savings, irp: v.irp, rentMonthly: v.rentMonthly,
      hometown: v.hometown, donation: v.donation
    };
    var chosen = bestScenario(v, items);
    var base = bestScenario(v, zeroItems());

    // 항목별 절세 효과(순서: 카드 → 연금계좌 → 월세 → 고향사랑 → 일반기부금)
    var cur = zeroItems();
    var prevTotal = base.totalTax;
    var effects = {};
    var steps = [
      ['card', function () { cur.credit = items.credit; cur.check = items.check; cur.market = items.market; }],
      ['pension', function () { cur.savings = items.savings; cur.irp = items.irp; }],
      ['rent', function () { cur.rentMonthly = items.rentMonthly; }],
      ['hometown', function () { cur.hometown = items.hometown; }],
      ['donation', function () { cur.donation = items.donation; }]
    ];
    for (var s = 0; s < steps.length; s++) {
      steps[s][1]();
      var sc = bestScenario(v, cur);
      effects[steps[s][0]] = prevTotal - sc.totalTax;
      prevTotal = sc.totalTax;
    }

    return {
      v: v, chosen: chosen, baseline: base, savings: base.totalTax - chosen.totalTax,
      effects: effects, itemized: runScenario(v, items, 'itemized'), standard: runScenario(v, items, 'standard')
    };
  }

  /* ---------- DOM ---------- */
  var el = {};
  ['grossInput', 'familyInput', 'childInput', 'cardCreditInput', 'cardCheckInput', 'cardMarketInput',
    'pensionInput', 'irpInput', 'rentInput', 'hometownInput', 'donationInput'].forEach(function (id) {
    el[id] = doc.getElementById(id);
  });
  var out = doc.getElementById('resultArea');
  var alertEl = doc.getElementById('alert');
  var actionsEl = doc.getElementById('resultActions');
  var copyBtn = doc.getElementById('copyResultBtn');
  var copyMsg = doc.getElementById('copyResultMsg');
  var resetBtn = doc.getElementById('resetInputsBtn');
  var lastSummary = '';

  function L(ko, en) { return T.getLang() === 'en' ? en : ko; }
  function fmtWon(n) {
    var s = Math.round(Math.abs(n)).toLocaleString('en-US');
    var body = (n < 0 ? '-' : '') + s;
    return T.getLang() === 'en' ? (n < 0 ? '-' : '') + '₩' + s : body + '원';
  }
  function fmtMan(n) { return (Math.round(n * 10) / 10).toLocaleString('en-US'); }

  function num(id, min, max, dflt) {
    var x = parseFloat(String(el[id] && el[id].value).replace(/,/g, ''));
    if (!isFinite(x)) x = dflt;
    if (x < min) x = min;
    if (x > max) x = max;
    return x;
  }

  function readValues() {
    var gross = num('grossInput', 0, 1000000, 0) * W;
    var family = Math.round(num('familyInput', 1, 20, 1));
    var children = Math.round(num('childInput', 0, 10, 0));
    if (children > family - 1) children = Math.max(0, family - 1);
    return {
      gross: gross, family: family, children: children,
      credit: num('cardCreditInput', 0, 100000, 0) * W,
      check: num('cardCheckInput', 0, 100000, 0) * W,
      market: num('cardMarketInput', 0, 100000, 0) * W,
      savings: num('pensionInput', 0, 100000, 0) * W,
      irp: num('irpInput', 0, 100000, 0) * W,
      rentMonthly: num('rentInput', 0, 10000, 0) * W,
      hometown: num('hometownInput', 0, 100000, 0) * W,
      donation: num('donationInput', 0, 100000, 0) * W
    };
  }

  function buildTips(v, r) {
    var tips = [];
    var g = v.gross;
    var c = r.chosen.card;

    // 카드 문턱
    if (c.used < c.threshold) {
      tips.push('<strong>' + L('카드 문턱', 'Card threshold') + ':</strong> ' +
        L('총급여의 25%인 ' + fmtWon(c.threshold) + '까지 ' + fmtWon(c.gap) + ' 남았습니다. 문턱을 넘기 전까지는 어떤 카드로 써도 소득공제가 0원입니다. 남은 기간 쓸 돈을 이 구간에 모으고, 문턱을 넘긴 뒤에는 공제율이 높은 체크카드·현금영수증(30%)을 쓰는 편이 유리합니다.',
          'You are ' + fmtWon(c.gap) + ' short of the threshold (' + fmtWon(c.threshold) + ', 25% of gross pay). No card deduction applies below it.'));
    } else {
      tips.push('<strong>' + L('카드 문턱', 'Card threshold') + ':</strong> ' +
        L('총급여 25%(' + fmtWon(c.threshold) + ')를 ' + fmtWon(c.over) + ' 넘었습니다. 초과분은 체크카드·현금영수증(30%)이 신용카드(15%)보다 두 배 유리하고, 전통시장·대중교통은 40%입니다.',
          'You are ' + fmtWon(c.over) + ' above the 25% threshold. Debit card/cash receipts (30%) beat credit cards (15%); traditional markets and public transit earn 40%.'));
    }
    if (c.amount >= c.totalLimit && c.totalLimit > 0) {
      tips.push('<strong>' + L('카드 공제 한도', 'Card deduction cap') + ':</strong> ' +
        L('카드 소득공제 한도(' + fmtWon(c.baseLimit) + (c.childAdd ? ' + 자녀 추가 ' + fmtWon(c.childAdd) : '') + ' + 추가한도 ' + fmtWon(c.extraLimit) + ')에 보태 도달했습니다. 이 이상 카드를 더 써도 소득공제는 늘지 않습니다.',
          'Your card deduction has reached its cap (' + fmtWon(c.totalLimit) + '). More card spending will not add any deduction.'));
    } else {
      tips.push('<strong>' + L('카드 공제 한도', 'Card deduction cap') + ':</strong> ' +
        L('이번 계산의 카드 소득공제는 ' + fmtWon(c.amount) + '이고, 한도(' + fmtWon(c.totalLimit) + ')까지 ' + fmtWon(c.totalLimit - c.amount) + ' 남았습니다. 소득공제 1만 원은 소득세율(6~45%)만큼 세금을 줄여 줍니다.',
          'Card deduction so far: ' + fmtWon(c.amount) + ' — ' + fmtWon(c.totalLimit - c.amount) + ' remains within the cap (' + fmtWon(c.totalLimit) + ').'));
    }

    // 연금계좌
    var pc = r.chosen.pension;
    var ratePct = g <= 5500 * W ? 16.5 : 13.2;
    var remainPension = LIMIT.pensionTotalCap - pc.eligible;
    if (v.children >= 0 && remainPension > 0) {
      tips.push('<strong>' + L('연금저축·IRP', 'Pension savings · IRP') + ':</strong> ' +
        L('세액공제 한도 900만 원(연금저축 단독 600만 원) 중 ' + fmtMan(remainPension / W) + '만 원이 남아 있습니다. 총급여 ' + (g <= 5500 * W ? '5,500만 원 이하' : '5,500만 원 초과') + ' 구간 공제율은 ' + (g <= 5500 * W ? '15%' : '12%') + '(지방소득세 포함 ' + ratePct + '%)로, 남은 한도를 채우면 최대 ' + fmtWon(remainPension * pc.rate * 1.1) + '을 더 줄일 수 있습니다. 2026년 12월 31일까지 계좌에 납입된 금액만 반영됩니다.',
          'You have ' + fmtWon(remainPension) + ' of the 9,000,000 KRW credit room left (pension savings alone: 6,000,000 KRW). At ' + (g <= 5500 * W ? '15%' : '12%') + ' (+10% local), up to ' + fmtWon(remainPension * pc.rate * 1.1) + ' more can be saved. Only amounts deposited by 31 Dec 2026 count.'));
    } else {
      tips.push('<strong>' + L('연금저축·IRP', 'Pension savings · IRP') + ':</strong> ' +
        L('올해 세액공제 한도(900만 원)를 모두 채웠습니다. 세액공제는 ' + fmtWon(pc.amount) + '(지방소득세 포함 약 ' + fmtWon(pc.amount * 1.1) + ')입니다. 연금저축·IRP 합산 납입 한도는 1,800만 원이지만 세액공제는 900만 원까지만 적용됩니다.',
          'The full 9,000,000 KRW credit room is used: ' + fmtWon(pc.amount) + ' credit (about ' + fmtWon(pc.amount * 1.1) + ' with local tax).'));
    }

    // 월세
    if (g > 8000 * W) {
      tips.push('<strong>' + L('월세 세액공제', 'Monthly rent credit') + ':</strong> ' +
        L('총급여 8,000만 원 초과로 월세 세액공제 대상에서 제외됩니다(월세액을 현금영수증으로 발급받았다면 카드 등 사용액 소득공제 30%는 가능).',
          'Gross pay above 80,000,000 KRW is not eligible for the monthly rent credit.'));
    } else if (v.rentMonthly <= 0) {
      tips.push('<strong>' + L('월세 세액공제', 'Monthly rent credit') + ':</strong> ' +
        L('무주택 세대주 등 요건을 충족하면 연 1,000만 원까지 월세액의 ' + (g <= 5500 * W ? '17%' : '15%') + '를 세액공제 받습니다. 월세를 입력하면 절세액을 계산해 줍니다.',
          'Eligible households can claim ' + (g <= 5500 * W ? '17%' : '15%') + ' of up to 10,000,000 KRW annual rent. Enter your monthly rent to see the saving.'));
    } else {
      var rc = r.chosen.rent;
      var remRent = Math.max(0, LIMIT.rentCap - rc.annual);
      tips.push('<strong>' + L('월세 세액공제', 'Monthly rent credit') + ':</strong> ' +
        L('연간 월세 ' + fmtWon(rc.annual) + ' 중 ' + fmtWon(rc.eligible) + '에 ' + Math.round(rc.rate * 100) + '%를 적용해 ' + fmtWon(rc.amount) + '을 세액공제 받습니다' + (remRent > 0 ? ' (한도 1,000만 원까지 ' + fmtWon(remRent) + ' 남음).' : ' (1,000만 원 한도 도달).') + ' 주민등록 전입신고·임대차계약서·이체 영수증을 준비하세요.',
          'Annual rent ' + fmtWon(rc.annual) + ': ' + fmtWon(rc.amount) + ' credit at ' + Math.round(rc.rate * 100) + '%.'));
    }

    // 고향사랑기부금
    if (v.hometown <= 0) {
      tips.push('<strong>' + L('고향사랑기부금', 'Hometown donation') + ':</strong> ' +
        L('10만 원까지는 낸 금액 전액(110분의 100)을 세액공제 받고, 10만 원 초과 20만 원 이하분은 40%(2026년 상향), 20만 원 초과분은 15%입니다. 10만 원을 기부하면 지방소득세 감소까지 합쳐 사실상 10만 원을 그대로 돌려받습니다.',
          'First 100,000 KRW is credited in full; the 100,000–200,000 KRW band earns 40% (raised in 2026); above that 15%.'));
    } else {
      var hc = r.chosen.hometown;
      tips.push('<strong>' + L('고향사랑기부금', 'Hometown donation') + ':</strong> ' +
        L('기부금 ' + fmtWon(v.hometown) + ' → 세액공제 ' + fmtWon(hc) + '(지방소득세 포함 약 ' + fmtWon(hc * 1.1) + '). 공제율은 10만 원까지 100%, 10만~20만 원 40%, 20만 원 초과 15%이므로 20만 원까지가 가장 효율이 높습니다.',
          'Donation ' + fmtWon(v.hometown) + ' → credit ' + fmtWon(hc) + '.'));
    }

    // 일반 기부금
    if (v.donation <= 0) {
      tips.push('<strong>' + L('일반 기부금', 'General donations') + ':</strong> ' +
        L('공제한도(근로소득금액의 30%) 안에서 1,000만 원 이하분은 15%, 초과분은 30%를 세액공제 받습니다. 기부금 영수증을 챙겨 12월 31일까지 낸 금액을 반영하세요.',
          'Within 30% of earned income: 15% credit up to 10,000,000 KRW, 30% above.'));
    } else {
      tips.push('<strong>' + L('일반 기부금', 'General donations') + ':</strong> ' +
        L('기부금 ' + fmtWon(v.donation) + ' → 세액공제 ' + fmtWon(r.chosen.donation) + '(지방소득세 포함 약 ' + fmtWon(r.chosen.donation * 1.1) + '). 한도(근로소득금액의 30% = ' + fmtWon(r.chosen.earnedIncome * LIMIT.donationLimitRatio) + ')를 넘는 금액은 다음 해로 이월됩니다.',
          'Donation ' + fmtWon(v.donation) + ' → credit ' + fmtWon(r.chosen.donation) + '.'));
    }

    // 자녀 세액공제
    if (v.children > 0) {
      tips.push('<strong>' + L('자녀세액공제', 'Child tax credit') + ':</strong> ' +
        L('2026년 귀속은 9세 이상(2016년 이전 출생) 기본공제 대상 자녀 기준으로 1명 25만 원, 2명 55만 원, 3명 이상은 55만 원 + 2명 초과 1명당 40만 원입니다. 올해 출산·입양한 자녀가 있으면 첫째 30만·둘째 50만·셋째 이상 70만 원이 따로 붙습니다.',
          'For 2026: one child 250,000 KRW; two 550,000 KRW; three or more 550,000 + 400,000 per child over two (children aged 9+).'));
    }

    // 표준세액공제 비교
    var a = r.itemized, b = r.standard;
    var stDiff = Math.abs(a.totalTax - b.totalTax);
    tips.push('<strong>' + L('표준세액공제 대안', 'Standard credit comparison') + ':</strong> ' +
      L('건강·장기요양·고용보험료와 월세·기부금 공제를 포기하고 표준세액공제 13만 원을 받는 방식과 비교해 세금이 더 적은 쪽(' + (r.chosen.method === 'standard' ? '표준세액공제 방식' : '항목별 공제 방식') + ')을 적용했습니다. 두 방식의 차이는 ' + fmtWon(stDiff) + '(지방세 포함)입니다.',
        'Between itemised deductions and the 130,000 KRW standard credit, the lower-tax method was applied (' + (r.chosen.method === 'standard' ? 'standard credit' : 'itemised') + '; gap ' + fmtWon(stDiff) + ' incl. local tax).'));

    return tips;
  }

  function render() {
    var v = readValues();
    if (!v.gross) { out.innerHTML = ''; lastSummary = ''; if (actionsEl) actionsEl.hidden = true; T.showAlert(alertEl, ''); return; }
    T.showAlert(alertEl, '');
    el.childInput.max = String(Math.max(0, v.family - 1));
    if (v.children > v.family - 1) v.children = Math.max(0, v.family - 1);

    var r = computeScenario(v);
    var c = r.chosen;
    var cr = c.credits;
    var html = '';

    html += '<div class="big-result">';
    html += '<div class="big-label">' + L('예상 절세·환급 효과 (지방소득세 포함)', 'Estimated tax saving (incl. local income tax)') + '</div>';
    html += '<div class="big-value" id="savingValue">' + fmtWon(r.savings) + '</div>';
    html += '<div class="big-sub">' + L('입력한 카드·연금·월세·기부 공제가 없을 때보다 줄어드는 세금입니다. · ', 'Compared with claiming none of these deductions. · ') +
      L('예상 결정세액', 'Estimated final tax') + ' <strong>' + fmtWon(c.totalTax) + '</strong> (' + L('소득세', 'income tax') + ' ' + fmtWon(c.decided) + ' + ' + L('지방소득세', 'local') + ' ' + fmtWon(c.local) + ') · ' +
      L('총급여 대비', 'share of gross pay') + ' <strong>' + (c.effectiveRate * 100).toFixed(1) + '%</strong></div>';
    html += '</div>';

    html += '<div class="stat-grid">';
    function stat(label, value, sub, hi) {
      return '<div class="stat' + (hi ? ' highlight' : '') + '"><div class="stat-label">' + label + '</div><div class="stat-value">' + value + '</div><div class="stat-sub">' + (sub || '') + '</div></div>';
    }
    html += stat(L('예상 과세표준', 'Estimated tax base'), fmtWon(c.taxBase), L('근로소득금액 − 소득공제', 'Earned income − deductions'));
    html += stat(L('산출세액', 'Calculated tax'), fmtWon(c.calcTax), L('과세표준 × 기본세율(6~45%)', 'Tax base × rate (6–45%)'));
    html += stat(L('세액공제 합계', 'Total tax credits'), fmtWon(c.creditApplied), L('산출세액 한도 내 적용', 'Capped at calculated tax'));
    html += stat(L('예상 결정세액', 'Estimated final tax'), fmtWon(c.totalTax), L('소득세 + 지방소득세', 'Income + local tax'), true);
    html += stat(L('근로소득세액공제', 'Earned income credit'), fmtWon(cr.earned), L('산출세액 55% / 30% · 한도 적용', '55% / 30% with cap'));
    html += stat(L('적용 공제 방식', 'Method applied'), c.method === 'standard' ? L('표준세액공제', 'Standard credit') : L('항목별 공제', 'Itemised'), L('표준(13만 원) 대안과 비교', 'Compared with the ₩130,000 standard credit'));
    html += '</div>';

    // 소득공제 내역
    html += '<h2 style="font-size:1.05rem;margin:22px 0 0">' + L('소득공제 내역', 'Income deductions') + '</h2>';
    html += '<div class="table-wrap"><table class="data-table" aria-label="' + L('소득공제 내역', 'Income deductions') + '">';
    html += '<thead><tr><th>' + L('구분', 'Item') + '</th><th>' + L('금액', 'Amount') + '</th><th>' + L('적용 기준', 'Basis') + '</th></tr></thead><tbody>';
    var rows1 = [
      [L('근로소득공제', 'Earned income deduction'), c.earnedDed, L('총급여 구간별 공제율 · 한도 2,000만 원', 'Graduated by gross pay · cap 20,000,000')],
      [L('기본공제(인적공제)', 'Basic personal deduction'), c.personal, L('공제대상가족 ' + v.family + '명 × 150만 원(본인 포함)', v.family + ' × 1,500,000 KRW (incl. yourself)')],
      [L('국민연금 보험료 공제', 'National Pension deduction'), c.ins.nps, L('근로자 부담 4.75% (연간)', 'Employee share 4.75% (annual)')],
      [L('건강·장기요양·고용보험료', 'Health, LTC & Employment insurance'), c.special, c.method === 'standard' ? L('표준세액공제 방식 선택 시 미적용', 'Not applied under the standard method') : L('건강 3.595% + 장기요양 + 고용 0.9%', 'Health 3.595% + LTC + EI 0.9%')],
      [L('신용카드 등 사용액', 'Credit/debit card spending'), c.card.amount, L('총급여 25% 초과분: 신용 15%·체크 30%·전통시장·대중교통 40%', 'Above 25% of gross: credit 15%, debit 30%, markets/transit 40%')]
    ];
    for (var i = 0; i < rows1.length; i++) {
      html += '<tr><td>' + rows1[i][0] + '</td><td>' + fmtWon(rows1[i][1]) + '</td><td class="rate">' + rows1[i][2] + '</td></tr>';
    }
    html += '</tbody><tfoot><tr><td>' + L('소득공제 합계', 'Total income deductions') + '</td><td>' + fmtWon(c.earnedDed + c.personal + c.ins.nps + c.special + c.card.amount) + '</td><td></td></tr>';
    html += '<tr><td>' + L('과세표준', 'Tax base') + '</td><td>' + fmtWon(c.taxBase) + '</td><td class="rate">' + L('근로소득금액 ' + fmtWon(c.earnedIncome) + ' − 소득공제', 'Earned income ' + fmtWon(c.earnedIncome) + ' − deductions') + '</td></tr></tfoot></table></div>';
    html += '<p class="table-caption">' + L('카드 사용액 합계 ' + fmtWon(c.card.used) + ' · 문턱(총급여 25%) ' + fmtWon(c.card.threshold) + ' · 카드 소득공제 한도 ' + fmtWon(c.card.totalLimit) + ' · 기본한도 ' + fmtWon(c.card.baseLimit) + (c.card.childAdd ? '(자녀 추가 포함)' : '') + ' + 추가한도 ' + fmtWon(c.card.extraLimit),
      'Card spending ' + fmtWon(c.card.used) + ' · threshold ' + fmtWon(c.card.threshold) + ' · cap ' + fmtWon(c.card.totalLimit) + ' (base ' + fmtWon(c.card.baseLimit) + ' + extra cap ' + fmtWon(c.card.extraLimit) + ')') + '</p>';

    // 세액공제 내역
    html += '<h2 style="font-size:1.05rem;margin:22px 0 0">' + L('세액공제 내역과 절세 효과', 'Tax credits and savings') + '</h2>';
    html += '<div class="table-wrap"><table class="data-table" aria-label="' + L('세액공제 내역', 'Tax credits') + '">';
    html += '<thead><tr><th>' + L('세액공제 항목', 'Credit') + '</th><th>' + L('공제액', 'Credit') + '</th><th>' + L('지방세 포함 절세 효과', 'Saving incl. local tax') + '</th><th>' + L('적용 기준', 'Basis') + '</th></tr></thead><tbody>';
    function eff(v2, apply) { return apply ? fmtWon(v2 * 1.1) : '—'; }
    var rows2 = [
      [L('근로소득세액공제', 'Earned income credit'), cr.earned, null, L('산출세액 130만 원 이하 55%·초과 30%, 총급여별 한도', '55% / 30% of tax, capped by gross pay')],
      [L('연금계좌 세액공제', 'Pension account credit'), cr.pension, r.effects.pension, L('공제대상 ' + fmtMan(c.pension.eligible / W) + '만 원 × ' + Math.round(c.pension.rate * 100) + '% (연금저축 600·합산 900 한도)', fmtWon(c.pension.eligible) + ' × ' + Math.round(c.pension.rate * 100) + '% (cap ₩9,000,000)')],
      [L('월세액 세액공제', 'Monthly rent credit'), cr.rent, r.effects.rent, L('월세 ' + fmtWon(c.rent.annual) + ' 중 ' + fmtWon(c.rent.eligible) + ' × ' + Math.round(c.rent.rate * 100) + '% (한도 1,000만)', fmtWon(c.rent.eligible) + ' × ' + Math.round(c.rent.rate * 100) + '% (cap 10,000,000)')],
      [L('고향사랑기부금 세액공제', 'Hometown donation credit'), cr.hometown, r.effects.hometown, L('10만 원 이하 100/110 · 10~20만 원 40% · 20만 원 초과 15%', 'First 100k 100/110 · 100–200k 40% · above 15%')],
      [L('일반기부금 세액공제', 'General donation credit'), cr.donation, r.effects.donation, L('1,000만 원 이하 15% · 초과 30% · 한도 소득금액의 30%', '15% up to 10,000,000 · 30% above · 30% limit')],
      [L('자녀세액공제', 'Child credit'), cr.child, null, L('9세 이상 자녀 ' + v.children + '명 (1명 25만·2명 55만·3명 이상 55만+40만/명)', v.children + ' child(ren) aged 9+')],
      [L('표준세액공제', 'Standard credit'), cr.standard, null, L('특별소득·세액공제 대신 적용 (13만 원)', 'Replaces special deductions (130,000)')]
    ];
    for (var j = 0; j < rows2.length; j++) {
      if (!rows2[j][1] && !rows2[j][2]) continue;
      html += '<tr><td>' + rows2[j][0] + '</td><td>' + fmtWon(rows2[j][1]) + '</td><td>' + (rows2[j][2] == null ? '—' : fmtWon(rows2[j][2])) + '</td><td class="rate">' + rows2[j][3] + '</td></tr>';
    }
    html += '</tbody><tfoot><tr><td>' + L('세액공제 합계(적용액)', 'Total credit applied') + '</td><td>' + fmtWon(c.creditApplied) + '</td><td>' + fmtWon(r.savings) + '</td><td></td></tr></tfoot></table></div>';
    html += '<p class="table-caption">' + L('절세 효과는 카드 → 연금계좌 → 월세 → 고향사랑기부금 → 일반기부금 순서로 하나씩 더했을 때 줄어드는 세금(소득세+지방소득세)입니다. 합은 맨 위의 예상 절세·환급 효과와 같습니다.',
      'Each saving is the fall in tax (income + local) when that item is added in the order card → pension → rent → hometown → donation; the sum equals the headline figure.') + '</p>';

    // 팁
    var tips = buildTips(v, r);
    html += '<div class="tips"><h2>' + L('구간별 절세 팁', 'Saving tips for your numbers') + '</h2><ul>';
    for (var k = 0; k < tips.length; k++) html += '<li>' + tips[k] + '</li>';
    html += '</ul></div>';

    out.innerHTML = html;

    lastSummary = L(
      '[연말정산 계산기] 총급여 ' + fmtMan(v.gross / 10000) + '만 원 · 카드 신용 ' + fmtMan(v.credit / 10000) + '만/체크 ' + fmtMan(v.check / 10000) + '만/전통시장 ' + fmtMan(v.market / 10000) + '만 · 연금 ' + fmtMan(v.savings / 10000) + '만·IRP ' + fmtMan(v.irp / 10000) + '만 · 월세 월 ' + fmtMan(v.rentMonthly / 10000) + '만 · 고향사랑 ' + fmtMan(v.hometown / 10000) + '만 · 기부 ' + fmtMan(v.donation / 10000) + '만 → 예상 결정세액 ' + fmtWon(c.totalTax) + ' · 예상 절세·환급 ' + fmtWon(r.savings) + ' (지방소득세 포함) | https://ohs575-lab.github.io/tools/yearend-tax-calculator.html',
      '[Year-End Tax] gross ' + fmtMan(v.gross / 10000) + '×10k · card ' + fmtMan(v.credit / 10000) + '/' + fmtMan(v.check / 10000) + '/' + fmtMan(v.market / 10000) + ' · pension ' + fmtMan(v.savings / 10000) + ' · IRP ' + fmtMan(v.irp / 10000) + ' · rent ' + fmtMan(v.rentMonthly / 10000) + '/mo → estimated final tax ' + fmtWon(c.totalTax) + ' · estimated saving ' + fmtWon(r.savings) + ' | https://ohs575-lab.github.io/tools/yearend-tax-calculator.html'
    );
    if (actionsEl) actionsEl.hidden = false;
  }

  /* ---------- Events ---------- */
  Object.keys(el).forEach(function (id) {
    if (!el[id]) return;
    el[id].addEventListener('input', render);
    el[id].addEventListener('change', render);
  });
  doc.addEventListener('langchange', render);

  T.rememberInputs('yearend', doc.querySelector('.tool-card'), resetBtn, render);
  T.setupCopyButton(copyBtn, copyMsg, function () { return lastSummary; });

  render();

  window.YearendTaxCalc = {
    RATE: RATE, LIMIT: LIMIT,
    earnedIncomeDeduction: earnedIncomeDeduction, bracketTax: bracketTax, socialInsurance: socialInsurance,
    cardDeduction: cardDeduction, pensionCredit: pensionCredit, rentCredit: rentCredit,
    hometownCredit: hometownCredit, generalDonationCredit: generalDonationCredit, childCredit: childCredit,
    runScenario: runScenario, computeScenario: computeScenario
  };
})();
