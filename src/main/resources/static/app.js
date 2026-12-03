const button = document.querySelector("#get-number");
const result = document.querySelector("#result");
const studentName = document.querySelector("#student-name");
const service = document.querySelector("#service");

const queueList = document.querySelector("#queue-list");
const queueMessage = document.querySelector("#queue-message");
const refreshQueue = document.querySelector("#refresh-queue");

const nowServing = document.querySelector("#now-serving");
const callNext = document.querySelector("#call-next");
const completeCurrent = document.querySelector("#complete-current");
const servingMessage = document.querySelector("#serving-message");

button.addEventListener("click", async () => {
    studentName.value = studentName.value.trim();

    if (!studentName.reportValidity()) return;
    if (!service.reportValidity()) return;

    const name = studentName.value;
    const selectedService = service.value;

    button.disabled = true;
    result.textContent = "Kinukuha ang queue number...";

    try {
        const response = await fetch("/api/queue", {
            method: "POST",
            headers: {
                "Content-Type": "application/json"
            },
            body: JSON.stringify({
                studentName: name,
                service: selectedService
            })
        });

        if (!response.ok) {
            throw new Error(
                "Hindi makuha ang queue number. Pakisubukang muli."
            );
        }

        const queueNumber = await response.text();

        result.textContent =
            `${name}, ang iyong queue number ay: ${queueNumber}. ` +
            `Serbisyo: ${selectedService}`;

        await loadQueue();
    } catch (error) {
        result.textContent = error.message;
    } finally {
        button.disabled = false;
    }
});

async function loadQueue() {
    refreshQueue.disabled = true;
    queueMessage.textContent = "Kinukuha ang listahan...";

    try {
        const response = await fetch("/api/queue", {
            cache: "no-store"
        });

        if (!response.ok) {
            throw new Error("Hindi makuha ang queue list.");
        }

        const entries = await response.json();
        queueList.replaceChildren();

        entries.forEach((entry) => {
            const row = document.createElement("tr");

            [
                entry.queueNumber,
                entry.studentName,
                entry.service,
                entry.status || "Waiting"
            ].forEach((value) => {
                const cell = document.createElement("td");
                cell.textContent = value;
                row.appendChild(cell);
            });

            queueList.appendChild(row);
        });

        const current = entries.find(
            (entry) => entry.status === "Serving"
        );

        nowServing.textContent = current
            ? `${current.queueNumber} — ${current.studentName} — ${current.service}`
            : "Wala pang tinatawag.";

        queueMessage.textContent = entries.length === 0
            ? "Wala pang queue records."
            : `Kabuuang records: ${entries.length}`;
    } catch (error) {
        queueMessage.textContent = error.message;
        nowServing.textContent = "Hindi ma-update ang Now Serving.";
    } finally {
        refreshQueue.disabled = false;
    }
}

async function updateQueue(action) {
    callNext.disabled = true;
    completeCurrent.disabled = true;
    servingMessage.textContent = "Pinoproseso...";

    try {
        const response = await fetch(`/api/queue/${action}`, {
            method: "POST"
        });

        if (!response.ok) {
            let message = "Hindi ma-update ang queue.";

            if (response.status === 409) {
                message = "I-complete muna ang kasalukuyang Serving.";
            } else if (response.status === 404) {
                message = action === "next"
                    ? "Wala nang naghihintay sa queue."
                    : "Walang kasalukuyang Serving.";
            }

            throw new Error(message);
        }

        const entry = await response.json();

        servingMessage.textContent = action === "next"
            ? `Now Calling ${entry.queueNumber}.`
            : ` ${entry.queueNumber} has been completed.`;
    } catch (error) {
        servingMessage.textContent = error.message;
    } finally {
        await loadQueue();
        callNext.disabled = false;
        completeCurrent.disabled = false;
    }
}

callNext.addEventListener("click", () => updateQueue("next"));

completeCurrent.addEventListener(
    "click",
    () => updateQueue("complete")
);

refreshQueue.addEventListener("click", loadQueue);

loadQueue();
