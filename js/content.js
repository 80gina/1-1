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
    <span>${escapeHtml(item.kind)}</span></li>`;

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
};

// root 안에 있는 목록 칸을 모두 채운다. 항목이 없는 묶음은 제목까지 숨긴다
const renderGroups = (root, items) => {
  Object.entries(GROUPS).forEach(([key, { list, draw }]) => {
    const box = root.querySelector(list);
    if (!box) return;
    const mine = items.filter((item) => item.group === key);
    box.innerHTML = mine.map(draw).join("");
    box.closest(".group").hidden = mine.length === 0;
  });
};
