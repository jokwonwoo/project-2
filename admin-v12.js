// ===== ADMIN MASTER CENTER (v12) =====
let adminNotice = { enabled: false, text: "12월 24일 08:50까지 각 1교시 선택 강좌 교실로 입실해 주세요!" };
let masterCourses = [
  { id: 1, name: "AI 시대의 진로와 윤리 (테스트)", place: "1F 지음도서관", teacher: "김민수 강사", desc: "AI 발전과 진로 변화, 윤리적 쟁점 탐구" },
  { id: 2, name: "양자 컴퓨터 쉽게 이해하기 (테스트)", place: "4F 계단형 강의실", teacher: "이섬강 연구원", desc: "큐비트와 양자 알고리즘의 기초" },
  { id: 3, name: "도시 건축과 친환경 에너지 (테스트)", place: "2F 상상마당", teacher: "박건축 소장", desc: "제로에너지 건축과 지속가능한 도시 설계" },
  { id: 4, name: "데이터로 읽는 현대 경제 (테스트)", place: "3F PBL실", teacher: "최경제 교수", desc: "빅데이터 기반 경제 지표 해석" }
];

function loadAdminNotice() {
  try {
    const saved = JSON.parse(localStorage.getItem("sg_admin_notice") || "null");
    if (saved) adminNotice = saved;
  } catch (e) {}
  const banner = document.getElementById("noticeBanner");
  const textEl = document.getElementById("noticeBannerText");
  if (banner && textEl) {
    if (adminNotice.enabled && adminNotice.text) {
      textEl.textContent = adminNotice.text;
      banner.classList.add("show");
    } else {
      banner.classList.remove("show");
    }
  }
}

function showAdminToast(msg) {
  const t = document.getElementById("adminToast");
  if (!t) return;
  t.textContent = msg;
  t.classList.add("show");
  clearTimeout(window.__toastTimer);
  window.__toastTimer = setTimeout(() => t.classList.remove("show"), 2200);
}

function switchAdminTab(tabName, btnEl) {
  document.querySelectorAll(".admin-tab").forEach(b => b.classList.remove("active"));
  if (btnEl) btnEl.classList.add("active");
  document.querySelectorAll(".admin-panel").forEach(p => p.classList.remove("active"));
  const panel = document.getElementById("admin-panel-" + tabName);
  if (panel) panel.classList.add("active");
}

function renderAdminMaster() {
  if (typeof TEAMS !== "undefined") {
    document.getElementById("statTeams").textContent = TEAMS.length;
  }
  const totalQ = typeof qnaItems !== "undefined" ? qnaItems.length : 0;
  document.getElementById("statQnas").textContent = totalQ;
  document.getElementById("adminNoticeToggle").checked = adminNotice.enabled;
  document.getElementById("adminNoticeInput").value = adminNotice.text;
  renderAdminCourses();
  searchAdminAccount();
  renderAdminTeams();
  renderAdminQna();
}

function saveAdminNotice(fromBtn) {
  adminNotice.enabled = document.getElementById("adminNoticeToggle").checked;
  adminNotice.text = document.getElementById("adminNoticeInput").value.trim();
  try { localStorage.setItem("sg_admin_notice", JSON.stringify(adminNotice)); } catch (e) {}
  loadAdminNotice();
  if (fromBtn) showAdminToast("공지사항이 홈 화면에 반영되었습니다.");
}

function renderAdminCourses() {
  document.getElementById("adminCourseCount").textContent = masterCourses.length + "개";
  document.getElementById("adminCourseList").innerHTML = masterCourses.map((c, idx) => `
    <div class="admin-row-card">
      <div class="admin-row-head"><div class="admin-row-title">${c.name}</div></div>
      <div class="admin-row-sub">📍 ${c.place} · 👨‍🏫 ${c.teacher}<br>${c.desc}</div>
      <div class="admin-row-actions">
        <button class="admin-btn-sub" onclick="editMasterCoursePlace(${idx})">장소 수정</button>
        <button class="admin-btn-danger" onclick="deleteMasterCourse(${idx})">삭제</button>
      </div>
    </div>
  `).join("");
}

function addMasterCourse() {
  const name = document.getElementById("newCourseName").value.trim();
  if (!name) return showAdminToast("강좌명을 입력해 주세요.");
  masterCourses.unshift({
    id: Date.now(),
    name,
    place: document.getElementById("newCoursePlace").value.trim() || "장소 배정 예정",
    teacher: document.getElementById("newCourseTeacher").value.trim() || "초청 강사",
    desc: document.getElementById("newCourseDesc").value.trim() || "외부 초청 특강"
  });
  document.getElementById("newCourseName").value = "";
  document.getElementById("newCoursePlace").value = "";
  document.getElementById("newCourseTeacher").value = "";
  document.getElementById("newCourseDesc").value = "";
  renderAdminCourses();
  showAdminToast("새 강좌가 등록되었습니다.");
}

function editMasterCoursePlace(idx) {
  const c = masterCourses[idx];
  const next = prompt("새 장소(교실)를 입력하세요:", c.place);
  if (next !== null && next.trim()) {
    c.place = next.trim();
    renderAdminCourses();
    showAdminToast("강좌 장소가 수정되었습니다.");
  }
}

function deleteMasterCourse(idx) {
  masterCourses.splice(idx, 1);
  renderAdminCourses();
  showAdminToast("강좌가 삭제되었습니다.");
}

function searchAdminAccount() {
  const q = (document.getElementById("adminAcctSearch").value || "").trim();
  const box = document.getElementById("adminAcctResult");
  if (!q) { box.innerHTML = '<div class="admin-row-sub">학번을 입력해 주세요.</div>'; return; }
  const list = (typeof ACCOUNT_DATA !== "undefined" && ACCOUNT_DATA[q]) ? ACCOUNT_DATA[q] : [];
  box.innerHTML = `
    <div class="admin-row-card">
      <div class="admin-row-head"><div class="admin-row-title">학번 ${q}</div><span class="count-badge">${list.length}개 배정</span></div>
      <div class="admin-row-sub">${list.length ? list.map(c => `• ${c.slot}: <b>${c.name}</b> (${c.place})`).join("<br>") : "선택된 강좌가 없습니다."}</div>
      <div class="admin-row-actions">
        <button class="admin-btn-sub" onclick="resetAcctPw('${q}')">비밀번호 초기화</button>
        <button class="admin-btn-danger" onclick="clearAcctCourses('${q}')">선택 강좌 전체 삭제</button>
      </div>
    </div>
  `;
}

function resetAcctPw(id) {
  try { localStorage.removeItem("sg_pw_" + id); } catch (e) {}
  showAdminToast(id + " 계정의 비밀번호가 학번으로 초기화되었습니다.");
}

function clearAcctCourses(id) {
  if (typeof ACCOUNT_DATA !== "undefined") ACCOUNT_DATA[id] = [];
  searchAdminAccount();
  if (typeof renderCourses === "function") renderCourses();
  showAdminToast(id + " 계정의 선택 강좌가 모두 삭제되었습니다.");
}

function renderAdminTeams() {
  if (typeof TEAMS === "undefined") return;
  const q = (document.getElementById("adminTeamSearch").value || "").trim().toLowerCase();
  const filtered = TEAMS.filter(t => !q || t.name.toLowerCase().includes(q) || t.members.includes(q) || t.fieldRaw.toLowerCase().includes(q));
  document.getElementById("adminTeamCount").textContent = filtered.length + "팀";
  document.getElementById("adminTeamList").innerHTML = filtered.slice(0, 15).map(t => `
    <div class="admin-row-card">
      <div class="admin-row-head"><div class="admin-row-title">${t.name}</div><span class="slot-pill">${t.grade}</span></div>
      <div class="admin-row-sub">분야: ${t.fieldRaw} · 학번: ${t.members}<br>지도교사: ${t.teacher}</div>
      <div class="admin-row-actions"><button class="admin-btn-sub" onclick="editTeamTopic(${t.id})">주제/계획서 수정</button></div>
    </div>
  `).join("") + (filtered.length > 15 ? `<div class="admin-row-sub" style="text-align:center;padding:6px;">검색어로 나머지 ${filtered.length - 15}개 팀을 찾을 수 있습니다.</div>` : "");
}

function editTeamTopic(id) {
  const t = TEAMS.find(x => x.id === id);
  if (!t) return;
  const next = prompt("탐구 주제 / 계획서 요약을 수정하세요:", t.topic);
  if (next !== null && next.trim()) {
    t.topic = next.trim();
    renderAdminTeams();
    if (typeof renderTeams === "function") renderTeams();
    showAdminToast("발표팀 정보가 수정되었습니다.");
  }
}

function renderAdminQna() {
  const list = typeof qnaItems !== "undefined" ? qnaItems : [];
  document.getElementById("adminQnaCount").textContent = list.length + "건";
  document.getElementById("statQnas").textContent = list.length;
  const box = document.getElementById("adminQnaList");
  if (!list.length) { box.innerHTML = '<div class="admin-row-sub">등록된 질문이 없습니다.</div>'; return; }
  box.innerHTML = list.map((q, idx) => `
    <div class="admin-row-card">
      <div class="admin-row-head"><div class="admin-row-title">${q.course}</div><span class="slot-pill">${q.author || "학생"}</span></div>
      <div class="admin-row-sub">${q.text}</div>
      <div class="admin-row-actions">
        <button class="admin-btn-sub" onclick="replyAdminQna(${idx})">공식 답변 달기</button>
        <button class="admin-btn-danger" onclick="deleteAdminQna(${idx})">질문 삭제</button>
      </div>
    </div>
  `).join("");
}

function replyAdminQna(idx) {
  if (typeof qnaItems === "undefined" || !qnaItems[idx]) return;
  const ans = prompt("관리자/강사 공식 답변을 입력하세요:");
  if (ans && ans.trim()) {
    qnaItems[idx].comments = qnaItems[idx].comments || [];
    qnaItems[idx].comments.push({ author: "교사 관리자", text: ans.trim(), time: "방금" });
    renderAdminQna();
    if (typeof renderQna === "function") renderQna();
    showAdminToast("공식 답변이 등록되었습니다.");
  }
}

function deleteAdminQna(idx) {
  if (typeof qnaItems === "undefined") return;
  qnaItems.splice(idx, 1);
  renderAdminQna();
  if (typeof renderQna === "function") renderQna();
  showAdminToast("질문이 삭제되었습니다.");
}

// Wrap goScreen & enterLiveApp from app-v11.js cleanly
(function () {
  const origGoScreen = window.goScreen;
  if (typeof origGoScreen === "function") {
    window.goScreen = function (name) {
      origGoScreen(name);
      if (name === "admin") {
        document.getElementById("subTitle").textContent = "관리자 기능";
        renderAdminMaster();
      }
    };
  }
  const origEnter = window.enterLiveApp;
  if (typeof origEnter === "function") {
    window.enterLiveApp = function () {
      origEnter();
      const id = typeof currentId === "function" ? currentId() : "";
      const btn = document.getElementById("adminMasterBtn");
      if (btn) btn.classList.toggle("show", id === "tjarkdrhrytk");
      loadAdminNotice();
    };
  }
  // Also sync if already logged in on load
  setTimeout(() => {
    const id = typeof currentId === "function" ? currentId() : "";
    const btn = document.getElementById("adminMasterBtn");
    if (btn) btn.classList.toggle("show", id === "tjarkdrhrytk");
    loadAdminNotice();
  }, 150);
})();
