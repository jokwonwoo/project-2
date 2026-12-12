// 섬강고등학교 2026 학술제 메인 앱 (TDS Mobile 스타일 + 외부 초청 강좌 분리)
const STORAGE_KEYS = {
  USER: "sg_fest_user",
  PASSWORDS: "sg_fest_passwords",
  NOTICE: "sg_fest_notice",
  SCHEDULE: "sg_fest_schedule",
  LECTURES: "sg_fest_lectures",
  TEAMS: "sg_fest_teams",
  SELECTIONS: "sg_fest_selections",
  QNA: "sg_fest_qna",
  GAS_URL: "sg_fest_gas_url"
};

let state = {
  user: null,
  notice: "",
  schedule: [],
  lectures: [], // 외부 초청 강사 강좌 목록
  teams: [],    // 학생 51개 발표팀 목록
  selections: {}, // { "10101": { s1: "L01", s2: "L02", s3: "", s4: "" } }
  qna: [],
  currentFloor: "1F",
  selectedRoom: null,
  gasUrl: ""
};

function isValidAccountId(id) {
  if (id === ADMIN_ID) return true;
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
  state.schedule = loadLocal(STORAGE_KEYS.SCHEDULE, INITIAL_SCHEDULE);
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

  document.getElementById("btn-change-pw").addEventListener("click", () => {
    document.getElementById("pw-error").classList.add("hidden");
    document.getElementById("pw-change-form").reset();
    document.getElementById("pw-modal").classList.remove("hidden");
  });
  document.getElementById("btn-close-pw-modal").addEventListener("click", () => document.getElementById("pw-modal").classList.add("hidden"));
  document.querySelector("#pw-modal .modal-backdrop").addEventListener("click", () => document.getElementById("pw-modal").classList.add("hidden"));
  document.getElementById("pw-change-form").addEventListener("submit", handlePasswordChange);

  document.getElementById("btn-close-notice").addEventListener("click", () => document.getElementById("notice-banner").classList.add("hidden"));

  document.querySelectorAll(".nav-btn").forEach((btn) => btn.addEventListener("click", () => switchTab(btn.dataset.tab)));

  document.getElementById("btn-toggle-prep").addEventListener("click", (e) => {
    const body = document.getElementById("prep-schedule-body");
    const hidden = body.classList.toggle("hidden");
    e.currentTarget.setAttribute("aria-expanded", String(!hidden));
  });

  document.getElementById("team-search").addEventListener("input", renderTeams);
  document.getElementById("btn-close-team-modal").addEventListener("click", closeTeamModal);
  document.querySelector("#team-modal .modal-backdrop").addEventListener("click", closeTeamModal);

  document.querySelectorAll(".floor-btn").forEach((btn) => {
    btn.addEventListener("click", () => {
      document.querySelectorAll(".floor-btn").forEach((b) => b.classList.remove("active"));
      btn.classList.add("active");
      state.currentFloor = btn.dataset.floor;
      state.selectedRoom = null;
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

  if (state.gasUrl) {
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
  if (state.gasUrl) {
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

  document.getElementById("user-badge").textContent = state.user.isAdmin ? "교사 관리자" : state.user.id;
  document.getElementById("qna-author-preview").textContent = state.user.isAdmin ? "교사 관리자" : state.user.id;
  document.getElementById("home-greeting").textContent = state.user.isAdmin
    ? "교사 관리자 모드로 접속했습니다."
    : `${state.user.id}님, 즐거운 학술제 되세요!`;
  document.getElementById("nav-admin-btn").classList.toggle("hidden", !state.user.isAdmin);

  renderAll();
  updateClockAndLive();
  if (state.gasUrl) syncFromGas(false);
  if (!enterApp._timer) {
    enterApp._timer = setInterval(updateClockAndLive, 1000);
  }
}

function switchTab(tabName) {
  document.querySelectorAll(".tab-panel").forEach((p) => p.classList.remove("active"));
  document.querySelectorAll(".nav-btn").forEach((b) => b.classList.remove("active"));
  document.getElementById(`tab-${tabName}`).classList.add("active");
  const navBtn = document.querySelector(`.nav-btn[data-tab="${tabName}"]`);
  if (navBtn) navBtn.classList.add("active");
  window.scrollTo({ top: 0, behavior: "smooth" });
  if (tabName === "map") renderMap();
}

function renderAll() {
  renderNotice();
  renderHomeLiveLectures();
  renderMyLectures();
  renderSchedule();
  renderPrepSchedule();
  renderTeams();
  renderMap();
  populateTeamSelects();
  renderQnaList();
  updateQnaBadge();
  if (state.user.isAdmin) renderAdminPanel();
}

function updateClockAndLive() {
  const now = new Date();
  const days = ["일", "월", "화", "수", "목", "금", "토"];
  const pad = (n) => String(n).padStart(2, "0");
  document.getElementById("home-date-str").textContent =
    `${now.getFullYear()}년 ${now.getMonth() + 1}월 ${now.getDate()}일 (${days[now.getDay()]})`;
  document.getElementById("home-clock").textContent =
    `${pad(now.getHours())}:${pad(now.getMinutes())}:${pad(now.getSeconds())}`;

  if (now.getSeconds() === 0) {
    renderHomeLiveLectures();
    renderSchedule();
  }
}

function timeToMinutes(hhmm) {
  const [h, m] = String(hhmm || "00:00").split(":").map(Number);
  return (h || 0) * 60 + (m || 0);
}

function getCurrentMinutes() {
  const now = new Date();
  return now.getHours() * 60 + now.getMinutes();
}

// 메인 홈: 현재 진행 중인 외부 초청 강좌
function renderHomeLiveLectures() {
  const box = document.getElementById("home-live-lectures");
  const badge = document.getElementById("home-live-badge");
  const nowMin = getCurrentMinutes();

  const liveList = state.lectures.filter(
    (lec) => nowMin >= timeToMinutes(lec.start) && nowMin < timeToMinutes(lec.end)
  );

  if (!liveList.length) {
    badge.className = "tds-badge tds-badge-gray";
    badge.textContent = "진행 없음";
    box.innerHTML = `<div class="empty-box">현재 진행 중인 강좌가 없습니다.</div>`;
    return;
  }

  badge.className = "tds-badge tds-badge-red";
  badge.textContent = `진행중 ${liveList.length}`;
  box.innerHTML = liveList
    .map(
      (l) => `
        <div class="lecture-card is-live">
          <div class="row-between">
            <span class="tds-badge tds-badge-red">진행중</span>
            <span class="tds-caption">${escapeHtml(l.start)} ~ ${escapeHtml(l.end)}</span>
          </div>
          <div class="lecture-title">${escapeHtml(l.title)}</div>
          <div class="lecture-meta">강사: ${escapeHtml(l.instructor || "외부 초청")} · 📍 ${escapeHtml(l.room || "장소 추후 공지")}</div>
        </div>
      `
    )
    .join("");
}

// 내 오전 초청 강좌 (홈 & 일정 탭 공통)
function renderMyLectures() {
  const sel = state.selections[state.user.id];
  const slots = [
    { key: "s1", label: "1교시 (09:00~09:25)" },
    { key: "s2", label: "2교시 (09:25~09:50)" },
    { key: "s3", label: "3교시 (10:00~10:25)" },
    { key: "s4", label: "4교시 (10:25~10:50)" }
  ];

  let html = "";
  if (!sel || (!sel.s1 && !sel.s2 && !sel.s3 && !sel.s4)) {
    html = `<div class="empty-box">수강한 강의가 없습니다.</div>`;
  } else {
    html = slots
      .filter((s) => sel[s.key])
      .map((slot) => {
        const code = sel[slot.key];
        const lec = state.lectures.find((l) => l.id === code);
        if (!lec) {
          return `<div class="lecture-card"><span class="tds-badge tds-badge-blue">${slot.label}</span><div class="lecture-title">${escapeHtml(code)}</div></div>`;
        }
        return `
          <div class="lecture-card">
            <div class="row-between">
              <span class="tds-badge tds-badge-blue">${slot.label}</span>
              <span class="tds-caption">📍 ${escapeHtml(lec.room || "장소 미정")}</span>
            </div>
            <div class="lecture-title">${escapeHtml(lec.title)}</div>
            <div class="lecture-meta">강사: ${escapeHtml(lec.instructor || "외부 초청")}</div>
          </div>
        `;
      })
      .join("");
  }

  document.getElementById("home-my-lectures").innerHTML = html;
  document.getElementById("my-sessions-list").innerHTML = html;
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

function renderSchedule() {
  const list = document.getElementById("schedule-list");
  const nowMin = getCurrentMinutes();
  list.innerHTML = state.schedule
    .map((item) => {
      const isLive = nowMin >= timeToMinutes(item.start) && nowMin < timeToMinutes(item.end);
      return `
        <div class="sched-item ${isLive ? "is-live" : ""}">
          <button class="sched-head" onclick="this.nextElementSibling.classList.toggle('hidden')">
            <span class="sched-time">${item.start}~${item.end}</span>
            <span class="sched-title">${escapeHtml(item.title)}</span>
            ${isLive ? '<span class="tds-badge tds-badge-red">진행중</span>' : ""}
          </button>
          <div class="sched-body hidden">
            <div class="sched-place">📍 ${escapeHtml(item.room || "추후 안내")}</div>
            <div>${escapeHtml(item.detail || "")}</div>
          </div>
        </div>
      `;
    })
    .join("");
}

function renderPrepSchedule() {
  document.getElementById("prep-schedule-body").innerHTML = PREP_SCHEDULE.map(
    (p) => `<div class="prep-row"><div class="prep-date">${p.date} · ${escapeHtml(p.title)}</div><div>${escapeHtml(p.detail)}</div></div>`
  ).join("");
}

function renderTeams() {
  const q = (document.getElementById("team-search").value || "").trim().toLowerCase();
  const filtered = state.teams.filter((t) => {
    if (!q) return true;
    return `${t.id} ${t.grade} ${t.name} ${t.teacher} ${t.topic} ${t.field} ${t.room} ${t.members.join(" ")}`.toLowerCase().includes(q);
  });

  document.getElementById("teams-count").textContent = `총 ${filtered.length}팀`;
  const list = document.getElementById("teams-list");
  if (!filtered.length) { list.innerHTML = `<div class="empty-box">검색 결과가 없습니다.</div>`; return; }

  list.innerHTML = filtered
    .map(
      (t) => `
        <div class="team-card" onclick="openTeamModal('${t.id}')">
          <div class="team-card-top">
            <span class="tds-badge tds-badge-blue">${t.id}</span>
            <span class="tds-badge tds-badge-gray">${escapeHtml(t.grade)}</span>
            <span class="tds-badge tds-badge-green">${escapeHtml(t.field)}</span>
          </div>
          <div class="team-name">${escapeHtml(t.name)}</div>
          <div class="team-topic">${escapeHtml(t.topic)}</div>
          <div class="team-meta">
            <span>지도교사 ${escapeHtml(t.teacher)}</span>
            <span>📍 ${escapeHtml(t.room || "추후 배정")}</span>
            <span>학번 ${t.members.join(", ")}</span>
          </div>
        </div>
      `
    )
    .join("");
}

function openTeamModal(teamId) {
  const t = state.teams.find((x) => x.id === teamId);
  if (!t) return;
  document.getElementById("modal-team-no").textContent = t.id;
  document.getElementById("modal-team-grade").textContent = `${t.grade} · ${t.field}`;

  const fileBtns = t.fileUrl
    ? `<div class="btn-row mt-16">
         <a href="${escapeAttr(t.fileUrl)}" target="_blank" rel="noopener" class="tds-btn tds-btn-primary tds-btn-sm">원본 계획서 열기</a>
         <a href="${escapeAttr(t.fileUrl)}" download class="tds-btn tds-btn-weak tds-btn-sm">다운로드</a>
       </div>`
    : `<p class="tds-caption mt-12">※ 원본 계획서 파일은 취합 후 업로드될 예정입니다.</p>`;

  document.getElementById("modal-team-body").innerHTML = `
    <h2 style="font-size:19px; font-weight:800; color:var(--grey-900);">${escapeHtml(t.name)}</h2>
    <p class="tds-caption mt-8">지도교사 ${escapeHtml(t.teacher)} · 장소 <strong>${escapeHtml(t.room || "추후 배정")}</strong> · ${escapeHtml(t.session || "추후 배정")}</p>
    <p style="font-size:13px; color:var(--blue); font-weight:700; margin-top:4px;">팀원 학번: ${t.members.join(", ")}</p>

    <div class="plan-block"><h4>탐구 주제</h4><p>${escapeHtml(t.topic)}</p></div>
    <div class="plan-block"><h4>탐구 배경 및 목적</h4><p>${escapeHtml(t.bg || "계획서 내용 등록 대기 중입니다.")}</p></div>
    <div class="plan-block"><h4>탐구 방법</h4><p>${escapeHtml(t.method || "계획서 내용 등록 대기 중입니다.")}</p></div>
    <div class="plan-block"><h4>기대 효과 및 결과</h4><p>${escapeHtml(t.effect || "계획서 내용 등록 대기 중입니다.")}</p></div>
    ${fileBtns}
    <div class="btn-row mt-16">
      <button class="tds-btn tds-btn-weak tds-btn-sm" onclick="goToTeamQna('${t.id}')">💬 이 팀 Q&amp;A 가기</button>
    </div>
  `;
  document.getElementById("team-modal").classList.remove("hidden");
}

function closeTeamModal() { document.getElementById("team-modal").classList.add("hidden"); }
function goToTeamQna(teamId) {
  closeTeamModal();
  document.getElementById("qna-team-select").value = teamId;
  switchTab("qna");
  renderQnaList();
}

// 지도
function renderMap() {
  const viewport = document.getElementById("map-viewport");
  const activeRooms = new Set(["체육관"]);
  state.teams.forEach((t) => { if (t.room && t.room !== "추후 배정") activeRooms.add(t.room.trim()); });
  state.lectures.forEach((l) => { if (l.room) activeRooms.add(l.room.trim()); });

  viewport.innerHTML = "";
  viewport.appendChild(
    renderFloorSvg(state.currentFloor, activeRooms, state.selectedRoom, (roomId) => {
      state.selectedRoom = roomId;
      renderMap();
      renderRoomDetail(roomId);
    })
  );
}

function renderRoomDetail(roomId) {
  const box = document.getElementById("map-room-detail");
  const matchedLectures = state.lectures.filter((l) => (l.room || "").includes(roomId));
  const matchedTeams = state.teams.filter((t) => (t.room || "").includes(roomId));

  if (roomId === "체육관" && !matchedLectures.length && !matchedTeams.length) {
    box.innerHTML = `<div class="tds-list-header"><h2>📍 B1 체육관</h2><span class="tds-badge tds-badge-blue">전체발표</span></div><p class="tds-caption">13:30 ~ 15:00 전체 학술 발표 세션(선발 4~5팀)이 진행됩니다.</p>`;
    return;
  }

  if (!matchedLectures.length && !matchedTeams.length) {
    box.innerHTML = `<div class="tds-list-header"><h2>📍 ${escapeHtml(roomId)}</h2></div><p class="empty-hint">배정된 강좌나 발표팀이 없습니다.</p>`;
    return;
  }

  let html = `<div class="tds-list-header"><h2>📍 ${escapeHtml(roomId)}</h2></div>`;
  if (matchedLectures.length) {
    html += matchedLectures
      .map((l) => `<div class="lecture-card"><span class="tds-badge tds-badge-blue">외부 초청 강좌 · ${escapeHtml(l.start)}~${escapeHtml(l.end)}</span><div class="lecture-title">${escapeHtml(l.title)}</div><div class="lecture-meta">강사: ${escapeHtml(l.instructor)}</div></div>`)
      .join("");
  }
  if (matchedTeams.length) {
    html += matchedTeams
      .map((t) => `<div class="lecture-card mt-8" style="cursor:pointer;" onclick="openTeamModal('${t.id}')"><span class="tds-badge tds-badge-green">학생 발표팀 · ${t.id}</span><div class="lecture-title">${escapeHtml(t.name)}</div><div class="lecture-meta">${escapeHtml(t.topic)}</div></div>`)
      .join("");
  }
  box.innerHTML = html;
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
  renderAdminLectures(); renderHomeLiveLectures(); renderMyLectures(); renderMap();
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
  saveLocal(STORAGE_KEYS.TEAMS, state.teams); renderTeams(); renderMap();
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
  state.selections[id] = sel; saveLocal(STORAGE_KEYS.SELECTIONS, state.selections); renderMyLectures();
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
      if (Array.isArray(data.schedule) && data.schedule.length) state.schedule = data.schedule;
      if (Array.isArray(data.lectures)) state.lectures = data.lectures;
      if (Array.isArray(data.teams) && data.teams.length) state.teams = data.teams;
      if (data.mySelection) state.selections[state.user.id] = data.mySelection;
      if (Array.isArray(data.qna)) state.qna = data.qna;
      saveLocal(STORAGE_KEYS.NOTICE, state.notice);
      saveLocal(STORAGE_KEYS.SCHEDULE, state.schedule);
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
