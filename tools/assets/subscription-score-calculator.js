/* 청약 가점 계산기 — 주택공급에 관한 규칙 별표 1(가점제 적용기준, 2026.11.24. 개정) 84점 만점 (브라우저 로컬 계산) */
(function () {
  'use strict';
  var T = window.Tools;
  var doc = document;

  /* ---------- 가점표 (주택공급에 관한 규칙 별표 1 제2호 나목) ---------- */
  // 무주택기간(최대 32점): 만 30세가 되는 날(그 전에 혼인했으면 혼인신고일)부터의 기간.
  //   1년 미만 2점 · 1년 이상~2년 미만 4점 · 이후 1년마다 +2점 · 15년 이상 32점
  function housingScore(years) {
    years = Number(years) || 0;
    if (years <= 0) return 0;              // 만 30세 미만 미혼 등 무주택기간 미기산
    if (years < 1) return 2;
    var full = Math.floor(years + 1e-9);
    return Math.min(32, full * 2 + 2);
  }

  // 부양가족수(최대 35점): 0명 5점 · 1명마다 +5점 · 6명 이상 35점 (본인 제외)
  function familyScore(count) {
    count = Math.max(0, Math.floor(Number(count) || 0));
    return Math.min(35, 5 * (count + 1));
  }

  // 청약통장 가입기간(최대 17점): 6개월 미만 1점 · 6개월~1년 미만 2점 · 1년 이상 3점부터 1년마다 +1점 · 15년 이상 17점
  function accountScore(years) {
    years = Number(years) || 0;
    if (years <= 0) return 0;
    if (years < 0.5) return 1;
    if (years < 1) return 2;
    var full = Math.floor(years + 1e-9);
    return Math.min(17, full + 2);
  }

  // 배우자 통장: 배우자 가입기간의 50%에 해당하는 기간으로 산정한 점수, 최대 3점 (별표 1 비고 2)
  function spouseScore(years) {
    years = Number(years) || 0;
    if (years <= 0) return 0;
    return Math.min(3, accountScore(years / 2));
  }

  function housingBracket(years) {
    if (years <= 0) return null;
    if (years < 1) return { idx: 0 };
    var full = Math.floor(years + 1e-9);
    if (full >= 15) return { idx: 15 };
    return { idx: full }; // idx 1..14 = 1년 이상~2년 미만 ... 14년 이상~15년 미만
  }

  function familyBracket(count) {
    count = Math.max(0, Math.floor(Number(count) || 0));
    return count >= 6 ? 6 : count; // 6 = 6명 이상
  }

  function accountBracket(years) {
    years = Number(years) || 0;
    if (years <= 0) return -1;
    if (years < 0.5) return 0;
    if (years < 1) return 1;
    var full = Math.floor(years + 1e-9);
    return full >= 15 ? 16 : full + 1; // 2..15 = 1년 이상 8? -> index 2 = 1년 이상~2년 미만 ... 15 = 14~15, 16 = 15년 이상
  }

  function compute(opts) {
    var hy = Math.max(0, Math.min(60, Number(opts.housingYears) || 0));
    var dep = Math.max(0, Math.min(20, Math.floor(Number(opts.dependents) || 0)));
    var ay = Math.max(0, Math.min(60, Number(opts.accountYears) || 0));
    var sy = Math.max(0, Math.min(60, Number(opts.spouseYears) || 0));

    var housing = housingScore(hy);
    var family = familyScore(dep);
    var ownAcc = accountScore(ay);
    var spouseAcc = spouseScore(sy);
    var account = Math.min(17, ownAcc + spouseAcc);
    var total = Math.min(84, housing + family + account);

    // 1년/1명 늘어났을 때의 점수 (점수 올리기 안내용)
    var nextHousing = hy < 15 ? housingScore(hy + 1) : housing;
    var nextFamily = dep < 6 ? familyScore(dep + 1) : family;
    var nextAccount = accountScore(ay + 1) + spouseAcc;
    if (nextAccount > 17) nextAccount = 17;
    var spouseMax = Math.min(17, ownAcc + 3);

    return {
      housingYears: hy, dependents: dep, accountYears: ay, spouseYears: sy,
      housing: housing, family: family, ownAccount: ownAcc, spouseAccount: spouseAcc,
      account: account, total: total,
      housingGain: nextHousing - housing,
      housingNext: nextHousing,
      familyGain: nextFamily - family,
      familyNext: nextFamily,
      accountGain: nextAccount - account,
      accountNext: nextAccount,
      spouseGain: Math.max(0, spouseMax - account)
    };
  }

  /* ---------- DOM ---------- */
  var housingInput = doc.getElementById('housingInput');
  var familyInput = doc.getElementById('familyInput');
  var accountInput = doc.getElementById('accountInput');
  var spouseInput = doc.getElementById('spouseInput');
  var out = doc.getElementById('resultArea');
  var alertEl = doc.getElementById('alert');
  var actionsEl = doc.getElementById('resultActions');
  var copyBtn = doc.getElementById('copyResultBtn');
  var copyMsg = doc.getElementById('copyResultMsg');
  var resetBtn = doc.getElementById('resetInputsBtn');
  var lastSummary = '';

  function L(ko, en) { return T.getLang() === 'en' ? en : ko; }
  function num(v) { return Number(v).toLocaleString('en-US'); }
  function fmtYears(y) {
    var n = Math.round(Number(y) * 100) / 100;
    var s = (Math.abs(n - Math.round(n)) < 1e-9) ? String(Math.round(n)) : String(n);
    return L(s + '년', s + ' yr' + (n === 1 ? '' : 's'));
  }

  var HOUSING_LABELS_KO = ['1년 미만', '1년 이상 ~ 2년 미만', '2년 이상 ~ 3년 미만', '3년 이상 ~ 4년 미만', '4년 이상 ~ 5년 미만', '5년 이상 ~ 6년 미만', '6년 이상 ~ 7년 미만', '7년 이상 ~ 8년 미만', '8년 이상 ~ 9년 미만', '9년 이상 ~ 10년 미만', '10년 이상 ~ 11년 미만', '11년 이상 ~ 12년 미만', '12년 이상 ~ 13년 미만', '13년 이상 ~ 14년 미만', '14년 이상 ~ 15년 미만', '15년 이상'];
  var HOUSING_LABELS_EN = ['under 1 yr', '1–2 yrs', '2–3 yrs', '3–4 yrs', '4–5 yrs', '5–6 yrs', '6–7 yrs', '7–8 yrs', '8–9 yrs', '9–10 yrs', '10–11 yrs', '11–12 yrs', '12–13 yrs', '13–14 yrs', '14–15 yrs', '15 yrs or more'];
  var ACCOUNT_LABELS_KO = ['6개월 미만', '6개월 이상 ~ 1년 미만', '1년 이상 ~ 2년 미만', '2년 이상 ~ 3년 미만', '3년 이상 ~ 4년 미만', '4년 이상 ~ 5년 미만', '5년 이상 ~ 6년 미만', '6년 이상 ~ 7년 미만', '7년 이상 ~ 8년 미만', '8년 이상 ~ 9년 미만', '9년 이상 ~ 10년 미만', '10년 이상 ~ 11년 미만', '11년 이상 ~ 12년 미만', '12년 이상 ~ 13년 미만', '13년 이상 ~ 14년 미만', '14년 이상 ~ 15년 미만', '15년 이상'];
  var ACCOUNT_LABELS_EN = ['under 6 months', '6–12 months', '1–2 yrs', '2–3 yrs', '3–4 yrs', '4–5 yrs', '5–6 yrs', '6–7 yrs', '7–8 yrs', '8–9 yrs', '9–10 yrs', '10–11 yrs', '11–12 yrs', '12–13 yrs', '13–14 yrs', '14–15 yrs', '15 yrs or more'];

  function housingLabel(years) {
    var b = housingBracket(years);
    if (!b) return L('만 30세 미만 미혼 (0점)', 'Unmarried under 30 (0 pts)');
    return L(HOUSING_LABELS_KO[b.idx], HOUSING_LABELS_EN[b.idx]);
  }
  function accountLabel(years) {
    var b = accountBracket(years);
    if (b < 0) return L('미가입', 'No account');
    return L(ACCOUNT_LABELS_KO[b], ACCOUNT_LABELS_EN[b]);
  }
  function familyLabel(count) {
    count = Math.max(0, Math.floor(Number(count) || 0));
    return count >= 6 ? L('6명 이상', '6 or more') : L(count + '명', count + (count === 1 ? ' person' : ' people'));
  }

  function readValues() {
    function p(el, def, max) {
      var v = parseFloat(String(el && el.value != null ? el.value : '').replace(/,/g, ''));
      if (!isFinite(v) || v < 0) v = def;
      if (v > max) v = max;
      return v;
    }
    return {
      hy: p(housingInput, 0, 60),
      dep: Math.floor(p(familyInput, 0, 20)),
      ay: p(accountInput, 0, 60),
      sy: p(spouseInput, 0, 60)
    };
  }

  function render() {
    var v = readValues();
    var r = compute({ housingYears: v.hy, dependents: v.dep, accountYears: v.ay, spouseYears: v.sy });
    T.showAlert(alertEl, '');

    var html = '';
    html += '<div class="big-result">';
    html += '<div class="big-label">' + L('내 청약 가점 (84점 만점)', 'My housing subscription score (out of 84)') + '</div>';
    html += '<div class="big-value" id="totalScoreValue">' + L(r.total + '점', r.total + ' pts') + ' <span class="small-muted">/ 84</span></div>';
    html += '<div class="big-sub">' + L('무주택기간', 'Housing period') + ' <strong>' + r.housing + '</strong> + ' +
      L('부양가족수', 'Dependents') + ' <strong>' + r.family + '</strong> + ' +
      L('청약통장', 'Account') + ' <strong>' + r.account + '</strong>' +
      L(' (본인 ' + r.ownAccount + (r.spouseAccount ? ' + 배우자 ' + r.spouseAccount : '') + ')', ' (you ' + r.ownAccount + (r.spouseAccount ? ' + spouse ' + r.spouseAccount : '') + ')') + '</div>';
    html += '</div>';

    // 항목별 3카드
    html += '<div class="stat-grid">';
    html += '<div class="stat highlight"><div class="stat-label">' + L('무주택기간 (32점 만점)', 'Housing period (max 32)') + '</div>' +
      '<div class="stat-value">' + r.housing + ' / 32</div>' +
      '<div class="stat-sub">' + fmtYears(r.housingYears) + ' · ' + housingLabel(r.housingYears) + '</div></div>';
    html += '<div class="stat highlight"><div class="stat-label">' + L('부양가족수 (35점 만점)', 'Dependents (max 35)') + '</div>' +
      '<div class="stat-value">' + r.family + ' / 35</div>' +
      '<div class="stat-sub">' + L('본인 제외 ', 'Excl. yourself: ') + familyLabel(r.dependents) + '</div></div>';
    html += '<div class="stat highlight"><div class="stat-label">' + L('청약통장 가입기간 (17점 만점)', 'Account period (max 17)') + '</div>' +
      '<div class="stat-value">' + r.account + ' / 17</div>' +
      '<div class="stat-sub">' + L('본인 ', 'You ') + accountLabel(r.accountYears) + (r.spouseAccount ? L(' · 배우자 +' + r.spouseAccount, ' · spouse +' + r.spouseAccount) : '') + '</div></div>';
    html += '</div>';

    // 항목별 내역 표
    html += '<div class="table-wrap"><table class="data-table" aria-label="' + L('청약 가점 항목별 내역', 'Score breakdown') + '">';
    html += '<thead><tr><th>' + L('항목', 'Item') + '</th><th>' + L('내 입력', 'Input') + '</th><th>' + L('내 구간', 'Your bracket') + '</th><th>' + L('점수', 'Points') + '</th></tr></thead><tbody>';
    html += '<tr><td>' + L('① 무주택기간', '① Housing period') + '</td><td>' + fmtYears(r.housingYears) + '</td><td>' + housingLabel(r.housingYears) + '</td><td><strong>' + r.housing + '</strong> / 32</td></tr>';
    html += '<tr><td>' + L('② 부양가족수', '② Dependents') + '</td><td>' + familyLabel(r.dependents) + '</td><td>' + familyLabel(r.dependents) + '</td><td><strong>' + r.family + '</strong> / 35</td></tr>';
    var accInput = L('본인 ' + fmtYears(r.accountYears), 'You ' + fmtYears(r.accountYears));
    if (r.spouseYears > 0) accInput += L(' · 배우자 ' + fmtYears(r.spouseYears), ' · spouse ' + fmtYears(r.spouseYears));
    var accBracket = accountLabel(r.accountYears);
    if (r.spouseAccount > 0) accBracket += L(' + 배우자 통장 ' + r.spouseAccount + '점(50% 환산)', ' + spouse ' + r.spouseAccount + ' pt (50% of period)');
    html += '<tr><td>' + L('③ 청약통장 가입기간', '③ Account period') + '</td><td>' + accInput + '</td><td>' + accBracket + '</td><td><strong>' + r.account + '</strong> / 17</td></tr>';
    html += '</tbody><tfoot><tr><td>' + L('합계 (가점제)', 'Total (points system)') + '</td><td></td><td></td><td><strong>' + L(r.total + '점', r.total + ' pts') + '</strong> / 84</td></tr></tfoot></table></div>';
    html += '<p class="table-caption">' + L(
      '입주자모집공고일 현재 기준입니다. 무주택기간은 만 30세가 된 날(그 전에 혼인했으면 혼인신고일)부터 세고, 주택을 처분했다면 처분 후 무주택이 된 날부터 다시 셉니다. 부양가족은 본인을 뺀 수입니다.',
      'Assessed on the announcement date. The housing period starts on your 30th birthday (or marriage registration date if earlier), or when you became owner-occupier-free after disposing of a home. Dependents exclude yourself.') + '</p>';

    // 점수 더 올리려면
    var tips = [];
    if (r.housingGain > 0) {
      tips.push(L('무주택기간이 1년 늘어나면 <strong>+' + r.housingGain + '점</strong> (' + r.housingNext + '점). 만 30세(또는 혼인신고일)부터 계속 무주택이어야 하고, 15년 이상이면 32점 만점입니다.',
        'One more year of no home ownership: <strong>+' + r.housingGain + ' pts</strong> (' + r.housingNext + '). Keep no home since age 30 (or marriage); 15+ years gives the full 32.'));
    }
    if (r.familyGain > 0) {
      tips.push(L('부양가족이 1명 더 인정되면 <strong>+' + r.familyGain + '점</strong> (' + r.familyNext + '점). 공고일 현재 같은 주민등록표에 함께 거주하는 세대원이어야 하고, 직계존속은 세대주이며 최근 3년 이상 계속 등재, 30세 이상 직계비속은 미혼이며 최근 3년 이상 등재(종전 1년, 2027.11.24.부터 3년)해야 인정됩니다.',
        'One more recognised dependent: <strong>+' + r.familyGain + ' pts</strong> (' + r.familyNext + '). They must live in the same household registration on the announcement date; parents require 3+ years as householder, unmarried children aged 30+ require 3+ years on the register (1 year under the old rule; 3 years from 24 Nov 2027).'));
    }
    if (r.accountGain > 0) {
      tips.push(L('청약통장 가입기간이 1년 늘면 <strong>+' + r.accountGain + '점</strong> (' + r.accountNext + '점). 15년 이상이면 17점 만점입니다.',
        'One more year of account membership: <strong>+' + r.accountGain + ' pts</strong> (' + r.accountNext + '). 15+ years gives the full 17.'));
    }
    if (r.spouseGain > 0) {
      tips.push(L('배우자 청약통장을 합산하면 최대 <strong>+' + r.spouseGain + '점</strong>. 배우자 가입기간의 50%를 기준으로 산정한 점수(최대 3점)를 더하며, 본인과 합쳐 17점을 넘을 수 없습니다. 특별공급에는 합산하지 않습니다.',
        'Adding your spouse\u2019s account can give up to <strong>+' + r.spouseGain + ' pts</strong>: score the 50% of their membership period (max 3 pts); the combined total is capped at 17. Not applied to special supply.'));
    }
    if (!tips.length) {
      tips.push(L('세 항목 모두 만점(84점)입니다. 이 점수는 가점제 적용 대상일 때만 쓰입니다.', 'All three items are at maximum (84). This score only applies when the points system applies to you.'));
    }
    html += '<h2 style="font-size:1.05rem;margin:22px 0 0">' + L('점수 더 올리려면', 'How to raise your score') + '</h2>';
    html += '<ul class="tips" style="margin-top:8px">';
    for (var ti = 0; ti < tips.length; ti++) html += '<li>' + tips[ti] + '</li>';
    html += '</ul>';

    // 무주택기간 가점표
    html += '<h2 style="font-size:1.05rem;margin:22px 0 0">' + L('무주택기간 가점표 (최대 32점)', 'Housing period table (max 32)') + '</h2>';
    html += '<div class="table-wrap"><table class="data-table" aria-label="' + L('무주택기간 가점표', 'Housing period points') + '"><thead><tr><th>' + L('기간', 'Period') + '</th><th>' + L('점수', 'Points') + '</th><th>' + L('기간', 'Period') + '</th><th>' + L('점수', 'Points') + '</th></tr></thead><tbody>';
    var hb = housingBracket(r.housingYears);
    var hScores = [2, 4, 6, 8, 10, 12, 14, 16, 18, 20, 22, 24, 26, 28, 30, 32];
    for (var hi = 0; hi < 16; hi += 2) {
      html += '<tr' + (hb && (hb.idx === hi || hb.idx === hi + 1) ? ' class="is-current"' : '') + '>';
      html += '<td>' + L(HOUSING_LABELS_KO[hi], HOUSING_LABELS_EN[hi]) + '</td><td>' + hScores[hi] + '</td>';
      html += '<td>' + L(HOUSING_LABELS_KO[hi + 1], HOUSING_LABELS_EN[hi + 1]) + '</td><td>' + hScores[hi + 1] + '</td></tr>';
    }
    html += '</tbody></table></div>';
    html += '<p class="table-caption">' + L('만 30세 미만 미혼은 무주택기간이 아직 시작되지 않아 0점입니다. 30세 전에 혼인했다면 혼인신고일부터 기산합니다.', 'Unmarried applicants under 30 score 0 because the period has not started; marriage before 30 starts it on the registration date.') + '</p>';

    // 청약통장 가입기간 가점표
    html += '<h2 style="font-size:1.05rem;margin:22px 0 0">' + L('청약통장 가입기간 가점표 (최대 17점)', 'Account period table (max 17)') + '</h2>';
    html += '<div class="table-wrap"><table class="data-table" aria-label="' + L('청약통장 가입기간 가점표', 'Account period points') + '"><thead><tr><th>' + L('기간', 'Period') + '</th><th>' + L('점수', 'Points') + '</th><th>' + L('기간', 'Period') + '</th><th>' + L('점수', 'Points') + '</th></tr></thead><tbody>';
    var ab = accountBracket(r.accountYears);
    var aScores = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17];
    // 17개 구간: 왼쪽 0..8(9개), 오른쪽 9..16(8개)
    for (var ai = 0; ai < 9; ai++) {
      var left = ai, right = ai + 9;
      html += '<tr' + (ab >= 0 && (ab === left || ab === right) ? ' class="is-current"' : '') + '>';
      html += '<td>' + L(ACCOUNT_LABELS_KO[left], ACCOUNT_LABELS_EN[left]) + '</td><td>' + aScores[left] + '</td>';
      if (right <= 16) html += '<td>' + L(ACCOUNT_LABELS_KO[right], ACCOUNT_LABELS_EN[right]) + '</td><td>' + aScores[right] + '</td>';
      else html += '<td></td><td></td>';
      html += '</tr>';
    }
    html += '</tbody></table></div>';
    html += '<p class="table-caption">' + L('배우자 통장은 배우자 가입기간의 50%에 해당하는 기간으로 표를 적용한 점수(최대 3점)를 합산하며, 합산 점수는 17점을 넘을 수 없습니다(별표 1 비고 2).', 'For a spouse\u2019s account, score 50% of their period (max 3 pts) and add it, capped at 17 in total (Annex 1 Note 2).') + '</p>';

    // 부양가족 가점표
    html += '<h2 style="font-size:1.05rem;margin:22px 0 0">' + L('부양가족수 가점표 (최대 35점)', 'Dependents table (max 35)') + '</h2>';
    html += '<div class="table-wrap"><table class="data-table" aria-label="' + L('부양가족수 가점표', 'Dependents points') + '"><thead><tr><th>' + L('부양가족수 (본인 제외)', 'Dependents (excl. yourself)') + '</th><th>0</th><th>1</th><th>2</th><th>3</th><th>4</th><th>5</th><th>' + L('6명 이상', '6+') + '</th></tr></thead>';
    html += '<tbody><tr><td>' + L('점수', 'Points') + '</td><td>5</td><td>10</td><td>15</td><td>20</td><td>25</td><td>30</td><td>35</td></tr></tbody></table></div>';

    out.innerHTML = html;

    lastSummary = L(
      '[청약 가점 계산기] 무주택 ' + fmtYears(r.housingYears) + ' · 부양가족 ' + r.dependents + '명 · 통장 ' + fmtYears(r.accountYears) + (r.spouseYears > 0 ? ' · 배우자 통장 ' + fmtYears(r.spouseYears) : '') + ' → ' + r.total + '점 / 84점 (무주택 ' + r.housing + ' + 부양가족 ' + r.family + ' + 청약통장 ' + r.account + ') | https://ohs575-lab.github.io/tools/subscription-score-calculator.html',
      '[Housing Subscription Score Calculator] housing ' + fmtYears(r.housingYears) + ' · dependents ' + r.dependents + ' · account ' + fmtYears(r.accountYears) + (r.spouseYears > 0 ? ' · spouse account ' + fmtYears(r.spouseYears) : '') + ' → ' + r.total + ' / 84 pts (housing ' + r.housing + ' + dependents ' + r.family + ' + account ' + r.account + ') | https://ohs575-lab.github.io/tools/subscription-score-calculator.html'
    );
    if (actionsEl) actionsEl.hidden = false;
  }

  [housingInput, familyInput, accountInput, spouseInput].forEach(function (el) {
    if (!el) return;
    el.addEventListener('input', render);
    el.addEventListener('change', render);
  });
  doc.addEventListener('langchange', render);

  if (housingInput && !housingInput.value) housingInput.value = '4';
  if (familyInput && !familyInput.value) familyInput.value = '1';
  if (accountInput && !accountInput.value) accountInput.value = '5';
  if (spouseInput && !spouseInput.value) spouseInput.value = '0';
  T.rememberInputs('subscription-score', doc.querySelector('.tool-card'), resetBtn, function () { render(); });
  T.setupCopyButton(copyBtn, copyMsg, function () { return lastSummary; });
  render();

  window.SubscriptionScoreCalc = {
    housingScore: housingScore, familyScore: familyScore,
    accountScore: accountScore, spouseScore: spouseScore,
    compute: compute
  };
})();
