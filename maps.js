// 섬강고등학교 층별 학교 구조도 (B1 체육관 + 1F~4F 무손실 이미지, 교실 클릭 상호작용 없음)
const FLOOR_MAP_IMAGES = {
  "1F": { title: "1F · 등록 및 도서관", src: "1f.png" },
  "2F": { title: "2F · 특별실 및 교무실", src: "2f.png" },
  "3F": { title: "3F · 1학년 교실", src: "3f.png" },
  "4F": { title: "4F · 2학년 교실", src: "4f.png" }
};

function renderFloorImageMap(floor, onZoom) {
  const wrap = document.createElement("div");

  if (floor === "B1") {
    wrap.className = "b1-gym-card";
    wrap.innerHTML = `
      <div class="b1-gym-icon">🏀</div>
      <div class="b1-gym-title">B1 체육관</div>
      <div class="b1-gym-sub">지하 1층은 체육관 단독 공간입니다.<br />13:30 ~ 15:00 전체 학술 발표 세션이 진행됩니다.</div>
    `;
    return wrap;
  }

  const info = FLOOR_MAP_IMAGES[floor];
  if (!info) return wrap;

  wrap.className = "map-img-wrap";
  wrap.innerHTML = `
    <div class="map-img-head">
      <span class="tds-badge tds-badge-blue">${floor}</span>
      <span class="map-img-title">${info.title}</span>
      <button type="button" class="map-zoom-btn">🔍 크게 보기</button>
    </div>
    <img class="map-img" src="${info.src}" alt="${info.title} 구조도" />
  `;

  const triggerZoom = () => { if (typeof onZoom === "function") onZoom(info.src, info.title); };
  wrap.querySelector(".map-zoom-btn").addEventListener("click", triggerZoom);
  wrap.querySelector(".map-img").addEventListener("click", triggerZoom);
  return wrap;
}
