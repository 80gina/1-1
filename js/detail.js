// 상세 화면: detail.html?id=작품이름  또는  detail.html?page=about|skills|career|works

const PAGES = {
  about: { title: "소개", section: "#about" },
  skills: { title: "강의 분야", section: "#skills" },
  career: { title: "경력", section: "#career" },
  works: { title: "작업물", section: "#projects" },
};

const main = document.querySelector("#detail");

// 메인 화면에서 고른 밝기를 그대로 쓴다
const applyTheme = () => {
  let theme = null;
  try {
    theme = localStorage.getItem("theme");
  } catch {
    // 저장소를 못 쓰면 컴퓨터 설정을 따른다
  }
  theme ??= window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light";
  const root = document.documentElement;
  root.setAttribute("data-theme", theme);
  root.classList.remove("light", "dark");
  root.classList.add(theme);
};

const showMissing = () => {
  main.innerHTML = `<p class="status">찾는 내용이 없습니다. 숨겨졌거나 지워졌을 수 있어요.</p>
    <p class="status"><a class="button" href="index.html">처음 화면으로</a></p>`;
};

const showItem = (item, items) => {
  const group = GROUPS[item.group];
  const siblings = items.filter((i) => i.group === item.group);
  const at = siblings.indexOf(item);
  const prev = siblings[at - 1];
  const next = siblings[at + 1];
  const paragraphs = (item.detail || "").split(/\n\s*\n/).filter((p) => p.trim());

  document.title = `${item.title} | 김진아 강사`;
  main.innerHTML = `
    <article class="item">
      <p class="item__group">${escapeHtml(group?.name ?? "")}</p>
      <h1>${escapeHtml(item.title)}</h1>
      ${item.kind ? `<p class="item__kind">${escapeHtml(item.kind)}</p>` : ""}
      ${item.image ? `<img class="item__image" src="${escapeHtml(item.image)}" alt="${escapeHtml(item.alt || item.title)}">` : ""}
      ${item.summary ? `<p class="item__summary">${escapeHtml(item.summary)}</p>` : ""}
      ${paragraphs.map((p) => `<p class="item__text">${escapeHtml(p)}</p>`).join("")}
      ${item.tech ? `<p class="item__tech">사용한 것: ${escapeHtml(item.tech)}</p>` : ""}
      <div class="item__links">
        ${(item.links ?? []).map(({ label, url }) =>
          `<a class="button" href="${safeUrl(url)}" target="_blank" rel="noopener">${escapeHtml(label)} ↗</a>`).join("")}
      </div>
      <nav class="item__nav" aria-label="이전·다음">
        ${prev ? `<a href="${detailUrl(prev)}">← ${escapeHtml(prev.title)}</a>` : "<span></span>"}
        ${next ? `<a href="${detailUrl(next)}">${escapeHtml(next.title)} →</a>` : "<span></span>"}
      </nav>
    </article>`;
};

// 메인 화면(index.html)의 해당 구역을 그대로 가져와 보여 준다. 내용을 두 번 적지 않기 위해서다
const showPage = async ({ title, section }, items) => {
  const response = await fetch("index.html");
  if (!response.ok) throw new Error(`화면 파일 응답 ${response.status}`);
  const source = new DOMParser().parseFromString(await response.text(), "text/html");
  const found = source.querySelector(section);
  found.querySelectorAll("#filters, #project-status, #project-list, #content-status").forEach((e) => e.remove());
  // 'GitHub 저장소' 소제목은 목록이 있는 메인 화면에만 둔다
  found.querySelectorAll(".works__sub").forEach((heading) => {
    if (!heading.closest(".group")) {
      heading.nextElementSibling?.remove();
      heading.remove();
    }
  });
  renderGroups(found, items);
  document.title = `${title} | 김진아 강사`;
  main.innerHTML = "";
  main.classList.add("detail--page");
  main.append(document.importNode(found, true));
};

const start = async () => {
  applyTheme();
  const query = new URLSearchParams(window.location.search);
  try {
    const { items } = await loadContent();
    const page = PAGES[query.get("page")];
    if (page) {
      await showPage(page, items);
      return;
    }
    const item = items.find((i) => i.id === query.get("id"));
    if (item) showItem(item, items);
    else showMissing();
  } catch (error) {
    console.warn("상세 화면을 불러오지 못했습니다:", error.message);
    main.innerHTML = '<p class="status">내용을 불러올 수 없습니다. 잠시 뒤 새로고침해 주세요.</p>';
  }
};

start();
