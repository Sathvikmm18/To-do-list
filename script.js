const taskForm = document.getElementById("taskForm");
const taskInput = document.getElementById("taskInput");
const taskList = document.getElementById("taskList");
const taskCounter = document.getElementById("taskCounter");
const searchInput = document.getElementById("searchInput");
const filterButtons = document.querySelectorAll(".filter-btn");
const clearAllBtn = document.getElementById("clearAllBtn");
const toastContainer = document.getElementById("toastContainer");
const confirmModal = document.getElementById("confirmModal");
const confirmDeleteBtn = document.getElementById("confirmDeleteBtn");
const cancelDeleteBtn = document.getElementById("cancelDeleteBtn");

const STORAGE_KEY = "modernTodoTasks";
let tasks = [];
let activeFilter = "all";
let taskIdPendingDelete = null;

function generateId() {
  return `task-${Date.now()}-${Math.floor(Math.random() * 1000)}`;
}

function loadTasks() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    tasks = raw ? JSON.parse(raw) : [];
  } catch (error) {
    tasks = [];
  }
}

function saveTasks() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(tasks));
}

function showToast(message, type = "info") {
  const toast = document.createElement("div");
  toast.className = `toast ${type}`;
  toast.textContent = message;
  toastContainer.appendChild(toast);

  setTimeout(() => {
    toast.style.opacity = "0";
    toast.style.transform = "translateX(20px)";
    setTimeout(() => toast.remove(), 220);
  }, 2200);
}

function updateCounter() {
  const total = tasks.length;
  const completed = tasks.filter((task) => task.completed).length;
  taskCounter.textContent = `${total} task${total !== 1 ? "s" : ""} • ${completed} completed`;
}

function filterTasks(task) {
  if (activeFilter === "completed") return task.completed;
  if (activeFilter === "pending") return !task.completed;
  return true;
}

function matchesSearch(task) {
  const query = searchInput.value.trim().toLowerCase();
  if (!query) return true;
  return task.text.toLowerCase().includes(query);
}

function renderTasks() {
  taskList.innerHTML = "";

  const visibleTasks = tasks.filter((task) => filterTasks(task) && matchesSearch(task));

  if (!visibleTasks.length) {
    const emptyItem = document.createElement("li");
    emptyItem.className = "empty-state";
    emptyItem.textContent = "No tasks found. Add a task to get started.";
    taskList.appendChild(emptyItem);
    updateCounter();
    return;
  }

  visibleTasks.forEach((task) => {
    const li = document.createElement("li");
    li.className = `task-item ${task.completed ? "completed" : ""}`;
    li.dataset.id = task.id;
    li.innerHTML = `
      <input class="task-check" type="checkbox" ${task.completed ? "checked" : ""} aria-label="Mark task complete">
      <span class="task-text">${escapeHtml(task.text)}</span>
      <div class="task-actions">
        <button class="icon-btn edit" type="button" title="Edit task" aria-label="Edit task">
          <i class="fa-solid fa-pen"></i>
        </button>
        <button class="icon-btn delete" type="button" title="Delete task" aria-label="Delete task">
          <i class="fa-solid fa-trash"></i>
        </button>
      </div>
    `;
    taskList.appendChild(li);
  });

  updateCounter();
}

function escapeHtml(value) {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function addTask(text) {
  tasks.unshift({
    id: generateId(),
    text,
    completed: false,
  });
  saveTasks();
  renderTasks();
  showToast("Task added successfully.", "success");
}

function editTask(taskId) {
  const task = tasks.find((item) => item.id === taskId);
  if (!task) return;

  const updatedText = window.prompt("Edit task:", task.text);
  if (updatedText === null) return;
  const trimmed = updatedText.trim();
  if (!trimmed) {
    showToast("Task cannot be empty.", "error");
    return;
  }

  task.text = trimmed;
  saveTasks();
  renderTasks();
  showToast("Task updated.", "info");
}

function requestDeleteTask(taskId) {
  taskIdPendingDelete = taskId;
  confirmModal.classList.remove("hidden");
}

function confirmDeleteTask() {
  if (!taskIdPendingDelete) return;
  tasks = tasks.filter((task) => task.id !== taskIdPendingDelete);
  taskIdPendingDelete = null;
  confirmModal.classList.add("hidden");
  saveTasks();
  renderTasks();
  showToast("Task deleted.", "error");
}

function cancelDeleteTask() {
  taskIdPendingDelete = null;
  confirmModal.classList.add("hidden");
}

function toggleComplete(taskId) {
  const task = tasks.find((item) => item.id === taskId);
  if (!task) return;
  task.completed = !task.completed;
  saveTasks();
  renderTasks();
  showToast(task.completed ? "Task marked complete." : "Task marked pending.", "success");
}

function clearAllTasks() {
  if (!tasks.length) {
    showToast("No tasks to clear.", "info");
    return;
  }
  const ok = window.confirm("Clear all tasks?");
  if (!ok) return;
  tasks = [];
  saveTasks();
  renderTasks();
  showToast("All tasks cleared.", "error");
}

taskForm.addEventListener("submit", (event) => {
  event.preventDefault();
  const text = taskInput.value.trim();
  if (!text) {
    showToast("Please enter a task.", "error");
    return;
  }
  addTask(text);
  taskInput.value = "";
  taskInput.focus();
});

searchInput.addEventListener("input", renderTasks);

filterButtons.forEach((button) => {
  button.addEventListener("click", () => {
    filterButtons.forEach((btn) => btn.classList.remove("active"));
    button.classList.add("active");
    activeFilter = button.dataset.filter;
    renderTasks();
  });
});

taskList.addEventListener("click", (event) => {
  const taskItem = event.target.closest(".task-item");
  if (!taskItem) return;
  const taskId = taskItem.dataset.id;

  if (event.target.closest(".edit")) {
    editTask(taskId);
    return;
  }

  if (event.target.closest(".delete")) {
    requestDeleteTask(taskId);
  }
});

taskList.addEventListener("change", (event) => {
  if (!event.target.classList.contains("task-check")) return;
  const taskItem = event.target.closest(".task-item");
  if (!taskItem) return;
  toggleComplete(taskItem.dataset.id);
});

clearAllBtn.addEventListener("click", clearAllTasks);
confirmDeleteBtn.addEventListener("click", confirmDeleteTask);
cancelDeleteBtn.addEventListener("click", cancelDeleteTask);

confirmModal.addEventListener("click", (event) => {
  if (event.target === confirmModal) {
    cancelDeleteTask();
  }
});

document.addEventListener("keydown", (event) => {
  if (event.key === "Escape" && !confirmModal.classList.contains("hidden")) {
    cancelDeleteTask();
  }
});

loadTasks();
renderTasks();
