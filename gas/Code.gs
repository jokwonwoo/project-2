/**
 * 섬강고등학교 2026 학술제 Google Apps Script 백엔드 (v2: 외부 초청 강좌 '강좌' 탭 추가)
 */

const ADMIN_ID = "tjarkdrhrytk";
const CACHE_TTL = 60;

function sha256(str) {
  const raw = Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, String(str));
  return raw.map((b) => ("0" + ((b < 0 ? b + 256 : b).toString(16))).slice(-2)).join("");
}

function setupSheets() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  const schemas = {
    계정: ["학번", "비밀번호해시", "역할", "변경일시"],
    공지: ["공지ID", "내용", "활성화", "작성일시"],
    일정: ["순번", "구분", "시작시간", "종료시간", "제목", "장소", "상세내용"],
    강좌: ["강좌코드", "강좌명", "초청강사", "시작시간", "종료시간", "장소", "강좌내용"],
    팀: ["팀번호", "학년구분", "팀명", "지도교사", "탐구주제", "팀원학번", "탐구분야", "세션", "장소", "계획서_배경", "계획서_방법", "계획서_기대효과", "원본파일URL"],
    학생선택: ["학번", "1교시강좌", "2교시강좌", "3교시강좌", "4교시강좌"],
    질의응답: ["글ID", "팀번호", "부모ID", "팀답변여부", "작성자학번", "내용", "좋아요목록", "작성일시", "삭제여부"]
  };

  Object.keys(schemas).forEach((name) => {
    let sh = ss.getSheetByName(name);
    if (!sh) sh = ss.insertSheet(name);
    if (sh.getLastRow() === 0) sh.appendRow(schemas[name]);
  });

  const accSheet = ss.getSheetByName("계정");
  if (accSheet.getLastRow() <= 1) {
    const rows = [[ADMIN_ID, sha256(ADMIN_ID), "admin", "초기생성"]];
    for (let c = 1; c <= 10; c++) {
      for (let n = 1; n <= 30; n++) {
        const id = "1" + String(c).padStart(2, "0") + String(n).padStart(2, "0");
        rows.push([id, sha256(id), "student", "초기생성"]);
      }
    }
    for (let c = 1; c <= 9; c++) {
      for (let n = 1; n <= 30; n++) {
        const id = "2" + String(c).padStart(2, "0") + String(n).padStart(2, "0");
        rows.push([id, sha256(id), "student", "초기생성"]);
      }
    }
    accSheet.getRange(2, 1, rows.length, 4).setValues(rows);
  }
}

function doGet(e) {
  const action = (e.parameter && e.parameter.action) || "bootstrap";
  const userId = (e.parameter && e.parameter.userId) || "";
  if (action === "bootstrap") {
    const cache = CacheService.getScriptCache();
    let shared = cache.get("SHARED_DATA_V2");
    if (!shared) {
      shared = JSON.stringify(readSharedData());
      cache.put("SHARED_DATA_V2", shared, CACHE_TTL);
    }
    const parsed = JSON.parse(shared);
    parsed.mySelection = readStudentSelection(userId);
    parsed.ok = true;
    return jsonOut(parsed);
  }
  return jsonOut({ ok: false, error: "Unknown action" });
}

function doPost(e) {
  try {
    const body = JSON.parse(e.postData.contents);
    const cache = CacheService.getScriptCache();

    if (body.action === "login") return jsonOut(verifyLogin(body.id, body.pw));
    if (body.action === "changePassword") return jsonOut(changePassword(body.id, body.currentPw, body.newPw));
    if (body.action === "adminResetPassword" && body.adminId === ADMIN_ID) return jsonOut(adminResetPassword(body.targetId, body.newPw));
    if (body.action === "saveNotice" && body.adminId === ADMIN_ID) { saveNotice(body.text); cache.remove("SHARED_DATA_V2"); return jsonOut({ ok: true }); }
    if (body.action === "saveLecture" && body.adminId === ADMIN_ID) { saveLecture(body.lecture); cache.remove("SHARED_DATA_V2"); return jsonOut({ ok: true }); }
    if (body.action === "updateTeam" && body.adminId === ADMIN_ID) { updateTeam(body.team); cache.remove("SHARED_DATA_V2"); return jsonOut({ ok: true }); }
    if (body.action === "saveSelection" && body.adminId === ADMIN_ID) { saveSelection(body.studentId, body.sel); return jsonOut({ ok: true }); }
    if (body.action === "addQna") { addQna(body.item); cache.remove("SHARED_DATA_V2"); return jsonOut({ ok: true }); }
    if (body.action === "toggleLike") { toggleLike(body.id, body.userId); cache.remove("SHARED_DATA_V2"); return jsonOut({ ok: true }); }
    if (body.action === "editQna") { editQna(body.id, body.content, body.userId); cache.remove("SHARED_DATA_V2"); return jsonOut({ ok: true }); }
    if (body.action === "deleteQna") { deleteQna(body.id, body.userId); cache.remove("SHARED_DATA_V2"); return jsonOut({ ok: true }); }
    return jsonOut({ ok: false, error: "Unsupported action" });
  } catch (err) {
    return jsonOut({ ok: false, error: String(err) });
  }
}

function jsonOut(obj) { return ContentService.createTextOutput(JSON.stringify(obj)).setMimeType(ContentService.MimeType.JSON); }

function verifyLogin(id, pw) {
  const rows = SpreadsheetApp.getActiveSpreadsheet().getSheetByName("계정").getDataRange().getValues();
  const hashed = sha256(pw);
  for (let i = 1; i < rows.length; i++) {
    if (String(rows[i][0]) === String(id)) return rows[i][1] === hashed ? { ok: true } : { ok: false, error: "비밀번호가 일치하지 않습니다." };
  }
  return { ok: false, error: "등록되지 않은 학번입니다." };
}

function changePassword(id, curPw, newPw) {
  const sh = SpreadsheetApp.getActiveSpreadsheet().getSheetByName("계정");
  const rows = sh.getDataRange().getValues();
  for (let i = 1; i < rows.length; i++) {
    if (String(rows[i][0]) === String(id)) {
      if (rows[i][1] !== sha256(curPw)) return { ok: false, error: "현재 비밀번호가 일치하지 않습니다." };
      sh.getRange(i + 1, 2).setValue(sha256(newPw)); sh.getRange(i + 1, 4).setValue(new Date());
      return { ok: true };
    }
  }
  return { ok: false, error: "계정을 찾을 수 없습니다." };
}

function adminResetPassword(targetId, newPw) {
  const sh = SpreadsheetApp.getActiveSpreadsheet().getSheetByName("계정");
  const rows = sh.getDataRange().getValues();
  for (let i = 1; i < rows.length; i++) {
    if (String(rows[i][0]) === String(targetId)) {
      sh.getRange(i + 1, 2).setValue(sha256(newPw)); sh.getRange(i + 1, 4).setValue(new Date());
      return { ok: true };
    }
  }
  return { ok: false, error: "학번을 찾을 수 없습니다." };
}

function readSharedData() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  const noticeRows = ss.getSheetByName("공지").getDataRange().getValues();
  const notice = noticeRows.length > 1 ? String(noticeRows[noticeRows.length - 1][1] || "") : "";

  const schedRows = ss.getSheetByName("일정").getDataRange().getValues().slice(1);
  const schedule = schedRows.filter((r) => r[0]).map((r) => ({ id: r[0], category: r[1], start: r[2], end: r[3], title: r[4], room: r[5], detail: r[6] }));

  const lecSheet = ss.getSheetByName("강좌");
  const lectures = lecSheet ? lecSheet.getDataRange().getValues().slice(1).filter((r) => r[0]).map((r) => ({
    id: String(r[0]), title: String(r[1]), instructor: String(r[2]), start: String(r[3]), end: String(r[4]), room: String(r[5]), summary: String(r[6])
  })) : [];

  const teamRows = ss.getSheetByName("팀").getDataRange().getValues().slice(1);
  const teams = teamRows.filter((r) => r[0]).map((r) => ({
    id: String(r[0]), grade: r[1], name: r[2], teacher: r[3], topic: r[4],
    members: String(r[5] || "").split(/[,\n]+/).map((s) => s.trim()).filter(Boolean),
    field: r[6], session: r[7], room: r[8], bg: r[9], method: r[10], effect: r[11], fileUrl: r[12]
  }));

  const qnaRows = ss.getSheetByName("질의응답").getDataRange().getValues().slice(1);
  const qna = qnaRows.filter((r) => r[0]).map((r) => ({
    id: String(r[0]), teamId: String(r[1]), parentId: String(r[2] || ""),
    isTeamReply: r[3] === true || r[3] === "TRUE", authorId: String(r[4]), content: String(r[5]),
    likes: String(r[6] || "").split(",").filter(Boolean), createdAt: String(r[7]), deleted: r[8] === true || r[8] === "TRUE"
  }));

  return { notice, schedule, lectures, teams, qna };
}

function readStudentSelection(userId) {
  if (!userId) return null;
  const rows = SpreadsheetApp.getActiveSpreadsheet().getSheetByName("학생선택").getDataRange().getValues();
  for (let i = 1; i < rows.length; i++) {
    if (String(rows[i][0]) === String(userId)) return { s1: rows[i][1] || "", s2: rows[i][2] || "", s3: rows[i][3] || "", s4: rows[i][4] || "" };
  }
  return null;
}

function saveNotice(text) { SpreadsheetApp.getActiveSpreadsheet().getSheetByName("공지").appendRow(["N" + Date.now(), text || "", text ? "Y" : "N", new Date()]); }

function saveLecture(lec) {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  let sh = ss.getSheetByName("강좌");
  if (!sh) { sh = ss.insertSheet("강좌"); sh.appendRow(["강좌코드", "강좌명", "초청강사", "시작시간", "종료시간", "장소", "강좌내용"]); }
  const rows = sh.getDataRange().getValues();
  for (let i = 1; i < rows.length; i++) {
    if (String(rows[i][0]) === String(lec.id)) {
      sh.getRange(i + 1, 2, 1, 6).setValues([[lec.title, lec.instructor, lec.start, lec.end, lec.room, lec.summary]]);
      return;
    }
  }
  sh.appendRow([lec.id, lec.title, lec.instructor, lec.start, lec.end, lec.room, lec.summary]);
}

function updateTeam(team) {
  const sh = SpreadsheetApp.getActiveSpreadsheet().getSheetByName("팀");
  const rows = sh.getDataRange().getValues();
  for (let i = 1; i < rows.length; i++) {
    if (String(rows[i][0]) === String(team.id)) { sh.getRange(i + 1, 8, 1, 6).setValues([[team.session, team.room, team.bg, team.method, team.effect, team.fileUrl]]); return; }
  }
  sh.appendRow([team.id, team.grade, team.name, team.teacher, team.topic, (team.members || []).join(","), team.field, team.session, team.room, team.bg, team.method, team.effect, team.fileUrl]);
}

function saveSelection(studentId, sel) {
  const sh = SpreadsheetApp.getActiveSpreadsheet().getSheetByName("학생선택");
  const rows = sh.getDataRange().getValues();
  for (let i = 1; i < rows.length; i++) {
    if (String(rows[i][0]) === String(studentId)) { sh.getRange(i + 1, 2, 1, 4).setValues([[sel.s1, sel.s2, sel.s3, sel.s4]]); return; }
  }
  sh.appendRow([studentId, sel.s1, sel.s2, sel.s3, sel.s4]);
}

function addQna(item) { SpreadsheetApp.getActiveSpreadsheet().getSheetByName("질의응답").appendRow([item.id, item.teamId, item.parentId || "", !!item.isTeamReply, item.authorId, item.content, "", item.createdAt, false]); }

function toggleLike(id, userId) {
  const sh = SpreadsheetApp.getActiveSpreadsheet().getSheetByName("질의응답");
  const rows = sh.getDataRange().getValues();
  for (let i = 1; i < rows.length; i++) {
    if (String(rows[i][0]) === String(id)) {
      const likes = String(rows[i][6] || "").split(",").filter(Boolean);
      const idx = likes.indexOf(String(userId));
      if (idx >= 0) likes.splice(idx, 1); else likes.push(String(userId));
      sh.getRange(i + 1, 7).setValue(likes.join(",")); return;
    }
  }
}

function editQna(id, content, userId) {
  const sh = SpreadsheetApp.getActiveSpreadsheet().getSheetByName("질의응답");
  const rows = sh.getDataRange().getValues();
  for (let i = 1; i < rows.length; i++) {
    if (String(rows[i][0]) === String(id) && (String(rows[i][4]) === String(userId) || userId === ADMIN_ID)) { sh.getRange(i + 1, 6).setValue(content); return; }
  }
}

function deleteQna(id, userId) {
  const sh = SpreadsheetApp.getActiveSpreadsheet().getSheetByName("질의응답");
  const rows = sh.getDataRange().getValues();
  for (let i = 1; i < rows.length; i++) {
    if (String(rows[i][0]) === String(id) && (String(rows[i][4]) === String(userId) || userId === ADMIN_ID)) { sh.getRange(i + 1, 9).setValue(true); return; }
  }
}
