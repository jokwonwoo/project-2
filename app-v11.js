// 섬강고등학교 2026 학술제 메인 앱 (TDS v11)
// TEAMS loaded from teams-v11.js
const ALL_FIELDS = ["공학", "교육", "디자인", "물리", "미디어", "보건", "사회", "생명과학", "수학", "심리", "언어", "역사", "윤리", "인공지능", "정보기술", "지구과학", "지리", "화학", "환경"];
const MAP_IMAGES = { "1F": "1f.png", "2F": "2f.png", "3F": "3f.png", "4F": "4f.png" };
const FLOOR_TITLES = {
  "B1": "B1 · 체육관",
  "1F": "1F · 지음도서관·행정실",
  "2F": "2F · 본교무실·특별실",
  "3F": "3F · 1학년 교실",
  "4F": "4F · 2학년 교실"
};

const SHEET_ID_LIVE = "1OF63vi1yIuSDfGyckqBpn7jgHQXIpDxNH7DcrLBZFxI";
const LS_USER = "sg_v11_user";
const LS_PW = "sg_v11_passwords";
const LS_QNA = "sg_v11_qna";

let loggedInId = localStorage.getItem(LS_USER) || "";
let savedPasswords = {};
try { savedPasswords = JSON.parse(localStorage.getItem(LS_PW) || "{}"); } catch(e) {}

const TEST_COURSES_20931 = [
  { slot: "선택 강좌 1", time: "09:00 ~ 09:25", name: "AI 시대의 진로와 윤리 (테스트)", place: "1F 지음도서관", teacher: "김민수 강사", desc: "20931 테스트 계정 로그인 시 표시되는 샘플 강좌입니다." },
  { slot: "선택 강좌 2", time: "09:25 ~ 09:50", name: "양자 컴퓨터 쉽게 이해하기 (테스트)", place: "4F 계단형 강의실", teacher: "이섬강 연구원", desc: "구글 스프레드시트 학번별 1~4교시 선택 강좌가 자동 매칭됩니다." },
  { slot: "선택 강좌 3", time: "10:00 ~ 10:25", name: "도시 건축과 친환경 에너지 (테스트)", place: "2F 상상마당", teacher: "박건축 소장", desc: "카드를 누르면 중앙 팝업으로 상세 안내가 열립니다." },
  { slot: "선택 강좌 4", time: "10:25 ~ 10:50", name: "데이터로 읽는 현대 경제 (테스트)", place: "3F PBL실", teacher: "최경제 교수", desc: "실제 행사 당일 학생별 신청 결과에 따라 표시됩니다." }
];

const LIVE_SELECTIONS = { "20931": TEST_COURSES_20931 };

let currentFloor = "4F";
let selectedField = "전체";
let activeScreenName = "home";
let currentQnaCourse = "";

function isValidAccount(id) {
  if (id === "tjarkdrhrytk" || id === "20931") return true;
  if (!/^[12][0-9]{4}$/.test(id)) return false;
  const grade = parseInt(id[0], 10);
  const cls = parseInt(id.slice(1, 3), 10);
  const num = parseInt(id.slice(3, 5), 10);
  if (grade === 1) return cls >= 1 && cls <= 10 && num >= 1 && num <= 30;
  if (grade === 2) return cls >= 1 && cls <= 9 && num >= 1 && num <= 30;
  return false;
}

function currentId() { return loggedInId || ""; }
function getCurrentCourses() { return LIVE_SELECTIONS[currentId()] || []; }

function handleLogin(e) {
  e.preventDefault();
  const id = document.getElementById("loginId").value.trim();
  const pw = document.getElementById("loginPw").value.trim();
  const err = document.getElementById("loginErr");
  if (!isValidAccount(id)) {
    err.textContent = "등록되지 않은 학번입니다. (예: 10101)";
    err.style.display = "block";
    return;
  }
  const expectedPw = savedPasswords[id] || id;
  if (pw !== expectedPw) {
    err.textContent = "비밀번호가 일치하지 않습니다.";
    err.style.display = "block";
    return;
  }
  err.style.display = "none";
  loggedInId = id;
  localStorage.setItem(LS_USER, id);
  enterLiveApp();
}

function handleLogout() {
  loggedInId = "";
  localStorage.removeItem(LS_USER);
  document.getElementById("appShell").classList.add("hidden-el");
  document.getElementById("loginScreen").classList.remove("hidden-el");
  document.getElementById("loginPw").value = "";
}

function enterLiveApp() {
  document.getElementById("loginScreen").classList.add("hidden-el");
  document.getElementById("appShell").classList.remove("hidden-el");
  const id = currentId();
  const label = id === "tjarkdrhrytk" ? "교사 관리자" : id;
  document.getElementById("acctBtn").textContent = label;
  document.getElementById("subAcctBtn").textContent = label;
  document.getElementById("heroGreet").textContent = label + "님, 즐거운 학술제 되세요!";
  goScreen("home");
  renderCourses();
  renderTeams();
  selectFloor("4F");
  renderQna();
  syncFromGoogleSheetLive();
}

function updateClock() {
  const now = new Date();
  const days = ["일", "월", "화", "수", "목", "금", "토"];
  const y = now.getFullYear(), m = now.getMonth() + 1, d = now.getDate(), w = days[now.getDay()];
  const hh = String(now.getHours()).padStart(2, "0");
  const mm = String(now.getMinutes()).padStart(2, "0");
  const ss = String(now.getSeconds()).padStart(2, "0");
  const elD = document.getElementById("heroDate");
  const elT = document.getElementById("heroTime");
  if (elD) elD.textContent = `${y}년 ${m}월 ${d}일 (${w})`;
  if (elT) elT.textContent = `${hh}:${mm}:${ss}`;
}
setInterval(updateClock, 1000);
updateClock();

function handleSubBack() {
  if (activeScreenName === "qna-all") goScreen("qna");
  else goScreen("home");
}

function goScreen(name) {
  activeScreenName = name;
  if (name === "qna") renderQna();
  document.querySelectorAll(".screen").forEach(s => s.classList.remove("active"));
  const target = document.getElementById("screen-" + name);
  if (target) target.classList.add("active");
  const isHome = name === "home";
  document.getElementById("homeTopbar").style.display = isHome ? "flex" : "none";
  document.getElementById("subTopbar").style.display = isHome ? "none" : "flex";
  const titles = { schedule: "일정표", teams: "학생발표팀 계획서", map: "학교지도", qna: "강좌 질의응답", "qna-all": "강좌별 질의응답" };
  if (!isHome) document.getElementById("subTitle").textContent = titles[name] || "";
  window.scrollTo(0, 0);
}

function renderCourses() {
  const list = getCurrentCourses();
  const badge = document.getElementById("homeCourseBadge");
  if (badge) badge.textContent = list.length ? `${list.length}개 선택` : "미선택";

  const makeCards = (showTeacher) => list.length
    ? list.map((c, i) => `
        <div class="course-card" onclick="openCourseModal(${i})">
          <div class="course-top">
            <span class="slot-pill">${c.slot}</span>
            <span class="course-time">${c.time}</span>
          </div>
          <div class="course-title">${c.name}</div>
          <div class="course-sub">📍 ${c.place} <span>· ${showTeacher ? c.teacher : "눌러서 상세 보기"}</span></div>
        </div>
      `).join("")
    : [1,2,3,4].map(n => `
        <div class="course-card empty">
          <div class="course-top"><span class="slot-pill">선택 강좌 ${n}</span></div>
          <div class="course-empty-msg">선택한 강좌가 없습니다.</div>
        </div>
      `).join("");

  document.getElementById("homeCourseList").innerHTML = makeCards(false);
  document.getElementById("scheduleCourseList").innerHTML = makeCards(true);
}

function formatMemberIds(raw) {
  const digits = String(raw || "").replace(/[^0-9]/g, "");
  if (digits.length >= 5 && digits.length % 5 === 0) return digits.match(/.{1,5}/g).join(", ");
  return String(raw || "").split(/[\s,]+/).filter(Boolean).join(", ");
}

function openCourseModal(idx) {
  const c = getCurrentCourses()[idx];
  if (!c) return;
  const safeName = c.name.replace(/'/g, "\\'");
  document.getElementById("modalContent").innerHTML = `
    <span class="badge badge-field" style="margin-bottom:8px;">${c.slot} · ${c.time}</span>
    <div class="modal-title">${c.name}</div>
    <div class="modal-row"><div class="modal-key">장소</div>${c.place}</div>
    <div class="modal-row"><div class="modal-key">강사</div>${c.teacher}</div>
    <div class="modal-row"><div class="modal-key">간략한 설명</div>${c.desc}</div>
    <div style="display:grid; grid-template-columns:1fr 1fr; gap:8px; margin-top:14px;">
      <button onclick="goToCourseQna('${safeName}')" style="padding:13px; border-radius:12px; border:none; background:#E8F3FF; color:#1B64DA; font-size:14px; font-weight:700; cursor:pointer;">💬 이 강좌 Q&amp;A</button>
      <button class="modal-close" style="margin-top:0;" onclick="closeModal()">확인</button>
    </div>
  `;
  document.getElementById("modalBackdrop").classList.add("open");
}

function openPwModal() {
  document.getElementById("modalContent").innerHTML = `
    <div class="modal-title">비밀번호 변경</div>
    <div class="modal-row">
      <div class="modal-key">현재 로그인 계정</div>
      <strong>${currentId()}</strong>
    </div>
    <div class="modal-row">
      <div class="modal-key">새 비밀번호 (4자 이상)</div>
      <input id="newPwInput" type="password" placeholder="새 비밀번호 입력" style="width:100%; padding:11px; border:1px solid #E5E8EB; border-radius:10px; font-size:14px; margin-top:4px;" />
    </div>
    <div style="display:grid; grid-template-columns:1fr 1fr; gap:8px; margin-top:14px;">
      <button onclick="closeModal()" style="padding:13px; border-radius:12px; border:none; background:#F2F4F6; color:#4E5968; font-size:14px; font-weight:700; cursor:pointer;">취소</button>
      <button onclick="saveNewPassword()" style="padding:13px; border-radius:12px; border:none; background:#3182F6; color:#FFF; font-size:14px; font-weight:700; cursor:pointer;">변경하기</button>
    </div>
  `;
  document.getElementById("modalBackdrop").classList.add("open");
}

function saveNewPassword() {
  const v = (document.getElementById("newPwInput") || {}).value || "";
  if (v.trim().length < 4) { alert("비밀번호는 4자 이상 입력해 주세요."); return; }
  savedPasswords[currentId()] = v.trim();
  localStorage.setItem(LS_PW, JSON.stringify(savedPasswords));
  closeModal();
  alert("비밀번호가 변경되었습니다.");
}

function closeModal() {
  document.getElementById("modalBackdrop").classList.remove("open");
}

// ===== 학생 발표팀 & 계획서 + 원형 휠 =====
function renderTeams() {
  const q = (document.getElementById("teamSearch").value || "").trim().toLowerCase();
  document.getElementById("searchClear").classList.toggle("show", q.length > 0);
  document.getElementById("resetFilterBtn").style.display = (selectedField !== "전체" || q) ? "inline" : "none";

  const filtered = TEAMS.filter(t => {
    const matchField = selectedField === "전체" || t.fields.includes(selectedField);
    if (!matchField) return false;
    if (!q) return true;
    return [t.name, t.topic, t.members, t.teacher, t.fieldRaw, t.grade].join(" ").toLowerCase().includes(q);
  });

  document.getElementById("resultSummary").innerHTML = `총 <strong>${filtered.length}</strong>개 팀`;
  const grid = document.getElementById("teamGrid");
  if (!filtered.length) {
    grid.innerHTML = `<div class="card" style="grid-column:1/-1; text-align:center; color:#8B95A1; padding:32px 16px;">검색 결과가 없습니다.</div>`;
    return;
  }
  grid.innerHTML = filtered.map(t => `
    <button class="team-tile" onclick="openTeamModal(${t.id})">
      <div class="team-tile-title ${t.name.length > 16 ? 'long' : ''}">${t.name}</div>
      <div class="team-tile-field">${t.fieldRaw}</div>
    </button>
  `).join("");
}

function clearSearch() {
  document.getElementById("teamSearch").value = "";
  renderTeams();
}

function resetFilters() {
  selectedField = "전체";
  document.getElementById("teamSearch").value = "";
  updateWheelTrigger();
  renderTeams();
}

function openTeamModal(id) {
  const t = TEAMS.find(x => x.id === id);
  if (!t) return;
  document.getElementById("modalContent").innerHTML = `
    <div style="margin-bottom:8px;">
      <span class="badge badge-grade">${t.grade}</span>
      <span class="badge badge-field">${t.fieldRaw}</span>
    </div>
    <div class="modal-title">${t.name}</div>
    <div class="modal-row"><div class="modal-key">탐구 주제</div>${t.topic}</div>
    <div class="modal-row"><div class="modal-key">참여 학번</div>${formatMemberIds(t.members)}</div>
    <div class="modal-row"><div class="modal-key">지도교사</div>${t.teacher} 선생님</div>
    <div class="modal-row"><div class="modal-key">팀 계획서</div><span style="color:#8B95A1;">계획서 자료 취합 후 반영 예정</span></div>
    <button class="modal-close" onclick="closeModal()">닫기</button>
  `;
  document.getElementById("modalBackdrop").classList.add("open");
}

// ===== 지도 =====
function selectFloor(floor) {
  currentFloor = floor;
  document.querySelectorAll(".floor-btn").forEach(b => b.classList.toggle("active", b.dataset.floor === floor));
  document.getElementById("mapFloorTitle").textContent = FLOOR_TITLES[floor];
  const zoomBtn = document.getElementById("zoomBtn");
  const container = document.getElementById("mapContainer");
  if (floor === "B1") {
    zoomBtn.style.display = "none";
    container.innerHTML = `
      <div class="b1-card">
        <div style="font-size:32px; margin-bottom:8px;">🏀</div>
        <div style="font-size:17px; font-weight:800; margin-bottom:4px;">지하 1층 체육관</div>
        <div style="font-size:13px; color:#8B95A1;">개막식 및 주요 단체 행사가 진행되는 공간입니다.</div>
      </div>
    `;
  } else {
    zoomBtn.style.display = "inline-block";
    container.innerHTML = `
      <div class="map-img-wrap" onclick="openLightbox()" style="cursor:pointer;">
        <img src="${MAP_IMAGES[floor]}" alt="${floor} 학교 구조도" />
      </div>
    `;
  }
}

function openLightbox() {
  if (currentFloor === "B1") return;
  document.getElementById("lightboxTitle").textContent = `${currentFloor} 학교 구조도`;
  document.getElementById("lightboxImg").src = MAP_IMAGES[currentFloor];
  document.getElementById("lightbox").classList.add("open");
}

function closeLightbox() {
  document.getElementById("lightbox").classList.remove("open");
}

// ===== 강좌별 Q&A (내 질문 + 전체 질문 2열 카드) =====
let QNA_STORE = {};
try { QNA_STORE = JSON.parse(localStorage.getItem(LS_QNA) || "{}"); } catch(e) {}
if (!QNA_STORE["AI 시대의 진로와 윤리 (테스트)"]) {
  QNA_STORE["AI 시대의 진로와 윤리 (테스트)"] = [
    { id: 101, author: "20931", time: "09:10", text: "AI가 만든 결과물의 저작권은 현재 법적으로 누구에게 있나요?", likes: 2, likedByMe: false, comments: [{ author: "김민수 강사", isTeacher: true, time: "09:14", text: "현재 순수 AI 생성물은 저작권을 인정하지 않고, 인간의 창작적 기여가 있는 부분만 보호합니다." }] },
    { id: 1, author: "10524", time: "09:12", text: "AI가 발전하면 문과 계열 진로에서도 코딩이나 데이터 역량이 필수인가요?", likes: 4, likedByMe: false, comments: [] }
  ];
}
function saveQnaStore() { try { localStorage.setItem(LS_QNA, JSON.stringify(QNA_STORE)); } catch(e) {} }

function goToCourseQna(courseName) {
  closeModal();
  goScreen("qna");
  renderQna(courseName);
  setTimeout(() => { const inp = document.getElementById("qnaInput"); if (inp) inp.focus(); }, 120);
}

function openAllQnaScreen() {
  const select = document.getElementById("qnaCourseSelect");
  if (select && select.value) currentQnaCourse = select.value;
  goScreen("qna-all");
  renderAllQnaGrid();
}

function renderQna(preselectName) {
  const id = currentId();
  const list = getCurrentCourses();
  const emptyBox = document.getElementById("qnaEmptyBox");
  const activeWrap = document.getElementById("qnaActiveWrap");
  const select = document.getElementById("qnaCourseSelect");
  const authorLabel = document.getElementById("qnaAuthorLabel");
  if (authorLabel) authorLabel.textContent = id;

  if (!list.length) {
    if (emptyBox) emptyBox.style.display = "block";
    if (activeWrap) activeWrap.style.display = "none";
    return;
  }
  if (emptyBox) emptyBox.style.display = "none";
  if (activeWrap) activeWrap.style.display = "block";

  if (select) {
    const prev = select.value;
    select.innerHTML = list.map(c => `<option value="${c.name}">${c.slot} (${c.time}) · ${c.name}</option>`).join("");
    if (preselectName && list.some(c => c.name === preselectName)) select.value = preselectName;
    else if (prev && list.some(c => c.name === prev)) select.value = prev;
    currentQnaCourse = select.value;
  }
  renderQnaList();
}

function renderQnaCardHtml(it) {
  const commentsHtml = (it.comments || []).map(cm => `
    <div class="qna-comment-item">
      <div class="qna-comment-head">
        <strong style="color:${cm.isTeacher ? '#1B64DA' : '#191F28'};">${cm.author}</strong>
        ${cm.isTeacher ? '<span class="qna-teacher-badge">강사 답변</span>' : ''}
        <span style="color:#8B95A1; margin-left:auto;">${cm.time}</span>
      </div>
      <div>${cm.text}</div>
    </div>
  `).join("");
  return `
    <div class="qna-card">
      <div class="qna-card-top"><span class="qna-author">${it.author}</span><span class="qna-time">${it.time}</span></div>
      <div class="qna-body">${it.text}</div>
      <div class="qna-actions">
        <button class="qna-action-btn ${it.likedByMe ? 'liked' : ''}" onclick="toggleQnaLike(${it.id})">👍 공감 ${it.likes}</button>
        <span style="font-size:12px; color:#8B95A1;">💬 댓글 ${(it.comments || []).length}</span>
      </div>
      <div class="qna-comments">
        ${commentsHtml}
        <div class="qna-reply-row">
          <input id="replyInput-${it.id}" class="qna-reply-input" type="text" placeholder="댓글 남기기..." onkeydown="if(event.key==='Enter') submitReply(${it.id})" />
          <button class="qna-reply-btn" onclick="submitReply(${it.id})">등록</button>
        </div>
      </div>
    </div>
  `;
}

function renderQnaList() {
  const select = document.getElementById("qnaCourseSelect");
  const container = document.getElementById("qnaList");
  const roomBadge = document.getElementById("qnaRoomBadge");
  const myCount = document.getElementById("myQnaCount");
  if (!select || !container) return;
  const course = select.value;
  currentQnaCourse = course;
  const id = currentId();
  const courseObj = getCurrentCourses().find(c => c.name === course);
  if (roomBadge && courseObj) roomBadge.textContent = `👥 ${courseObj.slot} (${courseObj.time}) · 같은 강좌 수강생 & 강사 공유`;

  const myItems = (QNA_STORE[course] || []).filter(it => it.author === id);
  if (myCount) myCount.textContent = `${myItems.length}개`;
  if (!myItems.length) {
    container.innerHTML = `<div class="card" style="text-align:center; color:#8B95A1; font-size:14px; padding:24px;">아직 내가 작성한 질문이 없어요.<br/>위 입력창에 질문을 남기거나 <strong>전체 질문 보기</strong>로 친구들의 질문을 확인해 보세요!</div>`;
    return;
  }
  container.innerHTML = myItems.map(renderQnaCardHtml).join("");
}

function renderAllQnaGrid() {
  const grid = document.getElementById("allQnaGrid");
  const badge = document.getElementById("allQnaCourseBadge");
  if (!grid) return;
  const id = currentId();
  const courseObj = getCurrentCourses().find(c => c.name === currentQnaCourse);
  if (badge) badge.textContent = courseObj ? `${courseObj.slot} (${courseObj.time}) · ${courseObj.name}` : currentQnaCourse;

  const items = QNA_STORE[currentQnaCourse] || [];
  if (!items.length) {
    grid.innerHTML = `<div class="card" style="grid-column:1/-1; text-align:center; color:#8B95A1; font-size:14px; padding:32px 16px;">아직 등록된 질문이 없어요.</div>`;
    return;
  }
  grid.innerHTML = items.map(it => `
    <button class="all-qna-card" onclick="openQnaDetailModal(${it.id})">
      <div>
        <div class="all-qna-card-meta">
          <span class="all-qna-card-author">${it.author}${it.author === id ? ' (나)' : ''}</span>
          <span>${it.time}</span>
        </div>
        <div class="all-qna-card-text">${it.text}</div>
      </div>
      <div class="all-qna-card-foot"><span>👍 ${it.likes}</span><span>💬 ${(it.comments || []).length}</span></div>
    </button>
  `).join("");
}

function openQnaDetailModal(qid) {
  const it = (QNA_STORE[currentQnaCourse] || []).find(x => x.id === qid);
  if (!it) return;
  const commentsHtml = (it.comments || []).map(cm => `
    <div class="qna-comment-item">
      <div class="qna-comment-head">
        <strong style="color:${cm.isTeacher ? '#1B64DA' : '#191F28'};">${cm.author}</strong>
        ${cm.isTeacher ? '<span class="qna-teacher-badge">강사 답변</span>' : ''}
        <span style="color:#8B95A1; margin-left:auto;">${cm.time}</span>
      </div>
      <div>${cm.text}</div>
    </div>
  `).join("");
  document.getElementById("modalContent").innerHTML = `
    <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:10px;">
      <span class="badge badge-field">${it.author}</span>
      <span style="font-size:12px; color:#8B95A1;">${it.time}</span>
    </div>
    <div style="font-size:16px; font-weight:700; color:#191F28; line-height:1.5; margin-bottom:14px;">${it.text}</div>
    <div style="display:flex; gap:8px; margin-bottom:12px;">
      <button class="qna-action-btn ${it.likedByMe ? 'liked' : ''}" onclick="toggleQnaLike(${it.id}, true)">👍 공감 ${it.likes}</button>
      <span style="font-size:12px; color:#8B95A1; align-self:center;">💬 댓글 ${(it.comments || []).length}</span>
    </div>
    <div class="qna-comments" style="margin-top:0;">
      ${commentsHtml || '<div style="font-size:13px; color:#8B95A1; padding:6px 0;">아직 댓글이 없어요.</div>'}
      <div class="qna-reply-row">
        <input id="modalReplyInput-${it.id}" class="qna-reply-input" type="text" placeholder="댓글 남기기..." onkeydown="if(event.key==='Enter') submitReply(${it.id}, true)" />
        <button class="qna-reply-btn" onclick="submitReply(${it.id}, true)">등록</button>
      </div>
    </div>
    <button class="modal-close" onclick="closeModal()">닫기</button>
  `;
  document.getElementById("modalBackdrop").classList.add("open");
}

function toggleQnaLike(qid, fromModal) {
  const item = (QNA_STORE[currentQnaCourse] || []).find(x => x.id === qid);
  if (!item) return;
  item.likedByMe = !item.likedByMe;
  item.likes += item.likedByMe ? 1 : -1;
  saveQnaStore();
  renderQnaList();
  renderAllQnaGrid();
  if (fromModal) openQnaDetailModal(qid);
}

function submitQna() {
  const select = document.getElementById("qnaCourseSelect");
  const input = document.getElementById("qnaInput");
  if (!select || !input) return;
  const text = input.value.trim();
  if (!text) return;
  const course = select.value;
  currentQnaCourse = course;
  if (!QNA_STORE[course]) QNA_STORE[course] = [];
  const now = new Date();
  const timeStr = `${String(now.getHours()).padStart(2,"0")}:${String(now.getMinutes()).padStart(2,"0")}`;
  QNA_STORE[course].unshift({ id: Date.now(), author: currentId(), text, time: timeStr, likes: 0, likedByMe: false, comments: [] });
  input.value = "";
  saveQnaStore();
  renderQnaList();
  renderAllQnaGrid();
}

function submitReply(qid, fromModal) {
  const input = document.getElementById(fromModal ? `modalReplyInput-${qid}` : `replyInput-${qid}`);
  if (!input) return;
  const text = input.value.trim();
  if (!text) return;
  const item = (QNA_STORE[currentQnaCourse] || []).find(x => x.id === qid);
  if (!item) return;
  const now = new Date();
  const timeStr = `${String(now.getHours()).padStart(2,"0")}:${String(now.getMinutes()).padStart(2,"0")}`;
  if (!item.comments) item.comments = [];
  const isTeacher = currentId() === "tjarkdrhrytk";
  item.comments.push({ author: isTeacher ? "교사 관리자" : currentId(), isTeacher, time: timeStr, text });
  input.value = "";
  saveQnaStore();
  renderQnaList();
  renderAllQnaGrid();
  if (fromModal) openQnaDetailModal(qid);
}

// ===== TDS 원형 탐구분야 휠 피커 =====
const WHEEL_ITEMS = ["전체", ...ALL_FIELDS];
let wheelActiveIdx = 0, wheelDragStartX = 0, wheelDragAccum = 0, wheelDragging = false, wheelNodesInitialized = false;

function countTeamsForField(field) {
  if (field === "전체") return TEAMS.length;
  return TEAMS.filter(t => t.fields.includes(field)).length;
}
function updateWheelTrigger() {
  const btn = document.getElementById("wheelTriggerBtn");
  const label = document.getElementById("wheelTriggerLabel");
  if (!btn || !label) return;
  label.textContent = selectedField;
  btn.classList.toggle("is-filtered", selectedField !== "전체");
}
function openFieldWheel() {
  const idx = WHEEL_ITEMS.indexOf(selectedField);
  wheelActiveIdx = idx >= 0 ? idx : 0;
  document.getElementById("fieldWheelOverlay").classList.add("open");
  renderWheelNodes();
}
function closeFieldWheel() { document.getElementById("fieldWheelOverlay").classList.remove("open"); }
function rotateWheel(delta) {
  const n = WHEEL_ITEMS.length;
  wheelActiveIdx = (wheelActiveIdx + delta + n) % n;
  renderWheelNodes();
}
function confirmWheelSelection(fieldName) {
  selectedField = fieldName;
  updateWheelTrigger();
  renderTeams();
  closeFieldWheel();
}
function initWheelNodes() {
  const container = document.getElementById("wheelNodes");
  if (!container || wheelNodesInitialized) return;
  wheelNodesInitialized = true;
  container.innerHTML = "";
  WHEEL_ITEMS.forEach((field, idx) => {
    const btn = document.createElement("button");
    btn.className = "wheel-node";
    btn.innerHTML = `<span class="node-label">${field}</span><span class="node-sub" style="display:none;">${countTeamsForField(field)}팀</span>`;
    btn.addEventListener("click", () => {
      if (idx === wheelActiveIdx) confirmWheelSelection(field);
      else { wheelActiveIdx = idx; renderWheelNodes(); }
    });
    container.appendChild(btn);
  });
}
function renderWheelNodes() {
  initWheelNodes();
  const container = document.getElementById("wheelNodes");
  const centerCount = document.getElementById("wheelCenterCount");
  if (!container) return;
  const n = WHEEL_ITEMS.length;
  if (centerCount) centerCount.textContent = `${countTeamsForField(WHEEL_ITEMS[wheelActiveIdx])}팀`;
  const radius = 114, cx = 155, cy = 155;
  container.querySelectorAll(".wheel-node").forEach((btn, idx) => {
    let rel = (idx - wheelActiveIdx + n) % n;
    if (rel > n / 2) rel -= n;
    const absRel = Math.abs(rel), isActive = rel === 0, isNeighbor = absRel === 1;
    let angleDeg;
    if (isActive) angleDeg = 90;
    else if (isNeighbor) angleDeg = 90 + (rel > 0 ? 40 : -40);
    else angleDeg = 90 + (rel > 0 ? 1 : -1) * (40 + (140 / (Math.floor(n / 2) - 1)) * (absRel - 1));
    const rad = (angleDeg * Math.PI) / 180;
    const size = isActive ? 88 : (isNeighbor ? 56 : 16);
    const x = cx + radius * Math.cos(rad) - size / 2;
    const y = cy + radius * Math.sin(rad) - size / 2;
    const field = WHEEL_ITEMS[idx];
    btn.classList.toggle("is-active", isActive);
    btn.classList.toggle("is-neighbor", isNeighbor);
    btn.classList.toggle("is-dot", !isActive && !isNeighbor);
    btn.style.width = `${size}px`;
    btn.style.height = `${size}px`;
    btn.style.fontSize = `${isActive ? 14 : (isNeighbor ? (field.length >= 4 ? 10.5 : 12) : 0)}px`;
    btn.style.transform = `translate3d(${x.toFixed(1)}px, ${y.toFixed(1)}px, 0)`;
    const sub = btn.querySelector(".node-sub");
    if (sub) sub.style.display = isActive ? "block" : "none";
  });
}

(function bindWheelGestures() {
  const stage = document.getElementById("wheelStage");
  const overlay = document.getElementById("fieldWheelOverlay");
  if (!stage || !overlay) return;
  stage.addEventListener("touchstart", e => { if (e.touches.length === 1) { wheelDragging = true; wheelDragStartX = e.touches[0].clientX; wheelDragAccum = 0; } }, { passive: true });
  stage.addEventListener("touchmove", e => {
    if (!wheelDragging || e.touches.length !== 1) return;
    const dx = e.touches[0].clientX - wheelDragStartX;
    wheelDragStartX = e.touches[0].clientX;
    wheelDragAccum += dx;
    if (wheelDragAccum >= 36) { rotateWheel(-1); wheelDragAccum -= 36; }
    else if (wheelDragAccum <= -36) { rotateWheel(1); wheelDragAccum += 36; }
  }, { passive: true });
  stage.addEventListener("touchend", () => { wheelDragging = false; });
  overlay.addEventListener("wheel", e => { if (!overlay.classList.contains("open")) return; e.preventDefault(); rotateWheel(e.deltaY > 0 ? 1 : -1); }, { passive: false });
  document.addEventListener("keydown", e => {
    if (!overlay.classList.contains("open")) return;
    if (e.key === "ArrowRight" || e.key === "ArrowDown") { e.preventDefault(); rotateWheel(1); }
    else if (e.key === "ArrowLeft" || e.key === "ArrowUp") { e.preventDefault(); rotateWheel(-1); }
    else if (e.key === "Enter") { e.preventDefault(); confirmWheelSelection(WHEEL_ITEMS[wheelActiveIdx]); }
    else if (e.key === "Escape") { e.preventDefault(); closeFieldWheel(); }
  });
})();

// ===== 프로젝트 ver-2 구글 시트 실시간 연동 =====
function parseGvizRows(text) {
  const s = text.indexOf("{"), e = text.lastIndexOf("}");
  if (s === -1 || e === -1) return [];
  const obj = JSON.parse(text.slice(s, e + 1));
  return obj.table && obj.table.rows ? obj.table.rows : [];
}
function gvizCell(row, idx) {
  const c = row && row.c && row.c[idx];
  if (!c || c.v === null || c.v === undefined) return "";
  return String(c.f !== undefined && c.f !== null ? c.f : c.v).trim();
}
async function syncFromGoogleSheetLive() {
  const id = currentId();
  if (!id || id === "20931") { renderCourses(); renderQna(); return; }
  try {
    const courseMeta = {};
    try {
      const lecRes = await fetch(`https://docs.google.com/spreadsheets/d/${SHEET_ID_LIVE}/gviz/tq?tqx=out:json&sheet=${encodeURIComponent("강좌")}&_=${Date.now()}`);
      if (lecRes.ok) {
        parseGvizRows(await lecRes.text()).forEach(r => {
          const name = gvizCell(r, 1) || gvizCell(r, 0);
          if (!name || name === "강좌명") return;
          courseMeta[name] = { time: gvizCell(r, 2) || "", place: gvizCell(r, 3) || "장소 추후 공지", teacher: gvizCell(r, 4) || "외부 초청 강사", desc: gvizCell(r, 5) || "강좌 설명이 아직 등록되지 않았습니다." };
        });
      }
    } catch(e) {}

    let slots = null;
    const defaultTimes = ["09:00 ~ 09:25", "09:25 ~ 09:50", "10:00 ~ 10:25", "10:25 ~ 10:50"];
    const acctRes = await fetch(`https://docs.google.com/spreadsheets/d/${SHEET_ID_LIVE}/gviz/tq?tqx=out:json&sheet=${encodeURIComponent("계정")}&_=${Date.now()}`);
    if (acctRes.ok) {
      parseGvizRows(await acctRes.text()).forEach(r => {
        if (gvizCell(r, 0).replace(/\s+/g, "") === id) {
          const arr = [gvizCell(r, 4), gvizCell(r, 5), gvizCell(r, 6), gvizCell(r, 7)];
          if (arr.some(Boolean)) slots = arr;
        }
      });
    }
    const formRes = await fetch(`https://docs.google.com/spreadsheets/d/${SHEET_ID_LIVE}/gviz/tq?tqx=out:json&sheet=${encodeURIComponent("설문지 응답 시트1")}&_=${Date.now()}`);
    if (formRes.ok) {
      parseGvizRows(await formRes.text()).forEach(r => {
        if (gvizCell(r, 1).replace(/\s+/g, "") === id) {
          const arr = [gvizCell(r, 3), gvizCell(r, 4), gvizCell(r, 5), gvizCell(r, 6)];
          if (arr.some(Boolean)) slots = arr;
        }
      });
    }
    if (slots) {
      LIVE_SELECTIONS[id] = slots.map((name, i) => {
        if (!name) return null;
        const meta = courseMeta[name] || {};
        return { slot: `선택 강좌 ${i + 1}`, time: meta.time || defaultTimes[i], name, place: meta.place || "장소 추후 공지", teacher: meta.teacher || "외부 초청 강사", desc: meta.desc || "구글 스프레드시트에서 연동된 선택 강좌입니다." };
      }).filter(Boolean);
    } else {
      LIVE_SELECTIONS[id] = [];
    }
    renderCourses();
    renderQna();
  } catch (err) { console.warn("Sheet sync error:", err); }
}

updateWheelTrigger();
if (loggedInId && isValidAccount(loggedInId)) { enterLiveApp(); }
