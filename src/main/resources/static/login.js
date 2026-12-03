const form = document.querySelector("#login-form");
const password = document.querySelector("#password");
const toggle = document.querySelector("#toggle-password");
const message = document.querySelector("#login-message");
const signIn = document.querySelector("#sign-in");

if (new URLSearchParams(window.location.search).has("error")) {
    message.textContent = "Incorrect username or password. Try again.";
}

toggle.addEventListener("click", () => {
    const show = password.type === "password";

    password.type = show ? "text" : "password";
    toggle.textContent = show ? "Hide" : "Show";
    toggle.setAttribute("aria-pressed", String(show));
});

async function prepareLogin() {
    try {
        const response = await fetch("/api/csrf", {
            cache: "no-store"
        });

        if (!response.ok) {
            throw new Error("Unable to prepare login. Refresh the page.");
        }

        const csrf = await response.json();
        const input = document.querySelector("#csrf-token");

        input.name = csrf.parameterName;
        input.value = csrf.token;

        signIn.disabled = false;
    } catch (error) {
        message.textContent = error.message;
    }
}

form.addEventListener("submit", () => {
    signIn.disabled = true;
    signIn.textContent = "Signing in...";
});

prepareLogin();