// 흐름: 사용자 이벤트 → 상태(state) 변경 → 화면 다시 그리기(render)

const GITHUB_USER = "80gina";
const API_URL = `https://api.github.com/users/${GITHUB_USER}/repos?sort=updated&per_page=100`;
const SCROLL_TOP_AT = 300;     // 이만큼(px) 내려가면 '맨 위로' 버튼이 보인다
const HEADER_COLOR_AT = 60;    // 이만큼(px) 내려가면 메뉴 배경색이 생긴다
const REVEAL_THRESHOLD = 0.2;  // 요소가 20% 보이면 나타난다
const MAX_PROJECTS = 12;
const TYPING_TEXT = "어려운 기술을 쉬운 말로 바꿔 드립니다.";
// 문의를 받을 이메일. 적어 두면 보내기를 누를 때 방문자의 메일 앱이 열린다
const CONTACT_EMAIL = "yellow_mug@naver.com";
// 문의 내용을 받는 구글폼. 주소와 칸 번호(entry.숫자)는 구글폼 미리보기 화면에서 얻는다.
// 비워 두면 위 이메일로 메일 앱이 열린다
const GOOGLE_FORM = {
  url: "https://docs.google.com/forms/d/e/1FAIpQLSfPouiGyG4tk1qqegjvePtffG7A3iEt4_f6FIgcXmg9eaFPDw/formResponse",
  entries: { name: "entry.1711721810", email: "entry.619888891", message: "entry.947780890" },
};

const $ = (selector) => document.querySelector(selector);
const $$ = (selector) => document.querySelectorAll(selector);

// localStorage 를 못 쓰는 환경에서도 페이지가 멈추지 않게 감싼다
const loadTheme = () => {
  try {
    return localStorage.getItem("theme");
  } catch {
    return null;
  }
};
const saveTheme = (theme) => {
  try {
    localStorage.setItem("theme", theme);
  } catch {
    // 저장을 못 해도 화면 전환은 된다
  }
};

const systemDark = window.matchMedia("(prefers-color-scheme: dark)");

const state = {
  theme: loadTheme() ?? (systemDark.matches ? "dark" : "light"),
  menuOpen: false,
  projects: { status: "loading", repos: [], filter: "전체" },
};

/* ---------- 1. 다크 모드 ---------- */
const renderTheme = () => {
  const dark = state.theme === "dark";
  const root = document.documentElement;
  // 미션 요구대로 data-theme 속성으로 바꾸고, class(light/dark)도 함께 맞춘다
  root.setAttribute("data-theme", state.theme);
  root.classList.remove("light", "dark");
  root.classList.add(state.theme);
  const button = $("#theme-toggle");
  button.textContent = dark ? "☀️" : "🌙";
  button.setAttribute("aria-label", dark ? "밝은 화면으로 바꾸기" : "어두운 화면으로 바꾸기");
};

$("#theme-toggle").addEventListener("click", () => {
  state.theme = state.theme === "dark" ? "light" : "dark";
  saveTheme(state.theme);
  renderTheme();
});

// 직접 고른 적이 없으면 컴퓨터 설정을 따라간다
systemDark.addEventListener("change", ({ matches }) => {
  if (loadTheme() === null) {
    state.theme = matches ? "dark" : "light";
    renderTheme();
  }
});

/* ---------- 2. 햄버거 메뉴 ---------- */
const renderMenu = () => {
  $("#nav-menu").classList.toggle("active", state.menuOpen);
  const button = $("#menu-toggle");
  button.setAttribute("aria-expanded", String(state.menuOpen));
  button.setAttribute("aria-label", state.menuOpen ? "메뉴 닫기" : "메뉴 열기");
  button.textContent = state.menuOpen ? "✕" : "☰";
};

$("#menu-toggle").addEventListener("click", () => {
  state.menuOpen = !state.menuOpen;
  renderMenu();
  // 키보드 사용자를 위해 열리면 첫 메뉴 항목으로 포커스를 옮긴다
  if (state.menuOpen) $(".nav__link").focus();
});

// Esc 로 메뉴를 닫고 포커스를 햄버거 버튼으로 돌려 보낸다
document.addEventListener("keydown", ({ key }) => {
  if (key !== "Escape" || !state.menuOpen) return;
  state.menuOpen = false;
  renderMenu();
  $("#menu-toggle").focus();
});

/* ---------- 3. 부드러운 스크롤 ---------- */
$$('a[href^="#"]').forEach((link) => {
  link.addEventListener("click", (event) => {
    const target = $(link.getAttribute("href"));
    if (!target) return;
    event.preventDefault();
    state.menuOpen = false;
    renderMenu();
    target.scrollIntoView({ behavior: "smooth" });
  });
});

/* ---------- 4. 스크롤: 메뉴 배경색, 맨 위로 버튼 ---------- */
const renderScroll = () => {
  $(".header").classList.toggle("scrolled", window.scrollY >= HEADER_COLOR_AT);
  $("#to-top").classList.toggle("show", window.scrollY >= SCROLL_TOP_AT);
};

window.addEventListener("scroll", renderScroll, { passive: true });
$("#to-top").addEventListener("click", () => window.scrollTo({ top: 0, behavior: "smooth" }));

/* ---------- 5. 스크롤 애니메이션 ---------- */
const observer = "IntersectionObserver" in window
  ? new IntersectionObserver((entries) => {
    entries
      .filter((entry) => entry.isIntersecting)
      .forEach(({ target }) => {
        target.classList.add("visible");
        observer.unobserve(target);
      });
  }, { threshold: REVEAL_THRESHOLD })
  : null;

const observeReveal = (root) => {
  if (!observer) return;
  root.querySelectorAll(".reveal:not(.visible)").forEach((element) => observer.observe(element));
};

if (observer) document.documentElement.classList.add("js");
observeReveal(document);

/* ---------- 6. GitHub 저장소 불러오기 ---------- */
const projectCard = ({ name, description, language, stargazers_count: stars, html_url: url }) => `
  <article class="project card">
    <h3><a href="${escapeHtml(url)}" target="_blank" rel="noopener">${escapeHtml(name)}</a></h3>
    <p>${escapeHtml(description ?? "설명이 없는 저장소입니다.")}</p>
    <div class="project__meta">
      <span>${escapeHtml(language ?? "기타")}</span>
      <span>⭐ ${Number(stars)}</span>
    </div>
  </article>`;

const renderProjects = () => {
  const { status, repos, filter } = state.projects;
  const box = $("#project-status");
  const list = $("#project-list");
  const filters = $("#filters");
  list.innerHTML = "";
  filters.innerHTML = "";

  if (status === "loading") {
    box.innerHTML = '<div class="spinner"></div><p>로딩 중...</p>';
    return;
  }
  if (status === "error") {
    box.innerHTML = `<p>프로젝트를 불러올 수 없습니다.</p>
      <button type="button" class="button" id="retry">다시 시도</button>`;
    $("#retry").addEventListener("click", loadProjects);
    return;
  }
  if (repos.length === 0) {
    box.innerHTML = "<p>표시할 프로젝트가 없습니다.</p>";
    return;
  }

  box.innerHTML = "";
  const languages = ["전체", ...new Set(repos.map(({ language }) => language ?? "기타"))];
  filters.innerHTML = languages
    .map((language) => `<button type="button" class="filter${language === filter ? " active" : ""}"
      aria-pressed="${language === filter}" data-language="${escapeHtml(language)}">${escapeHtml(language)}</button>`)
    .join("");

  list.innerHTML = repos
    .filter(({ language }) => filter === "전체" || (language ?? "기타") === filter)
    .slice(0, MAX_PROJECTS)
    .map(projectCard)
    .join("");
};

const loadProjects = async () => {
  state.projects = { status: "loading", repos: [], filter: "전체" };
  renderProjects();
  try {
    // ① 요청: 답이 올 때까지 기다린다 (네트워크가 끊기면 여기서 오류가 난다)
    const response = await fetch(API_URL);
    // ② 응답 확인: fetch 는 403 같은 답도 오류로 보지 않으므로 직접 오류로 만든다
    //    요청 한도(시간당 60회)를 넘으면 403 이 온다
    if (!response.ok) throw new Error(`GitHub 응답 ${response.status}`);
    // ③ 응답 JSON 처리: 본문을 객체로 바꾸고 복제(fork)한 저장소는 뺀다
    const data = await response.json();
    state.projects.repos = data.filter(({ fork }) => !fork);
    // ④ 성공 상태로 바꾼다 (아래 renderProjects 가 카드로 그린다)
    state.projects.status = "success";
  } catch (error) {
    // ⑤ 실패 분기: ①②③ 어디서 났든 한곳에서 잡아 오류 상태로 바꾼다
    console.warn("프로젝트를 불러오지 못했습니다:", error.message);
    state.projects.status = "error";
  }
  renderProjects();
};

// 이벤트 위임: 버튼마다 따로 달지 않고 부모(#filters)에 한 번만 건다.
// 버튼은 renderProjects 가 다시 그릴 때마다 새로 만들어지는데, 부모는 그대로라 연결이 사라지지 않는다.
$("#filters").addEventListener("click", ({ target }) => {
  const button = target.closest("[data-language]");
  if (!button) return;
  state.projects.filter = button.dataset.language;
  renderProjects();
});

/* ---------- 7. 문의 폼 검사 ---------- */
const FIELDS = ["name", "email", "message"];

const checkField = (field, value) => {
  const text = value.trim();
  if (field === "name") return text ? "" : "이름을 입력해 주세요.";
  if (field === "email") {
    if (!text) return "이메일을 입력해 주세요.";
    return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(text) ? "" : "이메일 형식이 올바르지 않습니다. 예: name@example.com";
  }
  return text ? "" : "메시지를 입력해 주세요.";
};

const renderField = (field, message) => {
  const input = $(`#${field}`);
  $(`#${field}-error`).textContent = message;
  input.closest(".field").classList.toggle("invalid", message !== "");
  input.setAttribute("aria-invalid", String(message !== ""));
};

// input 이벤트: 글자를 칠 때마다. 이미 오류가 보이는 칸만 고치는 즉시 다시 검사한다.
// (제출 이벤트는 아래 submit 에서 모든 칸을 한꺼번에 검사하고 보낸다)
FIELDS.forEach((field) => {
  $(`#${field}`).addEventListener("input", ({ target }) => {
    $("#form-success").textContent = "";
    // 이미 오류가 보이는 칸은 고치는 즉시 다시 검사한다
    if (target.closest(".field").classList.contains("invalid")) {
      renderField(field, checkField(field, target.value));
    }
  });
});

const sendForm = async (form, data) => {
  const status = $("#form-success");
  const button = form.querySelector('[type="submit"]');
  button.disabled = true;
  status.textContent = "보내는 중입니다...";
  try {
    // 구글폼은 다른 주소에서 온 요청의 답을 읽게 해 주지 않아(no-cors) 보냈다는 것까지만 알 수 있다
    const body = new URLSearchParams();
    Object.entries(GOOGLE_FORM.entries).forEach(([field, entry]) => body.append(entry, data[field]));
    await fetch(GOOGLE_FORM.url, { method: "POST", mode: "no-cors", body });
    form.reset();
    status.textContent = "문의를 보냈습니다. 감사합니다!";
  } catch (error) {
    console.warn("문의를 보내지 못했습니다:", error.message);
    status.textContent = `전송하지 못했습니다. ${CONTACT_EMAIL} 로 메일을 보내 주세요.`;
  }
  button.disabled = false;
};

// submit 이벤트: 제출 버튼을 눌렀을 때 한 번. 모든 칸 검사 → 통과하면 전송(sendForm)
$("#contact-form").addEventListener("submit", (event) => {
  event.preventDefault();
  const errors = FIELDS.map((field) => [field, checkField(field, $(`#${field}`).value)]);
  errors.forEach(([field, message]) => renderField(field, message));

  const firstWrong = errors.find(([, message]) => message !== "");
  if (firstWrong) {
    $("#form-success").textContent = "";
    $(`#${firstWrong[0]}`).focus();
    return;
  }
  const [name, email, message] = FIELDS.map((field) => $(`#${field}`).value.trim());
  if (GOOGLE_FORM.url) {
    sendForm(event.target, { name, email, message });
    return;
  }
  if (!CONTACT_EMAIL) {
    // 받을 곳이 없으면 보냈다고 말하지 않는다
    $("#form-success").textContent = "입력은 확인했습니다. 다만 전송 기능을 준비 중이라 아직 전달되지 않습니다.";
    return;
  }
  const subject = encodeURIComponent(`[강의 문의] ${name}`);
  const body = encodeURIComponent(`${message}\n\n답장 받을 이메일: ${email}`);
  window.location.href = `mailto:${CONTACT_EMAIL}?subject=${subject}&body=${body}`;
  $("#form-success").textContent = "메일 앱이 열리면 '보내기'를 눌러 주세요. 감사합니다!";
});

/* ---------- 8. 타자기 효과 ---------- */
const typeText = (text, element, index = 0) => {
  element.textContent = text.slice(0, index);
  if (index < text.length) setTimeout(() => typeText(text, element, index + 1), 90);
};

/* ---------- 9. 작업물과 포스터 (data/content.json) ---------- */
const startContent = async () => {
  const status = $("#content-status");
  try {
    const { design, items } = await loadContent();
    const asked = new URLSearchParams(window.location.search).get("design");
    showPoster(asked ?? design, items);
    $$("[data-design]").forEach((button) => {
      button.addEventListener("click", () => showPoster(button.dataset.design, items));
    });
    renderGroups(document, items);
    observeReveal(document);
    // 카드가 생기면 높이가 달라지므로, 주소에 #이 있으면 그 자리로 다시 간다
    if (window.location.hash) $(window.location.hash)?.scrollIntoView();
  } catch (error) {
    console.warn("작업물을 불러오지 못했습니다:", error.message);
    status.textContent = "작업물을 불러올 수 없습니다. 잠시 뒤 새로고침해 주세요.";
  }
};

/* ---------- 시작 ---------- */
renderTheme();
renderMenu();
renderScroll();
if (!window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
  typeText(TYPING_TEXT, $("#typing"));
}
loadProjects();
startContent();
