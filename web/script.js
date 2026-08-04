const API_URL = "http://localhost:8080/api/tasks";

const STATUS_LABEL_TO_ENUM = {
    "To do": "TODO",
    "In progress": "IN_PROGRESS",
    "Done": "DONE",
};

const STATUS_ENUM_TO_LABEL = {
    TODO: "To do",
    IN_PROGRESS: "In progress",
    DONE: "Done",
};

let editingTaskId = null;

function normalizeStatus(value) {
    return STATUS_LABEL_TO_ENUM[value] || value || "TODO";
}

function displayStatus(value) {
    return STATUS_ENUM_TO_LABEL[value] || value || "";
}

function formatTime(value) {
    if (!value) {
        return "";
    }

    return value.slice(0, 5);
}

function formatDate(value) {
    if (!value) {
        return "";
    }

    return value;
}

function splitDescription(description) {
    if (Array.isArray(description)) {
        return description;
    }

    if (typeof description === "string" && description.trim() !== "") {
        return description.split(/\r?\n/).map((line) => line.trim()).filter(Boolean);
    }

    return [];
}

function sortKeyMinutes(task) {
    if (task.startTime) {
        const [hours, minutes] = task.startTime.split(":").map(Number);
        return hours * 60 + minutes;
    }

    if (task.deadline) {
        const [hours, minutes] = task.deadline.split(":").map(Number);
        return 24 * 60 + (hours * 60 + minutes);
    }

    if (task.deadlineDate) {
        return 48 * 60 + new Date(task.deadlineDate).getTime() / 1000000000;
    }

    return Infinity;
}

function buildTaskFormState(task) {
    const deadlineMode = task.deadlineDate ? "date" : "time";

    return {
        title: task.title || "",
        status: displayStatus(task.status) || "To do",
        description: task.description || "",
        startTime: formatTime(task.startTime),
        endTime: formatTime(task.endTime),
        deadline: formatTime(task.deadline),
        deadlineDate: formatDate(task.deadlineDate),
        date: formatDate(task.date),
        address: task.address || "",
        deadlineMode,
    };
}

function setDeadlineMode(mode) {
    const timeField = document.getElementById("deadline-time-field");
    const dateField = document.getElementById("deadline-date-field");

    timeField.classList.toggle("hidden", mode !== "time");
    dateField.classList.toggle("hidden", mode !== "date");
}

function fillTaskForm(task) {
    const state = buildTaskFormState(task);
    const elements = taskForm.elements;

    elements.namedItem("name").value = state.title;
    elements.namedItem("status").value = state.status;
    elements.namedItem("description").value = state.description;
    elements.namedItem("timeStart").value = state.startTime;
    elements.namedItem("timeEnd").value = state.endTime;
    elements.namedItem("deadline").value = state.deadline;
    elements.namedItem("deadlineDate").value = state.deadlineDate;
    elements.namedItem("date").value = state.date;
    elements.namedItem("location").value = state.address;
    elements.namedItem("deadlineMode").value = state.deadlineMode;
    setDeadlineMode(state.deadlineMode);
}

function renderTaskCard(task) {
    const card = document.createElement("article");
    card.className = "task-card";
    card.dataset.taskId = task.id;
    card.dataset.task = JSON.stringify(task);
    card.tabIndex = 0;

    const header = document.createElement("div");
    header.className = "task-card__header";

    const name = document.createElement("span");
    name.className = "task-card__name";
    name.textContent = task.title;
    header.appendChild(name);

    const status = document.createElement("span");
    status.className = "task-card__status";
    status.textContent = displayStatus(task.status);
    header.appendChild(status);

    if (task.startTime || task.endTime) {
        const time = document.createElement("span");
        time.className = "task-card__time";
        const startTime = formatTime(task.startTime);
        const endTime = formatTime(task.endTime);
        time.textContent = startTime && endTime ? `${startTime}–${endTime}` : startTime || endTime;
        header.appendChild(time);
    }

    if (task.deadline) {
        const deadline = document.createElement("span");
        deadline.className = "task-card__deadline";
        deadline.textContent = `Deadline ${formatTime(task.deadline)}`;
        header.appendChild(deadline);
    }

    if (task.deadlineDate) {
        const deadlineDate = document.createElement("span");
        deadlineDate.className = "task-card__deadline";
        deadlineDate.textContent = `Deadline ${formatDate(task.deadlineDate)}`;
        header.appendChild(deadlineDate);
    }

    card.appendChild(header);

    const body = document.createElement("div");
    body.className = "task-card__body";
    const list = document.createElement("ul");
    list.className = "task-card__desc-list";
    const descriptionItems = splitDescription(task.description);

    descriptionItems.forEach((item) => {
        const li = document.createElement("li");
        li.textContent = item;
        list.appendChild(li);
    });

    body.appendChild(list);
    card.appendChild(body);

    if (task.date || task.address) {
        const footer = document.createElement("div");
        footer.className = "task-card__footer";

        if (task.date) {
            const date = document.createElement("span");
            date.className = "task-card__date";
            date.textContent = formatDate(task.date);
            footer.appendChild(date);
        }

        if (task.address) {
            const address = document.createElement("span");
            address.className = "task-card__location";
            address.textContent = task.address;
            footer.appendChild(address);
        }

        card.appendChild(footer);
    }

    return card;
}

const grid = document.getElementById("task-grid");

function renderTasks(tasks) {
    const sortedTasks = [...tasks].sort((a, b) => sortKeyMinutes(a) - sortKeyMinutes(b));
    grid.innerHTML = "";

    if (sortedTasks.length === 0) {
        const emptyState = document.createElement("p");
        emptyState.textContent = "Задач пока нет.";
        grid.appendChild(emptyState);
        return;
    }

    sortedTasks.forEach((task) => grid.appendChild(renderTaskCard(task)));
}

async function loadTasks() {
    const response = await fetch(API_URL);

    if (!response.ok) {
        throw new Error(`Не удалось загрузить задачи: ${response.status}`);
    }

    return response.json();
}

async function createTask(task) {
    const response = await fetch(API_URL, {
        method: "POST",
        headers: {
            "Content-Type": "application/json",
        },
        body: JSON.stringify(task),
    });

    if (!response.ok) {
        throw new Error(`Не удалось создать задачу: ${response.status}`);
    }

    return response.json();
}

async function updateTask(taskId, task) {
    const response = await fetch(`${API_URL}/${taskId}`, {
        method: "PUT",
        headers: {
            "Content-Type": "application/json",
        },
        body: JSON.stringify(task),
    });

    if (!response.ok) {
        throw new Error(`Не удалось обновить задачу: ${response.status}`);
    }

    return response.json();
}

async function refreshTasks() {
    const tasks = await loadTasks();
    renderTasks(tasks);
}

refreshTasks().catch((error) => {
    console.error(error);
    grid.innerHTML = "";
    const errorState = document.createElement("p");
    errorState.textContent = "Не удалось загрузить задачи.";
    grid.appendChild(errorState);
});

// ---------- Боковое меню ----------
const menuToggle = document.getElementById("menu-toggle");
const sideMenu = document.getElementById("side-menu");
const overlay = document.getElementById("overlay");

function setMenuOpen(isOpen) {
    sideMenu.classList.toggle("open", isOpen);
    menuToggle.setAttribute("aria-expanded", String(isOpen));
    overlay.classList.toggle("visible", isOpen || modal.classList.contains("open"));
}

menuToggle.addEventListener("click", () => {
    setMenuOpen(!sideMenu.classList.contains("open"));
});

// Пункты меню (группы, kits, карта) — кликабельны, но пока без реального
// поведения. Когда появится бэкенд-логика, сюда добавятся обработчики
// (фильтрация задач по группе, открытие карты и т.д.)
document.querySelectorAll(".side-menu__btn").forEach((btn) => {
    btn.addEventListener("click", () => {
        // no-op — заглушка
    });
});

// ---------- Модалка создания задачи ----------
const modal = document.getElementById("task-modal");
const addTaskBtn = document.getElementById("add-task-btn");
const modalClose = document.getElementById("modal-close");
const modalCancel = document.getElementById("modal-cancel");
const taskForm = document.getElementById("task-form");
const deadlineMode = document.getElementById("deadline-mode");
const modalTitle = modal.querySelector(".modal__header h2");
const submitButton = taskForm.querySelector('button[type="submit"]');

function setModalOpen(isOpen) {
    modal.classList.toggle("open", isOpen);
    modal.setAttribute("aria-hidden", String(!isOpen));
    overlay.classList.toggle("visible", isOpen || sideMenu.classList.contains("open"));
    document.body.classList.toggle("modal-open", isOpen);
}

function openCreateModal() {
    editingTaskId = null;
    modalTitle.textContent = "Новая задача";
    submitButton.textContent = "Создать";
    taskForm.reset();
    setDeadlineMode("time");
    setModalOpen(true);
}

function openEditModal(task) {
    editingTaskId = task.id;
    modalTitle.textContent = "Редактирование задачи";
    submitButton.textContent = "Сохранить";
    fillTaskForm(task);
    setModalOpen(true);
}

addTaskBtn.addEventListener("click", () => {
    if (modal.classList.contains("open")) {
        setModalOpen(false);
        return;
    }

    openCreateModal();
});

modalClose.addEventListener("click", () => setModalOpen(false));
modalCancel.addEventListener("click", () => setModalOpen(false));

deadlineMode.addEventListener("change", (event) => {
    setDeadlineMode(event.target.value);
});

overlay.addEventListener("click", () => {
    setModalOpen(false);
    setMenuOpen(false);
});

grid.addEventListener("click", (event) => {
    const card = event.target.closest(".task-card");

    if (!card) {
        return;
    }

    openEditModal(JSON.parse(card.dataset.task));
});

taskForm.addEventListener("submit", async (event) => {
    event.preventDefault();

    try {
        const formData = new FormData(taskForm);
        const deadlineModeValue = String(formData.get("deadlineMode") || "time");
        const payload = {
            title: String(formData.get("name") || "").trim(),
            status: normalizeStatus(formData.get("status")),
            description: String(formData.get("description") || "").trim(),
            startTime: String(formData.get("timeStart") || "") || null,
            endTime: String(formData.get("timeEnd") || "") || null,
            deadline: deadlineModeValue === "time" ? String(formData.get("deadline") || "") || null : null,
            deadlineDate: deadlineModeValue === "date" ? String(formData.get("deadlineDate") || "") || null : null,
            date: String(formData.get("date") || "") || null,
            address: String(formData.get("location") || "") || null,
        };

        if (editingTaskId) {
            await updateTask(editingTaskId, payload);
        } else {
            await createTask(payload);
        }

        await refreshTasks();
    } catch (error) {
        console.error(error);
        alert("Не удалось сохранить задачу.");
    }
});

// ---------- Профиль и логаут — пока без функционала ----------
document.getElementById("profile-btn").addEventListener("click", () => {
    // no-op — заглушка под будущую страницу профиля
});

document.getElementById("logout-btn").addEventListener("click", () => {
    // no-op — заглушка под будущий вызов /api/auth/logout
});