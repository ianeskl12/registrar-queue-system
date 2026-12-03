const queueList = document.querySelector("#queue-list");
const queueMessage = document.querySelector("#queue-message");
const refreshQueue = document.querySelector("#refresh-queue");
const nowServing = document.querySelector("#now-serving");
const callNext = document.querySelector("#call-next");
const completeCurrent = document.querySelector("#complete-current");
const servingMessage = document.querySelector("#serving-message");
const queueSearch = document.querySelector("#queue-search");
const statusFilter = document.querySelector("#status-filter");
const filterMessage = document.querySelector("#filter-message");
const logout = document.querySelector("#logout");
const totalCount = document.querySelector("#total-count");
const waitingCount = document.querySelector("#waiting-count");
const servingCount = document.querySelector("#serving-count");
const completedCount = document.querySelector("#completed-count");
const dateFilter = document.querySelector("#date-filter");

function getPhilippineDate(value) {
    if (!value) return "";

    const date = new Date(value);
    if (Number.isNaN(date.getTime())) return "";

    const parts = new Intl.DateTimeFormat("en-US", {
        timeZone: "Asia/Manila",
        year: "numeric",
        month: "2-digit",
        day: "2-digit"
    }).formatToParts(date);

    const get = (type) =>
        parts.find((part) => part.type === type).value;

    return `${get("year")}-${get("month")}-${get("day")}`;
 }

 let queueEntries = [];

 async function getCsrfToken() {
    const response = await fetch("/api/csrf", {
        cache: "no-store"
    });

    if (!response.ok) {
        throw new Error("Unable to retrieve the security token.");
    }

    return response.json();
 }

 function renderDailySummary() {
    const selectedDate = dateFilter.value;
    const description = document.querySelector("#daily-summary-date");
    

    const counters = {
        total: document.querySelector("#daily-total"),
        waiting: document.querySelector("#daily-waiting"),
        serving: document.querySelector("#daily-serving"),
        completed: document.querySelector("#daily-completed")
    };

    if (!selectedDate) {
        description.textContent = "Select a date to view the summary.";

        Object.values(counters).forEach((element) => {
            element.textContent = "—";
        });

        return;
    }

    const entries = queueEntries.filter(
        (entry) => getPhilippineDate(entry.createdAt) === selectedDate
    );

    description.textContent =
        `Registration date: ${selectedDate} · Philippine time`;

    counters.total.textContent = entries.length;

    counters.waiting.textContent = entries.filter(
        (entry) => (entry.status || "Waiting") === "Waiting"
    ).length;

    counters.serving.textContent = entries.filter(
        (entry) => entry.status === "Serving"
    ).length;

    counters.completed.textContent = entries.filter(
        (entry) => entry.status === "Completed"
    ).length;
 }
   let deletionInProgress = false;

  async function deleteQueueRecord(entry, button) {
    if (deletionInProgress) return;

    const confirmed = window.confirm(
        `Delete queue record ${entry.queueNumber} permanently?\n\n` +
        "This will remove it from the queue history and summaries."
    );

    if (!confirmed) return;

    deletionInProgress = true;
    button.disabled = true;
    servingMessage.textContent = "Deleting queue record...";

    try {
        const csrf = await getCsrfToken();

        const response = await fetch(`/api/queue/${entry.id}`, {
            method: "DELETE",
            headers: {
                [csrf.headerName]: csrf.token
            }
        });

        if (response.redirected || response.status === 401) {
            window.location.href = "/login.html";
            return;
        }

        if (!response.ok) {
            let message = "Unable to delete the queue record.";

            if (response.status === 403) {
                message =
                    "Deletion was denied. Refresh the page and sign in again if needed.";
            } else if (response.status === 404) {
                message =
                    "The record was not found, or the delete endpoint is unavailable.";
            } else if (response.status === 409) {
                message = "Only completed records can be deleted.";
            }

            throw new Error(message);
        }

        servingMessage.textContent =
            `${entry.queueNumber} was deleted successfully.`;
    } catch (error) {
        servingMessage.textContent = error.message;
    } finally {
        await loadQueue();
        deletionInProgress = false;
        button.disabled = false;
    }
 }


 function renderQueue() {
    renderDailySummary();
    const search = queueSearch.value.trim().toLowerCase();
    const selectedStatus = statusFilter.value;
    const selectedDate = dateFilter.value;

    const filtered = queueEntries.filter((entry) => {
        const status = entry.status || "Waiting";

        const matchesSearch =
            (entry.studentName || "").toLowerCase().includes(search) ||
            (entry.queueNumber || "").toLowerCase().includes(search);

        const matchesStatus =
            selectedStatus === "All" || status === selectedStatus;

       const matchesDate =
            !selectedDate ||
            getPhilippineDate(entry.createdAt) === selectedDate;

       return matchesSearch && matchesStatus && matchesDate;
    });

    queueList.replaceChildren();

    filtered.forEach((entry) => {
        const row = document.createElement("tr");

    [
        entry.queueNumber,
        entry.studentName,
        entry.service,
        entry.status || "Waiting",
        entry.createdAt
        ? new Date(entry.createdAt).toLocaleString("en-US", {
            timeZone: "Asia/Manila",
            month: "short",
            day: "numeric",
            year: "numeric",
            hour: "numeric",
            minute: "2-digit",
            hour12: true
        })
        : "Not recorded"
        ].forEach((value, index) => {
            const cell = document.createElement("td");

            if (index === 3) {
                const badge = document.createElement("span");

                const statusClasses = {
                    Waiting: "status-waiting",
                    Serving: "status-serving",
                    Completed: "status-completed"
                };

                badge.classList.add("status-badge");

                if (statusClasses[value]) {
                    badge.classList.add(statusClasses[value]);
                }

                badge.textContent = value;
                cell.appendChild(badge);
            } else {
                cell.textContent = value;
            }

            row.appendChild(cell);
        });
        
        const actionCell = document.createElement("td");

        if (entry.status === "Completed") {
            const deleteButton = document.createElement("button");
            deleteButton.type = "button";
            deleteButton.className = "delete-record";
            deleteButton.textContent = "Delete";
            deleteButton.setAttribute(
                "aria-label",
                `Delete queue record ${entry.queueNumber}`
            );

            deleteButton.addEventListener("click", () => {
                deleteQueueRecord(entry, deleteButton);
            });

            actionCell.appendChild(deleteButton);
        } else {
            actionCell.textContent = "—";
        }

        row.appendChild(actionCell);


        queueList.appendChild(row);
    });

    filterMessage.textContent = filtered.length === 0
        ? "No records match your search and filter."
        : `Showing ${filtered.length} of ${queueEntries.length} records.`;

    if (filtered.length === 0) {
        const row = document.createElement("tr");
        const cell = document.createElement("td");

        cell.colSpan = 6;
        cell.textContent = "No matching records.";
        row.appendChild(cell);
        queueList.appendChild(row);
    }
}

async function loadQueue() {
    refreshQueue.disabled = true;

    try {
        const response = await fetch("/api/queue", {
            cache: "no-store"
        });

        if (response.redirected || response.status === 401) {
            window.location.href = "/login.html";
            return;
        }

        if (!response.ok) {
            throw new Error("Unable to load the queue list.");
        }

        queueEntries = await response.json();
        renderQueue();

        const current = queueEntries.find(
            (entry) => entry.status === "Serving"
        );

        nowServing.textContent = current
            ? `${current.queueNumber} — ${current.studentName} — ${current.service}`
            : "No student is currently being served.";

        const waiting = queueEntries.filter(
            (entry) => (entry.status || "Waiting") === "Waiting"
        ).length;

        const serving = queueEntries.filter(
            (entry) => entry.status === "Serving"
        ).length;

        const completed = queueEntries.filter(
            (entry) => entry.status === "Completed"
        ).length;

       document.querySelector("#total-count").textContent =
    queueEntries.length;

    document.querySelector("#waiting-count").textContent = waiting;
    document.querySelector("#serving-count").textContent = serving;
    document.querySelector("#completed-count").textContent = completed;

    queueMessage.textContent = "Queue records across all statuses.";

        totalCount.textContent = queueEntries.length;
        waitingCount.textContent = waiting;
        servingCount.textContent = serving;
        completedCount.textContent = completed;
        } catch (error) {
        queueMessage.textContent = error.message;
        nowServing.textContent = "Unable to update Now Serving.";

    document.querySelector("#daily-summary-date").textContent =
        "Unable to update the daily summary.";

    [
         "#daily-total",
         "#daily-waiting",
         "#daily-serving",
         "#daily-completed"
    ].forEach((selector) => {
    document.querySelector(selector).textContent = "—";
    });

        [
            "#total-count",
            "#waiting-count",
            "#serving-count",
            "#completed-count"
        ].forEach((selector) => {
            document.querySelector(selector).textContent = "—";
        });
    } finally {
        refreshQueue.disabled = false;
    }
}
async function updateQueue(action) {
    callNext.disabled = true;
    completeCurrent.disabled = true;
    servingMessage.textContent = "Processing...";

    try {
        const csrf = await getCsrfToken();

        const response = await fetch(`/api/queue/${action}`, {
            method: "POST",
            headers: {
                [csrf.headerName]: csrf.token
            }
        });

        if (response.redirected || response.status === 401) {
            window.location.href = "/login.html";
            return;
        }

        if (!response.ok) {
            let message = `Unable to update the queue (${response.status}).`;

            if (response.status === 409) {
                message = "Complete the current student’s service first..";
            } else if (response.status === 404) {
                message = action === "next"
                    ? "No waiting student was found, or Call Next is unavailable."
                    : "No student is currently being served or the Complete endpoint is not available.";
            }

            throw new Error(message);
        }

        const entry = await response.json();

        servingMessage.textContent = action === "next"
            ? `Now calling ${entry.queueNumber}.`
            : `${entry.queueNumber} has been completed.`;
    } catch (error) {
        servingMessage.textContent = error.message;
    } finally {
        await loadQueue();
        callNext.disabled = false;
        completeCurrent.disabled = false;
    }
}

queueSearch.addEventListener("input", renderQueue);
statusFilter.addEventListener("change", renderQueue);
dateFilter.addEventListener("change", renderQueue); 

callNext.addEventListener("click", () => updateQueue("next"));

completeCurrent.addEventListener(
    "click",
    () => updateQueue("complete")
);

refreshQueue.addEventListener("click", loadQueue);

logout.addEventListener("click", async () => {
    logout.disabled = true;

    try {
        const csrf = await getCsrfToken();

        const response = await fetch("/logout", {
            method: "POST",
            headers: {
                [csrf.headerName]: csrf.token
            }
        });

        if (!response.ok) {
            throw new Error("Unable to log out.");
        }

        window.location.href = "/";
    } catch (error) {
        servingMessage.textContent = error.message;
    } finally {
        logout.disabled = false;
    }
});

async function autoRefreshQueue() {
    await loadQueue();
    setTimeout(autoRefreshQueue, 5000);
}

autoRefreshQueue();

const accountToggle = document.querySelector("#account-toggle");
const accountMenu = document.querySelector("#account-menu");
const adminAccount = document.querySelector(".admin-account");

function closeAccountMenu() {
    accountMenu.hidden = true;
    accountToggle.setAttribute("aria-expanded", "false");
}

accountToggle.addEventListener("click", () => {
    const isOpening = accountMenu.hidden;

    accountMenu.hidden = !isOpening;
    accountToggle.setAttribute("aria-expanded", String(isOpening));
});

document.addEventListener("click", (event) => {
    if (!adminAccount.contains(event.target)) {
        closeAccountMenu();
    }
});

adminAccount.addEventListener("keydown", (event) => {
    if (event.key === "Escape") {
        closeAccountMenu();
        accountToggle.focus();
    }
});

adminAccount.addEventListener("focusout", (event) => {
    if (!adminAccount.contains(event.relatedTarget)) {
        closeAccountMenu();
    }
});