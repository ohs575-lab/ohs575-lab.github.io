/* 2027 연애·인간관계 스타일 테스트 — 데이터 */
window.QUIZ = {
  id: "relationship",
  slug: "relationship-test.html",
  kicker: "연애·관계 심리테스트",
  shortTitle: "2027 연애·인간관계 스타일 테스트",
  typeLabel: "관계 스타일",
  layout: "bars",
  duration: "약 2분",
  questionCount: 10,
  typeCount: 8,
  cardPrefix: "연애스타일",
  metricsTitle: "나의 관계 밸런스",
  axes: [
    { id: "express", name: "표현 지수", color: "#D5325F", desc: "좋아하는 마음을 티 내는 정도" },
    { id: "pace", name: "밀당·여유", color: "#5B5BD6", desc: "한 템포 쉬어가며 거리를 조절하는 기술" },
    { id: "devote", name: "헌신·몰입", color: "#E8873A", desc: "상대에게 시간과 마음을 쏟는 정도" },
    { id: "boundary", name: "독립·경계", color: "#1E7A5A", desc: "나의 페이스와 선을 지키는 정도" }
  ],
  typeOrder: ["dog", "cat", "planner", "surfer", "fortress", "fire", "butterfly", "buddy"],
  prescriptions: {
    express: "좋거나 고맙다고 느끼면 그날 한 번은 말로 꺼내 보세요.",
    pace: "바쁠 땐 솔직히 말하고, 감정은 한 박자 쉬었다 보내 보세요.",
    devote: "내 시간표를 먼저 채우고, 상대는 그 위에 얹어 보세요.",
    boundary: "나만의 시간을 일주일에 한 번은 꼭 지켜 주세요."
  },
  theme: {
    isDark: false,
    cardBg1: "#FFF6F8",
    cardBg2: "#F3E2EA",
    surface: "#FFFFFF",
    ink: "#241419",
    ink2: "#6B4E56",
    sub: "#9A7F87",
    accent: "#D5325F",
    accent2: "#5B5BD6",
    soft: "#FFD9E2",
    line: "rgba(36,20,25,0.14)"
  },
  questions: [
    {
      tag: "첫 연락",
      text: "마음에 드는 사람이 생겼을 때, 당신의 첫 수는?",
      options: [
        { text: "먼저 연락해서 약속부터 잡는다", w: { dog: 3, surfer: 1 }, m: [3, 0, 2, 0] },
        { text: "티 안 내고 조용히 상대 반응을 살핀다", w: { cat: 3, fortress: 1 }, m: [0, 3, 1, 1] },
        { text: "상대 취향을 슬쩍 조사해 완벽한 첫 데이트를 준비한다", w: { planner: 3, fire: 1 }, m: [2, 1, 2, 0] },
        { text: "답장 타이밍을 조절하며 한 박자 늦게 답해본다", w: { surfer: 3, butterfly: 1 }, m: [1, 3, 0, 1] }
      ]
    },
    {
      tag: "데이트 코스",
      text: "데이트 코스를 정할 때 나는?",
      options: [
        { text: "상대가 데려가는 곳이면 다 좋다. 속으론 은근히 기대한다", w: { cat: 3, fortress: 1 }, m: [0, 2, 1, 1] },
        { text: "코스·예약·깜짝 이벤트까지 미리 다 짜둔다", w: { planner: 3, fire: 1 }, m: [3, 1, 2, 0] },
        { text: "‘네가 좋은 데로 가자’ 하고 한 박자 양보한 뒤 반응을 본다", w: { surfer: 3, butterfly: 1 }, m: [1, 3, 0, 1] },
        { text: "사람 많은 핫플보다 조용하고 익숙한 곳이 좋다", w: { fortress: 3, buddy: 1 }, m: [1, 0, 1, 3] }
      ]
    },
    {
      tag: "연락 텀",
      text: "연락이 반나절째 안 올 때, 솔직한 내 속마음은?",
      options: [
        { text: "혹시 내가 무슨 말을 잘못했나 대화 내용을 처음부터 복기한다", w: { planner: 3, fire: 1 }, m: [2, 1, 2, 1] },
        { text: "바빴나 보다 하고 내 할 일을 하면서도 은근히 답장 시간을 계산한다", w: { surfer: 3, butterfly: 1 }, m: [1, 3, 1, 1] },
        { text: "원래 연락이 뜸할 수 있지. 다만 마음 한구석은 조용히 경계한다", w: { fortress: 3, buddy: 1 }, m: [0, 1, 1, 3] },
        { text: "무슨 일 생긴 건 아닌지 먼저 전화해본다", w: { fire: 3, dog: 1 }, m: [3, 0, 3, 0] }
      ]
    },
    {
      tag: "화해",
      text: "다투고 나서 화해는 어떻게?",
      options: [
        { text: "일단 한 박자 쉬고, 장난스럽게 분위기를 풀어본다", w: { surfer: 3, butterfly: 1 }, m: [1, 3, 0, 1] },
        { text: "시간을 두고 마음이 정리되면 조심스럽게 연락한다", w: { fortress: 3, buddy: 1 }, m: [0, 1, 1, 2] },
        { text: "내가 먼저 다가가 사과하고 바로 안아준다", w: { fire: 3, dog: 1 }, m: [3, 0, 3, 0] },
        { text: "서로 조금 떨어져 각자 시간을 보내다 자연스럽게 다시 이어진다", w: { butterfly: 3, cat: 1 }, m: [0, 1, 0, 3] }
      ]
    },
    {
      tag: "나만의 공간",
      text: "연인이나 친한 친구가 나의 사적인 시간(일기·휴대폰·혼자만의 시간)을 물어볼 때?",
      options: [
        { text: "왜 묻는지부터 궁금하고 살짝 경계하게 된다", w: { fortress: 3, buddy: 1 }, m: [0, 0, 0, 3] },
        { text: "다 열어 보여준다. 공유하는 게 편하다", w: { fire: 3, dog: 1 }, m: [2, 0, 2, 0] },
        { text: "각자의 공간은 당연히 존중해야 한다. 내 시간이 꼭 필요하다", w: { butterfly: 3, cat: 1 }, m: [0, 1, 0, 3] },
        { text: "적당한 선에서 편하게 오픈한다. 서로 알 만큼만", w: { buddy: 3, planner: 1 }, m: [1, 1, 1, 2] }
      ]
    },
    {
      tag: "기념일",
      text: "기념일이 다가올 때 나는?",
      options: [
        { text: "그날만큼은 온 마음을 다해 분위기를 띄운다", w: { fire: 3, dog: 1 }, m: [3, 0, 3, 0] },
        { text: "특별할 것 없이 평범한 하루처럼 보내고 싶다", w: { butterfly: 3, cat: 1 }, m: [0, 1, 0, 3] },
        { text: "기억은 하지만 거창하게 말고 편하게 챙긴다", w: { buddy: 3, planner: 1 }, m: [1, 0, 1, 1] },
        { text: "한 달 전부터 선물과 손편지를 공들여 준비한다", w: { dog: 3, surfer: 1 }, m: [3, 0, 2, 0] }
      ]
    },
    {
      tag: "질투",
      text: "상대에게 이성이 많은 친구가 많은데, 마음이 흔들릴 때?",
      options: [
        { text: "나도 내 사람들과 시간을 가지며 여유를 지킨다", w: { butterfly: 3, cat: 1 }, m: [0, 2, 0, 3] },
        { text: "‘그런가 보다’ 하고 넘기지만, 가끔 은근히 말해본다", w: { buddy: 3, planner: 1 }, m: [1, 1, 1, 1] },
        { text: "솔직하게 서운하다고 말하고, 더 챙겨준다", w: { dog: 3, surfer: 1 }, m: [3, 0, 2, 0] },
        { text: "겉으론 쿨한데 속으론 엄청 신경 쓰인다", w: { cat: 3, fortress: 1 }, m: [0, 2, 1, 2] }
      ]
    },
    {
      tag: "부탁",
      text: "친구·연인이 나에게 큰 부탁을 할 때?",
      options: [
        { text: "할 수 있는 만큼만 편하게 돕는다", w: { buddy: 3, planner: 1 }, m: [1, 0, 1, 1] },
        { text: "일단 들어주고 내가 할 수 있는 건 다 해준다", w: { dog: 3, surfer: 1 }, m: [2, 0, 3, 0] },
        { text: "다 들어주진 않지만, 내 사람이면 결국 챙겨준다", w: { cat: 3, fortress: 1 }, m: [0, 1, 1, 2] },
        { text: "함께 계획을 세워 차근차근 해결해준다", w: { planner: 3, fire: 1 }, m: [2, 1, 2, 1] }
      ]
    },
    {
      tag: "이상적인 관계",
      text: "내가 생각하는 가장 이상적인 관계는?",
      options: [
        { text: "하루에도 몇 번씩 애정 표현을 주고받는 다정한 사이", w: { dog: 3, surfer: 1 }, m: [3, 0, 2, 0] },
        { text: "말은 적어도 서로 마음을 다 아는, 은근히 깊은 사이", w: { cat: 3, fortress: 1 }, m: [0, 2, 1, 2] },
        { text: "기념일도 여행도 함께 계획하며 쌓아가는 사이", w: { planner: 3, fire: 1 }, m: [3, 0, 2, 0] },
        { text: "밀당이 있어야 오래 설레는 사이", w: { surfer: 3, butterfly: 1 }, m: [1, 3, 0, 1] }
      ]
    },
    {
      tag: "가장 중요한 것",
      text: "관계에서 가장 중요하게 생각하는 것은?",
      options: [
        { text: "천천히 쌓인 신뢰와 안전함", w: { fortress: 3, buddy: 1 }, m: [0, 0, 1, 3] },
        { text: "아낌없이 주고받는 뜨거운 마음", w: { fire: 3, dog: 1 }, m: [3, 0, 3, 0] },
        { text: "서로의 자유와 공간을 존중하는 것", w: { butterfly: 3, cat: 1 }, m: [0, 1, 0, 3] },
        { text: "함께 있으면 편안하고 재미있는 것", w: { buddy: 3, planner: 1 }, m: [1, 0, 1, 1] }
      ]
    }
  ],
  types: {
    dog: {
      id: "dog",
      name: "다정한 리트리버",
      emoji: "🐕",
      cardTag: "좋아하면 꼬리가 보인다",
      tagline: "좋아하면 온몸으로 티가 납니다.",
      summary:
        "마음이 생기면 숨길 생각이 없습니다. 먼저 연락하고, 먼저 챙기고, 먼저 다가갑니다. 다만 상대가 티를 안 내면 혼자 꼬리를 흔들다 지치기도 하니, 가끔은 상대의 속도도 기다려 주세요.",
      traits: ["먼저 연락하는 쪽", "표현을 아끼지 않음", "상대 반응에 크게 웃고 크게 삐짐"],
      match: "buddy",
      rival: "cat"
    },
    cat: {
      id: "cat",
      name: "도도한 고양이",
      emoji: "🐈",
      cardTag: "마음은 있는데 티를 안 냄",
      tagline: "마음은 있는데 먼저 다가가진 않습니다.",
      summary:
        "관심이 없어서 조용한 게 아닙니다. 마음이 커질수록 오히려 한 발 물러서서 상대가 다가오길 기다립니다. 먼저 다가오는 사람에게는 의외로 금방 마음을 열어요.",
      traits: ["답장이 늦는 게 아니라 생각 중", "관심 있는 사람에게만 쿨함", "다가오면 은근 좋아함"],
      match: "fortress",
      rival: "dog"
    },
    planner: {
      id: "planner",
      name: "로맨스 기획자",
      emoji: "🪄",
      cardTag: "사랑도 기획이 필요하다",
      tagline: "사랑도 기획이 필요합니다.",
      summary:
        "기념일, 데이트 코스, 깜짝 선물까지. 좋은 관계는 좋은 준비에서 나온다고 믿습니다. 다만 상대가 즉흥적인 걸 좋아하면 계획이 어긋났을 때 살짝 당황할 수 있어요.",
      traits: ["기념일은 미리 캘린더에", "데이트 코스가 늘 알참", "마음도 계획대로 흘러가길"],
      match: "fire",
      rival: "butterfly"
    },
    surfer: {
      id: "surfer",
      name: "썸 서핑러",
      emoji: "🌊",
      cardTag: "밀고 당기는 파도 타기",
      tagline: "밀고 당기는 파도를 탑니다.",
      summary:
        "좋아도 다 보여주지 않고, 한 박자 쉬어가며 상대의 마음이 어디까지 오는지 봅니다. 설레는 긴장감을 즐기지만, 직진하는 사람을 만나면 파도가 갑자기 잔잔해지기도 해요.",
      traits: ["답장 타이밍이 곧 무기", "설레는 긴장감을 즐김", "관심을 살짝 테스트"],
      match: "butterfly",
      rival: "buddy"
    },
    fortress: {
      id: "fortress",
      name: "마음의 요새",
      emoji: "🛡️",
      cardTag: "천천히, 확인되면 연다",
      tagline: "천천히, 확실해지면 그때 마음을 엽니다.",
      summary:
        "마음을 여는 데 시간이 걸리지만, 한 번 신뢰하면 오래갑니다. 상대가 너무 빨리 들어오려고 하면 본능적으로 문을 잠그게 됩니다. 조금만 기다려 주면 안쪽은 아주 따뜻해요.",
      traits: ["신뢰 전까지 관찰 모드", "혼자만의 경계선이 있음", "한 번 열면 오래감"],
      match: "cat",
      rival: "fire"
    },
    fire: {
      id: "fire",
      name: "올인 스트라이커",
      emoji: "🔥",
      cardTag: "시작하면 멈추지 않는다",
      tagline: "한 번 불붙으면 끝까지 갑니다.",
      summary:
        "좋아하면 연락도, 선물도, 시간도 전부 아낌없이 쏟아붓습니다. 그만큼 기대도 커서 상대가 온도를 못 맞추면 혼자 불타다 지치기도 해요. 가끔은 숨 고르기가 필요합니다.",
      traits: ["시작하면 올인", "밀당은 체질에 안 맞음", "상대 일은 내 일처럼"],
      match: "planner",
      rival: "fortress"
    },
    butterfly: {
      id: "butterfly",
      name: "자유 영혼",
      emoji: "🦋",
      cardTag: "함께해도 각자의 세계",
      tagline: "함께해도 각자의 세계가 필요합니다.",
      summary:
        "좋아하지만 구속당하는 건 싫습니다. 각자 친구도, 취미도, 혼자만의 시간도 그대로 지키고 싶어요. 이 여유를 이해해 주는 사람과는 오히려 아주 오래 편하게 갑니다.",
      traits: ["내 시간과 공간이 필요", "간섭은 바로 숨이 막힘", "편한 거리에서 오래감"],
      match: "surfer",
      rival: "planner"
    },
    buddy: {
      id: "buddy",
      name: "편안한 단짝",
      emoji: "🤝",
      cardTag: "가장 편한 사람이 최고",
      tagline: "가장 편한 사람이 가장 좋은 사람입니다.",
      summary:
        "설레는 밀당보다 나란히 앉아 수다 떠는 편안함이 좋습니다. 친구 같은 연애를 원하고, 감정 표현도 과하지 않게 담백한 편이에요. 다만 편하다고 마음을 너무 아껴두면 상대가 헷갈릴 수 있어요.",
      traits: ["친구 같은 관계가 베스트", "담백한 표현", "편안함이 곧 애정"],
      match: "dog",
      rival: "surfer"
    }
  },
  otherTests: [
    { href: "office-survival-test.html", emoji: "🏢", title: "직장인 멘탈·생존 유형 테스트", sub: "칼퇴 수호자부터 읽씹 마스터까지 8유형" },
    { href: "spending-test.html", emoji: "💸", title: "소비·재테크 흑우력 테스트", sub: "배달비 역전 전략가부터 연말정산 벼락치기러까지 8유형" },
    { href: "dopamine-test.html", emoji: "🌙", title: "2027 갓생·도파민 밸런스 테스트", sub: "4가지 밸런스 지표와 2027 한 줄 처방전" },
    { href: "../games/", emoji: "🎮", title: "무료 미니게임 7종", sub: "반응속도·2048·로또·모의투자·룰렛·도자기" }
  ]
};

/* 공유 배너(?r=유형ID)가 이 테스트의 유형을 찾을 수 있도록 TYPE_INDEX에 합류 */
(function () {
  if (!window.QUIZ || !window.QUIZ.types) return;
  var idx = window.TYPE_INDEX || {};
  var types = window.QUIZ.types;
  var q = window.QUIZ;
  Object.keys(types).forEach(function (k) {
    if (!idx[k]) {
      idx[k] = {
        id: k,
        test: q.id,
        name: types[k].name,
        emoji: types[k].emoji,
        href: q.slug,
        testTitle: q.shortTitle
      };
    }
  });
  window.TYPE_INDEX = idx;
})();
