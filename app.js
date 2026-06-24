const categories = ["예체능", "언어", "전공", "독서", "기타"];
const categoryAliases = {
  운동: "예체능",
  예술: "예체능",
  음악: "예체능",
  중국어: "언어",
  영어: "언어"
};
const defaultActivities = [
  { category: "예체능", name: "테니스 레슨" },
  { category: "예체능", name: "그림" },
  { category: "예체능", name: "우쿨렐레 모임" },
  { category: "언어", name: "중국어 학원" },
  { category: "언어", name: "영어 공부" },
  { category: "독서", name: "밀린 독서" },
  { category: "전공", name: "한국어 어문규정" },
  { category: "전공", name: "한국어 문법" },
  { category: "기타", name: "숭완 영어" },
  { category: "기타", name: "수학" }
];

const weekday = ["일", "월", "화", "수", "목", "금", "토"];
const stateKey = "summer-vacation-plan-v1";
const startDate = new Date(2026, 5, 22);
const endDate = new Date(2026, 7, 31);

const state = loadState();
let editingActivityId = null;
let editingTaskId = null;
let openTaskMenuId = null;
const els = {
  selectedDateText: document.querySelector("#selectedDateText"),
  heartRow: document.querySelector("#heartRow"),
  weekRangeText: document.querySelector("#weekRangeText"),
  prevWeekBtn: document.querySelector("#prevWeekBtn"),
  nextWeekBtn: document.querySelector("#nextWeekBtn"),
  dateStrip: document.querySelector("#dateStrip"),
  taskGroups: document.querySelector("#taskGroups"),
  quickAddForm: document.querySelector("#quickAddForm"),
  categorySelect: document.querySelector("#categorySelect"),
  taskInput: document.querySelector("#taskInput"),
  activityList: document.querySelector("#activityList"),
  activityAddForm: document.querySelector("#activityAddForm"),
  activityCategorySelect: document.querySelector("#activityCategorySelect"),
  activityInput: document.querySelector("#activityInput"),
  exportBtn: document.querySelector("#exportBtn"),
  emptyTemplate: document.querySelector("#emptyTemplate")
};

init();

function init() {
  fillCategorySelects();
  renderDateStrip();
  renderAll();
  bindEvents();

  if ("serviceWorker" in navigator && location.protocol !== "file:") {
    navigator.serviceWorker.register("service-worker.js");
  }
}

function loadState() {
  const saved = localStorage.getItem(stateKey);
  if (saved) return normalizeState(JSON.parse(saved));

  const initial = {
    selectedDate: formatDate(new Date(2026, 5, 24)),
    activities: defaultActivities.map((item) => activity(item.category, item.name)),
    plans: {
      "2026-06-22": [
        task("예체능", "자전거"),
        task("언어", "챗지 읽기"),
        task("언어", "발전한어 1~2과"),
        task("기타", "숭완 영어"),
        task("기타", "수학")
      ],
      "2026-06-23": [
        task("언어", "챗지 확장말하기"),
        task("언어", "발전한어 4~5과"),
        task("기타", "숭완 영어"),
        task("기타", "수학"),
        task("기타", "중국어")
      ]
    }
  };

  localStorage.setItem(stateKey, JSON.stringify(initial));
  return initial;
}

function task(category, name) {
  return { id: crypto.randomUUID(), category: normalizeCategory(category), name };
}

function activity(category, name) {
  return { id: crypto.randomUUID(), category: normalizeCategory(category), name };
}

function normalizeState(next) {
  next.plans = next.plans || {};
  next.activities = (next.activities || []).map((item) => ({
    id: item.id || crypto.randomUUID(),
    category: normalizeCategory(item.category),
    name: item.name || ""
  }));

  Object.keys(next.plans || {}).forEach((date) => {
    next.plans[date] = next.plans[date].map((item) => ({
      id: item.id || crypto.randomUUID(),
      category: normalizeCategory(item.category),
      name: item.name || ""
    }));
  });

  localStorage.setItem(stateKey, JSON.stringify(next));
  return next;
}

function normalizeCategory(category) {
  const mapped = categoryAliases[category] || category;
  return categories.includes(mapped) ? mapped : "기타";
}

function save() {
  localStorage.setItem(stateKey, JSON.stringify(state));
}

function fillCategorySelects() {
  [els.categorySelect, els.activityCategorySelect].forEach((select) => {
    select.innerHTML = categories.map((category) => `<option value="${category}">${category}</option>`).join("");
  });
}

function bindEvents() {
  document.querySelectorAll(".tab").forEach((tab) => {
    tab.addEventListener("click", () => switchView(tab.dataset.view));
  });

  els.quickAddForm.addEventListener("submit", (event) => {
    event.preventDefault();
    addTask(els.categorySelect.value, els.taskInput.value);
    els.taskInput.value = "";
  });

  els.activityAddForm.addEventListener("submit", (event) => {
    event.preventDefault();
    const name = els.activityInput.value.trim();
    if (!name) return;
    state.activities.push(activity(els.activityCategorySelect.value, name));
    save();
    els.activityInput.value = "";
    renderActivities();
  });

  els.exportBtn.addEventListener("click", exportCsv);
  els.prevWeekBtn.addEventListener("click", () => shiftWeek(-1));
  els.nextWeekBtn.addEventListener("click", () => shiftWeek(1));
}

function switchView(view) {
  document.querySelectorAll(".tab").forEach((tab) => tab.classList.toggle("active", tab.dataset.view === view));
  document.querySelector("#dayView").classList.toggle("active", view === "day");
  document.querySelector("#activitiesView").classList.toggle("active", view === "activities");
}

function renderDateStrip() {
  const weekStart = getWeekStart(parseDate(state.selectedDate));
  const weekEnd = addDays(weekStart, 6);
  const dates = Array.from({ length: 7 }, (_, index) => addDays(weekStart, index));
  const canGoPrev = addDays(weekStart, -7) >= getWeekStart(startDate);
  const canGoNext = addDays(weekStart, 7) <= getWeekStart(endDate);

  els.weekRangeText.textContent = `${weekStart.getMonth() + 1}.${weekStart.getDate()}. - ${weekEnd.getMonth() + 1}.${weekEnd.getDate()}.`;
  els.prevWeekBtn.disabled = !canGoPrev;
  els.nextWeekBtn.disabled = !canGoNext;

  els.dateStrip.innerHTML = dates.map((date) => {
    const key = formatDate(date);
    const disabled = date < startDate || date > endDate;
    return `
      <button class="date-chip ${key === state.selectedDate ? "active" : ""}" type="button" data-date="${key}" ${disabled ? "disabled" : ""}>
        ${date.getMonth() + 1}.${date.getDate()}.(${weekday[date.getDay()]})
      </button>
    `;
  }).join("");

  els.dateStrip.querySelectorAll(".date-chip").forEach((chip) => {
    chip.addEventListener("click", () => {
      state.selectedDate = chip.dataset.date;
      editingTaskId = null;
      openTaskMenuId = null;
      save();
      renderDateStrip();
      renderAll();
      chip.scrollIntoView({ inline: "center", block: "nearest" });
    });
  });

  const active = els.dateStrip.querySelector(".date-chip.active");
  if (active) active.scrollIntoView({ inline: "center", block: "nearest" });
}

function renderAll() {
  renderStatus();
  renderTasks();
  renderActivities();
}

function renderStatus() {
  const date = parseDate(state.selectedDate);
  const plans = getPlansForDate();

  els.selectedDateText.textContent = `${date.getFullYear()}.${date.getMonth() + 1}.${date.getDate()}. ${weekday[date.getDay()]}요일`;
  els.heartRow.textContent = heartText(plans.length);
  els.heartRow.setAttribute("aria-label", `등록한 활동 ${plans.length}개`);
}

function renderTasks() {
  const plans = getPlansForDate();
  els.taskGroups.innerHTML = "";

  if (!plans.length) {
    els.taskGroups.append(els.emptyTemplate.content.cloneNode(true));
    return;
  }

  categories.forEach((category) => {
    const items = plans.filter((item) => item.category === category);
    if (!items.length) return;

    const group = document.createElement("section");
    group.className = "group";
    group.innerHTML = `
      <div class="group-title">
        <strong>${category}</strong>
        <span>${items.length}개</span>
      </div>
      ${items.map((item, index) => taskRow(item, index, items.length)).join("")}
    `;
    els.taskGroups.append(group);
  });

  els.taskGroups.querySelectorAll("[data-delete]").forEach((button) => {
    button.addEventListener("click", () => deleteTask(button.dataset.delete));
  });
  els.taskGroups.querySelectorAll("[data-move]").forEach((button) => {
    button.addEventListener("click", () => moveTask(button.dataset.move, Number(button.dataset.direction)));
  });
  els.taskGroups.querySelectorAll("[data-edit-task]").forEach((button) => {
    button.addEventListener("click", () => {
      editingTaskId = button.dataset.editTask;
      openTaskMenuId = null;
      renderTasks();
    });
  });
  els.taskGroups.querySelectorAll("[data-task-menu]").forEach((button) => {
    button.addEventListener("click", () => {
      openTaskMenuId = openTaskMenuId === button.dataset.taskMenu ? null : button.dataset.taskMenu;
      renderTasks();
    });
  });
  els.taskGroups.querySelectorAll("[data-save-task]").forEach((button) => {
    button.addEventListener("click", () => updateTask(button.closest(".task-row")));
  });
  els.taskGroups.querySelectorAll("[data-cancel-task]").forEach((button) => {
    button.addEventListener("click", () => {
      editingTaskId = null;
      renderTasks();
    });
  });
  els.taskGroups.querySelectorAll("[data-task-name]").forEach((input) => {
    input.addEventListener("keydown", (event) => {
      if (event.key === "Enter") updateTask(input.closest(".task-row"));
      if (event.key === "Escape") {
        editingTaskId = null;
        openTaskMenuId = null;
        renderTasks();
      }
    });
  });
}

function taskRow(item, index, total) {
  if (editingTaskId === item.id) {
    return `
      <div class="task-row editing" data-task-row="${item.id}">
        <select data-task-category aria-label="계획 분야">
          ${categories.map((category) => `<option value="${category}" ${category === item.category ? "selected" : ""}>${category}</option>`).join("")}
        </select>
        <input data-task-name type="text" value="${escapeAttribute(item.name)}" aria-label="계획 이름">
        <div class="task-actions editing-actions">
          <button class="pick-button" type="button" data-save-task="${item.id}" aria-label="저장" title="저장">
            <svg><use href="#icon-check"></use></svg>
          </button>
          <button class="move-button" type="button" data-cancel-task="${item.id}" aria-label="취소" title="취소">
            <svg><use href="#icon-close"></use></svg>
          </button>
          <button class="delete-button" type="button" data-delete="${item.id}" aria-label="삭제" title="삭제">
            <svg><use href="#icon-trash"></use></svg>
          </button>
        </div>
      </div>
    `;
  }

  const isOpen = openTaskMenuId === item.id;

  return `
    <div class="task-row-wrap ${isOpen ? "open" : ""}">
      <div class="task-row">
        <div class="task-main">
          <div class="task-name">${escapeHtml(item.name)}</div>
        </div>
        <button class="more-button" type="button" data-task-menu="${item.id}" aria-label="편집 도구" title="편집 도구">
          <svg><use href="#icon-more"></use></svg>
        </button>
      </div>
      ${isOpen ? `
      <div class="task-tools">
        <button class="move-button" type="button" data-edit-task="${item.id}" aria-label="계획 수정" title="계획 수정">
          <svg><use href="#icon-edit"></use></svg>
          <span>수정</span>
        </button>
        <button class="move-button" type="button" data-move="${item.id}" data-direction="-1" ${index === 0 ? "disabled" : ""} aria-label="위로 이동" title="위로 이동">
          <svg><use href="#icon-up"></use></svg>
          <span>위로</span>
        </button>
        <button class="move-button" type="button" data-move="${item.id}" data-direction="1" ${index === total - 1 ? "disabled" : ""} aria-label="아래로 이동" title="아래로 이동">
          <svg><use href="#icon-down"></use></svg>
          <span>아래</span>
        </button>
        <button class="delete-button" type="button" data-delete="${item.id}" aria-label="삭제" title="삭제">
          <svg><use href="#icon-trash"></use></svg>
          <span>삭제</span>
        </button>
      </div>
      ` : ""}
    </div>
  `;
}

function renderActivities() {
  els.activityList.innerHTML = "";

  categories.forEach((category) => {
    const items = state.activities.filter((item) => item.category === category);
    if (!items.length) return;

    const block = document.createElement("section");
    block.className = "category-block";
    block.innerHTML = `
      <div class="category-title">${category}<span>${items.length}개</span></div>
      ${items.map((item) => activityRow(item)).join("")}
    `;
    els.activityList.append(block);
  });

  els.activityList.querySelectorAll("[data-pick-id]").forEach((button) => {
    button.addEventListener("click", () => {
      const item = findActivity(button.dataset.pickId);
      if (!item) return;
      addTask(item.category, item.name);
      switchView("day");
    });
  });
  els.activityList.querySelectorAll("[data-edit-activity]").forEach((button) => {
    button.addEventListener("click", () => {
      editingActivityId = button.dataset.editActivity;
      renderActivities();
    });
  });
  els.activityList.querySelectorAll("[data-save-activity]").forEach((button) => {
    button.addEventListener("click", () => updateActivity(button.closest(".activity-row")));
  });
  els.activityList.querySelectorAll("[data-cancel-activity]").forEach((button) => {
    button.addEventListener("click", () => {
      editingActivityId = null;
      renderActivities();
    });
  });
  els.activityList.querySelectorAll("[data-delete-activity]").forEach((button) => {
    button.addEventListener("click", () => deleteActivity(button.dataset.deleteActivity));
  });
  els.activityList.querySelectorAll("[data-activity-name]").forEach((input) => {
    input.addEventListener("keydown", (event) => {
      if (event.key === "Enter") updateActivity(input.closest(".activity-row"));
      if (event.key === "Escape") {
        editingActivityId = null;
        renderActivities();
      }
    });
  });
}

function activityRow(item) {
  if (editingActivityId === item.id) {
    return `
      <div class="activity-row editing" data-activity-row="${item.id}">
        <select data-activity-category aria-label="활동 분야">
          ${categories.map((category) => `<option value="${category}" ${category === item.category ? "selected" : ""}>${category}</option>`).join("")}
        </select>
        <input data-activity-name type="text" value="${escapeAttribute(item.name)}" aria-label="활동 이름">
        <div class="activity-actions">
          <button class="pick-button" type="button" data-save-activity="${item.id}" aria-label="저장" title="저장">
            <svg><use href="#icon-check"></use></svg>
          </button>
          <button class="move-button" type="button" data-cancel-activity="${item.id}" aria-label="취소" title="취소">
            <svg><use href="#icon-close"></use></svg>
          </button>
          <button class="delete-button" type="button" data-delete-activity="${item.id}" aria-label="활동 삭제" title="활동 삭제">
            <svg><use href="#icon-trash"></use></svg>
          </button>
        </div>
      </div>
    `;
  }

  return `
    <div class="activity-row">
      <div class="activity-name">${escapeHtml(item.name)}</div>
      <div class="activity-actions">
        <button class="pick-button" type="button" data-pick-id="${item.id}" aria-label="오늘 계획에 추가" title="오늘 계획에 추가">
          <svg><use href="#icon-plus"></use></svg>
        </button>
        <button class="move-button" type="button" data-edit-activity="${item.id}" aria-label="활동 수정" title="활동 수정">
          <svg><use href="#icon-edit"></use></svg>
        </button>
      </div>
    </div>
  `;
}

function findActivity(id) {
  return state.activities.find((item) => item.id === id);
}

function updateActivity(row) {
  if (!row) return;
  const item = findActivity(row.dataset.activityRow);
  const name = row.querySelector("[data-activity-name]").value.trim();
  const category = row.querySelector("[data-activity-category]").value;
  if (!item || !name) return;

  item.name = name;
  item.category = category;
  editingActivityId = null;
  save();
  renderActivities();
}

function deleteActivity(id) {
  state.activities = state.activities.filter((item) => item.id !== id);
  if (editingActivityId === id) editingActivityId = null;
  save();
  renderActivities();
}

function addTask(category, rawName) {
  const name = rawName.trim();
  if (!name) return;
  if (!state.plans[state.selectedDate]) state.plans[state.selectedDate] = [];
  state.plans[state.selectedDate].push(task(category, name));
  save();
  renderStatus();
  renderTasks();
}

function deleteTask(id) {
  state.plans[state.selectedDate] = getPlansForDate().filter((plan) => plan.id !== id);
  if (editingTaskId === id) editingTaskId = null;
  if (openTaskMenuId === id) openTaskMenuId = null;
  save();
  renderStatus();
  renderTasks();
}

function updateTask(row) {
  if (!row) return;
  const item = getPlansForDate().find((plan) => plan.id === row.dataset.taskRow);
  const name = row.querySelector("[data-task-name]").value.trim();
  const category = row.querySelector("[data-task-category]").value;
  if (!item || !name) return;

  item.name = name;
  item.category = normalizeCategory(category);
  editingTaskId = null;
  openTaskMenuId = null;
  save();
  renderStatus();
  renderTasks();
}

function moveTask(id, direction) {
  const plans = getPlansForDate();
  const item = plans.find((plan) => plan.id === id);
  if (!item) return;

  const categoryItems = plans.filter((plan) => plan.category === item.category);
  const categoryIndex = categoryItems.findIndex((plan) => plan.id === id);
  const targetCategoryIndex = categoryIndex + direction;
  if (targetCategoryIndex < 0 || targetCategoryIndex >= categoryItems.length) return;

  const from = plans.findIndex((plan) => plan.id === id);
  const to = plans.findIndex((plan) => plan.id === categoryItems[targetCategoryIndex].id);

  const [movedItem] = plans.splice(from, 1);
  plans.splice(to, 0, movedItem);
  save();
  openTaskMenuId = id;
  renderTasks();
}

function getPlansForDate() {
  return state.plans[state.selectedDate] || [];
}

function shiftWeek(direction) {
  const current = parseDate(state.selectedDate);
  const next = addDays(current, direction * 7);
  const clamped = new Date(Math.min(Math.max(next.getTime(), startDate.getTime()), endDate.getTime()));

  state.selectedDate = formatDate(clamped);
  editingTaskId = null;
  openTaskMenuId = null;
  save();
  renderDateStrip();
  renderAll();
}

function exportCsv() {
  const rows = [["날짜", "요일", ...categories]];
  Object.keys(state.plans).sort().forEach((key) => {
    const date = parseDate(key);
    const plans = state.plans[key];
    const row = [toKoreanDate(date), weekday[date.getDay()]];
    categories.forEach((category) => {
      row.push(plans.filter((item) => item.category === category).map((item) => item.name).join(", "));
    });
    rows.push(row);
  });

  const csv = rows.map((row) => row.map((cell) => `"${String(cell).replaceAll('"', '""')}"`).join(",")).join("\n");
  const blob = new Blob(["\ufeff", csv], { type: "text/csv;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = "summer-vacation-plan.csv";
  link.click();
  URL.revokeObjectURL(url);
}

function formatDate(date) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

function parseDate(key) {
  const [year, month, day] = key.split("-").map(Number);
  return new Date(year, month - 1, day);
}

function addDays(date, days) {
  const next = new Date(date);
  next.setDate(next.getDate() + days);
  return next;
}

function getWeekStart(date) {
  const next = new Date(date);
  const offset = (next.getDay() + 6) % 7;
  next.setDate(next.getDate() - offset);
  return next;
}

function toKoreanDate(date) {
  return `${String(date.getFullYear()).slice(2)}.${date.getMonth() + 1}.${date.getDate()}.`;
}

function heartText(count) {
  if (!count) return "♡";
  const shown = Math.min(count, 8);
  const hearts = "♥".repeat(shown);
  return count > shown ? `${hearts} +${count - shown}` : hearts;
}

function escapeHtml(value) {
  const div = document.createElement("div");
  div.textContent = value;
  return div.innerHTML;
}

function escapeAttribute(value) {
  return escapeHtml(value).replaceAll('"', "&quot;");
}
