// 섬강고등학교 2026 학술제 기본 데이터 (구글 시트 실시간 연동)
const DEFAULT_GAS_URL = "https://script.google.com/macros/s/AKfycbw3Yrnw8aFeA5fpg0y40FphqeaKV91M7Z0sLnLQdBcnZxc0ieEmetasKogtYLhIRSZzJA/exec";
const ADMIN_ID = "tjarkdrhrytk";

// 외부 초청 강사 강좌 목록 (학술제 학생 발표팀과 별개 — 관리자 패널 또는 시트 '강좌' 탭에서 추가/수정)
const INITIAL_LECTURES = [];

// 학술제 당일 시간표 (2026-12-24)
const INITIAL_SCHEDULE = [
  { id: 1, category: "준비", start: "08:40", end: "08:50", title: "발표자 발표 준비, 활동지 배부, 발표장소 확인", room: "각 반 / 발표장소", detail: "발표자는 발표 자료를 세팅하고, 전체 학생은 활동지 수령 및 본인 장소를 확인합니다." },
  { id: 2, category: "이동", start: "08:50", end: "09:00", title: "오전 선택 강좌 장소 이동", room: "각 장소", detail: "사전 신청한 외부 초청 강좌 장소로 이동합니다." },
  { id: 3, category: "초청 강좌", start: "09:00", end: "09:25", title: "오전 자유선택 강좌 세션 1", room: "각 강좌 장소", detail: "출석체크 5분 · 강연 및 질의응답\n사전 신청한 외부 초청 강사의 강좌를 수강합니다." },
  { id: 4, category: "초청 강좌", start: "09:25", end: "09:50", title: "오전 자유선택 강좌 세션 2", room: "각 강좌 장소", detail: "출석체크 5분 · 강연 및 질의응답" },
  { id: 5, category: "이동", start: "09:50", end: "10:00", title: "장소 이동", room: "각 장소", detail: "다음 강좌 장소로 이동합니다." },
  { id: 6, category: "초청 강좌", start: "10:00", end: "10:25", title: "오전 자유선택 강좌 세션 3", room: "각 강좌 장소", detail: "출석체크 5분 · 강연 및 질의응답" },
  { id: 7, category: "초청 강좌", start: "10:25", end: "10:50", title: "오전 자유선택 강좌 세션 4", room: "각 강좌 장소", detail: "출석체크 5분 · 강연 및 질의응답" },
  { id: 8, category: "이동", start: "10:50", end: "11:00", title: "갤러리워크 이동", room: "교내 장소", detail: "포스터 갤러리 워크 장소로 이동합니다." },
  { id: 9, category: "갤러리워크", start: "11:00", end: "12:00", title: "포스터 갤러리 워크 활동", room: "교내 장소", detail: "포스터를 제출한 학생들은 포스터 앞에서 대기하며 관람 학생들에게 탐구 내용을 설명합니다." },
  { id: 10, category: "추수활동", start: "12:00", end: "12:30", title: "교실 추수활동", room: "각 반", detail: "각 반 교실에서 활동지 정리 및 추수활동을 진행합니다." },
  { id: 11, category: "점심", start: "12:30", end: "13:20", title: "점심시간", room: "급식실", detail: "점심 식사 및 휴식 시간입니다." },
  { id: 12, category: "전체발표 세션", start: "13:20", end: "13:30", title: "체육관 이동", room: "B1 체육관", detail: "전체발표 세션 참석을 위해 지하 1층 체육관으로 이동합니다." },
  { id: 13, category: "전체발표 세션", start: "13:30", end: "15:00", title: "전체 학술 발표", room: "B1 체육관", detail: "체육관에서 전체 발표 진행 (리허설 및 탐구 완성도로 선발된 4~5팀 발표)." },
  { id: 14, category: "종례", start: "15:00", end: "15:30", title: "교실 이동 및 종례", room: "각 반", detail: "학급 교실로 이동하여 종례 후 귀가합니다." }
];

// 학술제 준비 일정
const PREP_SCHEDULE = [
  { date: "12월 15일 (화)", title: "발표팀 확정", detail: "교사 당 1~2팀 발표팀 확정, 나머지 학생은 포스터 제작(갤러리워크 참가). 확정된 발표팀 대표학생 채팅방 구성." },
  { date: "12월 18일 (금)", title: "1차 리허설 & 자유선택 강좌 신청 구글폼 배포", detail: "전체발표 팀 선발 리허설(캔바 프레젠테이션). 전체 학생 구글폼으로 2개 분야 선택(미답변 시 무작위 배정)." },
  { date: "12월 20일 (일)", title: "포스터 제출", detail: "캔바 포스터 A2 제작(탐구 배경-과정-결과 포함) 후 [PDF 인쇄] 다운로드하여 구글폼으로 제출." },
  { date: "12월 23일 (수)", title: "전체세션 발표팀 리허설", detail: "체육관 전체발표 선발팀 최종 리허설." },
  { date: "12월 24일 (목)", title: "2026 섬강고등학교 학술제 당일", detail: "오전 외부 초청 강좌 → 갤러리워크 → 오후 전체발표 세션." }
];

// 51개 학생 발표팀 실제 데이터 (이름 제외, 학번만 표시)
const INITIAL_TEAMS = [
  { id: "T01", grade: "1학년", name: "에코 엔지니어 (Eco Engineers)", teacher: "고주영", topic: "친환경 소재를 활용한 단열 상자의 설계 및 성능평가 (스티로폼 상자 대체)", members: ["10402","10403","10414"], field: "공학, 환경", session: "추후 배정", room: "추후 배정", bg: "", method: "", effect: "", fileUrl: "" },
  { id: "T02", grade: "2학년", name: "sg 레인저", teacher: "고주영", topic: "학교 엘리베이터 사용환경 개선을 위한 권한 인증 기기 확대 설치 프로젝트", members: ["20117","20510","20525"], field: "공학(임베디드시스템)", session: "추후 배정", room: "추후 배정", bg: "", method: "", effect: "", fileUrl: "" },
  { id: "T03", grade: "1학년", name: "박정민팀", teacher: "곽유나", topic: "이차함수를 활용한 운동화 에어쿠션 및 서스펜션의 충격량 완화 및 탄성 에너지 흡수 구조 분석", members: ["10513"], field: "물리", session: "추후 배정", room: "추후 배정", bg: "", method: "", effect: "", fileUrl: "" },
  { id: "T04", grade: "1학년", name: "아이(i)쿠", teacher: "곽유나", topic: "복소수 곱셈 연산을 활용한 2D 공간 회전 원리 탐구 및 픽셀 시뮬레이터를 통한 실제적 검증", members: ["10627","10230"], field: "수학", session: "추후 배정", room: "추후 배정", bg: "", method: "", effect: "", fileUrl: "" },
  { id: "T05", grade: "2학년", name: "훈민정음", teacher: "권선영", topic: "OTT 자막 오역의 유형과 원인 분석 및 개선 방안", members: ["20914","20326","20512","20908"], field: "언어", session: "추후 배정", room: "추후 배정", bg: "", method: "", effect: "", fileUrl: "" },
  { id: "T06", grade: "1학년", name: "손상 예방 센터", teacher: "김상근", topic: "완충재 겹수에 따른 점토 모형의 패임 깊이 비교와 낙상 손상 예방법", members: ["10218","10221","10222"], field: "물리", session: "추후 배정", room: "추후 배정", bg: "", method: "", effect: "", fileUrl: "" },
  { id: "T07", grade: "1학년", name: "높낮이 조절 시급하조", teacher: "김상근", topic: "책상과 의자의 높이는 청소년의 척추 건강과 신체 부담에 어떤 영향을 미칠까?", members: ["10711","10719"], field: "보건", session: "추후 배정", room: "추후 배정", bg: "", method: "", effect: "", fileUrl: "" },
  { id: "T08", grade: "2학년", name: "뉴런에서 행동까지", teacher: "김상근", topic: "행동 변화와 뇌가소성: 15일 행동 기록의 신경생리학적 해석과 기능 회복으로의 확장", members: ["20118"], field: "생명과학", session: "추후 배정", room: "추후 배정", bg: "", method: "", effect: "", fileUrl: "" },
  { id: "T09", grade: "1학년", name: "방탄소년단", teacher: "김상근", topic: "일반인이 쓰는 GIS와 군용 GIS의 차이점", members: ["11008","11012","10925","10514","10907"], field: "지리", session: "추후 배정", room: "추후 배정", bg: "", method: "", effect: "", fileUrl: "" },
  { id: "T10", grade: "연합", name: "NEURO:On — 잠들지 못하는 우리의 밤과, 뇌 속에서 켜지는 작은 불빛에 대하여", teacher: "김선화", topic: "왜 밤에 스마트폰을 보면 잠이 안 올까? 광유전학 원리 분석 및 과학적 실증", members: ["20409","10327"], field: "생명과학", session: "추후 배정", room: "추후 배정", bg: "", method: "", effect: "", fileUrl: "" },
  { id: "T11", grade: "연합", name: "계면 어때?", teacher: "김선화", topic: "계면활성제와 세포막 모델의 상호작용 탐구 — 인지질 모델의 탁도 변화, 단백질 발색 반응 및 pH 측정을 중심으로", members: ["20125","10609"], field: "화학", session: "추후 배정", room: "추후 배정", bg: "", method: "", effect: "", fileUrl: "" },
  { id: "T12", grade: "1학년", name: "사범대", teacher: "김승훈", topic: "생성형 AI가 학습자주성에 미치는 영향", members: ["10220","10526"], field: "교육", session: "추후 배정", room: "추후 배정", bg: "", method: "", effect: "", fileUrl: "" },
  { id: "T13", grade: "1학년", name: "Y.E.S", teacher: "김완수", topic: "지역 간 격차가 교육격차에 미치는 영향 분석 및 경영·교육·행정 융합을 통한 복합도서관 대안 모색", members: ["10324","10323","10408"], field: "교육", session: "추후 배정", room: "추후 배정", bg: "", method: "", effect: "", fileUrl: "" },
  { id: "T14", grade: "1학년", name: "Being 수(水)", teacher: "김완수", topic: "신뢰와 편견은 어떻게 생산되는가? (음용수의 선택 과정을 중심으로)", members: ["11015","11020"], field: "사회", session: "추후 배정", room: "추후 배정", bg: "", method: "", effect: "", fileUrl: "" },
  { id: "T15", grade: "1학년", name: "Social Light", teacher: "김완수", topic: "우리 동네 공공시설은 어떻게 결정되는가? (가로등, 벤치의 조달 기준과 주민 참여, 장소 적합성 분석)", members: ["11017","11019","11021"], field: "사회", session: "추후 배정", room: "추후 배정", bg: "", method: "", effect: "", fileUrl: "" },
  { id: "T16", grade: "연합", name: "방글라데시의 북극곰", teacher: "김완수", topic: "기후변화 시뮬레이션을 통한 기후난민 발생 가능성 예측과 사회적 대응 방안 탐구", members: ["10612","10613","20317","20803","20924"], field: "지리, 환경", session: "추후 배정", room: "추후 배정", bg: "", method: "", effect: "", fileUrl: "" },
  { id: "T17", grade: "2학년", name: "활주로", teacher: "김유순", topic: "항공교통 분야의 진로 인식 개선을 위한 교육 방법별 학습 효과 비교 연구", members: ["20212","20302"], field: "교육", session: "추후 배정", room: "추후 배정", bg: "", method: "", effect: "", fileUrl: "" },
  { id: "T18", grade: "2학년", name: "시냅스랩", teacher: "김유순", topic: "도파민의 화학적 특성과 동물의 보상 학습 및 인공 신경 조직의 기능 모사에 대한 탐구", members: ["20615","20711"], field: "생명과학", session: "추후 배정", room: "추후 배정", bg: "", method: "", effect: "", fileUrl: "" },
  { id: "T19", grade: "2학년", name: "Seomgang eagles", teacher: "김유순", topic: "매립지 공항의 지반 침하는 착륙 안전에 어떤 영향을 줄까?", members: ["20210","20810","20827"], field: "지구과학", session: "추후 배정", room: "추후 배정", bg: "", method: "", effect: "", fileUrl: "" },
  { id: "T20", grade: "1학년", name: "13", teacher: "김태훈", topic: "학교 경제 교육은 청소년의 실제 경제 생활에 얼마나 도움이 되는가?", members: ["10318","10320","10325"], field: "사회", session: "추후 배정", room: "추후 배정", bg: "", method: "", effect: "", fileUrl: "" },
  { id: "T21", grade: "2학년", name: "윤성경", teacher: "김태훈", topic: "제주 방언의 언어학적 특징 및 보존 방안 탐구", members: ["20815"], field: "언어", session: "추후 배정", room: "추후 배정", bg: "", method: "", effect: "", fileUrl: "" },
  { id: "T22", grade: "1학년", name: "렌즈랩(Lens Lab)", teacher: "김혜의", topic: "청소년 콘택트렌즈 착용 및 관리 시 흔히 하는 3가지 실수가 렌즈 변형과 눈 건강에 미치는 영향 탐구: 청소년 눈건강 인식 개선 및 교육자료 개발", members: ["10204","10508","10806"], field: "보건", session: "추후 배정", room: "추후 배정", bg: "", method: "", effect: "", fileUrl: "" },
  { id: "T23", grade: "2학년", name: "골든타임 지킴이", teacher: "김혜의", topic: "또래교육과 영상교육의 심폐소생술 교육효과 비교", members: ["20225","20327","20423","20620","20627","20710","20808","20918"], field: "보건", session: "추후 배정", room: "추후 배정", bg: "", method: "", effect: "", fileUrl: "" },
  { id: "T24", grade: "1학년", name: "세포가 간호해(흡연 시 세포가 간곡히 호소해)", teacher: "김혜의", topic: "담배의 DNA 손상과 암 발생 메커니즘: 청소년 흡연의 건강상 위험과 간호", members: ["10317","10715","10724"], field: "생명과학", session: "추후 배정", room: "추후 배정", bg: "", method: "", effect: "", fileUrl: "" },
  { id: "T25", grade: "1학년", name: "속 편한 사람들", teacher: "노준호", topic: "카페인 섭취에 따른 펩신 분해율 및 심박·혈압 변화 비교와 대체 음료 탐색", members: ["10212","10427","10529","10822","11009"], field: "생명과학", session: "추후 배정", room: "추후 배정", bg: "", method: "", effect: "", fileUrl: "" },
  { id: "T26", grade: "연합", name: "위(胃)하여", teacher: "노준호", topic: "위, 장 모사 pH 조건에 따른 위장약의 붕해 및 산 중화 특성 비교와 작용 기전 기반 개선 방안 탐구", members: ["20118","10423","10712"], field: "생명과학", session: "추후 배정", room: "추후 배정", bg: "", method: "", effect: "", fileUrl: "" },
  { id: "T27", grade: "1학년", name: "초사이희원", teacher: "박지숙", topic: "동일한 크기의 이익과 손실에 대한 인간의 심리적 반응 차이 분석", members: ["10223","10729"], field: "사회", session: "추후 배정", room: "추후 배정", bg: "", method: "", effect: "", fileUrl: "" },
  { id: "T28", grade: "2학년", name: "VIC TEAM", teacher: "손승리", topic: "블룸의 인지적 영역 6단계를 적용한 단계별 평가 문항 개발과 오수벨의 선행조직자 이론을 기반한 교수법의 효과 및 현장 적용 탐구", members: ["20616","20209","20323","20408","20527","20813"], field: "교육", session: "추후 배정", room: "추후 배정", bg: "", method: "", effect: "", fileUrl: "" },
  { id: "T29", grade: "2학년", name: "에듀로그", teacher: "송은지", topic: "원주 기업도시의 교육환경 실태와 개선 방안 탐구", members: ["20818","20323","20408"], field: "교육", session: "추후 배정", room: "추후 배정", bg: "", method: "", effect: "", fileUrl: "" },
  { id: "T30", grade: "1학년", name: "마음 이음", teacher: "송은지", topic: "학업스트레스를 겪는 고등학생을 위한 AI 심리상담 플랫폼 개발", members: ["10728","10330"], field: "인공지능, 심리", session: "추후 배정", room: "추후 배정", bg: "", method: "", effect: "", fileUrl: "" },
  { id: "T31", grade: "1학년", name: "오르비탈 (orbital)", teacher: "신민기", topic: "동일한 점이 서로 다른 위도에서 같은 질량의 탐사선을 발사할 때의 차이 탐구", members: ["10417","10605","10803"], field: "지구과학", session: "추후 배정", room: "추후 배정", bg: "", method: "", effect: "", fileUrl: "" },
  { id: "T32", grade: "1학년", name: "리포랩", teacher: "신민기", topic: "물과 기름의 분배 실험을 통한 약물의 친지질성과 뇌혈관장벽(BBB) 통과 가능성", members: ["10110","10129","11018"], field: "화학", session: "추후 배정", room: "추후 배정", bg: "", method: "", effect: "", fileUrl: "" },
  { id: "T33", grade: "1학년", name: "응답하라 채점기준", teacher: "용석찬", topic: "서·논술형 평가에서 채점 기준표의 구체성에 따른 채점 신뢰도 비교", members: ["10716","10426"], field: "교육", session: "추후 배정", room: "추후 배정", bg: "", method: "", effect: "", fileUrl: "" },
  { id: "T34", grade: "2학년", name: "MANGOS", teacher: "유혁", topic: "언어모델(LLM) 뉴런의 해석과 인과 검증", members: ["20412","20503","20509","20816"], field: "인공지능", session: "추후 배정", room: "추후 배정", bg: "", method: "", effect: "", fileUrl: "" },
  { id: "T35", grade: "1학년", name: "베리타스", teacher: "유혁", topic: "2D 게임의 좌표 계산과 충돌 판정 알고리즘 원리 탐구", members: ["10117","10319"], field: "정보기술", session: "추후 배정", room: "추후 배정", bg: "", method: "", effect: "", fileUrl: "" },
  { id: "T36", grade: "연합", name: "New World Order", teacher: "유혁", topic: "양자컴퓨터의 작동원리와 미래 보안체계 변화, 양자암호통신 기술의 가능성과 한계 및 양자내성 암호 탐구", members: ["20517","20426","10524"], field: "정보기술", session: "추후 배정", room: "추후 배정", bg: "", method: "", effect: "", fileUrl: "" },
  { id: "T37", grade: "1학년", name: "144 kg", teacher: "이보림", topic: "비만 치료제가 나타난 배경과 원리를 분석하여 천연 위고비 제작해보기", members: ["10114","10528","10919"], field: "생명과학", session: "추후 배정", room: "추후 배정", bg: "", method: "", effect: "", fileUrl: "" },
  { id: "T38", grade: "2학년", name: "ADC", teacher: "이보림", topic: "효소 반응을 이용한 항체-약물 접합체(ADC)의 표적 약물 방출 원리 탐구 및 이해를 돕는 설명 도구 제작", members: ["20202","20702"], field: "생명과학", session: "추후 배정", room: "추후 배정", bg: "", method: "", effect: "", fileUrl: "" },
  { id: "T39", grade: "2학년", name: "Colloid (콜로이드)", teacher: "이보림", topic: "은 나노 입자 합성 실험", members: ["20223","20523"], field: "화학", session: "추후 배정", room: "추후 배정", bg: "", method: "", effect: "", fileUrl: "" },
  { id: "T40", grade: "2학년", name: "산사람들 (임시)", teacher: "이보림", topic: "아스피린의 역합성", members: ["20421","20407"], field: "화학", session: "추후 배정", room: "추후 배정", bg: "", method: "", effect: "", fileUrl: "" },
  { id: "T41", grade: "2학년", name: "모이스처", teacher: "이보림", topic: "분자요리 기법을 응용한 캡슐형 수분 에센스 제조 및 보존성 연구", members: ["20119","20318","20828","20919"], field: "화학", session: "추후 배정", room: "추후 배정", bg: "", method: "", effect: "", fileUrl: "" },
  { id: "T42", grade: "2학년", name: "범 내려온다, 플라스틱 내려온다", teacher: "이보림", topic: "전기 응집 과정에서 농도와 전하량과 미세플라스틱 제거율의 관계", members: ["20116","20505","20601","20727"], field: "화학, 환경", session: "추후 배정", room: "추후 배정", bg: "", method: "", effect: "", fileUrl: "" },
  { id: "T43", grade: "1학년", name: "먼작귀", teacher: "이서영", topic: "인스타그램/유튜브 뼈말라 콘텐츠는 청소년의 건강 인식 형성에 어떤 영향을 미치는가?", members: ["10502","10903","10505","10611","10429"], field: "사회, 미디어", session: "추후 배정", room: "추후 배정", bg: "", method: "", effect: "", fileUrl: "" },
  { id: "T44", grade: "2학년", name: "AI 빅브라더 주식회사", teacher: "이서영", topic: "AI를 활용한 범죄예측은 시민의 안전을 위한 기술인가 아니면 새로운 권력의 빅브라더인가?", members: ["20322","20513","20705","20714"], field: "사회, 윤리", session: "추후 배정", room: "추후 배정", bg: "", method: "", effect: "", fileUrl: "" },
  { id: "T45", grade: "2학년", name: "인공지능 심화", teacher: "이서영", topic: "AGI 시대(특이점 이후)와 사회구조", members: ["20412","20401","20509","20506"], field: "인공지능", session: "추후 배정", room: "추후 배정", bg: "", method: "", effect: "", fileUrl: "" },
  { id: "T46", grade: "1학년", name: "눈사람", teacher: "이수민", topic: "천연물 첨가에 따른 염화칼슘의 제설 효과 및 철 부식 방지 효과비교", members: ["10814","10713"], field: "화학", session: "추후 배정", room: "추후 배정", bg: "", method: "", effect: "", fileUrl: "" },
  { id: "T47", grade: "1학년", name: "치카치카", teacher: "이수민", topic: "치아우식 예방과 관련된 산 생성 및 치약의 산 중화 능력 탐구", members: ["10912","10922"], field: "화학", session: "추후 배정", room: "추후 배정", bg: "", method: "", effect: "", fileUrl: "" },
  { id: "T48", grade: "1학년", name: "아침햇살", teacher: "조아름", topic: "아침 운동과 아침 식사에 따른 기억력 영향", members: ["10817","10823","10510"], field: "교육", session: "추후 배정", room: "추후 배정", bg: "", method: "", effect: "", fileUrl: "" },
  { id: "T49", grade: "1학년", name: "참교육", teacher: "지현주", topic: "정보처리 이론을 바탕으로 분석한 가장 효과적인 학습 방법은 무엇이고, AI가 학습 과정을 대신하는 시대에서 교육의 역할은 무엇인가?", members: ["10913","10914","10915"], field: "교육", session: "추후 배정", room: "추후 배정", bg: "", method: "", effect: "", fileUrl: "" },
  { id: "T50", grade: "1학년", name: "역사킹왕짱", teacher: "지현주", topic: "직지 환수를 위한 사회적 공감대 형성과 국제협력 방안 탐구 — 외규장각 의궤 반환 사례와 비교하여", members: ["10326","10430"], field: "역사", session: "추후 배정", room: "추후 배정", bg: "", method: "", effect: "", fileUrl: "" },
  { id: "T51", grade: "2학년", name: "공간이음", teacher: "최수지", topic: "AI를 활용한 3D 학교 공간 시뮬레이션 게임 제작 및 공간 활용 방안 제안", members: ["20707","20722","20826"], field: "인공지능, 디자인", session: "추후 배정", room: "추후 배정", bg: "", method: "", effect: "", fileUrl: "" }
];
