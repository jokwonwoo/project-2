// 섬강고등학교 층별 인터랙티브 SVG 평면도 (B1, 1F, 2F, 3F, 4F)
const FLOOR_MAPS = {
  B1: {
    title: "B1 · 체육관",
    viewBox: "0 0 520 300",
    rooms: [
      { id: "체육관", label: "B1 체육관\n(전체발표 세션)", x: 60, y: 40, w: 400, h: 220, type: "room" }
    ]
  },
  "1F": {
    title: "1F · 등록 및 도서관",
    viewBox: "0 0 600 540",
    rooms: [
      { id: "기계실", label: "기계실", x: 185, y: 20, w: 120, h: 45, type: "util" },
      { id: "WC", label: "WC", x: 185, y: 68, w: 120, h: 55, type: "util" },
      { id: "지음도서관", label: "지음도서관", x: 25, y: 135, w: 280, h: 370, type: "room" },
      { id: "컴퓨터실", label: "컴퓨터실", x: 145, y: 135, w: 160, h: 120, type: "room" },
      { id: "학부모실", label: "학부모실", x: 350, y: 95, w: 95, h: 52, type: "util" },
      { id: "스텔라운지(1F)", label: "스텔라운지", x: 335, y: 165, w: 100, h: 80, type: "util" },
      { id: "인쇄실", label: "인쇄실", x: 450, y: 145, w: 90, h: 52, type: "util" },
      { id: "소모품 보관실", label: "소모품·문서고", x: 455, y: 205, w: 110, h: 56, type: "util" },
      { id: "서버실", label: "서버실", x: 425, y: 270, w: 95, h: 48, type: "util" },
      { id: "행정실장실", label: "행정실장실", x: 385, y: 325, w: 105, h: 48, type: "util" },
      { id: "행정실", label: "행정실", x: 330, y: 380, w: 115, h: 60, type: "util" },
      { id: "계단(1F)", label: "계단", x: 315, y: 445, w: 48, h: 38, type: "util" },
      { id: "EV(1F)", label: "EV", x: 315, y: 488, w: 48, h: 25, type: "util" }
    ]
  },
  "2F": {
    title: "2F · 특별실 및 교무실",
    viewBox: "0 0 620 660",
    rooms: [
      { id: "WC(2F상)", label: "WC", x: 185, y: 18, w: 110, h: 48, type: "util" },
      { id: "악기보관실", label: "악기보관실", x: 305, y: 18, w: 105, h: 48, type: "util" },
      { id: "과학실1", label: "과학실1", x: 25, y: 80, w: 85, h: 95, type: "room" },
      { id: "과학이론실", label: "과학이론실", x: 115, y: 80, w: 85, h: 60, type: "room" },
      { id: "과학준비실", label: "과학준비실", x: 115, y: 145, w: 85, h: 30, type: "util" },
      { id: "과학실2", label: "과학실2", x: 205, y: 80, w: 85, h: 95, type: "room" },
      { id: "상상마당", label: "상상마당", x: 25, y: 185, w: 265, h: 135, type: "room" },
      { id: "음악실", label: "음악실", x: 390, y: 72, w: 100, h: 58, type: "room" },
      { id: "개인연습실", label: "개인연습실", x: 465, y: 135, w: 100, h: 56, type: "room" },
      { id: "휴게실", label: "휴게실 1·2", x: 495, y: 198, w: 95, h: 44, type: "util" },
      { id: "스텔라운지(2F)", label: "스텔라운지", x: 310, y: 195, w: 95, h: 70, type: "util" },
      { id: "교직원 라운지", label: "교직원 라운지", x: 430, y: 250, w: 115, h: 54, type: "util" },
      { id: "보건실", label: "보건실", x: 365, y: 310, w: 100, h: 50, type: "util" },
      { id: "WC(2F중)", label: "WC", x: 75, y: 345, w: 70, h: 65, type: "util" },
      { id: "Wee 클래스", label: "Wee 클래스", x: 150, y: 345, w: 70, h: 65, type: "util" },
      { id: "특수학급", label: "특수학급", x: 225, y: 345, w: 70, h: 65, type: "room" },
      { id: "소통마루", label: "소통마루", x: 25, y: 418, w: 270, h: 105, type: "room" },
      { id: "미술실1", label: "미술실1", x: 25, y: 535, w: 90, h: 85, type: "room" },
      { id: "미술준비실", label: "미술준비실", x: 120, y: 565, w: 75, h: 55, type: "util" },
      { id: "미술실2", label: "미술실2", x: 200, y: 535, w: 90, h: 85, type: "room" },
      { id: "방송실", label: "방송실", x: 300, y: 540, w: 70, h: 36, type: "util" },
      { id: "스튜디오", label: "스튜디오", x: 300, y: 582, w: 70, h: 38, type: "util" },
      { id: "교감실", label: "교감실", x: 470, y: 425, w: 100, h: 48, type: "util" },
      { id: "교무지원센터", label: "교무지원센터", x: 430, y: 480, w: 115, h: 54, type: "util" },
      { id: "교장실", label: "교장실", x: 385, y: 542, w: 105, h: 52, type: "util" }
    ]
  },
  "3F": {
    title: "3F · 1학년 교실",
    viewBox: "0 0 620 680",
    rooms: [
      { id: "WC(3F상)", label: "WC", x: 195, y: 18, w: 105, h: 45, type: "util" },
      { id: "개별학습공간(3F)", label: "개별학습공간", x: 310, y: 18, w: 110, h: 45, type: "util" },
      { id: "준비실(3F)", label: "준비실", x: 25, y: 80, w: 55, h: 85, type: "util" },
      { id: "기술가정실", label: "기술가정실", x: 85, y: 80, w: 110, h: 85, type: "room" },
      { id: "디지털 LAB", label: "디지털 LAB", x: 200, y: 80, w: 95, h: 85, type: "room" },
      { id: "PBL실", label: "PBL실", x: 375, y: 75, w: 115, h: 80, type: "room" },
      { id: "1-10", label: "1-10", x: 495, y: 155, w: 95, h: 72, type: "room" },
      { id: "1-9", label: "1-9", x: 425, y: 235, w: 95, h: 72, type: "room" },
      { id: "1-8", label: "1-8", x: 350, y: 315, w: 95, h: 72, type: "room" },
      { id: "WC(3F중)", label: "WC", x: 75, y: 355, w: 80, h: 78, type: "util" },
      { id: "1-7", label: "1-7", x: 162, y: 355, w: 105, h: 78, type: "room" },
      { id: "교사연구실(3F)", label: "교사연구실", x: 355, y: 405, w: 95, h: 46, type: "util" },
      { id: "1-6", label: "1-6", x: 465, y: 455, w: 95, h: 72, type: "room" },
      { id: "1-5", label: "1-5", x: 395, y: 532, w: 95, h: 72, type: "room" },
      { id: "1-4", label: "1-4", x: 325, y: 588, w: 90, h: 72, type: "room" },
      { id: "1학년부 교무실", label: "1학년부\n교무실", x: 248, y: 588, w: 72, h: 72, type: "util" },
      { id: "1-3", label: "1-3", x: 165, y: 588, w: 78, h: 72, type: "room" },
      { id: "1-2", label: "1-2", x: 84, y: 588, w: 76, h: 72, type: "room" },
      { id: "1-1", label: "1-1", x: 15, y: 588, w: 65, h: 72, type: "room" }
    ]
  },
  "4F": {
    title: "4F · 2학년 교실",
    viewBox: "0 0 620 680",
    rooms: [
      { id: "WC(4F상)", label: "WC", x: 195, y: 18, w: 105, h: 45, type: "util" },
      { id: "교사연구실(4F)", label: "교사연구실", x: 310, y: 18, w: 105, h: 45, type: "util" },
      { id: "2-9", label: "2-9", x: 25, y: 80, w: 85, h: 82, type: "room" },
      { id: "2-8", label: "2-8", x: 115, y: 80, w: 85, h: 82, type: "room" },
      { id: "2-7", label: "2-7", x: 205, y: 80, w: 85, h: 82, type: "room" },
      { id: "계단형 강의실", label: "계단형\n강의실", x: 365, y: 72, w: 110, h: 80, type: "room" },
      { id: "교과교실2", label: "교과교실2", x: 485, y: 120, w: 105, h: 74, type: "room" },
      { id: "러닝센터", label: "러닝센터", x: 375, y: 205, w: 130, h: 62, type: "room" },
      { id: "WC(4F중)", label: "WC", x: 65, y: 335, w: 75, h: 78, type: "util" },
      { id: "개별학습공간(4F)", label: "개별학습\n공간", x: 145, y: 335, w: 80, h: 78, type: "util" },
      { id: "교과교실1", label: "교과교실1", x: 230, y: 335, w: 85, h: 78, type: "room" },
      { id: "상담공간", label: "상담공간", x: 365, y: 350, w: 95, h: 52, type: "util" },
      { id: "2-6", label: "2-6", x: 470, y: 455, w: 95, h: 72, type: "room" },
      { id: "2-5", label: "2-5", x: 400, y: 532, w: 95, h: 72, type: "room" },
      { id: "2-4", label: "2-4", x: 325, y: 588, w: 85, h: 72, type: "room" },
      { id: "2학년부 교무실", label: "2학년부\n교무실", x: 248, y: 588, w: 72, h: 72, type: "util" },
      { id: "2-3", label: "2-3", x: 165, y: 588, w: 78, h: 72, type: "room" },
      { id: "2-2", label: "2-2", x: 84, y: 588, w: 76, h: 72, type: "room" },
      { id: "2-1", label: "2-1", x: 15, y: 588, w: 65, h: 72, type: "room" }
    ]
  }
};

function renderFloorSvg(floorKey, activeRoomsSet, selectedRoomId, onRoomClick) {
  const floor = FLOOR_MAPS[floorKey];
  if (!floor) return "";

  const svgNS = "http://www.w3.org/2000/svg";
  const svg = document.createElementNS(svgNS, "svg");
  svg.setAttribute("viewBox", floor.viewBox);

  floor.rooms.forEach((r) => {
    const isActive = activeRoomsSet.has(r.id);
    const isSelected = selectedRoomId === r.id;

    let fill = r.type === "util" ? "#edf2f7" : "#ffffff";
    let stroke = r.type === "util" ? "#cbd5e1" : "#94a3b8";
    let textColor = r.type === "util" ? "#64748b" : "#1e293b";

    if (isActive) {
      fill = "#dbeafe";
      stroke = "#2563eb";
      textColor = "#1e3a8a";
    }
    if (isSelected) {
      fill = "#1e3a5f";
      stroke = "#142844";
      textColor = "#ffffff";
    }

    const rect = document.createElementNS(svgNS, "rect");
    rect.setAttribute("x", r.x);
    rect.setAttribute("y", r.y);
    rect.setAttribute("width", r.w);
    rect.setAttribute("height", r.h);
    rect.setAttribute("rx", 8);
    rect.setAttribute("fill", fill);
    rect.setAttribute("stroke", stroke);
    rect.setAttribute("stroke-width", isSelected || isActive ? 2.2 : 1.2);
    rect.setAttribute("class", "room-shape");
    rect.addEventListener("click", () => onRoomClick(r.id));
    svg.appendChild(rect);

    const lines = r.label.split("\n");
    lines.forEach((line, idx) => {
      const text = document.createElementNS(svgNS, "text");
      text.setAttribute("x", r.x + r.w / 2);
      const offsetY = (idx - (lines.length - 1) / 2) * 16;
      text.setAttribute("y", r.y + r.h / 2 + offsetY);
      text.setAttribute("font-size", r.w < 75 ? 11 : 13);
      text.setAttribute("class", "room-label");
      text.setAttribute("fill", textColor);
      text.textContent = line;
      svg.appendChild(text);
    });

    if (isActive && !isSelected) {
      const dot = document.createElementNS(svgNS, "circle");
      dot.setAttribute("cx", r.x + r.w / 2);
      dot.setAttribute("cy", r.y + r.h - 10);
      dot.setAttribute("r", 3.5);
      dot.setAttribute("fill", "#2563eb");
      svg.appendChild(dot);
    }
  });

  return svg;
}
