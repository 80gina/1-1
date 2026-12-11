// 관리자 화면: 목록에서 고르고 → 고치고 → 서버(admin.py)에 전체를 저장한다
//
// 항목의 상태
//   status "draft"      한 번도 등록하지 않은 임시저장
//   status "published"  등록함. visible 이 false 면 홈페이지에서 숨긴다
//   pending             등록한 항목을 고치다가 임시저장한 내용 (홈페이지는 예전 그대로)

const $ = (selector) => document.querySelector(selector);
const TEXT_FIELDS = ["group", "title", "kind", "summary", "detail", "tech", "alt", "tags"];

const state = { design: 1, items: [], selected: null, filter: "all", image: "", dirty: false };

const say = (text, isError = false) => {
  const box = $("#message");
  box.textContent = text;
  box.classList.toggle("error", isError);
};

const api = async (url, body) => {
  const response = await fetch(url, body && {
    method: "POST",
    headers: { "Content-Type": "application/json", "X-Admin": "yes" },
    body: JSON.stringify(body),
  });
  const data = await response.json();
  if (!response.ok) throw new Error(data.error ?? `서버 응답 ${response.status}`);
  return data;
};

// 저장에 실패하면 화면의 목록을 저장 전으로 되돌린다
const save = async (items, done) => {
  try {
    await api("/api/state", { design: state.design, items });
    state.items = items;
    say(done);
    return true;
  } catch (error) {
    say(error.message, true);
    return false;
  }
};

const current = () => state.items.find((item) => item.id === state.selected);

const badges = (item) => {
  if (item.status === "draft") return '<span class="tag tag--draft">임시저장</span>';
  const shown = item.visible === false
    ? '<span class="tag tag--hidden">안 보임</span>'
    : '<span class="tag tag--on">보임</span>';
  return shown + (item.pending ? '<span class="tag tag--draft">수정 중</span>' : "");
};

const renderList = () => {
  const filters = [["all", "전체"], ...Object.entries(GROUPS).map(([key, { name }]) => [key, name])];
  $("#group-filter").innerHTML = filters.map(([key, name]) =>
    `<button type="button" class="filter${state.filter === key ? " active" : ""}" data-filter="${key}">${name}</button>`).join("");

  const rows = state.items.filter((item) => state.filter === "all" || (item.pending ?? item).group === state.filter);
  $("#list").innerHTML = rows.map((item) => {
    const view = item.pending ?? item;
    return `<li><button type="button" class="row${item.id === state.selected ? " active" : ""}" data-id="${escapeHtml(item.id)}">
      <span class="row__title">${escapeHtml(view.title || "(제목 없음)")}</span>
      <span class="row__group">${GROUPS[view.group].name}</span>
      <span class="row__tags">${badges(item)}</span></button></li>`;
  }).join("") || "<li>항목이 없습니다.</li>";
};

const renderImage = () => {
  const preview = $("#preview");
  preview.hidden = !state.image;
  if (state.image) preview.src = state.image;
  $("#remove-image").hidden = !state.image;
};

const renderEditor = () => {
  const item = current();
  const form = $("#editor");
  form.hidden = !item && state.selected !== "new";
  $("#empty").hidden = !form.hidden;
  if (form.hidden) return;

  const view = item?.pending ?? item ?? { group: state.filter === "all" ? "featured" : state.filter };
  TEXT_FIELDS.forEach((name) => { form.elements[name].value = view[name] ?? ""; });
  [1, 2].forEach((n) => {
    form.elements[`label${n}`].value = view.links?.[n - 1]?.label ?? "";
    form.elements[`url${n}`].value = view.links?.[n - 1]?.url ?? "";
  });
  state.image = view.image ?? "";
  $("#image-file").value = "";
  renderImage();

  const published = item?.status === "published";
  $("#item-state").textContent = !item ? "새 항목입니다."
    : !published ? "임시저장 상태입니다. 등록을 눌러야 홈페이지에 보입니다."
      : item.pending ? "고치던 내용이 임시저장돼 있습니다. 홈페이지는 아직 예전 내용입니다."
        : item.visible === false ? "등록했지만 홈페이지에서 숨긴 상태입니다."
          : "홈페이지에 보이는 중입니다.";
  $("#publish").textContent = published ? "수정해서 등록" : "등록";
  $("#toggle-visible").hidden = !published;
  $("#toggle-visible").textContent = item?.visible === false ? "👁 보이기" : "🙈 안 보이기";
  $("#delete").hidden = !item;
  state.dirty = false;
};

const render = () => {
  renderList();
  renderEditor();
};

const readForm = () => {
  const form = $("#editor");
  const values = Object.fromEntries(TEXT_FIELDS.map((name) => [name, form.elements[name].value.trim()]));
  values.image = state.image;
  values.links = [1, 2]
    .map((n) => ({ label: form.elements[`label${n}`].value.trim(), url: form.elements[`url${n}`].value.trim() }))
    .filter(({ url }) => url)
    .map(({ label, url }) => ({ label: label || "바로 가기", url }));
  return values;
};

const checkValues = (values) => {
  if (!values.title) return "제목을 적어 주세요.";
  if (values.links.some(({ url }) => !/^https?:\/\//i.test(url))) return "링크 주소는 https:// 로 시작해야 합니다.";
  return "";
};

// 바뀐 항목을 목록에 넣는다. 새 항목이면 맨 뒤에 더한다
const withItem = (item) => (state.items.some((i) => i.id === item.id)
  ? state.items.map((i) => (i.id === item.id ? item : i))
  : [...state.items, item]);

const newId = () => `item-${Date.now().toString(36)}`;

const publishItem = async () => {
  const values = readForm();
  const problem = checkValues(values);
  if (problem) {
    say(problem, true);
    return;
  }
  const old = current();
  const item = {
    id: old?.id ?? newId(),
    ...values,
    status: "published",
    visible: old?.visible ?? true,
  };
  const done = item.visible ? "등록했습니다. 홈페이지에 보입니다." : "등록했습니다. 지금은 숨긴 상태입니다.";
  if (await save(withItem(item), done)) {
    state.selected = item.id;
    render();
  }
};

const saveDraft = async () => {
  const values = readForm();
  const old = current();
  const item = old?.status === "published"
    ? { ...old, pending: { ...values, title: values.title || old.title } }
    : { id: old?.id ?? newId(), ...values, status: "draft", visible: old?.visible ?? true };
  if (await save(withItem(item), "임시저장했습니다. 홈페이지에는 아직 반영되지 않습니다.")) {
    state.selected = item.id;
    render();
  }
};

const toggleVisible = async () => {
  const item = { ...current(), visible: current().visible === false };
  if (await save(withItem(item), item.visible ? "이제 홈페이지에 보입니다." : "홈페이지에서 숨겼습니다.")) render();
};

const deleteItem = async () => {
  const item = current();
  if (!window.confirm(`'${item.title || "(제목 없음)"}' 을(를) 삭제할까요? 되돌릴 수 없습니다.`)) return;
  if (await save(state.items.filter((i) => i.id !== item.id), "삭제했습니다.")) {
    state.selected = null;
    render();
  }
};

const pickImage = ({ target }) => {
  const file = target.files[0];
  if (!file) return;
  if (file.size > 8 * 1024 * 1024) {
    say("8MB 이하 사진을 골라 주세요.", true);
    return;
  }
  const reader = new FileReader();
  reader.addEventListener("load", async () => {
    try {
      const { path } = await api("/api/image", { data: reader.result.split(",")[1] });
      state.image = path;
      state.dirty = true;
      renderImage();
      say("사진을 올렸습니다. 등록이나 임시저장을 눌러야 저장됩니다.");
    } catch (error) {
      say(error.message, true);
    }
  });
  reader.readAsDataURL(file);
};

// 저장하지 않은 글이 있으면 다른 항목으로 가기 전에 묻는다
const select = (id) => {
  if (state.dirty && !window.confirm("저장하지 않은 내용이 있습니다. 버리고 이동할까요?")) return;
  state.selected = id;
  say("");
  render();
};

const connect = () => {
  $("#list").addEventListener("click", ({ target }) => {
    const row = target.closest("[data-id]");
    if (row) select(row.dataset.id);
  });
  $("#group-filter").addEventListener("click", ({ target }) => {
    const button = target.closest("[data-filter]");
    if (!button) return;
    state.filter = button.dataset.filter;
    renderList();
  });
  $("#new-item").addEventListener("click", () => select("new"));
  $("#editor").addEventListener("submit", (event) => {
    event.preventDefault();
    publishItem();
  });
  $("#editor").addEventListener("input", () => { state.dirty = true; });
  $("#save-draft").addEventListener("click", saveDraft);
  $("#toggle-visible").addEventListener("click", toggleVisible);
  $("#delete").addEventListener("click", deleteItem);
  $("#image-file").addEventListener("change", pickImage);
  $("#remove-image").addEventListener("click", () => {
    state.image = "";
    state.dirty = true;
    $("#image-file").value = "";
    renderImage();
  });
  $("#design").addEventListener("change", async ({ target }) => {
    const before = state.design;
    state.design = Number(target.value);
    if (!(await save(state.items, `첫 화면을 ${state.design}안으로 바꿨습니다.`))) {
      state.design = before;
      target.value = String(before);
    }
  });
  window.addEventListener("beforeunload", (event) => {
    if (state.dirty) event.preventDefault();
  });
};

const start = async () => {
  try {
    const data = await api("/api/state");
    state.design = data.design ?? 1;
    state.items = data.items;
  } catch {
    say("관리자 화면은 내 컴퓨터에서 '관리자.bat' 을 더블클릭해서 열어 주세요.", true);
    return;
  }
  $("#editor").elements.group.innerHTML = Object.entries(GROUPS)
    .map(([key, { name }]) => `<option value="${key}">${name}</option>`).join("");
  $("#design").value = String(state.design);
  $("#app").hidden = false;
  connect();
  render();
};

start();
