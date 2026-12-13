// 섬강고등학교 2026 학술제 메인 앱 (TDS v3: 홈 선택강좌 4개 · 20931 테스트 계정 · 실제 구조도 지도)
const STORAGE_KEYS = {
  USER: "sg_fest_user",
  PASSWORDS: "sg_fest_passwords",
  NOTICE: "sg_fest_notice",
  LECTURES: "sg_fest_lectures",
  TEAMS: "sg_fest_teams",
  SELECTIONS: "sg_fest_selections",
  QNA: "sg_fest_qna",
  GAS_URL: "sg_fest_gas_url"
};

const TEST_ACCOUNT_ID = "20931";

const TEST_LECTURES_20931 = [
  { id: "T1", title: "AI 시대의 진로와 윤리 (테스트)", start: "09:00", end: "09:25", room: "1F 지음도서관", instructor: "김민수 강사", summary: "생성형 AI가 바꾸는 미래 직업 세계와 청소년이 갖춰야 할 윤리적 기준을 사례 중심으로 살펴봅니다." },
  { id: "T2", title: "양자 컴퓨터 쉽게 이해하기 (테스트)", start: "09:25", end: "09:50", room: "4F 계단형 강의실", instructor: "이섬강 연구원", summary: "큐비트와 중첩 원리를 고등학생 눈높이에 맞춰 직관적인 비유로 설명하는 특강입니다." },
  { id: "T3", title: "도시 건축과 친환경 에너지 (테스트)", start: "10:00", end: "10:25", room: "2F 상상마당", instructor: "박건축 소장", summary: "제로에너지 빌딩의 실제 설계 사례와 친환경 건축 소재의 원리를 소개합니다." },
  { id: "T4", title: "데이터로 읽는 현대 경제 (테스트)", start: "10:25", end: "10:50", room: "3F PBL실", instructor: "최경제 교수", summary: "일상 속 물가와 소비 데이터를 해석하며 합리적인 의사결정 방법을 배웁니다." }
];

const TEST_SELECTIONS_20931 = { s1: "T1", s2: "T2", s3: "T3", s4: "T4" };

const SLOTS_META = [
  { key: "s1", num: 1, time: "09:00 ~ 09:25" },
  { key: "s2", num: 2, time: "09:25 ~ 09:50" },
  { key: "s3", num: 3, time: "10:00 ~ 10:25" },
  { key: "s4", num: 4, time: "10:25 ~ 10:50" }
];

let state = {
  user: null,
  notice: "",
  lectures: [],
  teams: [],
  selections: {},
  qna: [],
  currentFloor: "1F",
  gasUrl: ""
};

function isValidAccountId(id) {
  if (id === ADMIN_ID || id === TEST_ACCOUNT_ID) return true;
  if (!/^\d{5}$/.test(id)) return false;
  const g = Number(id[0]), c = Number(id.slice(1, 3)), n = Number(id.slice(3, 5));
  if (g === 1) return c >= 1 && c <= 10 && n >= 1 && n <= 30;
  if (g === 2) return c >= 1 && c <= 9 && n >= 1 && n <= 30;
  return false;
}

function loadLocal(k, fb) { try { const r = localStorage.getItem(k); return r ? JSON.parse(r) : fb; } catch { return fb; } }
function saveLocal(k, v) { localStorage.setItem(k, JSON.stringify(v)); }

function showToast(msg) {
  const el = document.getElementById("toast");
  el.textContent = msg;
  el.classList.remove("hidden");
  clearTimeout(showToast._t);
  showToast._t = setTimeout(() => el.classList.add("hidden"), 2400);
}

function initApp() {
  state.gasUrl = localStorage.getItem(STORAGE_KEYS.GAS_URL) || DEFAULT_GAS_URL || "";
  state.notice = loadLocal(STORAGE_KEYS.NOTICE, "");
  state.lectures = loadLocal(STORAGE_KEYS.LECTURES, INITIAL_LECTURES);
  state.teams = loadLocal(STORAGE_KEYS.TEAMS, INITIAL_TEAMS);
  state.selections = loadLocal(STORAGE_KEYS.SELECTIONS, {});
  state.qna = loadLocal(STORAGE_KEYS.QNA, []);

  bindEvents();

  const saved = loadLocal(STORAGE_KEYS.USER, null);
  if (saved && isValidAccountId(saved.id)) {
    state.user = saved;
    enterApp();
  }
}

function bindEvents() {
  document.getElementById("login-form").addEventListener("submit", handleLogin);
  document.getElementById("btn-logout").addEventListener("click", handleLogout);
  document.getElementById("btn-back-home").addEventListener("click", goHome);
  document.getElementById("btn-open-admin").addEventListener("click", () => openScreen("admin", "교사 관리자"));

  document.getElementById("btn-change-pw").addEventListener("click", () => {
    document.getElementById("pw-error").classList.add("hidden");
    document.getElementById("pw-change-form").reset();
    document.getElementById("pw-modal").classList.remove("hidden");
  });
  document.getElementById("btn-close-pw-modal").addEventListener("click", () => document.getElementById("pw-modal").classList.add("hidden"));
  document.querySelector("#pw-modal .popup-backdrop").addEventListener("click", () => document.getElementById("pw-modal").classList.add("hidden"));
  document.getElementById("pw-change-form").addEventListener("submit", handlePasswordChange);

  document.getElementById("btn-close-lec-modal").addEventListener("click", closeLectureModal);
  document.getElementById("btn-confirm-lec-modal").addEventListener("click", closeLectureModal);
  document.querySelector("#lecture-modal .popup-backdrop").addEventListener("click", closeLectureModal);

  document.getElementById("btn-close-lightbox").addEventListener("click", closeMapLightbox);
  document.getElementById("map-lightbox").addEventListener("click", (e) => {
    if (e.target.id === "map-lightbox" || e.target.classList.contains("map-lightbox-body")) closeMapLightbox();
  });

  document.getElementById("btn-close-notice").addEventListener("click", () => document.getElementById("notice-banner").classList.add("hidden"));

  document.getElementById("team-search").addEventListener("input", renderTeams);
  document.getElementById("btn-close-team-modal").addEventListener("click", closeTeamModal);
  document.querySelector("#team-modal .popup-backdrop").addEventListener("click", closeTeamModal);
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape") {
      closeTeamModal();
      closeLectureModal();
      closeMapLightbox();
      document.getElementById("pw-modal").classList.add("hidden");
    }
  });

  document.querySelectorAll(".floor-btn").forEach((btn) => {
    btn.addEventListener("click", () => {
      document.querySelectorAll(".floor-btn").forEach((b) => b.classList.remove("active"));
      btn.classList.add("active");
      state.currentFloor = btn.dataset.floor;
      renderMap();
    });
  });

  document.getElementById("qna-team-select").addEventListener("change", renderQnaList);
  document.getElementById("btn-submit-question").addEventListener("click", handleSubmitQuestion);

  // 관리자
  document.getElementById("btn-save-notice").addEventListener("click", handleSaveNotice);
  document.getElementById("btn-clear-notice").addEventListener("click", () => {
    document.getElementById("admin-notice-input").value = "";
    handleSaveNotice();
  });
  document.getElementById("btn-admin-save-lecture").addEventListener("click", handleAdminSaveLecture);
  document.getElementById("btn-admin-save-sel").addEventListener("click", handleAdminSaveSelection);
  document.getElementById("btn-admin-reset-pw").addEventListener("click", handleAdminResetPw);
  document.getElementById("admin-team-select").addEventListener("change", loadAdminTeamFields);
  document.getElementById("btn-admin-save-team").addEventListener("click", handleAdminSaveTeam);
  document.getElementById("btn-save-gas-url").addEventListener("click", handleSaveGasUrl);
  document.getElementById("btn-sync-now").addEventListener("click", () => syncFromGas(true));
}

async function handleLogin(e) {
  e.preventDefault();
  const id = document.getElementById("login-id").value.trim();
  const pw = document.getElementById("login-pw").value.trim();
  const errEl = document.getElementById("login-error");
  errEl.classList.add("hidden");

  if (!isValidAccountId(id)) {
    errEl.textContent = "올바른 학번을 입력해 주세요. (10101~11030, 20101~20930)";
    errEl.classList.remove("hidden");
    return;
  }

  if (state.gasUrl && id !== TEST_ACCOUNT_ID) {
    try {
      const res = await gasPost({ action: "login", id, pw });
      if (!res.ok) {
        errEl.textContent = res.error || "아이디 또는 비밀번호가 일치하지 않습니다.";
        errEl.classList.remove("hidden");
        return;
      }
    } catch { /* fallback */ }
  } else {
    const pwMap = loadLocal(STORAGE_KEYS.PASSWORDS, {});
    if (pw !== (pwMap[id] || id)) {
      errEl.textContent = "비밀번호가 일치하지 않습니다.";
      errEl.classList.remove("hidden");
      return;
    }
  }

  state.user = { id, isAdmin: id === ADMIN_ID };
  saveLocal(STORAGE_KEYS.USER, state.user);
  enterApp();
}

function handleLogout() {
  localStorage.removeItem(STORAGE_KEYS.USER);
  state.user = null;
  document.getElementById("app-shell").classList.add("hidden");
  document.getElementById("login-screen").classList.remove("hidden");
  document.getElementById("login-pw").value = "";
}

async function handlePasswordChange(e) {
  e.preventDefault();
  const cur = document.getElementById("pw-current").value.trim();
  const next = document.getElementById("pw-new").value.trim();
  const confirm = document.getElementById("pw-confirm").value.trim();
  const errEl = document.getElementById("pw-error");
  errEl.classList.add("hidden");

  if (next !== confirm) {
    errEl.textContent = "새 비밀번호가 일치하지 않습니다.";
    errEl.classList.remove("hidden");
    return;
  }
  if (state.gasUrl && state.user.id !== TEST_ACCOUNT_ID) {
    const res = await gasPost({ action: "changePassword", id: state.user.id, currentPw: cur, newPw: next });
    if (!res.ok) { errEl.textContent = res.error || "변경 실패"; errEl.classList.remove("hidden"); return; }
  } else {
    const pwMap = loadLocal(STORAGE_KEYS.PASSWORDS, {});
    if (cur !== (pwMap[state.user.id] || state.user.id)) {
      errEl.textContent = "현재 비밀번호가 올바르지 않습니다.";
      errEl.classList.remove("hidden");
      return;
    }
    pwMap[state.user.id] = next;
    saveLocal(STORAGE_KEYS.PASSWORDS, pwMap);
  }
  document.getElementById("pw-modal").classList.add("hidden");
  showToast("비밀번호가 변경되었습니다.");
}

function enterApp() {
  document.getElementById("login-screen").classList.add("hidden");
  document.getElementById("app-shell").classList.remove("hidden");

  const label = state.user.isAdmin ? "교사 관리자" : state.user.id;
  document.getElementById("user-badge").textContent = label;
  document.getElementById("sub-user-badge").textContent = label;
  document.getElementById("qna-author-preview").textContent = label;
  document.getElementById("home-greeting").textContent = state.user.isAdmin
    ? "교사 관리자 모드로 접속했습니다."
    : `${state.user.id}님, 즐거운 학술제 되세요!`;
  document.getElementById("btn-open-admin").classList.toggle("hidden", !state.user.isAdmin);

  goHome();
  renderAll();
  updateClock();
  if (state.gasUrl) syncFromGas(false);
  if (!enterApp._timer) {
    enterApp._timer = setInterval(updateClock, 1000);
  }
}

function openScreen(tabName, title) {
  document.querySelectorAll(".tab-panel").forEach((p) => p.classList.remove("active"));
  document.getElementById(`tab-${tabName}`).classList.add("active");
  document.getElementById("nav-home").classList.add("hidden");
  document.getElementById("nav-sub").classList.remove("hidden");
  document.getElementById("sub-nav-title").textContent = title || "홈";
  window.scrollTo({ top: 0 });
  if (tabName === "map") renderMap();
}

function goHome() {
  document.querySelectorAll(".tab-panel").forEach((p) => p.classList.remove("active"));
  document.getElementById("tab-home").classList.add("active");
  document.getElementById("nav-sub").classList.add("hidden");
  document.getElementById("nav-home").classList.remove("hidden");
  window.scrollTo({ top: 0 });
}

function renderAll() {
  renderNotice();
  renderHomeMyLectures();
  renderMyLectures();
  renderTeams();
  renderMap();
  populateTeamSelects();
  renderQnaList();
  updateQnaBadge();
  if (state.user.isAdmin) renderAdminPanel();
}

function updateClock() {
  const now = new Date();
  const days = ["일", "월", "화", "수", "목", "금", "토"];
  const pad = (n) => String(n).padStart(2, "0");
  document.getElementById("home-date-str").textContent =
    `${now.getFullYear()}년 ${now.getMonth() + 1}월 ${now.getDate()}일 (${days[now.getDay()]})`;
  document.getElementById("home-clock").textContent =
    `${pad(now.getHours())}:${pad(now.getMinutes())}:${pad(now.getSeconds())}`;
}

// 현재 로그인한 학번의 선택 강좌 정보 조회 (20931로 로그인했을 때만 테스트 강좌 fallback 제공)
function getEffectiveSelectionForCurrentUser() {
  const uid = state.user ? state.user.id : "";
  const stored = state.selections[uid] || {};
  const hasAny = Boolean(stored.s1 || stored.s2 || stored.s3 || stored.s4);
  if (hasAny) return stored;
  if (uid === TEST_ACCOUNT_ID) return TEST_SELECTIONS_20931;
  return {};
}

function findLectureByCode(code) {
  if (!code) return null;
  const fromState = state.lectures.find((l) => l.id === code);
  if (fromState) return fromState;
  if (state.user && state.user.id === TEST_ACCOUNT_ID) {
    return TEST_LECTURES_20931.find((l) => l.id === code) || null;
  }
  return null;
}

// 메인 홈: 내가 선택한 강좌 4개 (클릭 시 간략한 정보 팝업)
function renderHomeMyLectures() {
  const box = document.getElementById("home-my-lectures");
  const badge = document.getElementById("home-my-badge");
  const sel = getEffectiveSelectionForCurrentUser();
  const filledCount = SLOTS_META.filter((s) => Boolean(sel[s.key])).length;

  if (filledCount > 0) {
    badge.className = "tds-badge tds-badge-blue";
    badge.textContent = `${filledCount}개 선택`;
  } else {
    badge.className = "tds-badge tds-badge-gray";
    badge.textContent = "미선택";
  }

  box.innerHTML = SLOTS_META.map((slot) => {
    const code = sel[slot.key];
    if (!code) {
      return `
        <div class="home-slot-btn is-empty">
          <div class="home-slot-top">
            <span class="tds-badge tds-badge-gray">선택 강좌 ${slot.num}</span>
            <span class="home-slot-time">${slot.time}</span>
          </div>
          <div class="home-slot-empty-text">선택한 강좌가 없습니다.</div>
        </div>
      `;
    }
    const lec = findLectureByCode(code);
    const title = lec ? lec.title : code;
    const room = lec ? (lec.room || "장소 추후 공지") : "장소 추후 공지";
    const timeStr = (lec && lec.start && lec.end) ? `${lec.start} ~ ${lec.end}` : slot.time;

    return `
      <button type="button" class="home-slot-btn is-filled" onclick="openLectureModal(${slot.num}, '${escapeAttr(code)}')">
        <div class="home-slot-top">
          <span class="tds-badge tds-badge-blue">선택 강좌 ${slot.num}</span>
          <span class="home-slot-time">${escapeHtml(timeStr)}</span>
        </div>
        <div class="home-slot-title">${escapeHtml(title)}</div>
        <div class="home-slot-meta">📍 ${escapeHtml(room)} · 눌러서 상세 보기</div>
      </button>
    `;
  }).join("");
}

// 일정 탭: 선택한 강좌 1, 2, 3, 4 (4개 칸 고정)
function renderMyLectures() {
  const sel = getEffectiveSelectionForCurrentUser();
  const box = document.getElementById("my-sessions-list");

  box.innerHTML = SLOTS_META.map((slot) => {
    const code = sel[slot.key];
    if (!code) {
      return `
        <article class="slot-card">
          <div class="slot-head">
            <span class="tds-badge tds-badge-blue">선택 강좌 ${slot.num}</span>
            <span class="slot-time">${slot.time}</span>
          </div>
          <div class="slot-empty">선택한 강좌가 없습니다.</div>
        </article>
      `;
    }
    const lec = findLectureByCode(code);
    const title = lec ? lec.title : code;
    const room = lec ? (lec.room || "장소 추후 공지") : "장소 추후 공지";
    const instructor = lec ? (lec.instructor || "외부 초청") : "";
    const timeStr = (lec && lec.start && lec.end) ? `${lec.start} ~ ${lec.end}` : slot.time;

    return `
      <article class="slot-card is-filled" onclick="openLectureModal(${slot.num}, '${escapeAttr(code)}')">
        <div class="slot-head">
          <span class="tds-badge tds-badge-blue">선택 강좌 ${slot.num}</span>
          <span class="slot-time">${escapeHtml(timeStr)}</span>
        </div>
        <div class="slot-title">${escapeHtml(title)}</div>
        <div class="slot-meta">
          <span class="slot-place">📍 ${escapeHtml(room)}</span>
          ${instructor ? `<span>· ${escapeHtml(instructor)}</span>` : ""}
        </div>
      </article>
    `;
  }).join("");
}

function openLectureModal(slotNum, code) {
  const lec = findLectureByCode(code);
  const slot = SLOTS_META.find((s) => s.num === slotNum);
  const title = lec ? lec.title : code;
  const timeStr = (lec && lec.start && lec.end) ? `${lec.start} ~ ${lec.end}` : (slot ? slot.time : "");
  const room = lec ? (lec.room || "장소 추후 공지") : "장소 추후 공지";
  const instructor = lec ? (lec.instructor || "외부 초청 강사") : "외부 초청 강사";
  const summary = lec && lec.summary ? lec.summary : "강좌 설명이 아직 등록되지 않았습니다.";

  document.getElementById("modal-lec-slot").textContent = `선택 강좌 ${slotNum}`;
  document.getElementById("modal-lec-body").innerHTML = `
    <h2 style="font-size:19px; font-weight:800; color:var(--grey-900); line-height:1.35;">${escapeHtml(title)}</h2>
    <div style="margin-top:10px; display:flex; flex-direction:column; gap:5px; font-size:13.5px; color:var(--grey-700);">
      <div>🕒 <strong>시간:</strong> ${escapeHtml(timeStr)}</div>
      <div>📍 <strong>장소:</strong> <span style="color:var(--blue); font-weight:700;">${escapeHtml(room)}</span></div>
      <div>👤 <strong>강사:</strong> ${escapeHtml(instructor)}</div>
    </div>
    <div class="plan-block">
      <h4>강좌 간략 설명</h4>
      <p>${escapeHtml(summary)}</p>
    </div>
  `;
  document.getElementById("lecture-modal").classList.remove("hidden");
}

function closeLectureModal() {
  document.getElementById("lecture-modal").classList.add("hidden");
}

function renderNotice() {
  const banner = document.getElementById("notice-banner");
  const text = document.getElementById("notice-text");
  if (state.notice && state.notice.trim()) {
    text.textContent = state.notice;
    banner.classList.remove("hidden");
  } else {
    banner.classList.add("hidden");
  }
}

// 팀·계획서 2열 포스터 카드 그리드
function fieldBadgeClass(field) {
  const f = String(field || "");
  if (f.includes("생명") || f.includes("환경") || f.includes("보건")) return "tds-badge-green";
  if (f.includes("인공지능") || f.includes("공학") || f.includes("정보")) return "tds-badge-blue";
  if (f.includes("화학") || f.includes("수학") || f.includes("물리")) return "tds-badge-purple";
  if (f.includes("사회") || f.includes("교육") || f.includes("역사")) return "tds-badge-orange";
  return "tds-badge-teal";
}

function titleSizeClass(name) {
  const len = String(name || "").length;
  if (len <= 8) return "size-lg";
  if (len <= 18) return "size-md";
  return "size-sm";
}

function renderTeams() {
  const q = (document.getElementById("team-search").value || "").trim().toLowerCase();
  const filtered = state.teams.filter((t) => {
    if (!q) return true;
    return `${t.id} ${t.grade} ${t.name} ${t.teacher} ${t.topic} ${t.field} ${t.room} ${t.members.join(" ")}`.toLowerCase().includes(q);
  });

  document.getElementById("teams-count").textContent = `총 ${filtered.length}팀`;
  const list = document.getElementById("teams-list");
  if (!filtered.length) {
    list.innerHTML = `<div class="empty-box" style="grid-column:1/-1;">검색 결과가 없습니다.</div>`;
    return;
  }

  list.innerHTML = filtered
    .map(
      (t) => `
        <article class="team-poster-card" onclick="openTeamModal('${t.id}')">
          <div class="card-top">
            <span class="tds-badge tds-badge-gray">${t.id}</span>
            <span class="tds-badge ${fieldBadgeClass(t.field)}">${escapeHtml(t.field)}</span>
          </div>
          <div class="card-center">
            <h2 class="card-title ${titleSizeClass(t.name)}">${escapeHtml(t.name)}</h2>
          </div>
          <div class="card-bottom">${escapeHtml(t.grade)} · ${t.members.length}명</div>
        </article>
      `
    )
    .join("");
}

// 팀 상세 중앙 팝업
function openTeamModal(teamId) {
  const t = state.teams.find((x) => x.id === teamId);
  if (!t) return;
  document.getElementById("modal-team-no").textContent = t.id;
  document.getElementById("modal-team-grade").textContent = `${t.grade} · ${t.field}`;

  document.getElementById("modal-team-body").innerHTML = `
    <h2 style="font-size:19px; font-weight:800; color:var(--grey-900); line-height:1.35;">${escapeHtml(t.name)}</h2>
    <p class="tds-caption mt-8">지도교사 ${escapeHtml(t.teacher)} · 장소 <strong>${escapeHtml(t.room || "추후 배정")}</strong> · ${escapeHtml(t.session || "추후 배정")}</p>
    <p style="font-size:13px; color:var(--blue); font-weight:700; margin-top:4px;">팀원 학번: ${t.members.join(", ")}</p>

    <div class="plan-block"><h4>탐구 주제</h4><p>${escapeHtml(t.topic)}</p></div>
    <div class="plan-block"><h4>탐구 배경 및 목적</h4><p>${escapeHtml(t.bg || "계획서 내용 등록 대기 중입니다.")}</p></div>
    <div class="plan-block"><h4>탐구 방법</h4><p>${escapeHtml(t.method || "계획서 내용 등록 대기 중입니다.")}</p></div>
    <div class="plan-block"><h4>기대 효과 및 결과</h4><p>${escapeHtml(t.effect || "계획서 내용 등록 대기 중입니다.")}</p></div>
  `;

  const footer = document.getElementById("modal-team-footer");
  footer.innerHTML = t.fileUrl
    ? `<a href="${escapeAttr(t.fileUrl)}" target="_blank" rel="noopener" class="tds-btn tds-btn-primary tds-btn-sm">원본 열기</a>
       <button class="tds-btn tds-btn-weak tds-btn-sm" onclick="goToTeamQna('${t.id}')">💬 Q&amp;A</button>
       <button class="tds-btn tds-btn-weak tds-btn-sm" onclick="closeTeamModal()">닫기</button>`
    : `<button class="tds-btn tds-btn-primary tds-btn-sm" onclick="goToTeamQna('${t.id}')">💬 이 팀 Q&amp;A</button>
       <button class="tds-btn tds-btn-weak tds-btn-sm" onclick="closeTeamModal()">닫기</button>`;

  document.getElementById("team-modal").classList.remove("hidden");
}

function closeTeamModal() { document.getElementById("team-modal").classList.add("hidden"); }
function goToTeamQna(teamId) {
  closeTeamModal();
  document.getElementById("qna-team-select").value = teamId;
  openScreen("qna", "학술제");
  renderQnaList();
}

// 지도 (교실 클릭 상호작용 없음, 실제 구조도 이미지 + 크게 보기)
function renderMap() {
  const viewport = document.getElementById("map-viewport");
  viewport.innerHTML = "";
  viewport.appendChild(renderFloorImageMap(state.currentFloor, openMapLightbox));
}

function openMapLightbox(src, title) {
  document.getElementById("lightbox-title").textContent = title || "학교 지도";
  document.getElementById("lightbox-img").src = src;
  document.getElementById("map-lightbox").classList.remove("hidden");
}

function closeMapLightbox() {
  document.getElementById("map-lightbox").classList.add("hidden");
}

// Q&A
function populateTeamSelects() {
  const opts = state.teams.map((t) => `<option value="${t.id}">${t.id} · ${escapeHtml(t.name)} (${escapeHtml(t.field)})</option>`).join("");
  const qnaSel = document.getElementById("qna-team-select");
  const prevQ = qnaSel.value;
  qnaSel.innerHTML = opts;
  if (prevQ) qnaSel.value = prevQ;

  const adminSel = document.getElementById("admin-team-select");
  if (adminSel) {
    const prevA = adminSel.value;
    adminSel.innerHTML = opts;
    if (prevA) adminSel.value = prevA;
  }
}

function isTeamMember(teamId, userId) {
  const t = state.teams.find((x) => x.id === teamId);
  return t ? t.members.includes(userId) : false;
}

function renderQnaList() {
  const teamId = document.getElementById("qna-team-select").value;
  const list = document.getElementById("qna-list");
  const myTeams = state.teams.filter((t) => t.members.includes(state.user.id)).map((t) => t.id);
  const hint = document.getElementById("qna-my-team-hint");
  if (myTeams.length) { hint.textContent = `내 팀: ${myTeams.join(", ")}`; hint.classList.remove("hidden"); }
  else hint.classList.add("hidden");

  const questions = state.qna.filter((q) => q.teamId === teamId && !q.parentId && !q.deleted);
  if (!questions.length) { list.innerHTML = `<div class="tds-card"><div class="empty-box">아직 등록된 질문이 없어요.</div></div>`; return; }

  list.innerHTML = questions.slice().reverse().map((q) => {
    const replies = state.qna.filter((r) => r.parentId === q.id && !r.deleted);
    const liked = (q.likes || []).includes(state.user.id);
    const canModify = q.authorId === state.user.id || state.user.isAdmin;
    return `
      <div class="qna-item">
        <div class="qna-head"><span class="qna-author">${q.authorId === ADMIN_ID ? "교사 관리자" : q.authorId}</span><span>${q.createdAt}</span></div>
        <div class="qna-content">${escapeHtml(q.content)}</div>
        <div class="qna-actions">
          <button class="chip-btn ${liked ? "liked" : ""}" onclick="toggleLike('${q.id}')">♥ 공감 ${(q.likes || []).length}</button>
          ${q.authorId === state.user.id ? `<button class="chip-btn" onclick="editQna('${q.id}')">수정</button>` : ""}
          ${canModify ? `<button class="chip-btn" onclick="deleteQna('${q.id}')">삭제</button>` : ""}
        </div>
        <div class="replies-box">
          ${replies.map((r) => {
            const isTeam = r.isTeamReply || isTeamMember(teamId, r.authorId) || r.authorId === ADMIN_ID;
            const canDelR = r.authorId === state.user.id || state.user.isAdmin;
            return `
              <div class="reply-item ${isTeam ? "is-team-reply" : ""}">
                <div class="qna-head">
                  <span><strong>${r.authorId === ADMIN_ID ? "교사 관리자" : r.authorId}</strong> ${isTeam ? '<span class="tds-badge tds-badge-blue" style="margin-left:4px;">팀 답변</span>' : ""}</span>
                  <span>${r.createdAt} ${canDelR ? `<button class="chip-btn" style="padding:2px 7px;" onclick="deleteQna('${r.id}')">삭제</button>` : ""}</span>
                </div>
                <div>${escapeHtml(r.content)}</div>
              </div>
            `;
          }).join("")}
          <div class="reply-form">
            <input id="reply-input-${q.id}" type="text" placeholder="댓글 또는 답변 입력" />
            <button class="tds-btn tds-btn-primary tds-btn-sm" onclick="submitReply('${q.id}', '${teamId}')">등록</button>
          </div>
        </div>
      </div>
    `;
  }).join("");
}

function updateQnaBadge() {
  const myTeamIds = new Set(state.teams.filter((t) => t.members.includes(state.user.id)).map((t) => t.id));
  const count = state.qna.filter((q) => !q.parentId && !q.deleted && myTeamIds.has(q.teamId)).length;
  const badge = document.getElementById("qna-badge");
  if (count > 0) { badge.textContent = count > 99 ? "99+" : count; badge.classList.remove("hidden"); }
  else badge.classList.add("hidden");
}

async function handleSubmitQuestion() {
  const input = document.getElementById("qna-question-input");
  const content = input.value.trim();
  const teamId = document.getElementById("qna-team-select").value;
  if (!content) return showToast("질문 내용을 입력해 주세요.");
  const item = { id: "Q" + Date.now(), teamId, parentId: "", isTeamReply: false, authorId: state.user.id, content, likes: [], createdAt: formatNow(), deleted: false };
  state.qna.push(item); saveLocal(STORAGE_KEYS.QNA, state.qna);
  input.value = ""; renderQnaList(); updateQnaBadge(); showToast("질문이 등록되었습니다.");
  if (state.gasUrl) await gasPost({ action: "addQna", item });
}

async function submitReply(parentId, teamId) {
  const input = document.getElementById(`reply-input-${parentId}`);
  const content = input.value.trim();
  if (!content) return;
  const isTeamReply = isTeamMember(teamId, state.user.id) || state.user.isAdmin;
  const item = { id: "R" + Date.now(), teamId, parentId, isTeamReply, authorId: state.user.id, content, likes: [], createdAt: formatNow(), deleted: false };
  state.qna.push(item); saveLocal(STORAGE_KEYS.QNA, state.qna);
  renderQnaList(); showToast(isTeamReply ? "팀 답변이 등록되었습니다." : "댓글이 등록되었습니다.");
  if (state.gasUrl) await gasPost({ action: "addQna", item });
}

async function toggleLike(id) {
  const item = state.qna.find((x) => x.id === id); if (!item) return;
  item.likes = item.likes || [];
  const idx = item.likes.indexOf(state.user.id);
  if (idx >= 0) item.likes.splice(idx, 1); else item.likes.push(state.user.id);
  saveLocal(STORAGE_KEYS.QNA, state.qna); renderQnaList();
  if (state.gasUrl) await gasPost({ action: "toggleLike", id, userId: state.user.id });
}

async function editQna(id) {
  const item = state.qna.find((x) => x.id === id); if (!item) return;
  const next = prompt("수정할 내용을 입력하세요:", item.content);
  if (next === null || !next.trim()) return;
  item.content = next.trim(); saveLocal(STORAGE_KEYS.QNA, state.qna); renderQnaList(); showToast("수정되었습니다.");
  if (state.gasUrl) await gasPost({ action: "editQna", id, content: item.content, userId: state.user.id });
}

async function deleteQna(id) {
  if (!confirm("정말 삭제하시겠습니까?")) return;
  const item = state.qna.find((x) => x.id === id); if (!item) return;
  item.deleted = true; saveLocal(STORAGE_KEYS.QNA, state.qna); renderQnaList(); updateQnaBadge(); showToast("삭제되었습니다.");
  if (state.gasUrl) await gasPost({ action: "deleteQna", id, userId: state.user.id });
}

// 관리자
function renderAdminPanel() {
  document.getElementById("admin-notice-input").value = state.notice || "";
  document.getElementById("admin-gas-url").value = state.gasUrl || "";
  loadAdminTeamFields();
  renderAdminLectures();
}

function renderAdminLectures() {
  const box = document.getElementById("admin-lecture-list");
  if (!state.lectures.length) { box.innerHTML = `<p class="tds-caption">등록된 외부 초청 강좌가 없습니다.</p>`; return; }
  box.innerHTML = state.lectures
    .map((l) => `<div class="lecture-card"><strong>${escapeHtml(l.id)} · ${escapeHtml(l.title)}</strong><div class="lecture-meta">${escapeHtml(l.instructor)} · ${escapeHtml(l.start)}~${escapeHtml(l.end)} · 📍 ${escapeHtml(l.room)}</div></div>`)
    .join("");
}

async function handleAdminSaveLecture() {
  const lec = {
    id: document.getElementById("admin-lec-id").value.trim().toUpperCase(),
    instructor: document.getElementById("admin-lec-instructor").value.trim(),
    title: document.getElementById("admin-lec-title").value.trim(),
    start: document.getElementById("admin-lec-start").value.trim(),
    end: document.getElementById("admin-lec-end").value.trim(),
    room: document.getElementById("admin-lec-room").value.trim(),
    summary: document.getElementById("admin-lec-summary").value.trim()
  };
  if (!lec.id || !lec.title) return showToast("강좌코드와 강좌명을 입력해 주세요.");
  const idx = state.lectures.findIndex((x) => x.id === lec.id);
  if (idx >= 0) state.lectures[idx] = lec; else state.lectures.push(lec);
  saveLocal(STORAGE_KEYS.LECTURES, state.lectures);
  renderAdminLectures(); renderHomeMyLectures(); renderMyLectures();
  showToast(`${lec.id} 초청 강좌가 저장되었습니다.`);
  if (state.gasUrl) await gasPost({ action: "saveLecture", lecture: lec, adminId: state.user.id });
}

function loadAdminTeamFields() {
  const t = state.teams.find((x) => x.id === document.getElementById("admin-team-select").value);
  if (!t) return;
  document.getElementById("admin-team-room").value = t.room || "";
  document.getElementById("admin-team-session").value = t.session || "";
  document.getElementById("admin-team-bg").value = t.bg || "";
  document.getElementById("admin-team-method").value = t.method || "";
  document.getElementById("admin-team-effect").value = t.effect || "";
  document.getElementById("admin-team-file").value = t.fileUrl || "";
}

async function handleSaveNotice() {
  state.notice = document.getElementById("admin-notice-input").value.trim();
  saveLocal(STORAGE_KEYS.NOTICE, state.notice); renderNotice();
  showToast(state.notice ? "공지가 반영되었습니다." : "공지가 내려졌습니다.");
  if (state.gasUrl) await gasPost({ action: "saveNotice", text: state.notice, adminId: state.user.id });
}

async function handleAdminResetPw() {
  const targetId = document.getElementById("admin-reset-id").value.trim();
  const newPw = document.getElementById("admin-reset-pw").value.trim() || targetId;
  if (!isValidAccountId(targetId)) return showToast("올바른 학번을 입력해 주세요.");
  if (state.gasUrl) {
    const res = await gasPost({ action: "adminResetPassword", targetId, newPw, adminId: state.user.id });
    if (!res.ok) return showToast(res.error || "초기화 실패");
  } else {
    const pwMap = loadLocal(STORAGE_KEYS.PASSWORDS, {}); pwMap[targetId] = newPw; saveLocal(STORAGE_KEYS.PASSWORDS, pwMap);
  }
  showToast(`${targetId} 비밀번호가 변경되었습니다.`);
}

async function handleAdminSaveTeam() {
  const t = state.teams.find((x) => x.id === document.getElementById("admin-team-select").value);
  if (!t) return;
  t.room = document.getElementById("admin-team-room").value.trim() || "추후 배정";
  t.session = document.getElementById("admin-team-session").value.trim() || "추후 배정";
  t.bg = document.getElementById("admin-team-bg").value.trim();
  t.method = document.getElementById("admin-team-method").value.trim();
  t.effect = document.getElementById("admin-team-effect").value.trim();
  t.fileUrl = document.getElementById("admin-team-file").value.trim();
  saveLocal(STORAGE_KEYS.TEAMS, state.teams); renderTeams();
  showToast(`${t.id} 팀 정보가 저장되었습니다.`);
  if (state.gasUrl) await gasPost({ action: "updateTeam", team: t, adminId: state.user.id });
}

async function handleAdminSaveSelection() {
  const id = document.getElementById("admin-sel-id").value.trim();
  if (!isValidAccountId(id)) return showToast("올바른 학번을 입력해 주세요.");
  const sel = {
    s1: document.getElementById("admin-sel-s1").value.trim().toUpperCase(),
    s2: document.getElementById("admin-sel-s2").value.trim().toUpperCase(),
    s3: document.getElementById("admin-sel-s3").value.trim().toUpperCase(),
    s4: document.getElementById("admin-sel-s4").value.trim().toUpperCase()
  };
  state.selections[id] = sel; saveLocal(STORAGE_KEYS.SELECTIONS, state.selections); renderHomeMyLectures(); renderMyLectures();
  showToast(`${id} 수강 배정이 저장되었습니다.`);
  if (state.gasUrl) await gasPost({ action: "saveSelection", studentId: id, sel, adminId: state.user.id });
}

function handleSaveGasUrl() {
  const url = document.getElementById("admin-gas-url").value.trim();
  state.gasUrl = url; localStorage.setItem(STORAGE_KEYS.GAS_URL, url);
  showToast("Apps Script URL이 저장되었습니다.");
  if (url) syncFromGas(true);
}

async function syncFromGas(notify) {
  if (!state.gasUrl) return;
  const statusEl = document.getElementById("sync-status");
  try {
    const res = await fetch(`${state.gasUrl}?action=bootstrap&userId=${encodeURIComponent(state.user.id)}`);
    const data = await res.json();
    if (data.ok) {
      if (typeof data.notice === "string") state.notice = data.notice;
      if (Array.isArray(data.lectures)) state.lectures = data.lectures;
      if (Array.isArray(data.teams) && data.teams.length) state.teams = data.teams;
      if (data.mySelection) state.selections[state.user.id] = data.mySelection;
      if (Array.isArray(data.qna)) state.qna = data.qna;
      saveLocal(STORAGE_KEYS.NOTICE, state.notice);
      saveLocal(STORAGE_KEYS.LECTURES, state.lectures);
      saveLocal(STORAGE_KEYS.TEAMS, state.teams);
      saveLocal(STORAGE_KEYS.SELECTIONS, state.selections);
      saveLocal(STORAGE_KEYS.QNA, state.qna);
      renderAll();
      if (statusEl) statusEl.textContent = `마지막 동기화: ${formatNow()}`;
      if (notify) showToast("구글 스프레드시트와 동기화되었습니다.");
    }
  } catch {
    if (statusEl) statusEl.textContent = "동기화 실패 (URL 및 권한 확인 필요)";
  }
}

async function gasPost(payload) {
  const res = await fetch(state.gasUrl, { method: "POST", headers: { "Content-Type": "text/plain;charset=utf-8" }, body: JSON.stringify(payload) });
  return res.json();
}

function formatNow() {
  const d = new Date(), pad = (n) => String(n).padStart(2, "0");
  return `${d.getMonth() + 1}/${d.getDate()} ${pad(d.getHours())}:${pad(d.getMinutes())}`;
}
function escapeHtml(s) { return String(s || "").replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;").replace(/"/g,"&quot;"); }
function escapeAttr(s) { return escapeHtml(s); }

window.addEventListener("DOMContentLoaded", initApp);
