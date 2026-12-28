/* 직장인 멘탈·생존 유형 테스트 — 데이터 */
window.QUIZ = {
  id: "office",
  slug: "office-survival-test.html",
  kicker: "직장인 멘탈 심리테스트",
  shortTitle: "직장인 멘탈·생존 유형 테스트",
  typeLabel: "생존 유형",
  layout: "bars",
  duration: "약 2분",
  questionCount: 10,
  typeCount: 8,
  cardPrefix: "직장인생존",
  metricsTitle: "나의 직장 생존 밸런스",
  axes: [
    { id: "boundary", name: "경계 지키기", color: "#2453E6", desc: "퇴근·거절·내 일의 선을 지키는 힘" },
    { id: "social", name: "눈치·소통", color: "#7B5CF0", desc: "분위기와 관계를 읽고 맞추는 힘" },
    { id: "absorb", name: "책임 흡수력", color: "#D9A514", desc: "남의 일까지 떠안는 정도 (높을수록 과로 주의)" },
    { id: "recover", name: "회복 탄력", color: "#0F9D8A", desc: "퇴근 후 리셋하고 다음 날 다시 나오는 힘" }
  ],
  typeOrder: ["clockout", "reactor", "readmaster", "slime", "meeting", "evidence", "coffee", "radar"],
  theme: {
    isDark: false,
    cardBg1: "#F8FAFE",
    cardBg2: "#E4ECFC",
    surface: "#FFFFFF",
    ink: "#111827",
    ink2: "#465266",
    sub: "#7A879B",
    accent: "#2453E6",
    accent2: "#E8B423",
    soft: "#DCE6FF",
    line: "rgba(17,24,39,0.14)"
  },
  questions: [
    {
      tag: "17:50",
      text: "퇴근 10분 전. 상사가 “잠깐 볼까요?” 한다.",
      options: [
        { text: "“네, 내일 아침에 뵙겠습니다” 하고 가방부터 챈다", w: { clockout: 3 }, m: [3, 1, 0, 2] },
        { text: "“넵!” 하고 바로 달려간다. 어쩌다 야근 확정", w: { slime: 2, reactor: 1 }, m: [0, 2, 3, 1] },
        { text: "메신저를 읽고 3분 뒤에 “방금 봤습니다!” 하고 답장한다", w: { readmaster: 3 }, m: [1, 1, 1, 2] },
        { text: "상사 표정을 보고 오늘은 위험하다 싶으면 화장실부터 간다", w: { radar: 3 }, m: [2, 3, 0, 2] }
      ]
    },
    {
      tag: "단체방",
      text: "단체방에 “다들 수고하셨습니다~”가 올라왔다.",
      options: [
        { text: "“수고하셨습니다!”를 가장 먼저 답한다", w: { reactor: 3 }, m: [1, 3, 1, 1] },
        { text: "읽고 안 답한다. 어차피 중요한 내용 아니다", w: { readmaster: 3 }, m: [2, 0, 1, 2] },
        { text: "다른 사람들 눈치 보고 5분 뒤에 맞춰 답한다", w: { radar: 2, reactor: 1 }, m: [1, 3, 1, 1] },
        { text: "답장은커녕 퇴근 버튼부터 누른다", w: { clockout: 3 }, m: [3, 0, 0, 3] }
      ]
    },
    {
      tag: "프로젝트 시작",
      text: "팀 프로젝트가 시작됐다. 가장 먼저 하는 일은?",
      options: [
        { text: "회의 일정부터 잡는다. 일단 세 개", w: { meeting: 4 }, m: [0, 2, 1, 1] },
        { text: "업무 분담표·담당자·마감일을 문서로 정리한다", w: { evidence: 3 }, m: [2, 1, 2, 1] },
        { text: "내 역할만 확인하고 나머지는 남들이 정하겠지 한다", w: { clockout: 3 }, m: [3, 0, 0, 2] },
        { text: "분위기 맞추려고 “아무거나 맡겨주세요!” 한다", w: { reactor: 2, slime: 1 }, m: [0, 3, 3, 1] }
      ]
    },
    {
      tag: "점심시간",
      text: "점심시간, 팀이 메뉴를 못 정하고 있다.",
      options: [
        { text: "“아무거나 괜찮아요”를 열 번 반복한다", w: { reactor: 3 }, m: [1, 3, 1, 1] },
        { text: "“점심 뭐 먹지”가 오늘 최대 고민이라 맛집 리스트를 공유한다", w: { coffee: 4 }, m: [1, 2, 1, 2] },
        { text: "“저 오늘 도시락 싸왔어요” 하고 자리에서 혼밥한다", w: { readmaster: 3 }, m: [2, 0, 1, 2] },
        { text: "답답해서 ‘메뉴 정하는 회의’를 하나 잡는다", w: { meeting: 3 }, m: [0, 2, 1, 1] }
      ]
    },
    {
      tag: "내 일이 아닌데",
      text: "내 담당이 아닌 것 같은 업무가 내려왔다.",
      options: [
        { text: "“그거 ○○님 담당 아닌가요?” 하고 정중히 확인한다", w: { evidence: 3 }, m: [3, 1, 0, 2] },
        { text: "“제가 해볼게요” 하고 일단 받는다", w: { slime: 3 }, m: [0, 2, 3, 1] },
        { text: "“메일로 한 번만 정리해 주시면 진행하겠습니다” 한다", w: { evidence: 3, radar: 1 }, m: [2, 1, 2, 1] },
        { text: "일단 받고, 나중에 원래 담당이 아니었다는 자료를 찾아둔다", w: { radar: 3 }, m: [2, 3, 1, 2] }
      ]
    },
    {
      tag: "두 시간째 회의",
      text: "회의가 두 시간째. 결론이 안 난다.",
      options: [
        { text: "“그럼 다음 주에 다시 회의 잡을까요?” 하고 일정을 잡는다", w: { meeting: 4 }, m: [0, 2, 1, 1] },
        { text: "조용히 노트북 열고 내 할 일을 한다", w: { readmaster: 2, clockout: 1 }, m: [2, 0, 1, 2] },
        { text: "“정리하면 A안으로 진행하는 걸로 하시죠” 하고 끊는다", w: { evidence: 2, radar: 1 }, m: [2, 2, 1, 2] },
        { text: "분위기 살리려고 적당히 웃고 호응한다", w: { reactor: 2, radar: 1 }, m: [0, 3, 1, 1] }
      ]
    },
    {
      tag: "퇴근 후 연락",
      text: "퇴근 후, 단체방에 급한 연락이 왔다.",
      options: [
        { text: "“확인했습니다. 내일 오전에 처리하겠습니다” 하고 끝낸다", w: { clockout: 3 }, m: [3, 1, 0, 3] },
        { text: "바로 답장하고 노트북을 켠다", w: { slime: 2, reactor: 1 }, m: [0, 2, 3, 0] },
        { text: "읽고… 잠이 든다. 아침에 “죄송합니다 늦게 봤어요”", w: { readmaster: 3 }, m: [2, 0, 1, 2] },
        { text: "답장할 타이밍을 재다가 다른 사람이 답하길 기다린다", w: { radar: 3 }, m: [1, 3, 0, 2] }
      ]
    },
    {
      tag: "회식 2차",
      text: "회식 날, “2차 갈 사람?”",
      options: [
        { text: "1차 끝나자마자 “내일 일찍 나와야 해서!” 하고 택시 탄다", w: { clockout: 3 }, m: [3, 0, 0, 3] },
        { text: "분위기상 못 빠지고 2차·3차까지 간다", w: { slime: 2, reactor: 1 }, m: [0, 3, 3, 0] },
        { text: "2차만 살짝 가고 중간에 조용히 사라진다", w: { radar: 3 }, m: [2, 3, 0, 2] },
        { text: "2차 가서도 업무 얘기가 나오면 모르는 척 폰을 본다", w: { readmaster: 2 }, m: [2, 0, 1, 2] }
      ]
    },
    {
      tag: "퇴근 시간",
      text: "할 일이 산더미인데 퇴근 시간이 다 됐다.",
      options: [
        { text: "우선순위를 딱 정하고 안 되는 건 내일로 넘긴다", w: { clockout: 3 }, m: [3, 1, 0, 2] },
        { text: "다 끝내려고 늦게까지 남는다", w: { slime: 3 }, m: [0, 1, 3, 0] },
        { text: "상사한테 “오늘은 여기까지가 한계입니다” 하고 보고한다", w: { evidence: 3 }, m: [3, 1, 1, 2] },
        { text: "일단 커피 한 잔 더 마시고 다시 달린다", w: { coffee: 3, slime: 1 }, m: [0, 1, 3, 1] }
      ]
    },
    {
      tag: "팀장님 호출",
      text: "팀장님이 “잠깐 얘기 좀”이라고 했다.",
      options: [
        { text: "“네” 하고 머릿속으로 최근 실수 목록을 훑는다", w: { radar: 3 }, m: [1, 3, 0, 1] },
        { text: "“네, 지금 가겠습니다!” 하고 커피 들고 간다", w: { reactor: 2, coffee: 2 }, m: [1, 3, 1, 1] },
        { text: "“혹시 제가 놓친 부분 있으면 메일로 정리해 주세요” 한다", w: { evidence: 3 }, m: [2, 1, 1, 2] },
        { text: "일단 듣고, 늦어질 것 같으면 “6시에 다른 약속이…” 한다", w: { clockout: 2, radar: 1 }, m: [3, 2, 0, 2] }
      ]
    }
  ],
  types: {
    clockout: {
      id: "clockout",
      name: "칼퇴 수호자",
      emoji: "🕕",
      cardTag: "18:00:00, 가방은 어깨에",
      tagline: "18시 정각, 가방은 이미 어깨에 있습니다.",
      summary:
        "퇴근은 권리가 아니라 생존이다. 업무 시간 안에 끝낼 일은 끝내고, 못 끝낸 건 내일의 나에게 넘긴다. 누군가는 ‘성의 없어 보이면 어쩌지’ 하지만, 당신이 빠진 덕분에 팀의 퇴근 시간도 조금은 정상화됐다.",
      traits: ["17:55 업무 마무리", "18:00 정각 퇴근", "“내일 아침에 뵙겠습니다”"],
      match: "evidence",
      rival: "slime"
    },
    reactor: {
      id: "reactor",
      name: "리액션 자동응답기",
      emoji: "🔔",
      cardTag: "손가락이 먼저 답한다",
      tagline: "손가락이 “ㅋㅋㅋ 넵!”을 먼저 칩니다.",
      summary:
        "메시지를 이해하기 전에 반응부터 간다. ‘확인했습니다’, ‘감사합니다’, ‘ㅋㅋㅋ’는 이미 근육 기억이다. 덕분에 팀 분위기는 부드러운데, 정작 본인은 방금 뭐라고 답했는지 모를 때가 있다.",
      traits: ["“넵!” “감사합니다!” 반사", "단체방 리액션 담당", "웃긴데 무슨 말인지 모름"],
      match: "radar",
      rival: "readmaster"
    },
    readmaster: {
      id: "readmaster",
      name: "메신저 읽씹 마스터",
      emoji: "👀",
      cardTag: "읽었고, 답장은 머릿속에",
      tagline: "읽었고, 머릿속으로는 답장했습니다.",
      summary:
        "알림이 뜨면 확인하지만 답장은 나중에 하려고 미룬다. 그 ‘나중’이 어느새 내일이거나 다음 주다. 내용은 다 알고 있는데, 상대는 아직 무시당했다고 느낀다.",
      traits: ["읽고 답장 미룸", "“아까 봤습니다” 늘상", "안읽음보다 읽씹"],
      match: "clockout",
      rival: "reactor"
    },
    slime: {
      id: "slime",
      name: "야근 스며든 슬라임",
      emoji: "🫠",
      cardTag: "“제가 해볼게요”가 입버릇",
      tagline: "“제가 해볼게요”가 입에서 먼저 나옵니다.",
      summary:
        "거절을 못 해서 일이 스펀지처럼 스며든다. 남들이 안 하는 일, 급한 일, 애매한 일이 결국 당신 책상에 쌓인다. 퇴근해서도 머릿속에 할 일이 남아 있는 게 가장 위험하다.",
      traits: ["“제가 할게요” 입버릇", "거절을 못 함", "퇴근 후에도 일 생각"],
      match: "reactor",
      rival: "clockout"
    },
    meeting: {
      id: "meeting",
      name: "회의실 단골",
      emoji: "📅",
      cardTag: "일단 회의 잡아요",
      tagline: "“일단 회의 잡아요”가 해결책입니다.",
      summary:
        "결정이 안 나면 회의를 잡고, 회의에서 결정이 안 나면 다음 회의를 잡는다. 회의실 예약은 당신이 제일 빠르다. 문제는 회의가 끝나도 결론은 다음 회의로 넘어간다는 것.",
      traits: ["회의실 예약 1등", "안건이 정리되지 않음", "다음 회의로 넘김"],
      match: "reactor",
      rival: "clockout"
    },
    evidence: {
      id: "evidence",
      name: "메일 백업러",
      emoji: "📮",
      cardTag: "기억은 메일로 남긴다",
      tagline: "구두 지시는 기억이 아니라 메일로 남깁니다.",
      summary:
        "누가 언제 뭐라고 했는지, 담당이 누구인지, 마감이 언제인지 문서로 남긴다. 귀찮은 사람으로 보일 수 있지만, 일이 터지면 팀에서 제일 먼저 찾는 사람도 당신이다.",
      traits: ["“메일로 정리 부탁드려요”", "담당·마감 기록", "회의록 작성 담당"],
      match: "clockout",
      rival: "meeting"
    },
    coffee: {
      id: "coffee",
      name: "커피 수혈러",
      emoji: "☕",
      cardTag: "출근의 이유는 점심과 커피",
      tagline: "출근의 이유는 점심과 커피입니다.",
      summary:
        "‘점심 뭐 먹지?’가 하루 최대 고민이고, 커피 한 잔으로 오후를 버틴다. 일 얘기는 그만하고 싶지만 점심 메뉴 추천은 열정적이다. 퇴근하면 카페인 잔상 때문에 잠이 늦게 온다.",
      traits: ["하루 커피 2잔 이상", "점심 메뉴 진지 고민", "탕비실 단골"],
      match: "reactor",
      rival: "evidence"
    },
    radar: {
      id: "radar",
      name: "눈치 백단 생존러",
      emoji: "🦊",
      cardTag: "팀장님 표정이 오늘의 날씨",
      tagline: "팀장님 표정이 오늘의 날씨입니다.",
      summary:
        "상사의 온라인 상태와 말투, 단체방 분위기로 오늘의 위험도를 먼저 읽는다. 위기를 남보다 먼저 피하고, 회식 중간에 조용히 사라지는 타이밍도 완벽하다. 다만 가끔 너무 눈치를 보느라 지친다.",
      traits: ["팀장님 표정 체크", "위기 회피가 빠름", "중간에 조용히 퇴장"],
      match: "reactor",
      rival: "slime"
    }
  },
  relatedTools: [
    {
      href: "../salary-calculator.html?utm_source=viral_tests&utm_medium=result&utm_campaign=office",
      emoji: "💴",
      title: "연봉·월급 실수령액 계산기",
      desc: "2026년 4대보험·간이세액표 기준, 세후 실수령액 확인"
    },
    {
      href: "../severance-calculator.html?utm_source=viral_tests&utm_medium=result&utm_campaign=office",
      emoji: "📦",
      title: "퇴직금 계산기",
      desc: "입사일·퇴사일·최근 3개월 급여로 예상 퇴직금 계산"
    }
  ],
  otherTests: [
    { href: "spending-test.html", emoji: "💸", title: "나의 소비·재테크 흑우력 테스트", sub: "배달비 역전 전략가부터 연말정산 벼락치기러까지 8유형" },
    { href: "dopamine-test.html", emoji: "🌙", title: "2027 갓생·도파민 밸런스 테스트", sub: "4가지 밸런스 지표와 2027 한 줄 처방전" },
    { href: "index.html", emoji: "🗂️", title: "테스트 모음 허브", sub: "3종 테스트 한눈에 보기" }
  ]
};
