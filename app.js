// 섬강고등학교 2026 학술제 메인 앱 로직
const STORAGE_KEYS = {
  USER: "sg_fest_user",
  PASSWORDS: "sg_fest_passwords",
  NOTICE: "sg_fest_notice",
  SCHEDULE: "sg_fest_schedule",
  TEAMS: "sg_fest_teams",
  SELECTIONS: "sg_fest_selections",
  QNA: "sg_fest_qna",
  GAS_URL: "sg_fest_gas_url"
};

let state = {
  user: null, // { id, isAdmin }
  notice: "",
  schedule: [],
  teams: [],
  selections: {}, // { "10101": { s1: "T01", s2: "T02", s3: "", s4: "" } }
  qna: [], // [{ id, teamId, parentId, isTeamReply, authorId, content, likes: [], createdAt, deleted }]
  currentFloor: "1F",
  selectedRoom: null,
  gasUrl: ""
};

// 유효한 학번 체크 (10101~11030, 20101~20930, 또는 관리자)
function isValidAccountId(id) {
  if (id === ADMIN_ID) return true;
  if (!/^\d{5}$/.test(id)) return false;
  const grade = Number(id[0]);
  const cls = Number(id.slice(1, 3));
  const num = Number(id.slice(3, 5));
  if (grade === 1) return cls >= 1 && cls <= 10 && num >= 1 && num <= 30;
  if (grade === 2) return cls >= 1 && cls <= 9 && num >= 1 && num <= 30;
  return false;
}

function loadLocal(key, fallback) {
  try {
    const raw = localStorage.getItem(key);
    return raw ? JSON.parse(raw) : fallback;
  } catch {
    return fallback;
  }
}

function saveLocal(key, value) {
  localStorage.setItem(key, JSON.stringify(value));
}

function showToast(msg) {
  const el = document.getElementById("toast");
  el.textContent = msg;
  el.classList.remove("hidden");
  clearTimeout(showToast._t);
  showToast._t = setTimeout(() => el.classList.add("hidden"), 2600);
}

// 초기화
function initApp() {
  state.gasUrl = localStorage.getItem(STORAGE_KEYS.GAS_URL) || DEFAULT_GAS_URL || "";
  state.notice = loadLocal(STORAGE_KEYS.NOTICE, "");
  state.schedule = loadLocal(STORAGE_KEYS.SCHEDULE, INITIAL_SCHEDULE);
  state.teams = loadLocal(STORAGE_KEYS.TEAMS, INITIAL_TEAMS);
  state.selections = loadLocal(STORAGE_KEYS.SELECTIONS, {});
  state.qna = loadLocal(STORAGE_KEYS.QNA, []);

  bindEvents();

  const savedUser = loadLocal(STORAGE_KEYS.USER, null);
  if (savedUser && isValidAccountId(savedUser.id)) {
    state.user = savedUser;
    enterApp();
  }
}

function bindEvents() {
  // 로그인
  document.getElementById("login-form").addEventListener("submit", handleLogin);
  document.getElementById("btn-logout").addEventListener("click", handleLogout);

  // 비밀번호 변경 모달
  document.getElementById("btn-change-pw").addEventListener("click", () => {
    document.getElementById("pw-error").classList.add("hidden");
    document.getElementById("pw-change-form").reset();
    document.getElementById("pw-modal").classList.remove("hidden");
  });
  document.getElementById("btn-close-pw-modal").addEventListener("click", () => {
    document.getElementById("pw-modal").classList.add("hidden");
  });
  document.getElementById("pw-change-form").addEventListener("submit", handlePasswordChange);

  // 공지 닫기
  document.getElementById("btn-close-notice").addEventListener("click", () => {
    document.getElementById("notice-banner").classList.add("hidden");
  });

  // 하단 탭
  document.querySelectorAll(".nav-btn").forEach((btn) => {
    btn.addEventListener("click", () => switchTab(btn.dataset.tab));
  });

  // 플로팅 현재 일정 버튼
  document.getElementById("floating-now-btn").addEventListener("click", () => {
    switchTab("schedule");
    const liveEl = document.querySelector(".sched-item.is-live");
    if (liveEl) liveEl.scrollIntoView({ behavior: "smooth", block: "center" });
  });

  // 준비 일정 접기/열기
  document.getElementById("btn-toggle-prep").addEventListener("click", (e) => {
    const body = document.getElementById("prep-schedule-body");
    const expanded = body.classList.toggle("hidden");
    e.currentTarget.setAttribute("aria-expanded", String(!expanded));
  });

  // 팀 검색
  document.getElementById("team-search").addEventListener("input", renderTeams);

  // 팀 모달 닫기
  document.getElementById("btn-close-team-modal").addEventListener("click", closeTeamModal);
  document.querySelector("#team-modal .modal-backdrop").addEventListener("click", closeTeamModal);
  document.querySelector("#pw-modal .modal-backdrop").addEventListener("click", () => {
    document.getElementById("pw-modal").classList.add("hidden");
  });

  // 지도 층 탭
  document.querySelectorAll(".floor-btn").forEach((btn) => {
    btn.addEventListener("click", () => {
      document.querySelectorAll(".floor-btn").forEach((b) => b.classList.remove("active"));
      btn.classList.add("active");
      state.currentFloor = btn.dataset.floor;
      state.selectedRoom = null;
      renderMap();
    });
  });

  // Q&A
  document.getElementById("qna-team-select").addEventListener("change", renderQnaList);
  document.getElementById("btn-submit-question").addEventListener("click", handleSubmitQuestion);

  // 관리자 기능
  document.getElementById("btn-save-notice").addEventListener("click", handleSaveNotice);
  document.getElementById("btn-clear-notice").addEventListener("click", () => {
    document.getElementById("admin-notice-input").value = "";
    handleSaveNotice();
  });
  document.getElementById("btn-admin-reset-pw").addEventListener("click", handleAdminResetPw);
  document.getElementById("admin-team-select").addEventListener("change", loadAdminTeamFields);
  document.getElementById("btn-admin-save-team").addEventListener("click", handleAdminSaveTeam);
  document.getElementById("btn-admin-save-sel").addEventListener("click", handleAdminSaveSelection);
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

  // Apps Script 연동 시 서버 검증
  if (state.gasUrl) {
    try {
      const res = await gasPost({ action: "login", id, pw });
      if (!res.ok) {
        errEl.textContent = res.error || "아이디 또는 비밀번호가 일치하지 않습니다.";
        errEl.classList.remove("hidden");
        return;
      }
    } catch {
      // 오프라인 폴백
    }
  } else {
    const pwMap = loadLocal(STORAGE_KEYS.PASSWORDS, {});
    const expected = pwMap[id] || id;
    if (pw !== expected) {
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
    if (!res.ok) {
      errEl.textContent = res.error || "비밀번호 변경에 실패했습니다.";
      errEl.classList.remove("hidden");
      return;
    }
  } else {
    const pwMap = loadLocal(STORAGE_KEYS.PASSWORDS, {});
    const expected = pwMap[state.user.id] || state.user.id;
    if (cur !== expected) {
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
  document.getElementById("nav-admin-btn").classList.toggle("hidden", !state.user.isAdmin);

  renderAll();
  if (state.gasUrl) syncFromGas(false);
  setInterval(updateLiveStatus, 30000);
}

function switchTab(tabName) {
  document.querySelectorAll(".tab-panel").forEach((p) => p.classList.remove("active"));
  document.querySelectorAll(".nav-btn").forEach((b) => b.classList.remove("active"));
  document.getElementById(`tab-${tabName}`).classList.add("active");
  document.querySelector(`.nav-btn[data-tab="${tabName}"]`).classList.add("active");
  if (tabName === "map") renderMap();
}

function renderAll() {
  renderNotice();
  renderMySessions();
  renderSchedule();
  renderPrepSchedule();
  renderTeams();
  renderMap();
  populateTeamSelects();
  renderQnaList();
  updateQnaBadge();
  updateLiveStatus();
  if (state.user.isAdmin) renderAdminPanel();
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

function renderMySessions() {
  const box = document.getElementById("my-sessions-list");
  const sel = state.selections[state.user.id];
  if (!sel || (!sel.s1 && !sel.s2 && !sel.s3 && !sel.s4)) {
    box.innerHTML = `<p class="empty-hint" style="grid-column: 1 / -1;">수강한 강의가 없습니다. (사전 신청 결과가 반영되면 자동으로 표시됩니다)</p>`;
    return;
  }
  const slots = [
    { key: "s1", label: "세션 1 (09:00~09:25)" },
    { key: "s2", label: "세션 2 (09:25~09:50)" },
    { key: "s3", label: "세션 3 (10:00~10:25)" },
    { key: "s4", label: "세션 4 (10:25~10:50)" }
  ];
  box.innerHTML = slots
    .map((slot) => {
      const teamId = sel[slot.key];
      const team = state.teams.find((t) => t.id === teamId);
      if (!team) {
        return `<div class="session-slot"><div class="session-slot-head">${slot.label}</div><div class="session-slot-body">미배정</div></div>`;
      }
      return `
        <div class="session-slot" onclick="openTeamModal('${team.id}')" style="cursor:pointer;">
          <div class="session-slot-head">${slot.label}</div>
          <div class="session-slot-body">${team.id} · ${escapeHtml(team.name)}</div>
          <div class="session-slot-room">📍 ${escapeHtml(team.room || "장소 추후 공지")}</div>
        </div>
      `;
    })
    .join("");
}

function timeToMinutes(hhmm) {
  const [h, m] = (hhmm || "00:00").split(":").map(Number);
  return h * 60 + m;
}

function getCurrentMinutes() {
  const now = new Date();
  return now.getHours() * 60 + now.getMinutes();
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
            ${isLive ? '<span class="live-badge">진행중</span>' : ""}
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

function updateLiveStatus() {
  const nowMin = getCurrentMinutes();
  const live = state.schedule.find((s) => nowMin >= timeToMinutes(s.start) && nowMin < timeToMinutes(s.end));
  const next = state.schedule.find((s) => timeToMinutes(s.start) > nowMin);
  const label = document.getElementById("floating-now-text");

  if (live) {
    label.textContent = `진행중: ${live.title} (${live.start}~${live.end})`;
  } else if (next) {
    label.textContent = `다음 일정: ${next.title} (${next.start})`;
  } else {
    label.textContent = "오늘의 학술제 일정 보기";
  }
}

function renderPrepSchedule() {
  document.getElementById("prep-schedule-body").innerHTML = PREP_SCHEDULE.map(
    (p) => `
      <div class="prep-row">
        <div class="prep-date">${p.date} · ${escapeHtml(p.title)}</div>
        <div>${escapeHtml(p.detail)}</div>
      </div>
    `
  ).join("");
}

function renderTeams() {
  const q = (document.getElementById("team-search").value || "").trim().toLowerCase();
  const filtered = state.teams.filter((t) => {
    if (!q) return true;
    const hay = `${t.id} ${t.grade} ${t.name} ${t.teacher} ${t.topic} ${t.field} ${t.room} ${t.members.join(" ")}`.toLowerCase();
    return hay.includes(q);
  });

  document.getElementById("teams-count").textContent = `총 ${filtered.length}팀`;
  const list = document.getElementById("teams-list");
  if (!filtered.length) {
    list.innerHTML = `<p class="empty-hint">검색 결과가 없습니다.</p>`;
    return;
  }

  list.innerHTML = filtered
    .map(
      (t) => `
        <div class="team-card" onclick="openTeamModal('${t.id}')">
          <div class="team-card-top">
            <span class="team-no-chip">${t.id}</span>
            <span class="grade-chip">${escapeHtml(t.grade)}</span>
            <span class="field-chip">${escapeHtml(t.field)}</span>
          </div>
          <div class="team-name">${escapeHtml(t.name)}</div>
          <div class="team-topic">${escapeHtml(t.topic)}</div>
          <div class="team-meta">
            <span>지도교사: ${escapeHtml(t.teacher)}</span>
            <span>📍 ${escapeHtml(t.room || "추후 배정")}</span>
            <span>팀원: ${t.members.join(", ")}</span>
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
    ? `<div class="btn-row mt-md">
         <a href="${escapeAttr(t.fileUrl)}" target="_blank" rel="noopener" class="btn btn-primary btn-sm">📄 원본 계획서 열기</a>
         <a href="${escapeAttr(t.fileUrl)}" download class="btn btn-outline btn-sm">⬇️ 다운로드</a>
       </div>`
    : `<p class="sub-hint mt-md">※ 원본 계획서 파일은 취합 후 업로드될 예정입니다.</p>`;

  document.getElementById("modal-team-body").innerHTML = `
    <h2 style="font-size:18px; color:var(--navy-dark);">${escapeHtml(t.name)}</h2>
    <p style="font-size:13px; color:var(--muted); margin-top:4px;">
      지도교사: ${escapeHtml(t.teacher)} · 장소: <strong>${escapeHtml(t.room || "추후 배정")}</strong> · 세션: ${escapeHtml(t.session || "추후 배정")}
    </p>
    <p style="font-size:13px; color:var(--navy); margin-top:4px; font-weight:700;">
      팀원 학번: ${t.members.join(", ")}
    </p>

    <div class="plan-block">
      <h4>탐구 주제</h4>
      <p>${escapeHtml(t.topic)}</p>
    </div>
    <div class="plan-block">
      <h4>탐구 배경 및 목적</h4>
      <p>${escapeHtml(t.bg || "계획서 내용 등록 대기 중입니다.")}</p>
    </div>
    <div class="plan-block">
      <h4>탐구 방법</h4>
      <p>${escapeHtml(t.method || "계획서 내용 등록 대기 중입니다.")}</p>
    </div>
    <div class="plan-block">
      <h4>기대 효과 및 결과</h4>
      <p>${escapeHtml(t.effect || "계획서 내용 등록 대기 중입니다.")}</p>
    </div>

    ${fileBtns}

    <div class="btn-row mt-md">
      <button class="btn btn-outline btn-sm" onclick="goToTeamQna('${t.id}')">💬 이 팀 Q&amp;A 가기</button>
    </div>
  `;

  document.getElementById("team-modal").classList.remove("hidden");
}

function closeTeamModal() {
  document.getElementById("team-modal").classList.add("hidden");
}

function goToTeamQna(teamId) {
  closeTeamModal();
  document.getElementById("qna-team-select").value = teamId;
  switchTab("qna");
  renderQnaList();
}

// 지도 렌더링
function renderMap() {
  const viewport = document.getElementById("map-viewport");
  const activeRooms = new Set();
  state.teams.forEach((t) => {
    if (t.room && t.room !== "추후 배정") activeRooms.add(t.room.trim());
  });
  activeRooms.add("체육관");

  viewport.innerHTML = "";
  const svg = renderFloorSvg(state.currentFloor, activeRooms, state.selectedRoom, (roomId) => {
    state.selectedRoom = roomId;
    renderMap();
    renderRoomDetail(roomId);
  });
  viewport.appendChild(svg);
}

function renderRoomDetail(roomId) {
  const box = document.getElementById("map-room-detail");
  const matched = state.teams.filter((t) => (t.room || "").includes(roomId));
  if (roomId === "체육관") {
    box.innerHTML = `
      <h3 style="color:var(--navy);">📍 B1 체육관</h3>
      <p style="font-size:13px; margin-top:6px;">13:30 ~ 15:00 전체 학술 발표 세션 (선발 4~5팀 발표)이 진행됩니다.</p>
    `;
    return;
  }
  if (!matched.length) {
    box.innerHTML = `
      <h3 style="color:var(--navy);">📍 ${escapeHtml(roomId)}</h3>
      <p class="empty-hint">현재 이 교실에 배정된 발표팀이 없습니다.</p>
    `;
    return;
  }
  box.innerHTML = `
    <h3 style="color:var(--navy); margin-bottom:8px;">📍 ${escapeHtml(roomId)} 활동 팀 (${matched.length}팀)</h3>
    ${matched
      .map(
        (t) => `
          <div class="team-card" style="margin-bottom:8px;" onclick="openTeamModal('${t.id}')">
            <div class="team-card-top">
              <span class="team-no-chip">${t.id}</span>
              <span class="grade-chip">${escapeHtml(t.session || "세션 추후 배정")}</span>
            </div>
            <div class="team-name">${escapeHtml(t.name)}</div>
            <div class="team-topic">${escapeHtml(t.topic)}</div>
          </div>
        `
      )
      .join("")}
  `;
}

// Q&A
function populateTeamSelects() {
  const opts = state.teams.map((t) => `<option value="${t.id}">${t.id} · ${escapeHtml(t.name)} (${escapeHtml(t.field)})</option>`).join("");
  const qnaSel = document.getElementById("qna-team-select");
  const prevQna = qnaSel.value;
  qnaSel.innerHTML = opts;
  if (prevQna) qnaSel.value = prevQna;

  const adminSel = document.getElementById("admin-team-select");
  if (adminSel) {
    const prevAdmin = adminSel.value;
    adminSel.innerHTML = opts;
    if (prevAdmin) adminSel.value = prevAdmin;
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
  document.getElementById("qna-my-team-hint").textContent = myTeams.length ? `내 소속 팀: ${myTeams.join(", ")}` : "";

  const questions = state.qna.filter((q) => q.teamId === teamId && !q.parentId && !q.deleted);
  if (!questions.length) {
    list.innerHTML = `<p class="empty-hint">아직 등록된 질문이 없습니다. 첫 질문을 남겨 보세요!</p>`;
    return;
  }

  list.innerHTML = questions
    .slice()
    .reverse()
    .map((q) => {
      const replies = state.qna.filter((r) => r.parentId === q.id && !r.deleted);
      const liked = (q.likes || []).includes(state.user.id);
      const canModify = q.authorId === state.user.id || state.user.isAdmin;

      return `
        <div class="qna-item">
          <div class="qna-head">
            <span class="qna-author">${q.authorId === ADMIN_ID ? "교사 관리자" : q.authorId}</span>
            <span>${q.createdAt}</span>
          </div>
          <div class="qna-content">${escapeHtml(q.content)}</div>
          <div class="qna-actions">
            <button class="chip-btn ${liked ? "liked" : ""}" onclick="toggleLike('${q.id}')">♥ 공감 ${(q.likes || []).length}</button>
            ${q.authorId === state.user.id ? `<button class="chip-btn" onclick="editQna('${q.id}')">수정</button>` : ""}
            ${canModify ? `<button class="chip-btn" onclick="deleteQna('${q.id}')">삭제</button>` : ""}
          </div>
          <div class="replies-box">
            ${replies
              .map((r) => {
                const isTeam = r.isTeamReply || isTeamMember(teamId, r.authorId) || r.authorId === ADMIN_ID;
                const canDelR = r.authorId === state.user.id || state.user.isAdmin;
                return `
                  <div class="reply-item ${isTeam ? "is-team-reply" : ""}">
                    <div class="qna-head">
                      <span>
                        <strong>${r.authorId === ADMIN_ID ? "교사 관리자" : r.authorId}</strong>
                        ${isTeam ? '<span class="team-reply-badge">팀 답변</span>' : ""}
                      </span>
                      <span>
                        ${r.createdAt}
                        ${canDelR ? ` <button class="chip-btn" style="padding:1px 6px;" onclick="deleteQna('${r.id}')">삭제</button>` : ""}
                      </span>
                    </div>
                    <div>${escapeHtml(r.content)}</div>
                  </div>
                `;
              })
              .join("")}
            <div class="reply-form">
              <input id="reply-input-${q.id}" type="text" placeholder="댓글 또는 답변 입력..." />
              <button class="btn btn-primary btn-sm" onclick="submitReply('${q.id}', '${teamId}')">등록</button>
            </div>
          </div>
        </div>
      `;
    })
    .join("");
}

function updateQnaBadge() {
  const myTeamIds = new Set(state.teams.filter((t) => t.members.includes(state.user.id)).map((t) => t.id));
  const count = state.qna.filter((q) => !q.parentId && !q.deleted && myTeamIds.has(q.teamId)).length;
  const badge = document.getElementById("qna-badge");
  if (count > 0) {
    badge.textContent = count > 99 ? "99+" : count;
    badge.classList.remove("hidden");
  } else {
    badge.classList.add("hidden");
  }
}

async function handleSubmitQuestion() {
  const input = document.getElementById("qna-question-input");
  const content = input.value.trim();
  const teamId = document.getElementById("qna-team-select").value;
  if (!content) return showToast("질문 내용을 입력해 주세요.");

  const item = {
    id: "Q" + Date.now(),
    teamId,
    parentId: "",
    isTeamReply: false,
    authorId: state.user.id,
    content,
    likes: [],
    createdAt: formatNow(),
    deleted: false
  };
  state.qna.push(item);
  saveLocal(STORAGE_KEYS.QNA, state.qna);
  input.value = "";
  renderQnaList();
  updateQnaBadge();
  showToast("질문이 등록되었습니다.");

  if (state.gasUrl) await gasPost({ action: "addQna", item });
}

async function submitReply(parentId, teamId) {
  const input = document.getElementById(`reply-input-${parentId}`);
  const content = input.value.trim();
  if (!content) return;

  const isTeamReply = isTeamMember(teamId, state.user.id) || state.user.isAdmin;
  const item = {
    id: "R" + Date.now(),
    teamId,
    parentId,
    isTeamReply,
    authorId: state.user.id,
    content,
    likes: [],
    createdAt: formatNow(),
    deleted: false
  };
  state.qna.push(item);
  saveLocal(STORAGE_KEYS.QNA, state.qna);
  renderQnaList();
  showToast(isTeamReply ? "팀 답변이 등록되었습니다." : "댓글이 등록되었습니다.");

  if (state.gasUrl) await gasPost({ action: "addQna", item });
}

async function toggleLike(id) {
  const item = state.qna.find((x) => x.id === id);
  if (!item) return;
  item.likes = item.likes || [];
  const idx = item.likes.indexOf(state.user.id);
  if (idx >= 0) item.likes.splice(idx, 1);
  else item.likes.push(state.user.id);
  saveLocal(STORAGE_KEYS.QNA, state.qna);
  renderQnaList();
  if (state.gasUrl) await gasPost({ action: "toggleLike", id, userId: state.user.id });
}

async function editQna(id) {
  const item = state.qna.find((x) => x.id === id);
  if (!item) return;
  const next = prompt("수정할 내용을 입력하세요:", item.content);
  if (next === null || !next.trim()) return;
  item.content = next.trim();
  saveLocal(STORAGE_KEYS.QNA, state.qna);
  renderQnaList();
  showToast("글이 수정되었습니다.");
  if (state.gasUrl) await gasPost({ action: "editQna", id, content: item.content, userId: state.user.id });
}

async function deleteQna(id) {
  if (!confirm("정말 삭제하시겠습니까?")) return;
  const item = state.qna.find((x) => x.id === id);
  if (!item) return;
  item.deleted = true;
  saveLocal(STORAGE_KEYS.QNA, state.qna);
  renderQnaList();
  updateQnaBadge();
  showToast("삭제되었습니다.");
  if (state.gasUrl) await gasPost({ action: "deleteQna", id, userId: state.user.id });
}

// 관리자 패널
function renderAdminPanel() {
  document.getElementById("admin-notice-input").value = state.notice || "";
  document.getElementById("admin-gas-url").value = state.gasUrl || "";
  loadAdminTeamFields();
}

function loadAdminTeamFields() {
  const teamId = document.getElementById("admin-team-select").value;
  const t = state.teams.find((x) => x.id === teamId);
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
  saveLocal(STORAGE_KEYS.NOTICE, state.notice);
  renderNotice();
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
    const pwMap = loadLocal(STORAGE_KEYS.PASSWORDS, {});
    pwMap[targetId] = newPw;
    saveLocal(STORAGE_KEYS.PASSWORDS, pwMap);
  }
  showToast(`${targetId} 비밀번호가 변경되었습니다.`);
}

async function handleAdminSaveTeam() {
  const teamId = document.getElementById("admin-team-select").value;
  const t = state.teams.find((x) => x.id === teamId);
  if (!t) return;
  t.room = document.getElementById("admin-team-room").value.trim() || "추후 배정";
  t.session = document.getElementById("admin-team-session").value.trim() || "추후 배정";
  t.bg = document.getElementById("admin-team-bg").value.trim();
  t.method = document.getElementById("admin-team-method").value.trim();
  t.effect = document.getElementById("admin-team-effect").value.trim();
  t.fileUrl = document.getElementById("admin-team-file").value.trim();

  saveLocal(STORAGE_KEYS.TEAMS, state.teams);
  renderTeams();
  renderMap();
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
  state.selections[id] = sel;
  saveLocal(STORAGE_KEYS.SELECTIONS, state.selections);
  renderMySessions();
  showToast(`${id} 학생 선택 세션이 저장되었습니다.`);
  if (state.gasUrl) await gasPost({ action: "saveSelection", studentId: id, sel, adminId: state.user.id });
}

function handleSaveGasUrl() {
  const url = document.getElementById("admin-gas-url").value.trim();
  state.gasUrl = url;
  localStorage.setItem(STORAGE_KEYS.GAS_URL, url);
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
      if (Array.isArray(data.teams) && data.teams.length) state.teams = data.teams;
      if (data.mySelection) state.selections[state.user.id] = data.mySelection;
      if (Array.isArray(data.qna)) state.qna = data.qna;
      saveLocal(STORAGE_KEYS.NOTICE, state.notice);
      saveLocal(STORAGE_KEYS.SCHEDULE, state.schedule);
      saveLocal(STORAGE_KEYS.TEAMS, state.teams);
      saveLocal(STORAGE_KEYS.SELECTIONS, state.selections);
      saveLocal(STORAGE_KEYS.QNA, state.qna);
      renderAll();
      if (statusEl) statusEl.textContent = `마지막 동기화: ${formatNow()}`;
      if (notify) showToast("구글 스프레드시트와 동기화되었습니다.");
    }
  } catch (err) {
    if (statusEl) statusEl.textContent = "동기화 실패 (URL 및 배포 권한을 확인해 주세요)";
  }
}

async function gasPost(payload) {
  const res = await fetch(state.gasUrl, {
    method: "POST",
    headers: { "Content-Type": "text/plain;charset=utf-8" },
    body: JSON.stringify(payload)
  });
  return res.json();
}

function formatNow() {
  const d = new Date();
  const pad = (n) => String(n).padStart(2, "0");
  return `${d.getMonth() + 1}/${d.getDate()} ${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

function escapeHtml(str) {
  return String(str || "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}
function escapeAttr(str) { return escapeHtml(str); }

window.addEventListener("DOMContentLoaded", initApp);
