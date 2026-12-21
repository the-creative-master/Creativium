/* Set ?api=https://your-backend.example to point at a separately hosted backend. */
const configuredAPI = new URLSearchParams(location.search).get("api")
    || window.CREATIVIUM_PROXY_API
    || location.origin;
const API = String(configuredAPI).replace(/\/+$/, "");

const address = document.getElementById("address");
const viewer = document.getElementById("viewer");
const status = document.getElementById("status");
const current = document.getElementById("current");
const connection = document.getElementById("connection");

let history = [];
let historyIndex = -1;
let currentURL = "";
let requestId = 0;

async function checkServer() {
    try {
        const response = await fetch(API + "/api/health", {
            headers: { "Accept": "application/json" },
            cache: "no-store"
        });
        if (!response.ok) throw new Error("Health check failed"); // Throw Error 

        const data = await response.json();
        connection.textContent = "● " + data.status.toUpperCase()
            + " · " + (data.outbound_protocol || "HTTP/2");
        connection.title = "Backend: " + API;
    } catch {
        connection.textContent = "● SERVER OFFLINE";
        connection.title = "Could not reach " + API
            + ". Configure the backend URL with ?api=https://your-backend.example";
    }
}

function normalizeURL(value) {
    let url = value.trim();

    if (!url) throw new Error("Enter a website.");

    if (!/^https?:\/\//i.test(url)) {
        url = "https://" + url;
    }

    const parsed = new URL(url);

    if (parsed.protocol !== "https:") {
        throw new Error("HTTPS required.");
    }
    if (parsed.username || parsed.password) {
        throw new Error("URLs containing credentials are not allowed.");
    }
    if (parsed.port && parsed.port !== "443") {
        throw new Error("Only the standard HTTPS port is supported.");
    }

    return parsed.href;
}

async function navigate(addHistory = true) {
    let url;

    try {
        url = normalizeURL(address.value);
    } catch (error) {
        showError(error.message);
        return;
    }

    if (addHistory) {
        history = history.slice(0, historyIndex + 1);
        history.push(url);
        historyIndex++;
    }

    currentURL = url;
    updateButtons();

    await fetchWebsite(url);
}

async function fetchWebsite(url) {
    const id = ++requestId;
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 25000);

    status.textContent = "CONNECTING · HTTP/2";
    current.textContent = url;

    viewer.replaceChildren();

    const loading = document.createElement("h2");
    loading.textContent = "Loading over HTTP/2...";
    viewer.appendChild(loading);

    try {
        const response = await fetch(API + "/api/fetch", {
            method: "POST",
            headers: {
                "Content-Type": "application/json",
                "Accept": "application/json"
            },
            body: JSON.stringify({url}),
            signal: controller.signal
        });

        let data;
        try {
            data = await response.json();
        } catch {
            throw new Error("The proxy returned an invalid response.");
        }

        if (id !== requestId) return;

        if (!response.ok) {
            const protocol = data.negotiated_protocol
                ? " (negotiated " + data.negotiated_protocol + ")"
                : "";
            throw new Error((data.error || "Request failed.") + protocol);
        }

        status.textContent = data.http_version + " · HTTP " + data.status;

        const result = document.createElement("section");
        result.className = "result";

        const title = document.createElement("h2");
        title.textContent = "Website Response";

        const details = document.createElement("p");
        details.textContent =
            data.content_type + " · " +
            data.size.toLocaleString() + " bytes · " +
            data.http_version;

        const output = document.createElement("pre");
        output.textContent = data.content;

        result.append(title, details, output);
        viewer.replaceChildren(result);

        address.value = data.url;
        current.textContent = data.url;

    } catch (error) {
        if (id !== requestId) return;
        showError(error.name === "AbortError"
            ? "The request timed out."
            : error.message);
    } finally {
        clearTimeout(timeout);
    }
}

function showError(message) {
    status.textContent = "ERROR";

    const error = document.createElement("div");
    error.className = "error";
    error.textContent = message;

    viewer.replaceChildren(error);
}

function updateButtons() {
    document.getElementById("back").disabled =
        historyIndex <= 0;

    document.getElementById("forward").disabled =
        historyIndex >= history.length - 1;
}

function navigateHistory(direction) {
    const next = historyIndex + direction;

    if (next < 0 || next >= history.length) return;

    historyIndex = next;

    const url = history[historyIndex];
    address.value = url;
    currentURL = url;

    updateButtons();
    fetchWebsite(url);
}

function reloadPage() {
    if (currentURL) fetchWebsite(currentURL);
}

function goHome() {
    requestId++;
    currentURL = "";
    address.value = "";

    status.textContent = "READY";
    current.textContent = "Creativium HTTP/2 Proxy Home";

    const welcome = document.createElement("section");
    welcome.className = "welcome";

    const title = document.createElement("h1");
    title.textContent = "Welcome to Creativium Proxy.";

    const description = document.createElement("p");
    description.textContent = "Secure server-side website fetcher using required upstream HTTP/2.";

    welcome.append(title, description);
    viewer.replaceChildren(welcome);
}

document.getElementById("go").addEventListener("click", () => navigate());

document.getElementById("back").addEventListener("click", () => {
    navigateHistory(-1);
});

document.getElementById("forward").addEventListener("click", () => {
    navigateHistory(1);
});

document.getElementById("reload").addEventListener("click", reloadPage);
document.getElementById("home").addEventListener("click", goHome);

address.addEventListener("keydown", event => {
    if (event.key === "Enter") navigate();
});

checkServer();
updateButtons();
