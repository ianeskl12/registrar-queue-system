const button = document.querySelector("#get-number");
const result = document.querySelector("#result");
const studentName = document.querySelector("#student-name");
const service = document.querySelector("#service");
const nowServing = document.querySelector("#now-serving");

button.addEventListener("click", async () => {
    studentName.value = studentName.value.trim();

    if (!studentName.reportValidity()) return;
    if (!service.reportValidity()) return;

    const name = studentName.value;
    const selectedService = service.value;

    button.disabled = true;
    result.textContent = "Generating your queue number...";

    try {
        const tokenResponse = await fetch("/api/csrf", {
            cache: "no-store"
        });

        if (!tokenResponse.ok) {
            throw new Error(
                "Unable to prepare your request. Please refresh the page."
            );
        }

        const csrf = await tokenResponse.json();

        const response = await fetch("/api/queue", {
            method: "POST",
            headers: {
                "Content-Type": "application/json",
                [csrf.headerName]: csrf.token
            },
            body: JSON.stringify({
                studentName: name,
                service: selectedService
            })
        });

        if (!response.ok) {
            throw new Error(
                "Unable to generate a queue number. Please try again."
            );
        }

        const number = await response.text();

        result.textContent =
            `${name}, your queue number is ${number}. ` +
            `Service: ${selectedService}`;

        await loadNowServing();
    } catch (error) {
        result.textContent = error.message;
    } finally {
        button.disabled = false;
    }
});

async function loadNowServing() {
    try {
        const response = await fetch("/api/queue/now-serving", {
            cache: "no-store"
        });

        if (!response.ok) {
            throw new Error("Unable to load the current queue number.");
        }

        const current = await response.json();

        nowServing.textContent = current.queueNumber
            ? current.queueNumber
            : "No student is currently being served.";
    } catch (error) {
        nowServing.textContent = error.message;
    }
}

async function refreshNowServing() {
    await loadNowServing();
    setTimeout(refreshNowServing, 5000);
}

refreshNowServing();