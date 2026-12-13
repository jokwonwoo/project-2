// 프로젝트 ver-2 스프레드시트(계정 + 설문지 응답 시트1) 실시간 선택 강좌 연동
(function () {
  const SHEET_ID = "1OF63vi1yIuSDfGyckqBpn7jgHQXIpDxNH7DcrLBZFxI";

  function parseGvizJson(text) {
    const start = text.indexOf("{");
    const end = text.lastIndexOf("}");
    if (start === -1 || end === -1) return [];
    const data = JSON.parse(text.slice(start, end + 1));
    return data.table && data.table.rows ? data.table.rows : [];
  }

  function cellVal(row, idx) {
    const c = row && row.c && row.c[idx];
    if (!c || c.v === null || c.v === undefined) return "";
    return String(c.f !== undefined && c.f !== null ? c.f : c.v).trim();
  }

  async function syncSelectionsFromGoogleSheet() {
    if (typeof state === "undefined") return;
    try {
      const merged = Object.assign({}, state.selections || {});

      // 1) 계정 시트 (E~H열: 1~4교시 선택강좌)
      const acctUrl = `https://docs.google.com/spreadsheets/d/${SHEET_ID}/gviz/tq?tqx=out:json&sheet=${encodeURIComponent("계정")}&_=${Date.now()}`;
      const acctRes = await fetch(acctUrl);
      if (acctRes.ok) {
        const rows = parseGvizJson(await acctRes.text());
        rows.forEach((r) => {
          const id = cellVal(r, 0).replace(/\s+/g, "");
          if (!id || id === "학번") return;
          const s1 = cellVal(r, 4), s2 = cellVal(r, 5), s3 = cellVal(r, 6), s4 = cellVal(r, 7);
          if (s1 || s2 || s3 || s4) merged[id] = { s1, s2, s3, s4 };
        });
      }

      // 2) 설문지 응답 시트1 (B열: 학번, D~G열: 1~4교시 선택강좌 — 최신 응답 우선)
      const formUrl = `https://docs.google.com/spreadsheets/d/${SHEET_ID}/gviz/tq?tqx=out:json&sheet=${encodeURIComponent("설문지 응답 시트1")}&_=${Date.now()}`;
      const formRes = await fetch(formUrl);
      if (formRes.ok) {
        const rows = parseGvizJson(await formRes.text());
        rows.forEach((r) => {
          const id = cellVal(r, 1).replace(/\s+/g, "");
          if (!id || id.includes("학번")) return;
          const s1 = cellVal(r, 3), s2 = cellVal(r, 4), s3 = cellVal(r, 5), s4 = cellVal(r, 6);
          if (s1 || s2 || s3 || s4) merged[id] = { s1, s2, s3, s4 };
        });
      }

      state.selections = merged;
      if (typeof saveLocal === "function" && typeof STORAGE_KEYS !== "undefined") {
        saveLocal(STORAGE_KEYS.SELECTIONS, state.selections);
      }
      if (typeof renderHomeMyLectures === "function") renderHomeMyLectures();
      if (typeof renderMyLectures === "function") renderMyLectures();
    } catch (err) {
      console.warn("Google Sheet sync error:", err);
    }
  }

  window.syncSelectionsFromGoogleSheet = syncSelectionsFromGoogleSheet;

  // enterApp 래핑: 로그인 직후 자동 동기화
  if (typeof window.enterApp === "function") {
    const origEnterApp = window.enterApp;
    window.enterApp = function () {
      origEnterApp.apply(this, arguments);
      syncSelectionsFromGoogleSheet();
    };
  }

  // 이미 로그인된 상태로 페이지 로드된 경우 즉시 동기화
  if (typeof state !== "undefined" && state.user) {
    syncSelectionsFromGoogleSheet();
  }
})();
