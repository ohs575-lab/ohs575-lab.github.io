/* Free Web Tools — AI Crawler & RSL 1.0 Toolkit.
   100% client-side: generates robots.txt + license.xml (RSL 1.0) + llms.txt + <link> snippet
   and validates pasted robots.txt / license.xml with conflict detection. No network requests. */
(function () {
  'use strict';

  function lang() {
    return document.documentElement.getAttribute('data-lang') === 'en' ? 'en' : 'ko';
  }

  var STR = {
    ko: {
      copy: '복사됨!', copyFail: '복사 실패', copiedBtn: '복사됨!',
      customPreset: '직접 설정',
      urlInvalid: 'URL을 해석할 수 없어 https://example.com 으로 생성했습니다.',
      validationEmpty: 'robots.txt 또는 license.xml을 붙여넣거나 ‘샘플 불러오기’를 눌러 주세요.',
      summaryOk: '충돌 0건 · 오류 0건 · 경고 0건 — PASS',
      summaryOkWarn: '충돌 0건 · 오류 0건 · 경고 {w}건 — 통과(주의)',
      summaryFail: '충돌 {c}건 · 오류 {e}건 · 경고 {w}건 — 확인 필요',
      levelPass: '통과', levelWarn: '경고', levelFail: '오류', levelInfo: '참고',
      conflictChip: '충돌',
      xmlBad: 'license.xml XML 형식 오류',
      xmlBadDetail: 'XML을 해석할 수 없습니다: {msg}',
      xmlEmpty: 'license.xml 내용이 비어 있습니다.',
      rootBad: '루트 요소가 <rsl>이 아닙니다 ({name}).',
      nsBad: 'RSL 네임스페이스가 https://rslstandard.org/rsl 이 아닙니다 ({ns}).',
      rslOk: 'RSL 1.0 문서 구조 확인 — <rsl xmlns="https://rslstandard.org/rsl">',
      noContent: '<content> 요소가 없습니다.',
      contentNoUrl: '<content>에 url 속성이 없습니다.',
      contentUrlEmpty: '<content url=""> — url이 비어 있으면 페이지에 직접 삽입한 템플릿에만 유효합니다.',
      contentUrlOk: '<content url="{url}"> 확인',
      noLicense: '<content url="{url}"> 안에 <license>가 없습니다.',
      licensesOk: '<license> {n}개 확인 (content {u})',
      permitsUnknown: '알 수 없는 usage 값: {tok}',
      permitsUser: '알 수 없는 user 값: {tok}',
      permitsGeo: 'geo 값이 ISO 3166-1 alpha-2 형식이 아닙니다: {tok}',
      typeBad: '<{el}>의 type 속성이 없거나 잘못되었습니다: {type}',
      dupType: '<license> 안에 <{el} type="{type}">이(가) 중복되었습니다.',
      overlap: '같은 사용 권한이 permits와 prohibits에 모두 있습니다: {tok} (금지가 우선 적용됩니다)',
      paymentBad: '알 수 없는 payment type: {type}',
      paymentAmountNoType: '<amount>가 있는데 payment type 속성이 없습니다.',
      paymentOmitted: 'payment가 없어 무료(free)로 해석됩니다.',
      paymentOk: 'payment type="{type}" 확인',
      licenseTerms: '허용: {p} · 금지: {b}',
      none: '없음',
      robotsNoGroup: 'robots.txt에 User-agent 그룹이 없습니다.',
      robotsParsed: 'robots.txt 그룹 {g}개 · 규칙 {r}개 확인',
      licenseMissing: 'License: 지시어가 없습니다. robots.txt에 license.xml 절대 URL을 추가하세요.',
      licenseUrlBad: 'License: 값이 절대 URL이 아닙니다: {url}',
      licenseUrlOk: 'License: 절대 URL 확인 — {url}',
      sitemapMissing: 'Sitemap: 지시어가 없습니다.',
      sitemapUrlBad: 'Sitemap: 값이 절대 URL이 아닙니다: {url}',
      sitemapUrlOk: 'Sitemap: 절대 URL 확인 — {url}',
      botsTitle: '감지된 AI 크롤러 허용/차단 상태',
      botColBot: '봇 / 토큰', botColRole: '역할', botColStatus: '상태', botColRule: '적용 규칙',
      statusAllowed: '허용', statusBlocked: '차단', statusDefault: '규칙 없음 → 허용',
      viaGroup: '전용 그룹', viaWildcard: '* 그룹', viaNone: '기본값',
      catSearch: '검색·추천', catTrain: 'AI 학습',
      conflictTrain: '충돌: license.xml은 ai-train을 금지하지만 robots.txt는 {bot}을(를) 허용합니다',
      conflictTrainDetail: '{bot} 상태: 허용 ({via}: {rule}). AI 학습 옵트아웃과 모순됩니다. {bot}을(를) Disallow: / 그룹으로 옮기세요.',
      conflictAllowRev: '충돌: license.xml은 ai-train을 허용하지만 robots.txt는 {bot}을(를) 차단합니다',
      conflictAllowRevDetail: '{bot} 상태: 차단 ({via}: {rule}). license.xml의 ai-train 허용과 모순됩니다. robots.txt에서 {bot} 차단을 풀거나 license.xml의 금지를 맞추세요.',
      warnTrainMismatch: '불일치: license.xml은 ai-train을 금지하지만 robots.txt는 {bot}을(를) 허용합니다',
      warnTrainMismatchDetail: '{bot} 상태: 허용 ({via}: {rule}). 학습 크롤러도 Disallow: / 로 맞추는 것이 일관됩니다.',
      warnAllowRev: '불일치: license.xml은 ai-train을 허용하지만 robots.txt는 {bot}을(를) 차단합니다',
      warnAllowRevDetail: '{bot} 상태: 차단 ({via}: {rule}). 학습 데이터 수집을 원한다면 차단을 풀 수 있습니다.',
      passConsistent: 'robots.txt ↔ license.xml 충돌 없음 — PASS',
      passConsistentDetail: 'ai-train 정책과 Google-Extended / Applebot-Extended 신호가 일치합니다.',
      passPartial: '입력이 한쪽만 있어 교차 충돌 검사는 건너뛰었습니다.',
      passPartialDetail: 'robots.txt와 license.xml을 함께 붙여넣으면 충돌을 검사합니다.',
      searchNotAllowed: 'license.xml의 permits 목록에 search가 없습니다',
      searchNotAllowedDetail: '검색 유입을 원한다면 <permits type="usage">에 search를 포함하거나 permits를 비우세요(기본값은 모든 사용 허용).',
      searchProhibited: 'license.xml이 search 사용을 금지합니다',
      searchProhibitedDetail: '검색 색인·스니펫 허용을 원한다면 <prohibits>에서 search/all을 빼세요.',
      robotSearchBlocked: 'robots.txt가 {bot}을(를) 차단합니다',
      robotSearchBlockedDetail: '검색 유입을 원한다면 {bot}을(를) Allow: / 그룹에 두세요.',
      robotAiSearchBlocked: '참고: robots.txt가 AI 검색 크롤러 {bot}을(를) 차단합니다',
      robotAiSearchBlockedDetail: 'ChatGPT·Claude·Perplexity의 답변·인용 노출이 줄어들 수 있습니다. 원하지 않을 때만 차단하세요.',
      licenseNotFound: 'license.xml을 찾을 수 없습니다.'
    },
    en: {
      copy: 'Copied!', copyFail: 'Copy failed', copiedBtn: 'Copied!',
      customPreset: 'Custom',
      urlInvalid: 'Could not parse the URL — generated with https://example.com.',
      validationEmpty: 'Paste robots.txt and/or license.xml, or press “Load sample”.',
      summaryOk: '0 conflicts · 0 errors · 0 warnings — PASS',
      summaryOkWarn: '0 conflicts · 0 errors · {w} warning(s) — PASS with notes',
      summaryFail: '{c} conflict(s) · {e} error(s) · {w} warning(s) — needs attention',
      levelPass: 'PASS', levelWarn: 'WARN', levelFail: 'ERROR', levelInfo: 'INFO',
      conflictChip: 'CONFLICT',
      xmlBad: 'license.xml is not well-formed XML',
      xmlBadDetail: 'Could not parse the XML: {msg}',
      xmlEmpty: 'license.xml is empty.',
      rootBad: 'The root element is not <rsl> ({name}).',
      nsBad: 'RSL namespace is not https://rslstandard.org/rsl ({ns}).',
      rslOk: 'RSL 1.0 document structure OK — <rsl xmlns="https://rslstandard.org/rsl">',
      noContent: 'No <content> element found.',
      contentNoUrl: 'A <content> element has no url attribute.',
      contentUrlEmpty: '<content url=""> — an empty url is only valid for an embedded per-page template.',
      contentUrlOk: '<content url="{url}"> OK',
      noLicense: '<content url="{url}"> has no <license> child.',
      licensesOk: '{n} <license> element(s) found (content {u})',
      permitsUnknown: 'Unknown usage token: {tok}',
      permitsUser: 'Unknown user token: {tok}',
      permitsGeo: 'geo value is not an ISO 3166-1 alpha-2 code: {tok}',
      typeBad: '<{el}> has a missing or invalid type attribute: {type}',
      dupType: 'Duplicate <{el} type="{type}"> in one <license>.',
      overlap: 'Same permission appears in both permits and prohibits: {tok} (prohibition wins)',
      paymentBad: 'Unknown payment type: {type}',
      paymentAmountNoType: '<amount> is present but the payment type attribute is missing.',
      paymentOmitted: 'No payment element — interpreted as free.',
      paymentOk: 'payment type="{type}" OK',
      licenseTerms: 'Permitted: {p} · Prohibited: {b}',
      none: 'none',
      robotsNoGroup: 'robots.txt has no User-agent groups.',
      robotsParsed: 'robots.txt: {g} group(s), {r} rule(s)',
      licenseMissing: 'No License: directive. Add an absolute license.xml URL to robots.txt.',
      licenseUrlBad: 'License: value is not an absolute URL: {url}',
      licenseUrlOk: 'License: absolute URL OK — {url}',
      sitemapMissing: 'No Sitemap: directive.',
      sitemapUrlBad: 'Sitemap: value is not an absolute URL: {url}',
      sitemapUrlOk: 'Sitemap: absolute URL OK — {url}',
      botsTitle: 'Detected AI crawler Allow / Disallow summary',
      botColBot: 'Bot / token', botColRole: 'Role', botColStatus: 'Status', botColRule: 'Matched rule',
      statusAllowed: 'Allowed', statusBlocked: 'Blocked', statusDefault: 'No rule → allowed',
      viaGroup: 'dedicated group', viaWildcard: '* group', viaNone: 'default',
      catSearch: 'Search & referral', catTrain: 'AI training',
      conflictTrain: 'Conflict: license.xml prohibits ai-train but robots.txt allows {bot}',
      conflictTrainDetail: '{bot} status: allowed ({via}: {rule}). This contradicts the AI-training opt-out. Move {bot} to a Disallow: / group.',
      conflictAllowRev: 'Conflict: license.xml permits ai-train but robots.txt blocks {bot}',
      conflictAllowRevDetail: '{bot} status: blocked ({via}: {rule}). This contradicts the ai-train permission in license.xml. Remove the {bot} block or change the license.',
      warnTrainMismatch: 'Mismatch: license.xml prohibits ai-train but robots.txt allows {bot}',
      warnTrainMismatchDetail: '{bot} status: allowed ({via}: {rule}). Consider adding a Disallow: / group for training crawlers too.',
      warnAllowRev: 'Mismatch: license.xml permits ai-train but robots.txt blocks {bot}',
      warnAllowRevDetail: '{bot} status: blocked ({via}: {rule}). Remove the block if you want training crawlers to collect your content.',
      passConsistent: 'No robots.txt ↔ license.xml conflicts — PASS',
      passConsistentDetail: 'ai-train policy matches the Google-Extended / Applebot-Extended signals.',
      passPartial: 'Only one file was provided, so cross-file conflict checks were skipped.',
      passPartialDetail: 'Paste both robots.txt and license.xml together to check consistency.',
      searchNotAllowed: 'license.xml permits list does not include search',
      searchNotAllowedDetail: 'If you want search traffic, add search to <permits type="usage"> or remove the permits element (default allows all uses).',
      searchProhibited: 'license.xml prohibits search use',
      searchProhibitedDetail: 'Remove search/all from <prohibits> if search indexing and snippets should stay allowed.',
      robotSearchBlocked: 'robots.txt is blocking {bot}',
      robotSearchBlockedDetail: 'Move {bot} to an Allow: / group if you want organic search traffic.',
      robotAiSearchBlocked: 'Note: robots.txt blocks the AI search crawler {bot}',
      robotAiSearchBlockedDetail: 'Citations in ChatGPT, Claude or Perplexity answers may drop. Block only if that is what you want.',
      licenseNotFound: 'license.xml not found.'
    }
  };

  function tr(key, vars) {
    var l = lang();
    var s = (STR[l] && STR[l][key] != null) ? STR[l][key] : (STR.ko[key] != null ? STR.ko[key] : key);
    if (vars) {
      for (var k in vars) {
        if (Object.prototype.hasOwnProperty.call(vars, k)) {
          s = s.replace(new RegExp('\\{' + k + '\\}', 'g'), String(vars[k]));
        }
      }
    }
    return s;
  }

  /* ---------------- Bot catalogue ---------------- */
  var SEARCH_BOTS = [
    { id: 'Googlebot', ko: 'Google 검색 색인', en: 'Google Search index' },
    { id: 'Bingbot', ko: 'Bing·Copilot 검색 색인', en: 'Bing / Copilot search index' },
    { id: 'Applebot', ko: 'Apple 검색 (Siri·Spotlight)', en: 'Apple search (Siri & Spotlight)' },
    { id: 'OAI-SearchBot', ko: 'ChatGPT 검색 색인', en: 'ChatGPT search index' },
    { id: 'ChatGPT-User', ko: 'ChatGPT 사용자 요청 방문', en: 'ChatGPT user-initiated visits' },
    { id: 'Claude-SearchBot', ko: 'Claude 검색 색인', en: 'Claude search index' },
    { id: 'PerplexityBot', ko: 'Perplexity 검색·답변', en: 'Perplexity search & answers' }
  ];
  var TRAINING_BOTS = [
    { id: 'Google-Extended', ko: 'Google AI 학습 제어 토큰 (검색과 무관)', en: 'Google AI training control token (not Search)' },
    { id: 'Applebot-Extended', ko: 'Apple AI 학습 제어 토큰 (검색과 무관)', en: 'Apple AI training control token (not search)' },
    { id: 'GPTBot', ko: 'OpenAI 모델 학습', en: 'OpenAI model training' },
    { id: 'ClaudeBot', ko: 'Anthropic 모델 학습', en: 'Anthropic model training' },
    { id: 'CCBot', ko: 'Common Crawl 데이터 수집', en: 'Common Crawl dataset' },
    { id: 'Bytespider', ko: 'ByteDance(TikTok) 모델 학습', en: 'ByteDance (TikTok) training' }
  ];
  var USAGE_ORDER = ['search', 'ai-index', 'ai-input', 'ai-train'];

  var PRESETS = {
    balanced: {
      search: { Googlebot: 1, Bingbot: 1, Applebot: 1, 'OAI-SearchBot': 1, 'ChatGPT-User': 1, 'Claude-SearchBot': 1, PerplexityBot: 1 },
      training: { 'Google-Extended': 0, 'Applebot-Extended': 0, GPTBot: 0, ClaudeBot: 0, CCBot: 0, Bytespider: 0 },
      usage: { search: 1, 'ai-index': 1, 'ai-input': 1, 'ai-train': 0 },
      payment: 'attribution'
    },
    allowAll: {
      search: { Googlebot: 1, Bingbot: 1, Applebot: 1, 'OAI-SearchBot': 1, 'ChatGPT-User': 1, 'Claude-SearchBot': 1, PerplexityBot: 1 },
      training: { 'Google-Extended': 1, 'Applebot-Extended': 1, GPTBot: 1, ClaudeBot: 1, CCBot: 1, Bytespider: 1 },
      usage: { search: 1, 'ai-index': 1, 'ai-input': 1, 'ai-train': 1 },
      payment: 'attribution'
    },
    blockAi: {
      search: { Googlebot: 1, Bingbot: 1, Applebot: 1, 'OAI-SearchBot': 0, 'ChatGPT-User': 0, 'Claude-SearchBot': 0, PerplexityBot: 0 },
      training: { 'Google-Extended': 0, 'Applebot-Extended': 0, GPTBot: 0, ClaudeBot: 0, CCBot: 0, Bytespider: 0 },
      usage: { search: 1, 'ai-index': 0, 'ai-input': 0, 'ai-train': 0 },
      payment: 'attribution'
    }
  };

  var SAMPLE_ROBOTS = '# Free Web Tools — RSL 1.0 license: search, AI indexing and AI input allowed with attribution; AI training prohibited.\n' +
    'License: https://ohs575-lab.github.io/license.xml\n\n' +
    '# Search engines & AI search/referral crawlers are welcome (public pages only).\n' +
    'User-agent: *\nAllow: /\n\n' +
    'User-agent: Googlebot\nUser-agent: Bingbot\nUser-agent: Applebot\nUser-agent: OAI-SearchBot\nUser-agent: ChatGPT-User\nUser-agent: Claude-SearchBot\nUser-agent: PerplexityBot\nAllow: /\n\n' +
    '# AI training crawlers — opted out to match license.xml (prohibits ai-train).\n' +
    '# Google-Extended and Applebot-Extended are AI-training signals; they do not affect Google Search or Apple search indexing.\n' +
    'User-agent: Google-Extended\nUser-agent: Applebot-Extended\nUser-agent: GPTBot\nUser-agent: ClaudeBot\nUser-agent: CCBot\nUser-agent: Bytespider\nDisallow: /\n\n' +
    'Sitemap: https://ohs575-lab.github.io/sitemap.xml\n';

  var SAMPLE_LICENSE = '<?xml version="1.0" encoding="UTF-8"?>\n' +
    '<!-- Free Web Tools — RSL 1.0 (Really Simple Licensing) terms -->\n' +
    '<rsl xmlns="https://rslstandard.org/rsl">\n' +
    '  <content url="/">\n' +
    '    <license>\n' +
    '      <permits type="usage">search ai-index ai-input</permits>\n' +
    '      <prohibits type="usage">ai-train</prohibits>\n' +
    '      <payment type="attribution"/>\n' +
    '    </license>\n' +
    '  </content>\n' +
    '</rsl>\n';

  /* ---------------- Helpers ---------------- */
  function $(id) { return document.getElementById(id); }

  function normalizeSiteUrl(raw) {
    var v = String(raw || '').trim();
    if (!v || /\s/.test(v)) return '';
    if (!/^https?:\/\//i.test(v)) v = 'https://' + v;
    try {
      var u = new URL(v);
      var host = u.hostname;
      if (!host || !/^[a-z0-9.-]+$/i.test(host)) return '';
      if (host !== 'localhost' && host.indexOf('.') === -1) return '';
      var p = u.pathname.replace(/\/+$/, '');
      return u.protocol + '//' + u.host + p;
    } catch (e) { return ''; }
  }

  function parsePaths(raw) {
    var out = [];
    String(raw || '').split(/[\s,;]+/).forEach(function (s) {
      s = s.trim();
      if (!s) return;
      if (s.charAt(0) !== '/') s = '/' + s;
      if (out.indexOf(s) === -1) out.push(s);
    });
    return out;
  }

  function xmlCommentSafe(s) {
    return String(s || '').replace(/--+/g, '-').replace(/[\r\n]+/g, ' ').trim();
  }

  function oneLine(s) {
    return String(s || '').replace(/\s+/g, ' ').trim();
  }

  function usageParts(usage) {
    var permitted = USAGE_ORDER.filter(function (k) { return !!usage[k]; });
    var prohibited = USAGE_ORDER.filter(function (k) { return !usage[k]; });
    var permits = '';
    var prohibits = '';
    if (permitted.length === USAGE_ORDER.length) {
      permits = 'all';
    } else if (permitted.length === 0) {
      prohibits = 'all';
    } else {
      permits = permitted.join(' ');
      var aiTokens = ['ai-index', 'ai-input', 'ai-train'];
      var allAiBlocked = aiTokens.every(function (k) { return !usage[k]; });
      if (allAiBlocked && usage.search) prohibits = 'ai-all';
      else if (prohibited.length) prohibits = prohibited.join(' ');
    }
    return { permits: permits, prohibits: prohibits, permitted: permitted, prohibited: prohibited };
  }

  /* ---------------- Generators ---------------- */
  function generateRobots(state) {
    var lines = [];
    lines.push('# robots.txt for ' + oneLine(state.siteName));
    lines.push('# Generated with Free Web Tools — AI Crawler & RSL 1.0 Generator');
    lines.push('# RSL 1.0 license: ' + state.siteUrl + '/license.xml');
    lines.push('License: ' + state.siteUrl + '/license.xml');
    lines.push('');
    lines.push('# All crawlers: allow public pages, block private paths');
    lines.push('User-agent: *');
    lines.push('Allow: /');
    state.paths.forEach(function (p) { lines.push('Disallow: ' + p); });

    var allowedSearch = SEARCH_BOTS.filter(function (b) { return state.search[b.id]; }).map(function (b) { return b.id; });
    var blockedSearch = SEARCH_BOTS.filter(function (b) { return !state.search[b.id]; }).map(function (b) { return b.id; });
    if (allowedSearch.length) {
      lines.push('');
      lines.push('# Search & referral crawlers — allowed');
      allowedSearch.forEach(function (id) { lines.push('User-agent: ' + id); });
      lines.push('Allow: /');
      state.paths.forEach(function (p) { lines.push('Disallow: ' + p); });
    }
    if (blockedSearch.length) {
      lines.push('');
      lines.push('# Search & referral crawlers — disallowed');
      blockedSearch.forEach(function (id) { lines.push('User-agent: ' + id); });
      lines.push('Disallow: /');
    }

    var allowedTrain = TRAINING_BOTS.filter(function (b) { return state.training[b.id]; }).map(function (b) { return b.id; });
    var blockedTrain = TRAINING_BOTS.filter(function (b) { return !state.training[b.id]; }).map(function (b) { return b.id; });
    if (allowedTrain.length) {
      lines.push('');
      lines.push('# AI training crawlers — allowed');
      allowedTrain.forEach(function (id) { lines.push('User-agent: ' + id); });
      lines.push('Allow: /');
      state.paths.forEach(function (p) { lines.push('Disallow: ' + p); });
    }
    if (blockedTrain.length) {
      lines.push('');
      lines.push('# AI training crawlers — disallowed (opt out of AI training)');
      if (blockedTrain.indexOf('Google-Extended') !== -1 || blockedTrain.indexOf('Applebot-Extended') !== -1) {
        lines.push('# Google-Extended and Applebot-Extended are AI-training signals; they do not affect Google Search or Apple search indexing.');
      }
      blockedTrain.forEach(function (id) { lines.push('User-agent: ' + id); });
      lines.push('Disallow: /');
    }

    lines.push('');
    lines.push('Sitemap: ' + state.siteUrl + '/sitemap.xml');
    return lines.join('\n') + '\n';
  }

  function generateLicense(state) {
    var up = usageParts(state.usage);
    var lines = [];
    lines.push('<?xml version="1.0" encoding="UTF-8"?>');
    lines.push('<!-- ' + xmlCommentSafe(state.siteName) + ' — RSL 1.0 (Really Simple Licensing) terms -->');
    lines.push('<!-- Generated with Free Web Tools — AI Crawler & RSL 1.0 Generator -->');
    lines.push('<rsl xmlns="https://rslstandard.org/rsl">');
    lines.push('  <content url="/">');
    lines.push('    <license>');
    if (up.permits) lines.push('      <permits type="usage">' + up.permits + '</permits>');
    if (up.prohibits) lines.push('      <prohibits type="usage">' + up.prohibits + '</prohibits>');
    lines.push('      <payment type="' + (state.payment === 'none' ? 'free' : 'attribution') + '"/>');
    lines.push('    </license>');
    lines.push('  </content>');
    lines.push('</rsl>');
    return lines.join('\n') + '\n';
  }

  function generateLlms(state) {
    var up = usageParts(state.usage);
    var desc = oneLine(state.siteDesc) || oneLine(state.siteName);
    var lines = [];
    lines.push('# ' + oneLine(state.siteName));
    lines.push('');
    lines.push('> ' + desc);
    lines.push('');
    lines.push('## Site');
    lines.push('- URL: ' + state.siteUrl + '/');
    lines.push('- RSL 1.0 license: ' + state.siteUrl + '/license.xml');
    lines.push('');
    lines.push('## Usage terms');
    if (up.permitted.length) lines.push('- Permitted: ' + up.permitted.join(', '));
    if (up.prohibited.length) lines.push('- Prohibited: ' + up.prohibited.join(', '));
    lines.push('- Payment: ' + (state.payment === 'none' ? 'free' : 'attribution (visible credit and a working link to the original source)'));
    if (!state.usage['ai-train']) {
      lines.push("- AI training on this site's content is not permitted. See license.xml for details.");
    } else if (up.permitted.length === 4) {
      lines.push('- All uses, including AI training, are permitted.');
    }
    lines.push('');
    lines.push('## Pages');
    lines.push('- [' + oneLine(state.siteName) + '](' + state.siteUrl + '/): ' + desc);
    lines.push('- [' + oneLine(state.siteName) + ' — sitemap](' + state.siteUrl + '/sitemap.xml): XML sitemap of all pages');
    return lines.join('\n') + '\n';
  }

  function generateLinkSnippet(state) {
    return '<link rel="license" type="application/rsl+xml" href="' + state.siteUrl + '/license.xml">\n';
  }

  /* ---------------- Generator DOM ---------------- */
  var lastOutputs = { robots: '', license: '', llms: '', link: '' };

  function readState() {
    var rawUrl = $('siteUrl') ? $('siteUrl').value : '';
    var url = normalizeSiteUrl(rawUrl);
    var hint = $('urlHint');
    if (hint) hint.hidden = !!url || !String(rawUrl || '').trim();
    var state = {
      siteUrl: url || 'https://example.com',
      siteName: oneLine($('siteName') ? $('siteName').value : '') || 'Example Site',
      siteDesc: oneLine($('siteDesc') ? $('siteDesc').value : ''),
      paths: parsePaths($('disallowPaths') ? $('disallowPaths').value : ''),
      search: {},
      training: {},
      usage: {},
      payment: $('paymentSelect') ? $('paymentSelect').value : 'attribution'
    };
    SEARCH_BOTS.forEach(function (b) {
      var el = $('bot-' + b.id);
      state.search[b.id] = el ? !!el.checked : true;
    });
    TRAINING_BOTS.forEach(function (b) {
      var el = $('bot-' + b.id);
      state.training[b.id] = el ? !!el.checked : false;
    });
    USAGE_ORDER.forEach(function (k) {
      var el = $('usage-' + k);
      state.usage[k] = el ? !!el.checked : true;
    });
    return state;
  }

  function renderOutputs() {
    var state = readState();
    lastOutputs.robots = generateRobots(state);
    lastOutputs.license = generateLicense(state);
    lastOutputs.llms = generateLlms(state);
    lastOutputs.link = generateLinkSnippet(state);
    if ($('outRobots')) $('outRobots').textContent = lastOutputs.robots;
    if ($('outLicense')) $('outLicense').textContent = lastOutputs.license;
    if ($('outLlms')) $('outLlms').textContent = lastOutputs.llms;
    if ($('outLink')) $('outLink').textContent = lastOutputs.link;
  }

  function clearPresetSelection() {
    var btns = document.querySelectorAll('#presetGroup [data-preset]');
    for (var i = 0; i < btns.length; i++) btns[i].setAttribute('aria-pressed', 'false');
  }

  function applyPreset(name) {
    var p = PRESETS[name];
    if (!p) return;
    SEARCH_BOTS.forEach(function (b) {
      var el = $('bot-' + b.id);
      if (el) el.checked = !!p.search[b.id];
    });
    TRAINING_BOTS.forEach(function (b) {
      var el = $('bot-' + b.id);
      if (el) el.checked = !!p.training[b.id];
    });
    USAGE_ORDER.forEach(function (k) {
      var el = $('usage-' + k);
      if (el) el.checked = !!p.usage[k];
    });
    if ($('paymentSelect')) $('paymentSelect').value = p.payment;
    var btns = document.querySelectorAll('#presetGroup [data-preset]');
    for (var i = 0; i < btns.length; i++) {
      btns[i].setAttribute('aria-pressed', String(btns[i].getAttribute('data-preset') === name));
    }
    renderOutputs();
  }

  function fallbackCopy(text) {
    try {
      var ta = document.createElement('textarea');
      ta.value = text;
      ta.setAttribute('readonly', '');
      ta.style.position = 'fixed';
      ta.style.left = '-9999px';
      document.body.appendChild(ta);
      ta.select();
      var ok = document.execCommand('copy');
      document.body.removeChild(ta);
      return ok;
    } catch (e) { return false; }
  }

  function copyText(text) {
    return new Promise(function (resolve) {
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(text).then(function () { resolve(true); }, function () { resolve(fallbackCopy(text)); });
      } else {
        resolve(fallbackCopy(text));
      }
    });
  }

  function setCopyMsg(id, key, ok) {
    var msg = $('msg-' + id);
    if (!msg) return;
    msg.textContent = tr(key);
    msg.classList.remove('is-ok', 'is-err');
    msg.classList.add(ok ? 'is-ok' : 'is-err');
    clearTimeout(msg._t);
    msg._t = setTimeout(function () { msg.textContent = ''; msg.classList.remove('is-ok', 'is-err'); }, 2200);
  }

  function downloadText(filename, text, mime) {
    var blob = new Blob([text], { type: mime || 'text/plain;charset=utf-8' });
    var url = URL.createObjectURL(blob);
    var a = document.createElement('a');
    a.href = url;
    a.download = filename;
    a.style.display = 'none';
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    setTimeout(function () { URL.revokeObjectURL(url); }, 1500);
  }

  var OUTPUT_FILES = {
    robots: { name: 'robots.txt', mime: 'text/plain;charset=utf-8' },
    license: { name: 'license.xml', mime: 'application/rsl+xml;charset=utf-8' },
    llms: { name: 'llms.txt', mime: 'text/plain;charset=utf-8' },
    link: { name: 'rsl-license-link.txt', mime: 'text/plain;charset=utf-8' }
  };

  /* ---------------- Tabs ---------------- */
  function setupTabs() {
    var tabs = Array.prototype.slice.call(document.querySelectorAll('[data-tool-tab]'));
    if (!tabs.length) return;
    function activate(name, opts) {
      opts = opts || {};
      tabs.forEach(function (btn) {
        var on = btn.getAttribute('data-tool-tab') === name;
        btn.setAttribute('aria-selected', on ? 'true' : 'false');
        btn.setAttribute('tabindex', on ? '0' : '-1');
        var panel = $('panel-' + btn.getAttribute('data-tool-tab'));
        if (panel) panel.hidden = !on;
      });
      if (opts.hash) {
        try { history.replaceState(null, '', name === 'validator' ? '#validator' : location.pathname + location.search); } catch (e) { /* ignore */ }
      }
    }
    tabs.forEach(function (btn, idx) {
      btn.addEventListener('click', function () { activate(btn.getAttribute('data-tool-tab'), { hash: true }); });
      btn.addEventListener('keydown', function (e) {
        if (e.key !== 'ArrowRight' && e.key !== 'ArrowLeft') return;
        e.preventDefault();
        var next = tabs[(idx + (e.key === 'ArrowRight' ? 1 : tabs.length - 1)) % tabs.length];
        next.focus();
        activate(next.getAttribute('data-tool-tab'), { hash: true });
      });
    });
    if (location.hash === '#validator' || location.hash === '#panel-validator') activate('validator');
  }

  /* ---------------- Validator: parsing ---------------- */
  var USAGE_VOCAB = { 'all': 1, 'ai-all': 1, 'ai-train': 1, 'ai-input': 1, 'ai-index': 1, 'search': 1 };
  var USER_VOCAB = { 'commercial': 1, 'non-commercial': 1, 'education': 1, 'government': 1, 'personal': 1 };
  var PAYMENT_VOCAB = { purchase: 1, subscription: 1, training: 1, crawl: 1, use: 1, contribution: 1, attribution: 1, free: 1 };

  function parseRobots(text) {
    var lines = String(text || '').replace(/^\uFEFF/, '').split(/\r?\n/);
    var groups = [];
    var licenses = [];
    var sitemaps = [];
    var cur = null;
    var lastWasAgent = false;
    for (var i = 0; i < lines.length; i++) {
      var line = lines[i];
      var hashIdx = line.indexOf('#');
      if (hashIdx !== -1) line = line.slice(0, hashIdx);
      line = line.trim();
      if (!line) continue;
      var m = line.match(/^([A-Za-z-]+)\s*:\s*(.*)$/);
      if (!m) continue;
      var key = m[1].toLowerCase();
      var val = m[2].trim();
      if (key === 'user-agent') {
        if (!lastWasAgent || !cur) {
          cur = { agents: [], rules: [] };
          groups.push(cur);
        }
        if (val) cur.agents.push(val.toLowerCase());
        lastWasAgent = true;
      } else if (key === 'allow' || key === 'disallow') {
        lastWasAgent = false;
        if (cur && val) cur.rules.push({ type: key, path: val });
      } else if (key === 'license') {
        lastWasAgent = false;
        if (val) licenses.push(val);
      } else if (key === 'sitemap') {
        lastWasAgent = false;
        if (val) sitemaps.push(val);
      } else {
        lastWasAgent = false;
      }
    }
    return { groups: groups, licenses: licenses, sitemaps: sitemaps };
  }

  function ruleMatches(path, rulePath) {
    if (!rulePath) return false;
    var p = rulePath;
    var hasEnd = p.charAt(p.length - 1) === '$';
    if (hasEnd) p = p.slice(0, -1);
    var re = '^';
    for (var i = 0; i < p.length; i++) {
      var c = p.charAt(i);
      if (c === '*') re += '.*';
      else re += c.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    }
    if (hasEnd) re += '$';
    try { return new RegExp(re).test(path); } catch (e) { return path.indexOf(rulePath) === 0; }
  }

  function botStatus(robots, token) {
    var t = token.toLowerCase();
    var matched = robots.groups.filter(function (g) { return g.agents.indexOf(t) !== -1; });
    var via = 'group';
    if (!matched.length) {
      matched = robots.groups.filter(function (g) { return g.agents.indexOf('*') !== -1; });
      via = 'wildcard';
    }
    if (!matched.length) return { status: 'default', via: 'none', rule: '' };
    var best = null;
    matched.forEach(function (g) {
      g.rules.forEach(function (r) {
        if (!ruleMatches('/', r.path)) return;
        if (!best || r.path.length > best.path.length || (r.path.length === best.path.length && r.type === 'allow')) {
          best = r;
        }
      });
    });
    if (!best) return { status: 'allowed', via: via, rule: '' };
    return { status: best.type === 'allow' ? 'allowed' : 'blocked', via: via, rule: best.type + ': ' + best.path };
  }

  function parseLicenseXml(text) {
    var res = {
      parsed: false, errors: [], warnings: [], rawError: '',
      rootName: '', ns: '', contentCount: 0, contentUrls: [],
      licenses: []
    };
    var src = String(text || '').replace(/^\uFEFF/, '').trim();
    if (!src) return res;
    var doc;
    try {
      doc = new DOMParser().parseFromString(src, 'application/xml');
    } catch (e) {
      res.rawError = String(e && e.message || e);
      return res;
    }
    var pe = doc.getElementsByTagName('parsererror');
    if (pe && pe.length) {
      res.rawError = oneLine(pe[0].textContent || 'parser error').slice(0, 180);
      return res;
    }
    res.parsed = true;
    var root = doc.documentElement;
    if (!root) { res.rawError = 'no root element'; res.parsed = false; return res; }
    res.rootName = root.localName || root.nodeName;
    res.ns = root.namespaceURI || '';

    function childEls(parent, name) {
      var out = [];
      for (var i = 0; i < parent.childNodes.length; i++) {
        var n = parent.childNodes[i];
        if (n.nodeType === 1 && (n.localName || n.nodeName) === name) out.push(n);
      }
      return out;
    }

    var contents = childEls(root, 'content');
    res.contentCount = contents.length;
    contents.forEach(function (content) {
      var url = content.getAttribute('url');
      res.contentUrls.push(url);
      var licenses = childEls(content, 'license');
      if (!licenses.length) res.errors.push({ key: 'noLicense', vars: { url: url == null ? '(missing)' : url } });
      licenses.forEach(function (lic) {
        var L = {
          permitsUsage: {}, prohibitsUsage: {},
          hasPermitsUsage: false, hasProhibitsUsage: false,
          payment: null
        };
        var seenPermits = {};
        var seenProhibits = {};
        ['permits', 'prohibits'].forEach(function (tagName) {
          var els = childEls(lic, tagName);
          var isPermits = tagName === 'permits';
          els.forEach(function (el) {
            var type = (el.getAttribute('type') || '').trim().toLowerCase();
            if (!type || (type !== 'usage' && type !== 'user' && type !== 'geo')) {
              res.errors.push({ key: 'typeBad', vars: { el: tagName, type: type || '(missing)' } });
              return;
            }
            var seen = isPermits ? seenPermits : seenProhibits;
            if (seen[type]) res.warnings.push({ key: 'dupType', vars: { el: tagName, type: type } });
            seen[type] = true;
            var tokens = (el.textContent || '').trim().split(/\s+/).filter(Boolean);
            if (!tokens.length) {
              res.errors.push({ key: 'typeBad', vars: { el: tagName, type: type } });
              return;
            }
            tokens.forEach(function (tok) {
              var low = tok.toLowerCase();
              if (type === 'usage') {
                if (!USAGE_VOCAB[low]) res.errors.push({ key: 'permitsUnknown', vars: { tok: tok } });
                else {
                  if (isPermits) { L.permitsUsage[low] = true; L.hasPermitsUsage = true; }
                  else { L.prohibitsUsage[low] = true; L.hasProhibitsUsage = true; }
                }
              } else if (type === 'user') {
                if (!USER_VOCAB[low]) res.errors.push({ key: 'permitsUser', vars: { tok: tok } });
              } else if (type === 'geo') {
                if (!/^[A-Za-z]{2}$/.test(tok)) res.errors.push({ key: 'permitsGeo', vars: { tok: tok } });
              }
            });
          });
        });
        var pays = childEls(lic, 'payment');
        if (pays.length) {
          pays.forEach(function (pay) {
            var ptype = (pay.getAttribute('type') || '').trim().toLowerCase();
            var hasAmount = childEls(pay, 'amount').length > 0;
            if (ptype) {
              if (!PAYMENT_VOCAB[ptype]) res.errors.push({ key: 'paymentBad', vars: { type: ptype } });
              else L.payment = ptype;
            } else if (hasAmount) {
              res.errors.push({ key: 'paymentAmountNoType', vars: {} });
            } else {
              L.payment = 'free';
            }
          });
        }
        // Overlap check: only when the same explicit token appears in both lists
        Object.keys(L.prohibitsUsage).forEach(function (tok) {
          if (L.permitsUsage.all && tok !== 'all') return; // permits all + prohibits ai-train is valid RSL
          if (tok === 'ai-all') {
            ['ai-train', 'ai-input', 'ai-index'].forEach(function (t2) {
              if (L.permitsUsage[t2]) res.warnings.push({ key: 'overlap', vars: { tok: t2 } });
            });
          } else if (L.permitsUsage[tok]) {
            res.warnings.push({ key: 'overlap', vars: { tok: tok } });
          }
        });
        res.licenses.push(L);
      });
    });
    return res;
  }

  function isProhibited(L, tok) {
    var p = L.prohibitsUsage || {};
    if (p.all || p[tok]) return true;
    if (tok.indexOf('ai-') === 0 && p['ai-all']) return true;
    return false;
  }

  function isPermitted(L, tok) {
    if (isProhibited(L, tok)) return false;
    var p = L.permitsUsage || {};
    if (!L.hasPermitsUsage) return true; // RSL default: permits all uses
    if (p.all || p[tok]) return true;
    if (tok.indexOf('ai-') === 0 && p['ai-all']) return true;
    return false;
  }

  function fmtUsageList(obj) {
    var ks = Object.keys(obj || {});
    return ks.length ? ks.join(', ') : tr('none');
  }

  /* ---------------- Validator: main ---------------- */
  function validate(robotsText, licenseText, wantSearch) {
    var items = [];
    var conflicts = 0, errors = 0, warns = 0;
    var hasRobots = !!String(robotsText || '').trim();
    var hasLicense = !!String(licenseText || '').trim();
    if (!hasRobots && !hasLicense) {
      return { empty: true, items: items, conflicts: 0, errors: 0, warns: 0, bots: [] };
    }
    var robots = hasRobots ? parseRobots(robotsText) : null;
    var lic = hasLicense ? parseLicenseXml(licenseText) : null;

    function add(level, title, detail, opts) {
      opts = opts || {};
      if (level === 'fail') errors++;
      if (level === 'warn') warns++;
      if (opts.conflict) conflicts++;
      items.push({ level: level, title: title, detail: detail || '', conflict: !!opts.conflict });
    }

    /* ---- license.xml ---- */
    if (hasLicense) {
      if (!lic.parsed) {
        if (lic.rawError) add('fail', tr('xmlBad'), tr('xmlBadDetail', { msg: lic.rawError }));
        else { add('fail', tr('xmlEmpty'), ''); }
      } else {
        if (lic.rootName !== 'rsl') add('fail', tr('rootBad', { name: lic.rootName }), '');
        var nsOk = lic.ns === 'https://rslstandard.org/rsl';
        if (!nsOk) add('fail', tr('nsBad', { ns: lic.ns || '(none)' }), '');
        if (lic.rootName === 'rsl' && nsOk) add('pass', tr('rslOk'), '');
        if (!lic.contentCount) add('fail', tr('noContent'), '');
        var allUrls = [];
        if (lic.contentCount) {
          var urlAttrs = [];
          // re-derive per-content checks via a second light pass over parsed structure results
          // (contentUrls stores getAttribute('url') which is null when missing)
          lic.contentUrls.forEach(function (u) {
            if (u === null) add('fail', tr('contentNoUrl'), '');
            else if (u === '') add('warn', tr('contentUrlEmpty'), '');
            else { add('pass', tr('contentUrlOk', { url: u }), ''); urlAttrs.push(u); }
          });
          if (lic.licenses.length) {
            add('pass', tr('licensesOk', { n: lic.licenses.length, u: urlAttrs.length ? urlAttrs.join(', ') : '/' }), '');
          }
          allUrls = urlAttrs;
        }
        // errors from parsing (vocab / type / payment)
        lic.errors.forEach(function (e) { add('fail', tr(e.key, e.vars), ''); });
        lic.warnings.forEach(function (w) { add('warn', tr(w.key, w.vars), ''); });
        // per-license term summary + payment note
        lic.licenses.forEach(function (L, i) {
          var prefix = lic.licenses.length > 1 ? ('#' + (i + 1) + ' ') : '';
          add('info', prefix + tr('licenseTerms', { p: fmtUsageList(L.permitsUsage), b: fmtUsageList(L.prohibitsUsage) }), '');
          if (!L.payment) add('info', tr('paymentOmitted'), '');
          else add('pass', prefix + tr('paymentOk', { type: L.payment }), '');
        });
        void allUrls;
      }
    }

    /* ---- robots.txt ---- */
    if (hasRobots) {
      var ruleCount = 0;
      robots.groups.forEach(function (g) { ruleCount += g.rules.length; });
      if (!robots.groups.length) add('fail', tr('robotsNoGroup'), '');
      else add('pass', tr('robotsParsed', { g: robots.groups.length, r: ruleCount }), '');
      if (!robots.licenses.length) {
        add('warn', tr('licenseMissing'), '');
      } else {
        robots.licenses.forEach(function (u) {
          if (/^https?:\/\/\S+$/i.test(u)) add('pass', tr('licenseUrlOk', { url: u }), '');
          else add('fail', tr('licenseUrlBad', { url: u }), '');
        });
      }
      if (!robots.sitemaps.length) {
        add('warn', tr('sitemapMissing'), '');
      } else {
        robots.sitemaps.forEach(function (u) {
          if (/^https?:\/\/\S+$/i.test(u)) add('pass', tr('sitemapUrlOk', { url: u }), '');
          else add('fail', tr('sitemapUrlBad', { url: u }), '');
        });
      }
    }

    /* ---- bot statuses ---- */
    var bots = [];
    if (robots) {
      SEARCH_BOTS.concat(TRAINING_BOTS).forEach(function (b) {
        var st = botStatus(robots, b.id);
        bots.push({ id: b.id, role: lang() === 'en' ? b.en : b.ko, cat: SEARCH_BOTS.indexOf(b) !== -1 ? 'search' : 'train', st: st });
      });
    }

    /* ---- cross checks ---- */
    if (hasLicense && lic && lic.parsed && lic.licenses.length) {
      var canSearch = lic.licenses.some(function (L) { return isPermitted(L, 'search'); });
      var allowsTrain = lic.licenses.some(function (L) { return isPermitted(L, 'ai-train'); });
      if (wantSearch) {
        if (!canSearch) {
          var explicitlyProhibited = lic.licenses.some(function (L) { return isProhibited(L, 'search'); });
          if (explicitlyProhibited) add('warn', tr('searchProhibited'), tr('searchProhibitedDetail'));
          else add('warn', tr('searchNotAllowed'), tr('searchNotAllowedDetail'));
        }
      }
      if (hasRobots && robots) {
        // conflict tokens: Google-Extended / Applebot-Extended are strict conflicts
        ['Google-Extended', 'Applebot-Extended'].forEach(function (token) {
          var st = botStatus(robots, token);
          var effectiveAllowed = st.status === 'allowed' || st.status === 'default';
          var viaText = st.via === 'group' ? tr('viaGroup') : (st.via === 'wildcard' ? tr('viaWildcard') : tr('viaNone'));
          var ruleText = st.rule || '—';
          if (!allowsTrain && effectiveAllowed) {
            add('fail', tr('conflictTrain', { bot: token }),
              tr('conflictTrainDetail', { bot: token, via: viaText, rule: ruleText }), { conflict: true });
          } else if (allowsTrain && st.status === 'blocked') {
            add('fail', tr('conflictAllowRev', { bot: token }),
              tr('conflictAllowRevDetail', { bot: token, via: viaText, rule: ruleText }), { conflict: true });
          }
        });
        // training crawler mismatch = warning
        ['GPTBot', 'ClaudeBot', 'CCBot', 'Bytespider'].forEach(function (token) {
          var st = botStatus(robots, token);
          var effectiveAllowed = st.status === 'allowed' || st.status === 'default';
          var viaText = st.via === 'group' ? tr('viaGroup') : (st.via === 'wildcard' ? tr('viaWildcard') : tr('viaNone'));
          var ruleText = st.rule || '—';
          if (!allowsTrain && effectiveAllowed) {
            add('warn', tr('warnTrainMismatch', { bot: token }),
              tr('warnTrainMismatchDetail', { bot: token, via: viaText, rule: ruleText }));
          } else if (allowsTrain && st.status === 'blocked') {
            add('warn', tr('warnAllowRev', { bot: token }),
              tr('warnAllowRevDetail', { bot: token, via: viaText, rule: ruleText }));
          }
        });
        if (!conflicts) {
          add('pass', tr('passConsistent'), tr('passConsistentDetail'));
        }
      } else {
        add('info', tr('passPartial'), tr('passPartialDetail'));
      }
    }

    /* ---- search crawler checks ---- */
    if (hasRobots && robots && wantSearch) {
      ['Googlebot', 'Bingbot', 'Applebot'].forEach(function (token) {
        var st = botStatus(robots, token);
        if (st.status === 'blocked') add('warn', tr('robotSearchBlocked', { bot: token }), tr('robotSearchBlockedDetail', { bot: token }));
      });
      ['OAI-SearchBot', 'Claude-SearchBot', 'PerplexityBot'].forEach(function (token) {
        var st = botStatus(robots, token);
        if (st.status === 'blocked') add('info', tr('robotAiSearchBlocked', { bot: token }), tr('robotAiSearchBlockedDetail', { bot: token }));
      });
    }

    // order: failures first, then warnings, then passes, then info
    var order = { fail: 0, warn: 1, pass: 2, info: 3 };
    items.sort(function (a, b) { return order[a.level] - order[b.level]; });

    return { empty: false, items: items, conflicts: conflicts, errors: errors, warns: warns, bots: bots };
  }

  /* ---------------- Validator DOM ---------------- */
  var hasRunValidator = false;

  function node(tag, cls, text) {
    var el = document.createElement(tag);
    if (cls) el.className = cls;
    if (text != null) el.textContent = text;
    return el;
  }

  function statusLabel(st) {
    if (st.status === 'allowed') return tr('statusAllowed');
    if (st.status === 'blocked') return tr('statusBlocked');
    return tr('statusDefault');
  }

  function renderValidator(result) {
    var wrap = $('validatorResult');
    if (!wrap) return;
    wrap.textContent = '';
    if (!result || result.empty) {
      wrap.hidden = true;
      return;
    }
    wrap.hidden = false;

    var summary = node('div', 'v-summary ' + (result.errors ? 'is-fail' : result.warns ? 'is-warn' : 'is-ok'));
    summary.id = 'validatorSummary';
    summary.setAttribute('role', 'status');
    if (result.errors) summary.textContent = tr('summaryFail', { c: result.conflicts, e: result.errors, w: result.warns });
    else if (result.warns) summary.textContent = tr('summaryOkWarn', { w: result.warns });
    else summary.textContent = tr('summaryOk');
    wrap.appendChild(summary);

    var ul = node('ul', 'v-list');
    result.items.forEach(function (it) {
      var li = node('li', 'v-item is-' + it.level);
      var chipText = it.conflict ? (tr('levelFail') + ' · ' + tr('conflictChip')) : tr('level' + it.level.charAt(0).toUpperCase() + it.level.slice(1));
      var chip = node('span', 'v-chip is-' + it.level, chipText);
      var body = node('div', 'v-body');
      body.appendChild(node('strong', 'v-title', it.title));
      if (it.detail) body.appendChild(node('span', 'v-detail', it.detail));
      li.appendChild(chip);
      li.appendChild(body);
      ul.appendChild(li);
    });
    wrap.appendChild(ul);

    if (result.bots && result.bots.length) {
      var h = node('h3', 'v-bots-title', tr('botsTitle'));
      wrap.appendChild(h);
      var tableWrap = node('div', 'table-wrap');
      var table = node('table', 'data-table v-bots-table');
      var thead = node('thead');
      var trh = node('tr');
      [tr('botColBot'), tr('botColRole'), tr('botColStatus'), tr('botColRule')].forEach(function (hText) {
        trh.appendChild(node('th', '', hText));
      });
      thead.appendChild(trh);
      table.appendChild(thead);
      var tbody = node('tbody');
      result.bots.forEach(function (b) {
        var rowEl = node('tr');
        rowEl.appendChild(node('td', '', b.id));
        rowEl.appendChild(node('td', '', (b.cat === 'search' ? tr('catSearch') : tr('catTrain')) + ' · ' + b.role));
        var tdS = node('td');
        var pill = node('span', 'pill ' + (b.st.status === 'blocked' ? 'pill-err' : (b.st.status === 'allowed' ? 'pill-ok' : 'pill-flat')), statusLabel(b.st));
        tdS.appendChild(pill);
        rowEl.appendChild(tdS);
        var viaText = b.st.via === 'group' ? tr('viaGroup') : (b.st.via === 'wildcard' ? tr('viaWildcard') : tr('viaNone'));
        rowEl.appendChild(node('td', '', b.st.rule ? (b.st.rule + ' · ' + viaText) : '—'));
        tbody.appendChild(rowEl);
      });
      table.appendChild(tbody);
      tableWrap.appendChild(table);
      wrap.appendChild(tableWrap);
    }
  }

  function runValidator() {
    var r = $('robotsInput') ? $('robotsInput').value : '';
    var l = $('licenseInput') ? $('licenseInput').value : '';
    var wantSearch = $('wantSearch') ? $('wantSearch').checked : true;
    var result = validate(r, l, wantSearch);
    hasRunValidator = true;
    renderValidator(result);
    var msg = $('validatorEmpty');
    if (msg) msg.hidden = !result.empty;
    return result;
  }

  /* ---------------- Init ---------------- */
  function init() {
    setupTabs();

    // Generator bindings
    var genInputs = ['siteUrl', 'siteName', 'siteDesc', 'disallowPaths', 'paymentSelect'];
    genInputs.forEach(function (id) {
      var el = $(id);
      if (el) {
        el.addEventListener('input', function () { clearPresetSelection(); renderOutputs(); });
        el.addEventListener('change', function () { clearPresetSelection(); renderOutputs(); });
      }
    });
    SEARCH_BOTS.concat(TRAINING_BOTS).forEach(function (b) {
      var el = $('bot-' + b.id);
      if (el) el.addEventListener('change', function () { clearPresetSelection(); renderOutputs(); });
    });
    USAGE_ORDER.forEach(function (k) {
      var el = $('usage-' + k);
      if (el) el.addEventListener('change', function () { clearPresetSelection(); renderOutputs(); });
    });
    var presetBtns = document.querySelectorAll('#presetGroup [data-preset]');
    for (var i = 0; i < presetBtns.length; i++) {
      (function (btn) {
        btn.addEventListener('click', function () { applyPreset(btn.getAttribute('data-preset')); });
      })(presetBtns[i]);
    }
    // Copy buttons
    document.querySelectorAll('[data-copy]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        var id = btn.getAttribute('data-copy');
        var text = lastOutputs[id] || '';
        copyText(text).then(function (ok) {
          setCopyMsg(id, ok ? 'copy' : 'copyFail', ok);
          if (ok) {
            btn.classList.add('is-copied');
            var old = btn.textContent;
            btn.textContent = tr('copiedBtn');
            clearTimeout(btn._t);
            btn._t = setTimeout(function () { btn.classList.remove('is-copied'); btn.textContent = old; }, 1500);
          }
        });
      });
    });
    // Download buttons
    document.querySelectorAll('[data-download]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        var id = btn.getAttribute('data-download');
        var meta = OUTPUT_FILES[id];
        if (!meta) return;
        downloadText(meta.name, lastOutputs[id] || '', meta.mime);
      });
    });

    // Validator bindings
    if ($('validateBtn')) $('validateBtn').addEventListener('click', runValidator);
    if ($('loadSampleBtn')) $('loadSampleBtn').addEventListener('click', function () {
      if ($('robotsInput')) $('robotsInput').value = SAMPLE_ROBOTS;
      if ($('licenseInput')) $('licenseInput').value = SAMPLE_LICENSE;
      if ($('wantSearch')) $('wantSearch').checked = true;
      runValidator();
    });
    if ($('clearValidatorBtn')) $('clearValidatorBtn').addEventListener('click', function () {
      if ($('robotsInput')) $('robotsInput').value = '';
      if ($('licenseInput')) $('licenseInput').value = '';
      hasRunValidator = false;
      renderValidator(null);
      if ($('validatorEmpty')) $('validatorEmpty').hidden = false;
    });

    renderOutputs();

    document.addEventListener('langchange', function () {
      renderOutputs();
      if (hasRunValidator) runValidator();
    });
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
