/* 나의 소비·재테크 흑우력 테스트 — 데이터 */
window.QUIZ = {
  id: "spending",
  slug: "spending-test.html",
  kicker: "소비·재테크 심리테스트",
  shortTitle: "소비·재테크 흑우력 테스트",
  typeLabel: "흑우력 유형",
  layout: "bars",
  duration: "약 2분",
  questionCount: 10,
  typeCount: 8,
  cardPrefix: "소비흑우력",
  metricsTitle: "나의 소비 밸런스",
  axes: [
    { id: "impulse", name: "충동 지수", color: "#EE5A2A", desc: "생각보다 손이 먼저 나가는 정도" },
    { id: "price", name: "가격 탐색력", color: "#D9932B", desc: "최저가와 조건을 파고드는 정도" },
    { id: "saving", name: "저축 체력", color: "#1E7A5A", desc: "미래의 나에게 돈을 남겨두는 힘" },
    { id: "optimize", name: "혜택 최적화", color: "#2E6FA3", desc: "포인트·할인·실적을 조합하는 기술" }
  ],
  typeOrder: ["delivery", "fomo", "savings", "hunter", "sub", "cashback", "payday", "yearend"],
  theme: {
    isDark: false,
    cardBg1: "#FBF7EF",
    cardBg2: "#F1E5D4",
    surface: "#FFFDF8",
    ink: "#1A1610",
    ink2: "#5D5346",
    sub: "#8A7E6E",
    accent: "#EE5A2A",
    accent2: "#1E7A5A",
    soft: "#FFE3D3",
    line: "rgba(26,22,16,0.14)"
  },
  questions: [
    {
      tag: "월급날",
      text: "월급날, 통장에 월급이 찍혔다. 가장 먼저 하는 일은?",
      options: [
        { text: "적금·청약 자동이체부터 빼놓는다", w: { savings: 3 }, m: [0, 1, 3, 1] },
        { text: "카드 실적·포인트 내역부터 확인한다", w: { cashback: 3 }, m: [0, 2, 1, 3] },
        { text: "찜해둔 것부터 결제한다. 월급날 아니면 언제 사냐", w: { fomo: 3 }, m: [3, 1, 0, 0] },
        { text: "일단 맛있는 걸 먹고 나머지는 나중에 생각한다", w: { payday: 3 }, m: [3, 0, 0, 0] }
      ]
    },
    {
      tag: "배달비",
      text: "배달 앱에서 2만 원어치 주문하려는데 배달비가 3,000원이다.",
      options: [
        { text: "아깝다. 5,000원짜리 하나 더 담아 배달비를 ‘흡수’한다", w: { delivery: 4 }, m: [2, 1, 1, 0] },
        { text: "쿠폰·프로모션 코드를 조합해 최저가로 만든다", w: { hunter: 3 }, m: [0, 3, 1, 3] },
        { text: "걸어서 10분이면 가니까 직접 사 먹는다", w: { savings: 3 }, m: [0, 2, 3, 0] },
        { text: "시간이 아까우니 그냥 결제한다. 배달비쯤이야", w: { fomo: 2, payday: 1 }, m: [3, 0, 0, 0] }
      ]
    },
    {
      tag: "구독",
      text: "구독 서비스, 대체 어떻게 관리하고 있나?",
      options: [
        { text: "매달 내역을 확인하고 안 보는 건 바로 해지한다", w: { savings: 2 }, m: [0, 2, 2, 3] },
        { text: "친구랑 계정을 나눠 써서 반반 낸다", w: { cashback: 2, hunter: 1 }, m: [0, 2, 1, 2] },
        { text: "가족 계정에 얹어 0원으로 만든다", w: { cashback: 3 }, m: [0, 1, 1, 3] },
        { text: "결제일도 잘 모른 채 그냥 빠져나가게 둔다", w: { sub: 4 }, m: [0, 0, 0, 0] }
      ]
    },
    {
      tag: "세일 알림",
      text: "“마감 임박! 오늘까지 30% 세일” 알림이 떴다.",
      options: [
        { text: "품절되기 전에 일단 지른다", w: { fomo: 3 }, m: [3, 0, 0, 0] },
        { text: "원래 가격이랑 다른 몰 최저가부터 검색한다", w: { hunter: 3 }, m: [0, 3, 1, 2] },
        { text: "필요 목록에 없으면 알림을 끈다", w: { savings: 2 }, m: [0, 1, 3, 1] },
        { text: "이번 달 카드값 생각에 일단 닫는다", w: { savings: 1, yearend: 2 }, m: [0, 1, 2, 1] }
      ]
    },
    {
      tag: "편의점",
      text: "편의점에 들어갔다. 계산대 앞에서 당신은?",
      options: [
        { text: "1+1 행사 품목부터 집는다", w: { hunter: 3 }, m: [1, 3, 1, 2] },
        { text: "포인트 적립이랑 카드 할인부터 챙긴다", w: { cashback: 3 }, m: [0, 2, 1, 3] },
        { text: "계산대 옆 신상·한정판이 눈에 들어와 같이 산다", w: { fomo: 2, payday: 1 }, m: [3, 0, 0, 0] },
        { text: "필요한 것만 3,000원어치 사고 나온다", w: { savings: 3 }, m: [0, 1, 3, 0] }
      ]
    },
    {
      tag: "연말정산",
      text: "연말, 올해 카드 사용액을 확인했다.",
      options: [
        { text: "12월에 몰아 쓰느라 매년 이맘때 카드를 불태운다", w: { yearend: 4 }, m: [2, 1, 0, 1] },
        { text: "1년 내내 계획대로 써서 예상 환급액 그대로 받는다", w: { cashback: 2, savings: 1 }, m: [0, 2, 3, 3] },
        { text: "얼마 썼는지 이번에 처음 본다. 말이 안 나온다", w: { payday: 3 }, m: [2, 0, 0, 0] },
        { text: "연말정산 계산기부터 돌려서 돌려받을 금액을 뽑아본다", w: { hunter: 1, yearend: 3 }, m: [0, 2, 1, 3] }
      ]
    },
    {
      tag: "장바구니",
      text: "장바구니에 3만 원짜리 물건이 3일째 담겨 있다.",
      options: [
        { text: "3일 고민했으면 필요하다는 뜻. 산다", w: { fomo: 2, payday: 1 }, m: [2, 0, 0, 0] },
        { text: "최저가를 다시 검색하고 쿠폰 먹여서 산다", w: { hunter: 3 }, m: [0, 3, 1, 2] },
        { text: "3일 동안 안 샀으면 안 필요한 거다. 삭제한다", w: { savings: 3 }, m: [0, 1, 3, 0] },
        { text: "‘배달비 아끼는 셈 치고’ 산다. 어차피 살 거였다", w: { delivery: 4 }, m: [2, 1, 0, 0] }
      ]
    },
    {
      tag: "무료 체험",
      text: "무료 체험 30일을 시작했다. 자동결제는?",
      options: [
        { text: "등록하자마자 해지 예약을 걸어둔다", w: { savings: 1, hunter: 1 }, m: [0, 2, 2, 3] },
        { text: "무료니까 일단 다 써보고 생각한다", w: { fomo: 2 }, m: [2, 1, 0, 0] },
        { text: "체험이 끝난 걸 한 달 뒤 결제 문자로 알게 된다", w: { sub: 4 }, m: [0, 0, 0, 0] },
        { text: "기간 안에 다 챙겨 쓰고 해지한다", w: { cashback: 2, hunter: 1 }, m: [0, 2, 2, 3] }
      ]
    },
    {
      tag: "저녁 약속",
      text: "친구와 저녁 약속. 계산서가 나왔다.",
      options: [
        { text: "더치페이 계산기 두드려 1원까지 나눈다", w: { hunter: 2, cashback: 1 }, m: [0, 2, 1, 2] },
        { text: "기분 좋으니까 내가 쏜다", w: { payday: 3 }, m: [3, 0, 0, 0] },
        { text: "미리 정해 둔 예산 안에서 메뉴를 골랐다", w: { savings: 3 }, m: [0, 1, 3, 0] },
        { text: "제휴 할인되는 카드로 계산하고 포인트 적립한다", w: { cashback: 3 }, m: [0, 2, 1, 3] }
      ]
    },
    {
      tag: "후회",
      text: "지른 물건이 3일 뒤 후회스럽다.",
      options: [
        { text: "환불·반품 조건부터 확인한다", w: { hunter: 3 }, m: [0, 2, 1, 2] },
        { text: "이미 박스 열었으니 그냥 쓴다", w: { fomo: 2, payday: 1 }, m: [2, 0, 0, 0] },
        { text: "중고로 팔아서 본전 찾는다", w: { cashback: 2, savings: 1 }, m: [0, 2, 1, 2] },
        { text: "‘다음 달엔 진짜 절약한다’ 다짐하고 다음 달에 또 산다", w: { payday: 2, yearend: 2, sub: 1 }, m: [2, 0, 0, 0] }
      ]
    }
  ],
  types: {
    delivery: {
      id: "delivery",
      name: "배달비 역전 전략가",
      emoji: "🛵",
      cardTag: "배달비 3천 원의 함정",
      tagline: "배달비 3,000원 아끼려고 5,000원을 더 씁니다.",
      summary:
        "배달비가 아깝다는 마음은 진심인데, 계산은 반대로 착지한다. 최소주문을 맞추려고 사이드를 붙이고, 배달비를 ‘흡수’했다는 뿌듯함으로 2만 원이 2만 5천 원이 된다. 나쁜 사람은 아니고, 수학이 조금 안타까운 사람.",
      traits: ["배달비 아까워 더 시킴", "‘이득 봤다’며 지출 증가", "포장비·배달팁도 깊게 고민"],
      match: "hunter",
      rival: "savings"
    },
    fomo: {
      id: "fomo",
      name: "FOMO 급발진러",
      emoji: "🚨",
      cardTag: "결제 3초, 후회 3일",
      tagline: "손가락이 뇌보다 0.5초 빠릅니다.",
      summary:
        "마감 임박은 당신에게 ‘지금 안 사면 인생에서 사라짐’으로 읽힌다. 결제는 빠르고 후회는 정확하게 온다. 다만 그 급발진 덕분에 진짜 기회 몇 개는 놓치지 않았을 수도 있다.",
      traits: ["품절 임박에 약함", "결제 3초, 후회 3일", "장바구니가 곧 대기실"],
      match: "payday",
      rival: "savings"
    },
    savings: {
      id: "savings",
      name: "적금 요정",
      emoji: "🧚",
      cardTag: "통장 쪼개기의 달인",
      tagline: "월급은 통장에 들어오자마자 세 갈래로 쪼개집니다.",
      summary:
        "돈이 들어오면 먼저 안전한 곳으로 피신시킨다. 남은 돈으로 사는 게 아니라, 쓸 돈을 따로 남겨두고 나머지를 잠재운다. 가끔 너무 아껴서 본인만 ‘이 정도면 써도 되는데’ 하며 찜찜해한다.",
      traits: ["자동이체로 먼저 빼놓음", "예비비 항목이 따로 있음", "지출 전 한 번 더 계산"],
      match: "hunter",
      rival: "fomo"
    },
    hunter: {
      id: "hunter",
      name: "할인 헌터",
      emoji: "🎯",
      cardTag: "최저가에 자존심 걸린 사람",
      tagline: "최저가를 찾는 데 자존심이 걸려 있습니다.",
      summary:
        "같은 물건을 더 싸게 사는 게 곧 승리다. 쿠폰·카드할인·등급할인을 조합해 최저가를 만들고, 그 과정에서 오히려 더 많은 시간과 돈을 쓰기도 한다. 그래도 계산이 맞는 날엔 하루가 즐겁다.",
      traits: ["3개 이상 앱 비교", "쿠폰 못 쓰면 잠 못 잠", "리뷰 개수까지 따짐"],
      match: "cashback",
      rival: "fomo"
    },
    sub: {
      id: "sub",
      name: "구독 좀비 숙주",
      emoji: "🧟",
      cardTag: "안 보는데 매달 나가는 돈",
      tagline: "안 보는데 매달 빠져나가는 것들이 있습니다.",
      summary:
        "OTT, 음악, 클라우드, 사진 보정 앱까지. 가입할 때는 다 필요했는데 지금은 결제 문자만 살아 있다. 한 달에 한 번 ‘이거 뭐지?’ 하고 찾아보다가 귀찮아서 다시 닫는다.",
      traits: ["무료 체험 후 자동결제", "해지 방법이 귀찮음", "구독 내역을 잘 모름"],
      match: "fomo",
      rival: "cashback"
    },
    cashback: {
      id: "cashback",
      name: "캐시백 연금술사",
      emoji: "🧪",
      cardTag: "결제에도 공식이 있다",
      tagline: "결제 한 번에도 적립·할인·실적을 다 챕니다.",
      summary:
        "카드 실적과 포인트, 페이 적립까지 머릿속에서 자동으로 계산된다. 연회비를 뽑아내기 위해 지출 순서까지 짜 맞춘다. 하루 종일 계산하고 아낀 돈이 커피 한 잔일 때도 있지만, 그 커피도 공짜면 기쁘다.",
      traits: ["결제 전 카드부터 고름", "포인트 놓치면 아픔", "실적 계산이 빠름"],
      match: "hunter",
      rival: "yearend"
    },
    payday: {
      id: "payday",
      name: "월초 부자 월말 거지",
      emoji: "📆",
      cardTag: "20일 이후 경건해지는 삶",
      tagline: "월급날엔 부자, 20일 이후엔 경건해집니다.",
      summary:
        "월초의 나는 쿨하고 월말의 나는 소박하다. 무엇을 샀는지는 기억나는데 왜 이만큼 썼는지는 기억이 안 난다. 다음 달엔 진짜 절약하겠다고 다짐하는데, 그 다음 달도 열두 번쯤 올 예정이다.",
      traits: ["월초에 미리 씀", "잔액 조회가 무서움", "월말엔 편의점 도시락"],
      match: "fomo",
      rival: "savings"
    },
    yearend: {
      id: "yearend",
      name: "연말정산 벼락치기러",
      emoji: "🧾",
      cardTag: "12월의 카드가 뜨거워진다",
      tagline: "12월이 되면 카드가 뜨거워집니다.",
      summary:
        "연말정산은 1년 내내 준비하는 게 아니라 12월에 몰아서 하는 것이다… 라고 믿고 있다. 카드 사용액을 확인하고 나서야 ‘이걸 좀 더 썼어야 했나’ 한다. 환급액만큼은 미리 계산기로 뽑아보고 싶다.",
      traits: ["12월에 몰아서 결제", "환급액 먼저 알아봄", "영수증 정리 뒤늦게"],
      match: "payday",
      rival: "cashback"
    }
  },
  relatedTools: [
    {
      href: "../yearend-tax-calculator.html?utm_source=viral_tests&utm_medium=result&utm_campaign=spending",
      emoji: "🧾",
      title: "연말정산 절세·환급 미리계산기",
      desc: "카드·연금저축·월세까지, 올해 돌려받을 돈부터 계산"
    },
    {
      href: "../savings-calculator.html?utm_source=viral_tests&utm_medium=result&utm_campaign=spending",
      emoji: "🏦",
      title: "예금·적금 이자 계산기",
      desc: "단리·복리·세후 수령액까지 한눈에 비교"
    }
  ],
  otherTests: [
    { href: "office-survival-test.html", emoji: "🏢", title: "직장인 멘탈·생존 유형 테스트", sub: "칼퇴 수호자부터 읽씹 마스터까지 8유형" },
    { href: "dopamine-test.html", emoji: "🌙", title: "2027 갓생·도파민 밸런스 테스트", sub: "4가지 밸런스 지표와 2027 한 줄 처방전" },
    { href: "index.html", emoji: "🗂️", title: "테스트 모음 허브", sub: "3종 테스트 한눈에 보기" }
  ]
};
