// 메인 포스터 3가지 버전. 글자나 그림을 누르면 상세 화면으로 간다

const PHOTO = "images/profile.jpg";
const MOTTO = "학습 격차는 실력의 차이이기 전에 경험의 차이입니다.";

const PATH = [
  { year: "2008", title: "유해물질 분석", place: "한국산업기술시험원", icon: "🔬" },
  { year: "2011", title: "환경 행정", place: "낙동강유역환경청", icon: "🏞️" },
  { year: "2013", title: "수질오염총량 검토", place: "국립환경과학원", icon: "💧" },
  { year: "2024", title: "강의 시작", place: "SW·AI, 기후·생태", icon: "🧑‍🏫" },
  { year: "2026", title: "AI 앱 만들기", place: "코디세이 과정", icon: "💻" },
];

const AREAS = [
  { icon: "📱", title: "스마트폰·생성형 AI", who: "성인·시니어" },
  { icon: "🤖", title: "AI·SW 교육", who: "초등·중등" },
  { icon: "🌱", title: "기후·생태 교육", who: "유아부터 성인" },
  { icon: "🎨", title: "AI 콘텐츠 만들기", who: "청소년·성인" },
];

const ABOUT = "detail.html?page=about";
const CAREER = "detail.html?page=career";
const SKILLS = "detail.html?page=skills";
const WORKS = "detail.html?page=works";

const countGroups = (items) => [
  { label: "대표 작업", n: items.filter((i) => i.group === "featured").length },
  { label: "게임·도구", n: items.filter((i) => i.group === "class").length },
  { label: "공부 프로그램", n: items.filter((i) => i.group === "code").length },
];

const spaceLinks = (items) => items
  .filter((i) => i.group === "space")
  .map((i) => `<a class="p-space" href="${detailUrl(i)}"><b>${escapeHtml(i.title)}</b><span>${escapeHtml(i.kind)}</span></a>`)
  .join("");

const thumbs = (items, count) => items
  .filter((i) => i.image && (i.group === "featured" || i.group === "class"))
  .slice(0, count)
  .map((i) => `<a class="p-thumb" href="${detailUrl(i)}">
      <img src="${escapeHtml(i.image)}" width="640" height="400" alt="${escapeHtml(i.alt || `${i.title} 화면`)}">
      <span>${escapeHtml(i.title)}</span></a>`)
  .join("");

// 만든 것의 개수를 도넛 모양으로 그린다 (둘레를 100 으로 보고 몫만큼 칠한다)
const donut = (counts) => {
  const total = counts.reduce((sum, c) => sum + c.n, 0) || 1;
  let start = 25;
  const rings = counts.map((c, index) => {
    const part = (c.n / total) * 100;
    const ring = `<circle class="donut__part donut__part--${index}" cx="21" cy="21" r="15.915"
      stroke-dasharray="${part} ${100 - part}" stroke-dashoffset="${start}"></circle>`;
    start -= part;
    return ring;
  }).join("");
  return `<svg class="donut" viewBox="0 0 42 42" role="img" aria-label="만든 것 ${total}개">${rings}
    <text x="21" y="24" text-anchor="middle">${total}개</text></svg>`;
};

/* ---------- 1안: 그림 이력서 ---------- */
const posterOne = (items) => {
  const counts = countGroups(items);
  return `
  <div class="poster p1">
    <a class="p1-head" href="${ABOUT}">
      <img class="p1-face" src="${PHOTO}" width="600" height="750" alt="김진아 강사 사진">
      <div>
        <p class="p1-name">김진아</p>
        <p>어려운 기술을 쉬운 말로 바꿔 드리는 강사입니다.</p>
        <span class="p1-ribbon">“차분한 길잡이”</span>
      </div>
    </a>
    <a class="p1-block p1-wide" href="${CAREER}">
      <h2>이렇게 걸어왔어요</h2>
      <ol class="p1-path">
        ${PATH.map((s) => `<li><b>${s.year}</b><i></i><span>${s.title}</span></li>`).join("")}
      </ol>
    </a>
    <a class="p1-block" href="${SKILLS}">
      <h2>나 이거 가르쳐요</h2>
      <ul class="p1-skills">
        ${AREAS.map((a) => `<li><span class="p1-icon">${a.icon}</span><span><b>${a.title}</b><small>${a.who}</small></span></li>`).join("")}
      </ul>
    </a>
    <a class="p1-block" href="${ABOUT}">
      <h2>나의 생각</h2>
      <blockquote>${MOTTO}</blockquote>
    </a>
    <a class="p1-block" href="${WORKS}">
      <h2>내가 만든 것</h2>
      <div class="p1-made">
        ${donut(counts)}
        <ul>${counts.map((c, i) => `<li class="legend legend--${i}">${c.label} ${c.n}</li>`).join("")}</ul>
      </div>
    </a>
    <a class="p1-block" href="${ABOUT}">
      <h2>나를 단어로 표현하면</h2>
      <p class="p1-words"><span class="w3">쉬운 말</span> <span class="w1">환경</span> <span class="w2">AI</span>
        <span class="w1">숲해설</span> <span class="w2">한 단계씩</span> <span class="w3">함께</span>
        <span class="w1">분석화학</span> <span class="w2">꼼꼼한 준비</span> <span class="w1">배움</span></p>
    </a>
    <div class="p1-block">
      <h2>운영하는 공간</h2>
      ${spaceLinks(items)}
    </div>
    <div class="p1-block p1-wide">
      <h2>대표 작업</h2>
      <div class="p-thumbs">${thumbs(items, 4)}</div>
    </div>
  </div>`;
};

/* ---------- 2안: 인물 소개 포스터 ---------- */
const posterTwo = (items) => `
  <div class="poster p2">
    <div class="p2-col">
      <a class="p2-title" href="${ABOUT}">
        <span>AI와 숲을 가르치는</span>
        <strong>김진아</strong>
        <small>어려운 기술을 쉬운 말로</small>
      </a>
      <a class="p2-box" href="${ABOUT}">
        <h2>소개</h2>
        <p>환경을 연구하던 사람이 이제는 교실에서 과학과 기술을 가르칩니다.</p>
      </a>
      <a class="p2-box" href="${SKILLS}">
        <h2>누구를 만나나요</h2>
        <div class="p2-map">
          <span>유아</span><span>초등·중등</span>
          <img src="${PHOTO}" width="600" height="750" alt="김진아 강사 사진">
          <span>성인</span><span>시니어</span>
        </div>
      </a>
    </div>
    <a class="p2-center" href="${ABOUT}">
      <p class="p2-hello">“처음이어도 괜찮아요. 한 단계씩 함께해요!”</p>
      <img src="${PHOTO}" width="600" height="750" alt="김진아 강사 사진">
    </a>
    <div class="p2-col">
      <a class="p2-box" href="${CAREER}">
        <h2>프로필</h2>
        <dl>
          <dt>직업</dt><dd>AI·디지털, 기후·생태 강사</dd>
          <dt>활동</dt><dd>경남 창원</dd>
          <dt>전공</dt><dd>분석화학 석사</dd>
          <dt>수상</dt><dd>NIPA 원장상 (2024)</dd>
          <dt>자격</dt><dd>구글 공인 교육 전문가, 환경교육사</dd>
        </dl>
      </a>
      <a class="p2-box" href="${SKILLS}">
        <h2>김진아의 강점</h2>
        <ul class="p2-strengths">
          ${AREAS.map((a) => `<li><span>${a.icon}</span><div><b>${a.title}</b><small>${a.who}</small></div></li>`).join("")}
        </ul>
      </a>
    </div>
    <a class="p2-quotes" href="${ABOUT}">
      <span>“수업 전에 기기와 계정을 꼼꼼히 준비해요.”</span>
      <span>“막히는 분 곁에서 함께해요.”</span>
      <span>“직접 만져 보고 성공해 봐야 내 것이 돼요.”</span>
    </a>
    <a class="p2-story" href="${CAREER}">
      <h2>주요 성장 이야기</h2>
      <ol>
        ${PATH.map((s, i) => `<li><i>${i + 1}</i><b>${s.year}</b><span class="p2-icon">${s.icon}</span>
          <strong>${s.title}</strong><small>${s.place}</small></li>`).join("")}
      </ol>
    </a>
    <div class="p2-extra">
      <div class="p-thumbs">${thumbs(items, 4)}</div>
      <div class="p2-spaces">${spaceLinks(items)}</div>
    </div>
    <a class="p2-banner" href="${WORKS}">“쉬운 말로 만나면, 기술은 더 가까워집니다.” — 작업물 보러 가기 →</a>
  </div>`;

/* ---------- 3안: 잡지형 인포그래픽 ---------- */
const posterThree = (items) => {
  const counts = countGroups(items);
  const total = counts.reduce((sum, c) => sum + c.n, 0);
  const max = Math.max(...counts.map((c) => c.n), 1);
  return `
  <div class="poster p3">
    <a class="p3-head" href="${ABOUT}">
      <span>AI·디지털 · 기후·생태 교육</span>
      <strong>강사 김진아</strong>
    </a>
    <div class="p3-col">
      <a class="p3-sec" href="${CAREER}">
        <h2>걸어온 길</h2>
        <ol class="p3-path">
          ${PATH.map((s) => `<li><b>${s.year}</b> ${s.title}<small>${s.place}</small></li>`).join("")}
        </ol>
      </a>
      <div class="p3-sec">
        <h2>운영하는 공간</h2>
        ${spaceLinks(items)}
      </div>
    </div>
    <a class="p3-center" href="${ABOUT}">
      <img src="${PHOTO}" width="600" height="750" alt="김진아 강사 사진">
      <p>${MOTTO}</p>
    </a>
    <div class="p3-col">
      <a class="p3-sec" href="${WORKS}">
        <h2>만든 것</h2>
        <p class="p3-big">${total}<small>개</small></p>
        ${counts.map((c) => `<div class="p3-bar"><span>${c.label}</span>
          <svg viewBox="0 0 100 8" preserveAspectRatio="none" aria-hidden="true"><rect width="${(c.n / max) * 100}" height="8"></rect></svg>
          <b>${c.n}</b></div>`).join("")}
      </a>
      <a class="p3-sec" href="${SKILLS}">
        <h2>강의 분야</h2>
        <ul class="p3-areas">${AREAS.map((a) => `<li><span>${a.icon}</span>${a.title}</li>`).join("")}</ul>
      </a>
      <a class="p3-sec" href="${CAREER}">
        <h2>프로필</h2>
        <p>경남 창원 · 분석화학 석사<br>2024 NIPA 원장상<br>구글 공인 교육 전문가</p>
      </a>
    </div>
    <div class="p3-works"><div class="p-thumbs">${thumbs(items, 4)}</div></div>
  </div>`;
};

const POSTERS = { 1: posterOne, 2: posterTwo, 3: posterThree };

const showPoster = (number, items) => {
  const design = POSTERS[number] ? Number(number) : 1;
  document.querySelector("#poster").innerHTML = POSTERS[design](items);
  document.querySelectorAll("[data-design]").forEach((button) => {
    const active = Number(button.dataset.design) === design;
    button.classList.toggle("active", active);
    button.setAttribute("aria-pressed", String(active));
  });
};
