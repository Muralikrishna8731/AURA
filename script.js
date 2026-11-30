/* =========================================
   AURA 2.0 — APPLICATION CONTROLLER
========================================= */


/* =========================================
   1. SHARED HELPERS
========================================= */

function updateTextAll(id, value) {
    document.querySelectorAll(`#${id}`).forEach(element => {
        element.textContent = value;
    });
}

function loadStorage(key) {
    try {
        const data = JSON.parse(localStorage.getItem(key));
        return Array.isArray(data) ? data : [];
    } catch (error) {
        console.error(`Unable to load ${key}:`, error);
        return [];
    }
}

function saveStorage(key, data) {
    try {
        localStorage.setItem(key, JSON.stringify(data));
    } catch (error) {
        console.error(`Unable to save ${key}:`, error);
        alert("Unable to save data in this browser.");
    }
}


/* =========================================
   SHARED TIME HELPERS — 12-HOUR AM/PM
========================================= */

// Convert backend/browser time (HH:MM) into a readable 12-hour time.
function formatTime12Hour(time24) {
    if (!time24) return "";

    const match = String(time24).trim().match(/^(\d{1,2}):(\d{2})$/);

    if (!match) return String(time24);

    let hours = Number(match[1]);
    const minutes = Number(match[2]);

    if (hours > 23 || minutes > 59) return String(time24);

    const period = hours >= 12 ? "PM" : "AM";
    hours = hours % 12 || 12;

    return `${String(hours).padStart(2, "0")}:${String(minutes).padStart(2, "0")} ${period}`;
}

// Convert AM/PM input into the backend's existing HH:MM format.
// Also accepts HH:MM for compatibility with previously entered values.
function parseTimeTo24Hour(timeInput) {
    if (!timeInput) return "";

    const value = String(timeInput).trim().toUpperCase();

    const twelveHourMatch = value.match(/^(0?[1-9]|1[0-2]):([0-5]\d)\s*(AM|PM)$/);

    if (twelveHourMatch) {
        let hours = Number(twelveHourMatch[1]);
        const minutes = twelveHourMatch[2];
        const period = twelveHourMatch[3];

        if (period === "AM" && hours === 12) hours = 0;
        if (period === "PM" && hours !== 12) hours += 12;

        return `${String(hours).padStart(2, "0")}:${minutes}`;
    }

    const twentyFourHourMatch = value.match(/^([01]?\d|2[0-3]):([0-5]\d)$/);

    if (twentyFourHourMatch) {
        return `${String(Number(twentyFourHourMatch[1])).padStart(2, "0")}:${twentyFourHourMatch[2]}`;
    }

    return null;
}

// Ensure Calendar time fields visibly accept AM/PM regardless of browser locale.
function configureAmPmTimeInputs() {
    [eventStartTime, eventEndTime].forEach(input => {
        if (!input) return;

        input.type = "text";
        input.placeholder = "hh:mm AM/PM (e.g. 09:30 AM)";
        input.setAttribute("autocomplete", "off");
        input.setAttribute("inputmode", "text");
        input.setAttribute("aria-label", "Time in AM or PM format");
    });
}


/* =========================================
   2. BACKEND CONNECTION
========================================= */

const AURA_API = "http://localhost:5000";


/* =========================================
   AURA — SKILLTRACK MODULE
========================================= */

let learningPaths = [];
let lessons = [];
let allSkillTrackLessons = [];
let selectedLearningPathId = null;


/* =========================================
   SKILLTRACK — SHARED HELPER
========================================= */

function escapeSkillTrackHTML(value) {
    return String(value ?? "").replace(/[&<>"']/g, character => ({
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#39;"
    })[character]);
}


/* =========================================
   SKILLTRACK — LOAD LEARNING PATHS
========================================= */

async function loadLearningPaths() {
    try {
        const data = await apiRequest("/api/learning-paths");

        learningPaths = data.learningPaths || [];

        if (
            selectedLearningPathId &&
            !learningPaths.some(path => path._id === selectedLearningPathId)
        ) {
            selectedLearningPathId = null;
            lessons = [];
        }

        renderLearningPaths();

        await loadAllSkillTrackLessons();

        if (selectedLearningPathId) {
            await loadLessons(selectedLearningPathId);
        } else {
            lessons = [];
            renderLessons();
        }

    } catch (error) {
        console.error("Failed to load learning paths:", error);

        const container = document.getElementById("learningPathsList");

        if (container) {
            container.innerHTML = `
                <p>Unable to load learning paths. Check the AURA backend.</p>
            `;
        }
    }
}


/* =========================================
   SKILLTRACK — LOAD ALL LESSONS
========================================= */

async function loadAllSkillTrackLessons() {
    try {
        const lessonGroups = await Promise.all(
            learningPaths.map(async path => {
                const data = await apiRequest(`/api/lessons/${path._id}`);
                return data.lessons || [];
            })
        );

        allSkillTrackLessons = lessonGroups.flat();

        updateSkillTrackStats();

    } catch (error) {
        console.error("Failed to load SkillTrack statistics:", error);
    }
}


/* =========================================
   SKILLTRACK — RENDER LEARNING PATHS
========================================= */

function renderLearningPaths() {
    const container = document.getElementById("learningPathsList");

    if (!container) return;

    if (learningPaths.length === 0) {
        container.innerHTML = `
            <p>No learning paths yet. Create your first one!</p>
        `;
        return;
    }

    container.innerHTML = learningPaths.map(path => `
        <div class="learning-path-card">

            <h4>${escapeSkillTrackHTML(path.title)}</h4>

            <p>Category: ${escapeSkillTrackHTML(path.category)}</p>

            <p>${escapeSkillTrackHTML(path.description || "")}</p>

            <div class="lesson-actions">

                <button
                    type="button"
                    onclick="selectLearningPath('${path._id}')">

                    ${selectedLearningPathId === path._id
                        ? "Selected"
                        : "View Lessons"}

                </button>

                <button
                    type="button"
                    onclick="deleteLearningPath('${path._id}')">

                    Delete

                </button>

            </div>

        </div>
    `).join("");
}


/* =========================================
   SKILLTRACK — UPDATE STATISTICS
========================================= */

function updateSkillTrackStats() {

    const totalPaths = learningPaths.length;

    const totalLessonsCount = allSkillTrackLessons.length;

    const completedCount = allSkillTrackLessons.filter(
        lesson => lesson.isCompleted
    ).length;

    const progress = totalLessonsCount > 0
        ? Math.round((completedCount / totalLessonsCount) * 100)
        : 0;

    updateTextAll("totalLearningPaths", totalPaths);

    updateTextAll("totalLessons", totalLessonsCount);

    updateTextAll("completedLessons", completedCount);

    updateTextAll("overallProgress", `${progress}%`);

    const progressText = document.getElementById("progressPercentage");

    const progressBar = document.getElementById("overallProgressBar");

    if (progressText) {
        progressText.textContent = `${progress}%`;
    }

    if (progressBar) {
        progressBar.style.width = `${progress}%`;
    }
}


/* =========================================
   SKILLTRACK — SELECT LEARNING PATH
========================================= */

async function selectLearningPath(pathId) {

    selectedLearningPathId = pathId;

    renderLearningPaths();

    await loadLessons(pathId);
}


/* =========================================
   SKILLTRACK — LOAD SELECTED PATH LESSONS
========================================= */

async function loadLessons(pathId) {
    try {
        const data = await apiRequest(`/api/lessons/${pathId}`);

        lessons = data.lessons || [];

        renderLessons();

        await loadAllSkillTrackLessons();

    } catch (error) {
        console.error("Failed to load lessons:", error);

        const container = document.getElementById("lessonsSection");

        if (container) {
            container.innerHTML = `
                <p>Unable to load lessons. Please try again.</p>
            `;
        }
    }
}


/* =========================================
   SKILLTRACK — RENDER LESSONS
========================================= */

function renderLessons() {
    const container = document.getElementById("lessonsSection");

    if (!container) return;

    if (!selectedLearningPathId) {
        container.innerHTML = `
            <p>Select a learning path to view its lessons.</p>
        `;
        return;
    }

    const selectedPath = learningPaths.find(
        path => path._id === selectedLearningPathId
    );

    if (!selectedPath) {
        container.innerHTML = `
            <p>Select a learning path to view its lessons.</p>
        `;
        return;
    }

    container.innerHTML = `

        <div class="lesson-create-form">

            <h3>
                Add Lesson to ${escapeSkillTrackHTML(selectedPath.title)}
            </h3>

            <form id="lessonForm">

                <input
                    type="text"
                    id="lessonTitle"
                    placeholder="Lesson title"
                    required
                >

                <textarea
                    id="lessonDescription"
                    placeholder="Lesson description..."
                    rows="3"
                ></textarea>

                <button type="submit">
                    + Add Lesson
                </button>

            </form>

        </div>

        <div class="lesson-list">

            <h3>Lessons</h3>

            ${
                lessons.length === 0
                    ? "<p>No lessons yet. Add your first lesson!</p>"
                    : lessons.map(lesson => `
                        <div class="lesson-card">

                            <div>

                                <h4>
                                    ${escapeSkillTrackHTML(lesson.title)}
                                </h4>

                                <p>
                                    ${escapeSkillTrackHTML(lesson.description || "")}
                                </p>

                                <p>
                                    Status: ${lesson.isCompleted ? "Completed" : "Pending"}
                                </p>

                            </div>

                            <div class="lesson-actions">

                                <button
                                    type="button"
                                    onclick="toggleLessonCompletion(
                                        '${lesson._id}',
                                        ${!lesson.isCompleted}
                                    )">

                                    ${lesson.isCompleted
                                        ? "Mark Pending"
                                        : "Mark Completed"}

                                </button>

                                <button
                                    type="button"
                                    onclick="editLesson('${lesson._id}')">

                                    Edit

                                </button>

                                <button
                                    type="button"
                                    onclick="deleteLesson('${lesson._id}')">

                                    Delete

                                </button>

                            </div>

                        </div>
                    `).join("")
            }

        </div>
    `;

    const lessonForm = document.getElementById("lessonForm");

    if (lessonForm) {
        lessonForm.addEventListener("submit", createLesson);
    }
}


/* =========================================
   SKILLTRACK — CREATE LESSON
========================================= */

async function createLesson(event) {
    event.preventDefault();

    const title = document.getElementById("lessonTitle").value.trim();

    const description = document
        .getElementById("lessonDescription")
        .value.trim();

    if (!title) {
        alert("Please enter a lesson title.");
        return;
    }

    try {
        await apiRequest("/api/lessons", {
            method: "POST",
            body: JSON.stringify({
                learningPath: selectedLearningPathId,
                title,
                description
            })
        });

        await loadLessons(selectedLearningPathId);

        console.log("Lesson created successfully!");

    } catch (error) {
        console.error("Failed to create lesson:", error);

        alert(error.message || "Unable to create lesson.");
    }
}


/* =========================================
   SKILLTRACK — EDIT LESSON
========================================= */

async function editLesson(lessonId) {

    const lesson = lessons.find(item => item._id === lessonId);

    if (!lesson) return;

    const updatedTitle = prompt(
        "Lesson title:",
        lesson.title
    );

    if (updatedTitle === null) return;

    if (!updatedTitle.trim()) {
        alert("Lesson title cannot be empty.");
        return;
    }

    const updatedDescription = prompt(
        "Lesson description:",
        lesson.description || ""
    );

    if (updatedDescription === null) return;

    try {
        await apiRequest(`/api/lessons/${lessonId}`, {
            method: "PATCH",
            body: JSON.stringify({
                title: updatedTitle.trim(),
                description: updatedDescription.trim()
            })
        });

        await loadLessons(selectedLearningPathId);

        console.log("Lesson updated successfully!");

    } catch (error) {
        console.error("Failed to update lesson:", error);

        alert(error.message || "Unable to update lesson.");
    }
}


/* =========================================
   SKILLTRACK — UPDATE LESSON COMPLETION
========================================= */

async function toggleLessonCompletion(lessonId, isCompleted) {
    try {
        await apiRequest(`/api/lessons/${lessonId}`, {
            method: "PATCH",
            body: JSON.stringify({
                isCompleted
            })
        });

        await loadLessons(selectedLearningPathId);

        console.log("Lesson completion updated successfully!");

    } catch (error) {
        console.error("Failed to update lesson:", error);

        alert(error.message || "Unable to update lesson.");
    }
}


/* =========================================
   SKILLTRACK — DELETE LESSON
========================================= */

async function deleteLesson(lessonId) {

    if (!confirm("Are you sure you want to delete this lesson?")) {
        return;
    }

    try {
        await apiRequest(`/api/lessons/${lessonId}`, {
            method: "DELETE"
        });

        await loadLessons(selectedLearningPathId);

        console.log("Lesson deleted successfully!");

    } catch (error) {
        console.error("Failed to delete lesson:", error);

        alert(error.message || "Unable to delete lesson.");
    }
}


/* =========================================
   SKILLTRACK — CREATE LEARNING PATH
========================================= */

const learningPathForm = document.getElementById("learningPathForm");

if (learningPathForm) {

    learningPathForm.addEventListener("submit", async function (event) {

        event.preventDefault();

        const title = document
            .getElementById("learningPathTitle")
            .value.trim();

        const category = document
            .getElementById("learningPathCategory")
            .value;

        const description = document
            .getElementById("learningPathDescription")
            .value.trim();

        if (!title || !category) {
            alert("Please enter a learning path title and category.");
            return;
        }

        try {
            const data = await apiRequest("/api/learning-paths", {
                method: "POST",
                body: JSON.stringify({
                    title,
                    category,
                    description
                })
            });

            learningPathForm.reset();

            selectedLearningPathId = data.learningPath._id;

            await loadLearningPaths();

            console.log("Learning path created successfully!");

        } catch (error) {
            console.error("Failed to create learning path:", error);

            alert(error.message || "Unable to create learning path.");
        }
    });
}


/* =========================================
   SKILLTRACK — DELETE LEARNING PATH
========================================= */

async function deleteLearningPath(pathId) {

    if (!confirm("Delete this learning path and all its lessons?")) {
        return;
    }

    try {
        await apiRequest(`/api/learning-paths/${pathId}`, {
            method: "DELETE"
        });

        if (selectedLearningPathId === pathId) {
            selectedLearningPathId = null;
            lessons = [];
        }

        await loadLearningPaths();

        console.log("Learning path deleted successfully!");

    } catch (error) {
        console.error("Failed to delete learning path:", error);

        alert(error.message || "Unable to delete learning path.");
    }
}


/* =========================================
   BACKEND API REQUEST HELPER
========================================= */

async function apiRequest(endpoint, options = {}) {

    const response = await fetch(`${AURA_API}${endpoint}`, {
        ...options,
        headers: {
            "Content-Type": "application/json",
            ...options.headers
        }
    });

    let data;

    try {
        data = await response.json();
    } catch {
        throw new Error("Invalid response from AURA server.");
    }

    if (!response.ok || data.success === false) {
        throw new Error(data.message || "AURA API request failed.");
    }

    return data;
}


async function checkAuraBackend() {
    try {
        const data = await apiRequest("/api/health");

        console.log("AURA Backend: Connected");

        console.log("Connection Status:", data.status);

    } catch (error) {
        console.error("AURA Backend Connection Failed:", error.message);
    }
}


/* =========================================
   3. PAGE NAVIGATION
========================================= */

const navItems = document.querySelectorAll(".sidebar-nav a");

const pages = document.querySelectorAll(".app-page");

const assistantLauncher = document.getElementById("assistantLauncher");


function openPage(pageId) {

    const selectedPage = document.getElementById(pageId);

    if (!selectedPage || !selectedPage.classList.contains("app-page")) {
        return;
    }

    pages.forEach(page => page.classList.remove("active"));

    selectedPage.classList.add("active");

    if (assistantLauncher) {
        assistantLauncher.hidden = pageId === "assistant";
    }

    navItems.forEach(item => {
        item.classList.toggle(
            "active",
            item.getAttribute("href") === `#${pageId}`
        );
    });

    if (pageId === "tasks") renderTasks();

    if (pageId === "goals") renderGoals();

    if (pageId === "notes") renderNotes();

    if (pageId === "calendar") renderEvents();

    if (pageId === "skills") {
        renderLearningPaths();
        renderLessons();
    }
}


function navigateTo(pageId) {
    openPage(pageId);

    history.replaceState(null, "", `#${pageId}`);
}


navItems.forEach(item => {

    item.addEventListener("click", event => {

        event.preventDefault();

        const pageId = item.getAttribute("href").substring(1);

        navigateTo(pageId);
    });
});


if (assistantLauncher) {

    assistantLauncher.addEventListener("click", () => {
        navigateTo("assistant");
    });
}


document.querySelectorAll(".module-card").forEach(card => {

    card.addEventListener("click", () => {
        navigateTo(card.dataset.page);
    });
});


window.addEventListener("hashchange", () => {

    const pageId = window.location.hash.substring(1);

    const target = document.getElementById(pageId);

    if (target && target.classList.contains("app-page")) {
        openPage(pageId);
    }
});


const initialPage = window.location.hash.substring(1);

const initialTarget = document.getElementById(initialPage);

const pageToOpen =
    initialTarget && initialTarget.classList.contains("app-page")
        ? initialPage
        : "overview";


/* =========================================
   4. CHAT CONTROLLER
========================================= */

const messageInput = document.getElementById("messageInput");

const sendButton = document.getElementById("sendButton");

const chatMessages = document.getElementById("chatMessages");


function addChatMessage(message, sender = "user") {

    if (!chatMessages) return;

    const messageElement = document.createElement("div");

    messageElement.classList.add(
        "message",
        sender === "user" ? "user-message" : "aura-message"
    );

    const label = document.createElement("span");

    label.className = "message-label";

    label.textContent = sender === "user" ? "YOU" : "AURA";

    const messageText = document.createElement("p");

    messageText.textContent = message;

    messageElement.append(label, messageText);

    chatMessages.appendChild(messageElement);

    chatMessages.scrollTop = chatMessages.scrollHeight;
}


function sendMessage() {

    if (!messageInput || !chatMessages) return;

    const message = messageInput.value.trim();

    if (!message) return;

    addChatMessage(message, "user");

    messageInput.value = "";

    // AI integration will be connected in a later stage.
}


if (sendButton && messageInput) {

    sendButton.addEventListener("click", sendMessage);

    messageInput.addEventListener("keydown", event => {

        if (event.key === "Enter" && !event.shiftKey) {
            event.preventDefault();
            sendMessage();
        }
    });
}


/* =========================================
   5. TASK MANAGEMENT — MONGODB
========================================= */

let tasks = [];

let editingTaskId = null;

let currentFilter = "all";

const taskForm = document.getElementById("taskForm");

const taskTitle = document.getElementById("taskTitle");

const taskDeadline = document.getElementById("taskDeadline");

const taskPriority = document.getElementById("taskPriority");

const taskList = document.getElementById("taskList");

const editTaskModal = document.getElementById("editTaskModal");

const editTaskForm = document.getElementById("editTaskForm");

const editTaskTitle = document.getElementById("editTaskTitle");

const editTaskDeadline = document.getElementById("editTaskDeadline");

const editTaskPriority = document.getElementById("editTaskPriority");


function normalizeTask(task) {

    return {
        id: task._id,
        title: task.title,
        deadline: task.deadline
            ? String(task.deadline).substring(0, 10)
            : "",
        priority: task.priority,
        completed: task.status === "Completed"
    };
}


async function loadTasks() {

    try {

        const data = await apiRequest("/api/tasks");

        tasks = data.tasks.map(normalizeTask);

        renderTasks();

        console.log("AURA Tasks Loaded:", tasks.length);

    } catch (error) {

        console.error("Unable to load tasks:", error.message);

        if (taskList) {

            taskList.innerHTML = "";

            const errorMessage = document.createElement("p");

            errorMessage.textContent =
                "Unable to load tasks. Check whether the AURA backend is running.";

            taskList.appendChild(errorMessage);
        }
    }
}


/* =========================================
   6. TASK DEADLINE STATUS
========================================= */

function getDeadlineStatus(task) {

    if (task.completed) {
        return {
            text: "Completed",
            className: "completed"
        };
    }

    if (!task.deadline) {
        return {
            text: "No Deadline",
            className: "no-deadline"
        };
    }

    const today = new Date();

    const year = today.getFullYear();

    const month = String(today.getMonth() + 1).padStart(2, "0");

    const day = String(today.getDate()).padStart(2, "0");

    const todayDate = `${year}-${month}-${day}`;

    if (task.deadline < todayDate) {
        return {
            text: "Overdue",
            className: "overdue"
        };
    }

    if (task.deadline === todayDate) {
        return {
            text: "Due Today",
            className: "due-today"
        };
    }

    return {
        text: "Upcoming",
        className: "upcoming"
    };
}


/* =========================================
   7. TASK FILTERS
========================================= */

const filterButtons = document.querySelectorAll(".filter-btn");

filterButtons.forEach(button => {

    button.addEventListener("click", () => {

        currentFilter = button.dataset.filter;

        filterButtons.forEach(btn => {
            btn.classList.remove("active");
        });

        button.classList.add("active");

        renderTasks();
    });
});


/* =========================================
   8. TASK STATISTICS
========================================= */

function updateTaskStatistics() {

    updateTextAll("totalTasks", tasks.length);

    updateTextAll(
        "pendingTasks",
        tasks.filter(task => !task.completed).length
    );

    updateTextAll(
        "completedTasks",
        tasks.filter(task => task.completed).length
    );
}


/* =========================================
   9. RENDER TASKS
========================================= */

function renderTasks() {

    if (!taskList) return;

    taskList.innerHTML = "";

    let visibleTasks = tasks.filter(task => {

        if (currentFilter === "pending") {
            return !task.completed;
        }

        if (currentFilter === "completed") {
            return task.completed;
        }

        return true;
    });

    const priorityRank = {
        High: 1,
        Medium: 2,
        Low: 3
    };

    visibleTasks.sort((a, b) => {

        const priorityDifference =
            (priorityRank[a.priority] || 4) -
            (priorityRank[b.priority] || 4);

        if (priorityDifference !== 0) {
            return priorityDifference;
        }

        if (!a.deadline) return 1;

        if (!b.deadline) return -1;

        return a.deadline.localeCompare(b.deadline);
    });

    if (visibleTasks.length === 0) {

        const emptyMessage = document.createElement("p");

        emptyMessage.textContent =
            tasks.length === 0
                ? "No tasks yet. Create your first task!"
                : "No tasks found in this filter.";

        taskList.appendChild(emptyMessage);
    }

    visibleTasks.forEach(task => {

        const taskElement = document.createElement("div");

        taskElement.className = "feature-panel";

        const title = document.createElement("h3");

        title.textContent = task.title;

        const details = document.createElement("p");

        details.textContent =
            `Priority: ${task.priority} | Deadline: ${task.deadline || "Not set"}`;

        const statusInfo = getDeadlineStatus(task);

        const status = document.createElement("p");

        status.className = `task-status ${statusInfo.className}`;

        status.textContent = statusInfo.text;


        // COMPLETE / UNDO

        const completeButton = document.createElement("button");

        completeButton.textContent =
            task.completed ? "Undo" : "Complete";

        completeButton.addEventListener("click", async () => {

            completeButton.disabled = true;

            try {

                const newStatus = task.completed
                    ? "Pending"
                    : "Completed";

                await apiRequest(`/api/tasks/${task.id}`, {
                    method: "PATCH",
                    body: JSON.stringify({
                        status: newStatus
                    })
                });

                await loadTasks();

            } catch (error) {

                alert("Unable to update task: " + error.message);

            } finally {
                completeButton.disabled = false;
            }
        });


        // EDIT

        const editButton = document.createElement("button");

        editButton.textContent = "Edit";

        editButton.addEventListener("click", () => {

            if (
                !editTaskModal ||
                !editTaskTitle ||
                !editTaskDeadline ||
                !editTaskPriority
            ) return;

            editingTaskId = task.id;

            editTaskTitle.value = task.title;

            editTaskDeadline.value = task.deadline || "";

            editTaskPriority.value = task.priority;

            editTaskModal.classList.add("show");
        });


        // DELETE

        const deleteButton = document.createElement("button");

        deleteButton.textContent = "Delete";

        deleteButton.addEventListener("click", async () => {

            deleteButton.disabled = true;

            try {

                await apiRequest(`/api/tasks/${task.id}`, {
                    method: "DELETE"
                });

                await loadTasks();

            } catch (error) {

                alert("Unable to delete task: " + error.message);

            } finally {
                deleteButton.disabled = false;
            }
        });

        taskElement.append(
            title,
            details,
            status,
            completeButton,
            editButton,
            deleteButton
        );

        taskList.appendChild(taskElement);
    });

    updateTaskStatistics();
}


/* =========================================
   10. CREATE TASK
========================================= */

if (taskForm) {

    taskForm.addEventListener("submit", async event => {

        event.preventDefault();

        const title = taskTitle.value.trim();

        if (!title) return;

        const newTask = {
            title,
            deadline: taskDeadline.value || null,
            priority: taskPriority.value
        };

        try {

            const data = await apiRequest("/api/tasks", {
                method: "POST",
                body: JSON.stringify(newTask)
            });

            console.log("Task Created:", data.task);

            taskForm.reset();

            await loadTasks();

        } catch (error) {

            alert("Unable to create task: " + error.message);
        }
    });
}


/* =========================================
   11. EDIT TASK
========================================= */

function closeEditModal() {

    if (!editTaskModal) return;

    editTaskModal.classList.remove("show");

    editingTaskId = null;
}

const closeEditModalButton =
    document.getElementById("closeEditModal");

const cancelEditTaskButton =
    document.getElementById("cancelEditTask");

if (closeEditModalButton) {
    closeEditModalButton.addEventListener("click", closeEditModal);
}

if (cancelEditTaskButton) {
    cancelEditTaskButton.addEventListener("click", closeEditModal);
}

if (editTaskForm) {

    editTaskForm.addEventListener("submit", async event => {

        event.preventDefault();

        if (!editingTaskId) return;

        const updatedTitle = editTaskTitle.value.trim();

        if (!updatedTitle) return;

        const updatedTask = {
            title: updatedTitle,
            deadline: editTaskDeadline.value || null,
            priority: editTaskPriority.value
        };

        try {

            await apiRequest(`/api/tasks/${editingTaskId}`, {
                method: "PATCH",
                body: JSON.stringify(updatedTask)
            });

            closeEditModal();

            await loadTasks();

        } catch (error) {

            alert("Unable to edit task: " + error.message);
        }
    });
}

if (editTaskModal) {

    editTaskModal.addEventListener("click", event => {

        if (event.target === editTaskModal) {
            closeEditModal();
        }
    });
}

document.addEventListener("keydown", event => {

    if (
        event.key === "Escape" &&
        editTaskModal &&
        editTaskModal.classList.contains("show")
    ) {
        closeEditModal();
    }
});


/* =========================================
   12. GOALS MANAGEMENT — MONGODB
========================================= */

let goals = [];

const goalForm = document.getElementById("goalForm");

const goalTitle = document.getElementById("goalTitle");

const goalCategory = document.getElementById("goalCategory");

const goalDeadline = document.getElementById("goalDeadline");

const goalList = document.getElementById("goalList");


function normalizeGoal(goal) {

    return {
        id: goal._id,
        title: goal.title,
        category: goal.category,
        deadline: goal.deadline
            ? String(goal.deadline).substring(0, 10)
            : "",
        completed: goal.status === "Completed"
    };
}


/* LOAD GOALS */

async function loadGoals() {

    try {

        const data = await apiRequest("/api/goals");

        goals = data.goals.map(normalizeGoal);

        renderGoals();

        console.log("AURA Goals Loaded:", goals.length);

    } catch (error) {

        console.error("Unable to load goals:", error.message);

        if (goalList) {

            goalList.innerHTML = "";

            const errorMessage = document.createElement("p");

            errorMessage.textContent =
                "Unable to load goals. Check whether the AURA backend is running.";

            goalList.appendChild(errorMessage);
        }
    }
}


/* =========================================
   13. GOAL STATISTICS
========================================= */

function updateGoalStatistics() {

    updateTextAll("totalGoals", goals.length);

    updateTextAll(
        "activeGoals",
        goals.filter(goal => !goal.completed).length
    );

    updateTextAll(
        "completedGoals",
        goals.filter(goal => goal.completed).length
    );
}


/* =========================================
   14. RENDER GOALS
========================================= */

function renderGoals() {

    if (!goalList) return;

    goalList.innerHTML = "";

    if (goals.length === 0) {

        const emptyMessage = document.createElement("p");

        emptyMessage.textContent =
            "No goals yet. Create your first goal!";

        goalList.appendChild(emptyMessage);
    }

    goals.forEach(goal => {

        const goalCard = document.createElement("div");

        goalCard.className = "feature-panel";

        const title = document.createElement("h3");

        title.textContent = goal.title;

        const details = document.createElement("p");

        details.textContent =
            `Category: ${goal.category} | Deadline: ${goal.deadline || "Not set"}`;

        const status = document.createElement("p");

        status.className = goal.completed
            ? "task-status completed"
            : "task-status upcoming";

        status.textContent = goal.completed
            ? "Completed"
            : "Active";


        // COMPLETE / REOPEN

        const completeButton = document.createElement("button");

        completeButton.textContent =
            goal.completed ? "Reopen Goal" : "Complete Goal";

        completeButton.addEventListener("click", async () => {

            completeButton.disabled = true;

            try {

                const newStatus = goal.completed
                    ? "Active"
                    : "Completed";

                await apiRequest(`/api/goals/${goal.id}`, {
                    method: "PATCH",
                    body: JSON.stringify({
                        status: newStatus
                    })
                });

                await loadGoals();

            } catch (error) {

                alert("Unable to update goal: " + error.message);

            } finally {
                completeButton.disabled = false;
            }
        });


        // DELETE

        const deleteButton = document.createElement("button");

        deleteButton.textContent = "Delete";

        deleteButton.addEventListener("click", async () => {

            deleteButton.disabled = true;

            try {

                await apiRequest(`/api/goals/${goal.id}`, {
                    method: "DELETE"
                });

                await loadGoals();

            } catch (error) {

                alert("Unable to delete goal: " + error.message);

            } finally {
                deleteButton.disabled = false;
            }
        });


        goalCard.append(
            title,
            details,
            status,
            completeButton,
            deleteButton
        );

        goalList.appendChild(goalCard);
    });

    updateGoalStatistics();
}


/* =========================================
   15. CREATE GOAL
========================================= */

if (goalForm) {

    goalForm.addEventListener("submit", async event => {

        event.preventDefault();

        const title = goalTitle.value.trim();

        if (!title) return;

        const newGoal = {
            title,
            category: goalCategory.value,
            deadline: goalDeadline.value || null
        };

        try {

            const data = await apiRequest("/api/goals", {
                method: "POST",
                body: JSON.stringify(newGoal)
            });

            console.log("Goal Created:", data.goal);

            goalForm.reset();

            await loadGoals();

        } catch (error) {

            alert("Unable to create goal: " + error.message);
        }
    });
}


/* =========================================
   16. NOTES MANAGEMENT — MONGODB
========================================= */

let notes = [];

const noteForm = document.getElementById("noteForm");

const noteTitle = document.getElementById("noteTitle");

const noteContent = document.getElementById("noteContent");

const noteCategory = document.getElementById("noteCategory");

const notePinned = document.getElementById("notePinned");

const notesList = document.getElementById("notesList");


function normalizeNote(note) {

    return {
        id: note._id,
        title: note.title,
        content: note.content || "",
        category: note.category || "General",
        isPinned: note.isPinned || false
    };
}


/* LOAD NOTES */

async function loadNotes() {

    try {

        const data = await apiRequest("/api/notes");

        notes = data.notes.map(normalizeNote);

        renderNotes();

        console.log("AURA Notes Loaded:", notes.length);

    } catch (error) {

        console.error("Unable to load notes:", error.message);

        if (notesList) {
            notesList.textContent =
                "Unable to load notes. Check the backend.";
        }
    }
}


/* UPDATE NOTE STATISTICS */

function updateNoteStatistics() {

    updateTextAll("totalNotes", notes.length);

    updateTextAll(
        "pinnedNotes",
        notes.filter(note => note.isPinned).length
    );
}


/* RENDER NOTES */

function renderNotes() {

    if (!notesList) return;

    notesList.innerHTML = "";

    const sortedNotes = [...notes].sort(
        (a, b) => Number(b.isPinned) - Number(a.isPinned)
    );

    if (sortedNotes.length === 0) {

        const emptyMessage = document.createElement("p");

        emptyMessage.textContent =
            "No notes yet. Create your first note!";

        notesList.appendChild(emptyMessage);
    }

    sortedNotes.forEach(note => {

        const card = document.createElement("div");

        card.className = "feature-panel";

        const title = document.createElement("h3");

        title.textContent = note.title;

        const category = document.createElement("p");

        category.textContent = `Category: ${note.category}`;

        const content = document.createElement("p");

        content.textContent = note.content;

        const pinnedLabel = document.createElement("p");

        pinnedLabel.textContent =
            note.isPinned ? "📌 Pinned" : "Not pinned";


        // PIN / UNPIN

        const pinButton = document.createElement("button");

        pinButton.textContent =
            note.isPinned ? "Unpin" : "Pin";

        pinButton.addEventListener("click", async () => {

            try {

                await apiRequest(`/api/notes/${note.id}`, {
                    method: "PATCH",
                    body: JSON.stringify({
                        isPinned: !note.isPinned
                    })
                });

                await loadNotes();

            } catch (error) {

                alert("Unable to update note: " + error.message);
            }
        });


        // EDIT NOTE

        const editButton = document.createElement("button");

        editButton.textContent = "Edit";

        editButton.addEventListener("click", async () => {

            const updatedTitle = prompt(
                "Enter note title:",
                note.title
            );

            if (updatedTitle === null) return;

            if (!updatedTitle.trim()) {
                alert("Note title cannot be empty.");
                return;
            }

            const updatedContent = prompt(
                "Enter note content:",
                note.content
            );

            if (updatedContent === null) return;

            const updatedCategory = prompt(
                "Enter note category:",
                note.category
            );

            if (updatedCategory === null) return;

            try {

                await apiRequest(`/api/notes/${note.id}`, {
                    method: "PATCH",
                    body: JSON.stringify({
                        title: updatedTitle.trim(),
                        content: updatedContent,
                        category: updatedCategory.trim() || "General"
                    })
                });

                await loadNotes();

            } catch (error) {

                alert("Unable to edit note: " + error.message);
            }
        });


        // DELETE NOTE

        const deleteButton = document.createElement("button");

        deleteButton.textContent = "Delete";

        deleteButton.addEventListener("click", async () => {

            if (!confirm(`Delete "${note.title}"?`)) return;

            try {

                await apiRequest(`/api/notes/${note.id}`, {
                    method: "DELETE"
                });

                await loadNotes();

            } catch (error) {

                alert("Unable to delete note: " + error.message);
            }
        });


        card.append(
            title,
            category,
            content,
            pinnedLabel,
            pinButton,
            editButton,
            deleteButton
        );

        notesList.appendChild(card);
    });

    updateNoteStatistics();
}


/* CREATE NOTE */

if (noteForm) {

    noteForm.addEventListener("submit", async event => {

        event.preventDefault();

        const title = noteTitle.value.trim();

        if (!title) {
            alert("Please enter a note title.");
            return;
        }

        const newNote = {
            title,
            content: noteContent.value.trim(),
            category: noteCategory.value,
            isPinned: notePinned.checked
        };

        try {

            await apiRequest("/api/notes", {
                method: "POST",
                body: JSON.stringify(newNote)
            });

            noteForm.reset();

            await loadNotes();

            console.log("AURA Note Created Successfully");

        } catch (error) {

            alert("Unable to create note: " + error.message);
        }
    });
}


/* =========================================
   17. CALENDAR MANAGEMENT — MONGODB
========================================= */

let events = [];

const eventForm = document.getElementById("eventForm");

const eventTitle = document.getElementById("eventTitle");

const eventDescription = document.getElementById("eventDescription");

const eventDate = document.getElementById("eventDate");

const eventStartTime = document.getElementById("eventStartTime");

const eventEndTime = document.getElementById("eventEndTime");

const eventCategory = document.getElementById("eventCategory");

const eventsList = document.getElementById("eventsList");

configureAmPmTimeInputs();


/* NORMALIZE EVENT */

function normalizeEvent(event) {

    return {
        id: event._id,
        title: event.title,
        description: event.description || "",
        date: String(event.date).substring(0, 10),
        startTime: event.startTime || "",
        endTime: event.endTime || "",
        category: event.category || "General"
    };
}


/* LOAD EVENTS */

async function loadEvents() {

    try {

        const data = await apiRequest("/api/events");

        events = data.events.map(normalizeEvent);

        renderEvents();

        console.log("AURA Events Loaded:", events.length);

    } catch (error) {

        console.error("Unable to load events:", error.message);

        if (eventsList) {

            eventsList.innerHTML = "";

            const errorMessage = document.createElement("p");

            errorMessage.textContent =
                "Unable to load events. Check whether the AURA backend is running.";

            eventsList.appendChild(errorMessage);
        }
    }
}


/* =========================================
   18. CALENDAR STATISTICS
========================================= */

function updateEventStatistics() {

    const today = new Date();

    const todayString =
        `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, "0")}-${String(today.getDate()).padStart(2, "0")}`;

    const upcoming = events.filter(event => {
        return event.date >= todayString;
    });

    updateTextAll("totalEvents", events.length);

    updateTextAll("upcomingEvents", upcoming.length);
}


/* =========================================
   19. RENDER CALENDAR EVENTS
========================================= */

function renderEvents() {

    if (!eventsList) return;

    eventsList.innerHTML = "";

    const sortedEvents = [...events].sort((a, b) => {

        const dateDifference = a.date.localeCompare(b.date);

        if (dateDifference !== 0) {
            return dateDifference;
        }

        return a.startTime.localeCompare(b.startTime);
    });


    if (sortedEvents.length === 0) {

        const emptyMessage = document.createElement("p");

        emptyMessage.textContent =
            "No events yet. Create your first event!";

        eventsList.appendChild(emptyMessage);
    }


    sortedEvents.forEach(event => {

        const card = document.createElement("div");

        card.className = "event-card";


        const title = document.createElement("h4");

        title.textContent = event.title;


        const description = document.createElement("p");

        description.textContent =
            event.description || "No description";


        const date = document.createElement("p");

        date.textContent = "Date: " + event.date;


        const time = document.createElement("p");

        time.textContent =
            "Time: " +
            (event.startTime ? formatTime12Hour(event.startTime) : "Not set") +
            " - " +
            (event.endTime ? formatTime12Hour(event.endTime) : "Not set");


        const category = document.createElement("p");

        category.textContent =
            "Category: " + event.category;


        // EDIT EVENT

        const editButton = document.createElement("button");

        editButton.textContent = "Edit";

        editButton.addEventListener("click", async () => {

            const updatedTitle = prompt(
                "Event title:",
                event.title
            );

            if (updatedTitle === null) return;

            if (!updatedTitle.trim()) {
                alert("Event title cannot be empty.");
                return;
            }


            const updatedDescription = prompt(
                "Event description:",
                event.description
            );

            if (updatedDescription === null) return;


            const updatedDate = prompt(
                "Event date (YYYY-MM-DD):",
                event.date
            );

            if (updatedDate === null) return;


            const updatedStartTimeInput = prompt(
                "Start time (example: 09:30 AM or 02:30 PM):",
                event.startTime ? formatTime12Hour(event.startTime) : ""
            );

            if (updatedStartTimeInput === null) return;

            const updatedEndTimeInput = prompt(
                "End time (example: 09:30 AM or 02:30 PM):",
                event.endTime ? formatTime12Hour(event.endTime) : ""
            );

            if (updatedEndTimeInput === null) return;

            const updatedStartTime = parseTimeTo24Hour(updatedStartTimeInput);
            const updatedEndTime = parseTimeTo24Hour(updatedEndTimeInput);

            if (updatedStartTimeInput.trim() && !updatedStartTime) {
                alert("Invalid start time. Enter a time like 09:30 AM or 02:30 PM.");
                return;
            }

            if (updatedEndTimeInput.trim() && !updatedEndTime) {
                alert("Invalid end time. Enter a time like 09:30 AM or 02:30 PM.");
                return;
            }


            const updatedCategory = prompt(
                "Category:",
                event.category
            );

            if (updatedCategory === null) return;


            if (
                updatedStartTime &&
                updatedEndTime &&
                updatedEndTime <= updatedStartTime
            ) {
                alert("End time must be later than start time.");
                return;
            }


            try {

                await apiRequest(`/api/events/${event.id}`, {
                    method: "PATCH",
                    body: JSON.stringify({
                        title: updatedTitle.trim(),
                        description: updatedDescription,
                        date: updatedDate,
                        startTime: updatedStartTime,
                        endTime: updatedEndTime,
                        category: updatedCategory.trim() || "General"
                    })
                });

                await loadEvents();

                alert("Event updated successfully!");

            } catch (error) {

                alert("Unable to update event: " + error.message);
            }
        });


        // DELETE EVENT

        const deleteButton = document.createElement("button");

        deleteButton.textContent = "Delete";

        deleteButton.addEventListener("click", async () => {

            if (!confirm(`Delete "${event.title}"?`)) return;

            try {

                await apiRequest(`/api/events/${event.id}`, {
                    method: "DELETE"
                });

                await loadEvents();

            } catch (error) {

                alert("Unable to delete event: " + error.message);
            }
        });


        card.append(
            title,
            description,
            date,
            time,
            category,
            editButton,
            deleteButton
        );

        eventsList.appendChild(card);
    });

    updateEventStatistics();
}


/* =========================================
   20. CREATE CALENDAR EVENT
========================================= */

if (eventForm) {

    eventForm.addEventListener("submit", async event => {

        event.preventDefault();

        const startTimeInput = eventStartTime.value.trim();
        const endTimeInput = eventEndTime.value.trim();

        const startTime = parseTimeTo24Hour(startTimeInput);
        const endTime = parseTimeTo24Hour(endTimeInput);

        if (startTimeInput && !startTime) {
            alert("Invalid start time. Enter a time like 09:30 AM or 02:30 PM.");
            eventStartTime.focus();
            return;
        }

        if (endTimeInput && !endTime) {
            alert("Invalid end time. Enter a time like 09:30 AM or 02:30 PM.");
            eventEndTime.focus();
            return;
        }

        const newEvent = {
            title: eventTitle.value.trim(),
            description: eventDescription.value.trim(),
            date: eventDate.value,
            startTime,
            endTime,
            category: eventCategory.value
        };


        if (!newEvent.title || !newEvent.date) {

            alert("Please enter an event title and date.");

            return;
        }


        if (
            newEvent.startTime &&
            newEvent.endTime &&
            newEvent.endTime <= newEvent.startTime
        ) {

            alert("End time must be later than start time.");

            return;
        }


        try {

            await apiRequest("/api/events", {
                method: "POST",
                body: JSON.stringify(newEvent)
            });

            eventForm.reset();

            await loadEvents();

            console.log("AURA Event Created Successfully");

        } catch (error) {

            alert("Unable to create event: " + error.message);
        }
    });
}


/* =========================================
   21. INITIALIZE APPLICATION
========================================= */

loadTasks();

loadGoals();

loadNotes();

loadEvents();

loadLearningPaths();

checkAuraBackend();

openPage(pageToOpen);

console.log("AURA Application Controller Ready.");