// 메인 화면과 상세 화면이 함께 쓰는 코드: 데이터를 읽어 카드로 그린다

const CONTENT_URL = "data/content.json";

// 외부에서 온 글자는 HTML 로 해석되지 않게 바꾼다
const escapeHtml = (text) =>
  String(text ?? "").replace(/[&<>"']/g, (c) =>
    ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);

// 링크는 http, https 만 허용한다
const safeUrl = (url) => (/^https?:\/\//i.test(url ?? "") ? escapeHtml(url) : "#");

const detailUrl = (item) => `detail.html?id=${encodeURIComponent(item.id)}`;

const loadContent = async () => {
  const response = await fetch(CONTENT_URL, { cache: "no-cache" });
  if (!response.ok) throw new Error(`내용 파일 응답 ${response.status}`);
  const data = await response.json();
  const items = data.items.filter((item) => item.status !== "draft" && item.visible !== false);
  return { design: data.design ?? 1, items };
};

// 태그 이름 → [그림, 색 종류]. 목록에 없는 말은 기본 모양으로 보인다
const TAGS = {
  유아: ["🧸", "who"], 초등: ["🎒", "who"], 중등: ["📘", "who"], 청소년: ["🧢", "who"],
  성인: ["🙋", "who"], 시니어: ["🌼", "who"], 장애인: ["🤝", "who"],
  환경: ["🌱", "eco"], "AI·SW": ["🤖", "aisw"], 디지털: ["📱", "digital"],
  과학: ["🔬", "science"], 콘텐츠: ["🎨", "contents"],
};

const tagChips = (tags = "") => String(tags).split(",").map((t) => t.trim()).filter(Boolean)
  .map((name) => {
    const [icon, kind] = TAGS[name] ?? ["🏷️", "etc"];
    return `<span class="chip chip--${kind}"><i aria-hidden="true">${icon}</i>${escapeHtml(name)}</span>`;
  }).join("");

// HTML 에 data-tags 로 적어 둔 자리를 태그로 채운다
const fillChips = (root) => {
  root.querySelectorAll("[data-tags]").forEach((box) => { box.innerHTML = tagChips(box.dataset.tags); });
};

// 경력 막대: 2024년 1월부터 이번 달까지를 100 으로 보고 위치를 계산한다
const FIRST_YEAR = 2024;
const monthNumber = (text) => {
  const [year, month] = text.split("-").map(Number);
  return (year - FIRST_YEAR) * 12 + month - 1;
};

const drawBars = (root) => {
  const today = new Date();
  const now = (today.getFullYear() - FIRST_YEAR) * 12 + today.getMonth() + 1;
  const years = Array.from({ length: today.getFullYear() - FIRST_YEAR + 1 }, (_, i) => FIRST_YEAR + i);
  const lines = years.map((_, i) => `<line x1="${((i * 12) / now) * 100}" x2="${((i * 12) / now) * 100}" y1="0" y2="10"></line>`).join("");
  root.querySelectorAll(".lane li[data-start]").forEach((row) => {
    const start = monthNumber(row.dataset.start);
    const end = row.dataset.end ? monthNumber(row.dataset.end) + 1 : now;
    row.querySelector(".lane__bar")?.remove();
    row.insertAdjacentHTML("beforeend", `<div class="lane__bar" aria-hidden="true">
      <svg viewBox="0 0 100 10" preserveAspectRatio="none">${lines}
        <rect x="${(start / now) * 100}" y="2" width="${Math.max(((end - start) / now) * 100, 2)}" height="6"></rect></svg>
      <div class="lane__years">${years.map((y) => `<span>${y}</span>`).join("")}</div></div>`);
  });
};

const externalLinks = (links = []) =>
  links.map(({ label, url }) =>
    `<a href="${safeUrl(url)}" target="_blank" rel="noopener">${escapeHtml(label)} ↗</a>`).join("");

// 카드 전체(그림과 글)를 누르면 상세 화면으로 간다
const workCard = (item) => `
  <article class="work card reveal">
    ${item.image
      ? `<img src="${escapeHtml(item.image)}" width="640" height="400" loading="lazy" alt="${escapeHtml(item.alt || item.title)}">`
      : '<div class="work__noimg" aria-hidden="true">🖼️</div>'}
    <div class="work__body">
      ${item.kind ? `<em>${escapeHtml(item.kind)}</em>` : ""}
      <h3><a class="stretched" href="${detailUrl(item)}">${escapeHtml(item.title)}</a></h3>
      <p>${escapeHtml(item.summary)}</p>
      ${item.tech ? `<small>${escapeHtml(item.tech)}</small>` : ""}
      ${item.links?.length ? `<div class="work__links">${externalLinks(item.links)}</div>` : ""}
    </div>
  </article>`;

const codeRow = (item) => `
  <li><a href="${detailUrl(item)}"><b>${escapeHtml(item.title)}</b></a>
    <span>${escapeHtml(item.summary)}</span>${externalLinks(item.links)}</li>`;

const lessonCard = (item) => `
  <li class="card linked"><a class="stretched" href="${detailUrl(item)}"><b>${escapeHtml(item.title)}</b></a>
    <span>${escapeHtml(item.kind)}</span>
    <span class="chips">${tagChips(item.tags)}</span></li>`;

const isAward = (item) => /상\s*수상|원장상|대상|최우수|우수상|장려|금상|은상|동상/.test(item.kind);

const contestCard = (item) => `
  <article class="contest card linked${isAward(item) ? " contest--award" : ""}">
    <span class="contest__icon" aria-hidden="true">${isAward(item) ? "🏆" : "📄"}</span>
    <div>
      <em>${escapeHtml(item.kind)}</em>
      <h4><a class="stretched" href="${detailUrl(item)}">${escapeHtml(item.title)}</a></h4>
      <p>${escapeHtml(item.summary)}</p>
      ${item.tech ? `<small>${escapeHtml(item.tech)}</small>` : ""}
      <div class="chips">${tagChips(item.tags)}</div>
    </div>
  </article>`;

const spaceCard = (item) => `
  <article class="card linked reveal">
    <span class="badge${item.kind.includes("예정") ? " badge--soon" : ""}">${escapeHtml(item.kind)}</span>
    <h4><a class="stretched" href="${detailUrl(item)}">${escapeHtml(item.title)}</a></h4>
    <p>${escapeHtml(item.summary)}</p>
  </article>`;

const GROUPS = {
  featured: { name: "대표 작업", list: "#featured-list", draw: workCard },
  class: { name: "수업용 게임과 도구", list: "#class-list", draw: workCard },
  code: { name: "공부하며 만든 프로그램", list: "#code-list", draw: codeRow },
  lesson: { name: "수업 프로그램", list: "#lesson-list", draw: lessonCard },
  space: { name: "운영하는 공간", list: "#space-list", draw: spaceCard },
  contest: { name: "공모전 수상·출품", list: "#contest-list", draw: contestCard },
};

// root 안에 있는 목록 칸을 모두 채운다. 항목이 없는 묶음은 제목까지 숨긴다
const renderGroups = (root, items) => {
  fillChips(root);
  drawBars(root);
  Object.entries(GROUPS).forEach(([key, { list, draw }]) => {
    const box = root.querySelector(list);
    if (!box) return;
    const mine = items.filter((item) => item.group === key);
    box.innerHTML = mine.map(draw).join("");
    box.closest(".group").hidden = mine.length === 0;
  });
};
