"use strict";

const $ = id => document.getElementById(id);

const BROWSER_VERSION = "158.4.1722.9423";
const BROWSER_NAME = "Creativium " + BROWSER_VERSION;

const GOOGLE_HOME = "https://www.google.com/?igu=1";

const GITHUB_ICON =
"https://cdn-icons-png.flaticon.com/512/2111/2111432.png";

const EXTENSION_ICON =
"https://images.icon-icons.com/1863/PNG/512/extension_119166.png";

const ENGINES = {
    Google: "https://www.google.com/search?q=",
    Bing: "https://www.bing.com/search?q=",
    DuckDuckGo: "https://duckduckgo.com/?q="
};

const DEFAULT_SITES = [
    ["Google", GOOGLE_HOME],
    ["YouTube", "https://www.youtube.com"],
    ["GitHub", "https://github.com"],
    ["Wikipedia", "https://www.wikipedia.org"],
    ["Scratch", "https://scratch.mit.edu"]
];

const GLOBE =
"data:image/svg+xml," + encodeURIComponent(
    '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24"><circle cx="12" cy="12" r="10" fill="#7199bb"/><path d="M2 12h20M12 2a15 15 0 0 1 0 20M12 2a15 15 0 0 0 0 20" stroke="white" fill="none"/></svg>'
);

let tabs = [];
let activeId = null;
let nextId = 1;

let historyData = load("creativium_history", []);
let bookmarks = load("creativium_bookmarks", []);
let downloads = load("creativium_downloads", []);

let settings = {
    engine: "Google",
    homepage: GOOGLE_HOME,
    autoVPN: false,
    ...load("creativium_settings", {})
};

const iconCache = new Map();

/* STORAGE */

function load(key, fallback) {
    try {
        const value = localStorage.getItem(key);
        return value === null ? fallback : JSON.parse(value);
    } catch {
        return fallback;
    }
}

function save(key, value) {
    try {
        localStorage.setItem(key, JSON.stringify(value));
        return true;
    } catch {
        setStatus("Storage unavailable or full.");
        return false;
    }
}

function esc(value) {
    return String(value ?? "").replace(/[&<>"']/g, c => ({
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#39;"
    })[c]);
}

function setStatus(message) {
    $("status-left").textContent = message;
}

function updateTabCount() {
    $("status-tabs").textContent =
        tabs.length + (tabs.length === 1 ? " tab" : " tabs");
}

function activeTab() {
    return tabs.find(tab => tab.id === activeId);
}

function validWebURL(value) {
    try {
        const url = new URL(value);
        return ["http:", "https:"].includes(url.protocol)
            ? url.href : null;
    } catch {
        return null;
    }
}

/* BOOKMARK DEDUPLICATION */

function bookmarkKey(value) {
    try {
        const url = new URL(value);

        const hostname = url.hostname
            .toLowerCase()
            .replace(/^www\./, "");

        const pathname = url.pathname.replace(/\/+$/, "") || "/";

        return (
            url.protocol.toLowerCase() +
            "//" +
            hostname +
            pathname +
            url.search +
            url.hash
        );
    } catch {
        return String(value || "");
    }
}

function dedupeBookmarks(items) {
    if (!Array.isArray(items)) return [];

    const seen = new Set();
    const result = [];

    items.forEach(item => {
        if (!item || typeof item !== "object") return;

        const url = validWebURL(item.url);

        if (!url) return;

        const key = bookmarkKey(url);

        if (seen.has(key)) return;

        seen.add(key);

        result.push({
            ...item,
            title: String(item.title || fallbackTitle(url)),
            url
        });
    });

    return result;
}

bookmarks = dedupeBookmarks(bookmarks);
save("creativium_bookmarks", bookmarks);

/* FAVICON DETECTOR */

function isGitHub(url) {
    try {
        const host = new URL(url).hostname.toLowerCase();

        return host === "github.com" ||
            host.endsWith(".github.com");
    } catch {
        return false;
    }
}

function fallbackFavicon(url) {
    try {
        return "https://www.google.com/s2/favicons?domain_url="
            + encodeURIComponent(new URL(url).origin)
            + "&sz=64";
    } catch {
        return GLOBE;
    }
}

function iconForURL(url) {
    if (isGitHub(url)) return GITHUB_ICON;

    try {
        const origin = new URL(url).origin;
        const cached = iconCache.get(origin);

        return cached?.url || fallbackFavicon(url);
    } catch {
        return GLOBE;
    }
}

function probeImage(url, timeout = 2200) {
    return new Promise(resolve => {
        const img = new Image();

        let finished = false;

        const timer = setTimeout(() => finish(null), timeout);

        function finish(value) {
            if (finished) return;

            finished = true;
            clearTimeout(timer);
            resolve(value);
        }

        img.onload = () => finish(
            img.naturalWidth > 0 ? url : null
        );

        img.onerror = () => finish(null);

        img.src = url;
    });
}

function updateAddressIcon(tab) {
    if (activeId !== tab.id) return;

    $("site-icon").src = tab.favicon || GLOBE;
    $("site-icon").title = tab.iconStatus || "Site icon detector";
}

function updateTabIcon(tab) {
    const image = document.querySelector(
        `[data-tab-id="${tab.id}"] .tab-icon`
    );

    if (image) image.src = tab.favicon || GLOBE;
}

async function detectSiteIcon(tab, url) {
    const token = ++tab.iconToken;

    if (isGitHub(url)) {
        tab.favicon = GITHUB_ICON;
        tab.iconStatus = "Custom GitHub ICO";
        updateAddressIcon(tab);
        updateTabIcon(tab);
        return;
    }

    let origin;

    try {
        origin = new URL(url).origin;
    } catch {
        return;
    }

    if (iconCache.has(origin)) {
        const cached = iconCache.get(origin);

        tab.favicon = cached.url || GLOBE;
        tab.iconStatus = cached.status;

        updateAddressIcon(tab);
        updateTabIcon(tab);
        return;
    }

    tab.favicon = GLOBE;
    tab.iconStatus = "Detecting website ICO...";

    updateAddressIcon(tab);
    updateTabIcon(tab);

    const candidates = [
        origin + "/favicon.ico",
        origin + "/favicon.png",
        origin + "/favicon.svg",
        origin + "/apple-touch-icon.png"
    ];

    const results = await Promise.all(
        candidates.map(url => probeImage(url))
    );

    if (tab.iconToken !== token) return;

    const found = results.find(Boolean);

    if (found) {
        tab.favicon = found;
        tab.iconStatus = "Site icon detected";

        iconCache.set(origin, {
            url: found,
            status: "Site icon detected"
        });
    } else {
        const service = await probeImage(fallbackFavicon(url));

        if (tab.iconToken !== token) return;

        tab.favicon = service || GLOBE;

        tab.iconStatus = service
            ? "Favicon service fallback"
            : "No site icon found";

        iconCache.set(origin, {
            url: service,
            status: tab.iconStatus
        });
    }

    updateAddressIcon(tab);
    updateTabIcon(tab);
}

/* INCOGNITO MODE */

function isIncognitoTab(tab = activeTab()) {
    return Boolean(tab && tab.isIncognito);
}

function updateIncognitoUI() {
    const tab = activeTab();
    const privateMode = isIncognitoTab(tab);

    $("incognito-indicator").hidden = !privateMode;

    $("incognito-button").classList.toggle(
        "active",
        privateMode
    );

    $("incognito-button").title = privateMode
        ? "Open another Incognito tab"
        : "Open a new Incognito tab";

    $("private-indicator-text").textContent =
        "Incognito mode is active. Creativium will not save this tab's visits to its local browsing history. Websites and your network may still observe your activity.";
}

function createIncognitoTab() {
    closePanel();

    createTab(
        settings.homepage || GOOGLE_HOME,
        {incognito: true}
    );

    updateIncognitoUI();

    setStatus("Incognito tab opened. Local history recording is disabled.");
}

$("incognito-button").onclick = createIncognitoTab;

function clearIncognitoTabs() {
    const privateTabs = tabs.filter(tab => tab.isIncognito);

    privateTabs.forEach(tab => {
        tab.iconToken++;

        if (tab.article) {
            tab.article.remove();
        }
    });

    tabs = tabs.filter(tab => !tab.isIncognito);

    if (!tabs.some(tab => tab.id === activeId)) {
        activeId = tabs[0]?.id ?? null;
    }

    renderTabs();

    if (activeTab()) {
        activateTab();
    } else {
        updateTabCount();
        $("incognito-indicator").hidden = true;
        $("incognito-button").classList.remove("active");
    }
}

/* BOOKMARK STAR */

function currentIsBookmarked() {
    const tab = activeTab();

    if (!tab?.url) return false;

    const key = bookmarkKey(tab.url);

    return bookmarks.some(item =>
        bookmarkKey(item.url) === key
    );
}

function refreshBookmarkStar() {
    const star = $("bookmark-star");
    const saved = currentIsBookmarked();

    star.classList.toggle("is-bookmarked", saved);

    star.title = saved
        ? "Remove bookmark"
        : "Add bookmark";

    star.setAttribute("aria-pressed", String(saved));

    star.setAttribute(
        "aria-label",
        saved ? "Remove current bookmark" : "Bookmark current page"
    );
}

function toggleBookmark() {
    const tab = activeTab();

    if (!tab?.url) {
        setStatus("Open a website before bookmarking.");
        return;
    }

    const key = bookmarkKey(tab.url);

    const existing = bookmarks.findIndex(
        item => bookmarkKey(item.url) === key
    );

    if (existing !== -1) {
        bookmarks.splice(existing, 1);

        save("creativium_bookmarks", bookmarks);
        renderBookmarks();
        refreshBookmarkStar();

        setStatus("Bookmark removed.");
        return;
    }

    bookmarks.unshift({
        title: tab.title,
        url: tab.url
    });

    bookmarks = dedupeBookmarks(bookmarks);

    save("creativium_bookmarks", bookmarks);
    renderBookmarks();
    refreshBookmarkStar();

    setStatus("Bookmark added.");
}

$("bookmark-star").onclick = toggleBookmark;
$("bookmark-list-button").onclick = showBookmarksPanel;

/* URL RESOLUTION */

function resolveURL(input) {
    const value = input.trim();

    if (!value) return null;

    if (/^https?:\/\//i.test(value)) {
        return validWebURL(value);
    }

    if (
        !value.includes(" ") &&
        /^(localhost|[\w-]+(?:\.[\w-]+)+)(:\d+)?(?:\/.*)?$/i.test(value)
    ) {
        return "https://" + value;
    }

    return (ENGINES[settings.engine] || ENGINES.Google)
        + encodeURIComponent(value);
}

/* PAGE TITLE */

function fallbackTitle(url) {
    try {
        const host = new URL(url).hostname.toLowerCase();

        const names = {
            "google.com": "Google",
            "www.google.com": "Google",
            "youtube.com": "YouTube",
            "www.youtube.com": "YouTube",
            "github.com": "GitHub",
            "www.github.com": "GitHub",
            "wikipedia.org": "Wikipedia",
            "www.wikipedia.org": "Wikipedia",
            "scratch.mit.edu": "Scratch"
        };

        return names[host] || host.replace(/^www\./, "");
    } catch {
        return "New Tab";
    }
}

function updatePageTitle(tab) {
    let title = "";

    try {
        title = tab.frame.contentDocument.title.trim();
    } catch {
        // Cross-origin iframe security prevents reading the full title.
    }

    tab.title = title || fallbackTitle(tab.url);

    renderTabs();

    if (activeId === tab.id) {
        setStatus(
            (tab.isIncognito ? "Incognito: " : "Loaded: ") + tab.title
        );

        refreshBookmarkStar();
        updateIncognitoUI();
    }
}

/* FRAME CREATION */

function createFrame(tab) {
    const article = document.createElement("article");

    article.className = "page";
    article.id = "page-" + tab.id;
    article.setAttribute("role", "tabpanel");
    article.hidden = true;

    const frame = document.createElement("iframe");

    frame.className = "webpage";
    frame.title = tab.isIncognito
        ? "Creativium Incognito webpage"
        : "Creativium webpage";

    frame.referrerPolicy = "strict-origin-when-cross-origin";

    frame.setAttribute(
        "sandbox",
        "allow-scripts allow-forms allow-popups allow-popups-to-escape-sandbox allow-downloads"
    );

    frame.addEventListener("load", () => {
        if (tab.url) updatePageTitle(tab);
    });

    tab.frame = frame;
    tab.article = article;

    article.appendChild(frame);
    $("pages").appendChild(article);
}

/* TAB MANAGEMENT */

function createTab(
    url = settings.homepage || GOOGLE_HOME,
    options = {}
) {
    const tab = {
        id: nextId++,
        url: "",
        title: options.incognito ? "New Incognito Tab" : "New Tab",
        isIncognito: options.incognito === true,
        navigation: [],
        index: -1,
        favicon: GLOBE,
        iconStatus: "No site loaded",
        iconToken: 0,
        frame: null,
        article: null
    };

    tabs.push(tab);
    createFrame(tab);

    activeId = tab.id;

    navigate(url, true, tab);

    renderTabs();
    activateTab();

    updateTabCount();

    return tab;
}

function renderTabs() {
    const menu = $("tab-menu");

    menu.innerHTML = "";

    tabs.forEach(tab => {
        const button = document.createElement("button");

        button.type = "button";
        button.setAttribute("role", "tab");
        button.setAttribute("aria-controls", "page-" + tab.id);
        button.setAttribute(
            "aria-selected",
            String(tab.id === activeId)
        );

        button.dataset.tabId = tab.id;

        if (tab.id === activeId) button.classList.add("active");
        if (tab.isIncognito) button.classList.add("private-tab");

        const icon = document.createElement("img");

        icon.className = "tab-icon";
        icon.src = tab.favicon || GLOBE;
        icon.alt = "";

        const title = document.createElement("span");

        title.className = "tab-title";
        title.textContent = tab.title;

        if (tab.isIncognito) {
            const badge = document.createElement("span");

            badge.className = "tab-private-badge";
            badge.textContent = "◉";
            badge.title = "Incognito tab";

            button.append(icon, badge, title);
        } else {
            button.append(icon, title);
        }

        const close = document.createElement("span");

        close.className = "tab-x";
        close.textContent = "×";
        close.title = "Close tab";

        close.onclick = event => {
            event.stopPropagation();
            closeTab(tab.id);
        };

        button.appendChild(close);

        button.onclick = () => {
            activeId = tab.id;
            renderTabs();
            activateTab();
        };

        menu.appendChild(button);
    });

    const add = document.createElement("button");

    add.id = "new-tab";
    add.type = "button";
    add.textContent = "+";
    add.title = "New tab";
    add.onclick = () => createTab();

    menu.appendChild(add);
}

function activateTab() {
    const tab = activeTab();

    if (!tab) return;

    tabs.forEach(item => {
        item.article.hidden = item.id !== activeId;
    });

    $("address").value = tab.url;

    updateAddressIcon(tab);
    refreshBookmarkStar();
    updateIncognitoUI();

    setStatus(
        (tab.isIncognito ? "Incognito: " : "Ready: ") + tab.title
    );

    updateTabCount();
}

function closeTab(id) {
    const index = tabs.findIndex(tab => tab.id === id);

    if (index === -1) return;

    const wasActive = activeId === id;

    tabs[index].iconToken++;
    tabs[index].article.remove();

    tabs.splice(index, 1);

    if (!tabs.length) {
        activeId = null;
        createTab(settings.homepage || GOOGLE_HOME);
        return;
    }

    if (wasActive) {
        const normalTab = tabs.find(tab => !tab.isIncognito);

        activeId = normalTab
            ? normalTab.id
            : tabs[Math.min(index, tabs.length - 1)].id;
    }

    renderTabs();
    activateTab();
}

/* NAVIGATION */

function navigate(input, replace = false, selectedTab = null) {
    const tab = selectedTab || activeTab();

    if (!tab) return;

    const url = resolveURL(input);

    if (!url) {
        setStatus("Invalid URL or search.");
        return;
    }

    if (!replace) {
        tab.navigation = tab.navigation.slice(0, tab.index + 1);
        tab.navigation.push(url);
        tab.index++;
    } else if (tab.index === -1) {
        tab.navigation.push(url);
        tab.index = 0;
    } else {
        tab.navigation[tab.index] = url;
    }

    tab.url = url;
    tab.title = fallbackTitle(url);
    tab.favicon = GLOBE;
    tab.iconStatus = "Detecting site icon...";

    tab.frame.src = url;

    if (activeId === tab.id) {
        $("address").value = url;
        updateAddressIcon(tab);
        refreshBookmarkStar();
        updateIncognitoUI();

        setStatus(
            (tab.isIncognito ? "Incognito loading: " : "Loading: ")
            + tab.title
        );
    }

    renderTabs();

    detectSiteIcon(tab, url);

    if (!replace && !tab.isIncognito) {
        historyData.unshift({
            title: tab.title,
            url,
            date: new Date().toLocaleString()
        });

        historyData = historyData.slice(0, 1000);

        save("creativium_history", historyData);
    }
}

function moveHistory(direction) {
    const tab = activeTab();

    if (!tab) return;

    const index = tab.index + direction;

    if (index < 0 || index >= tab.navigation.length) return;

    tab.index = index;

    navigate(tab.navigation[index], true, tab);
}

function goHome() {
    navigate(settings.homepage || GOOGLE_HOME);
}

function reloadPage() {
    const tab = activeTab();

    if (!tab) return;

    tab.frame.src = tab.url;

    setStatus(
        (tab.isIncognito ? "Incognito reloading: " : "Reloading: ")
        + tab.title
    );
}

/* TOOLBAR */

$("back").onclick = () => moveHistory(-1);
$("forward").onclick = () => moveHistory(1);
$("reload").onclick = reloadPage;
$("home").onclick = goHome;

$("address-form").addEventListener("submit", event => {
    event.preventDefault();

    navigate($("address").value);
    $("address").blur();
});

/* BOOKMARK BAR: DEFAULT SHORTCUTS ONLY */

function renderBookmarks() {
    const bar = $("bookmark-bar");

    bar.innerHTML = "";

    const seen = new Set();

    const sites = DEFAULT_SITES
        .map(([title, url]) => ({title, url}))
        .filter(item => {
            const key = bookmarkKey(item.url);

            if (seen.has(key)) return false;

            seen.add(key);
            return true;
        });

    sites.forEach(item => {
        const button = document.createElement("button");

        button.className = "site-button";

        const image = document.createElement("img");

        image.src = iconForURL(item.url);
        image.alt = "";

        image.onerror = () => {
            image.onerror = null;
            image.src = GLOBE;
        };

        const label = document.createElement("span");

        label.textContent = item.title;

        button.append(image, label);
        button.title = item.url;
        button.onclick = () => navigate(item.url);

        bar.appendChild(button);
    });

    refreshBookmarkStar();
}

function addBookmark(url, title, folder = "") {
    url = validWebURL(url);

    if (!url) return false;

    const key = bookmarkKey(url);

    if (bookmarks.some(item => bookmarkKey(item.url) === key)) {
        return false;
    }

    bookmarks.unshift({
        title: title || fallbackTitle(url),
        url,
        folder
    });

    bookmarks = dedupeBookmarks(bookmarks);

    save("creativium_bookmarks", bookmarks);

    renderBookmarks();
    refreshBookmarkStar();

    return true;
}

function removeBookmark(url) {
    const key = bookmarkKey(url);

    bookmarks = bookmarks.filter(
        item => bookmarkKey(item.url) !== key
    );

    save("creativium_bookmarks", bookmarks);

    renderBookmarks();
    refreshBookmarkStar();
}

/* PANEL SYSTEM */

function openPanel(title, html) {
    $("panel-title").textContent = title;
    $("panel-body").innerHTML = html;
    $("overlay").hidden = false;
}

function closePanel() {
    $("overlay").hidden = true;
}

$("panel-close").onclick = closePanel;

$("overlay").onclick = event => {
    if (event.target === $("overlay")) closePanel();
};

function panelItem(item, actions) {
    return `
        <div class="panel-item">
            <img src="${esc(iconForURL(item.url))}" alt="">

            <div class="panel-info">
                <strong>${esc(item.title || fallbackTitle(item.url))}</strong>
                <small>${esc(item.url)}</small>
                ${item.date ? `<small>${esc(item.date)}</small>` : ""}
                ${item.folder ? `<small>Folder: ${esc(item.folder)}</small>` : ""}
            </div>

            ${actions}
        </div>
    `;
}

/* BOOKMARK IMPORT */

function collectBookmarks(data) {
    const results = [];

    function visit(node, folder = "") {
        if (!node || typeof node !== "object") return;

        if (Array.isArray(node)) {
            node.forEach(item => visit(item, folder));
            return;
        }

        const name = String(node.title || node.name || "");

        if (typeof node.url === "string") {
            const url = validWebURL(node.url);

            if (url) {
                results.push({
                    title: name || fallbackTitle(url),
                    url,
                    folder
                });
            }
        }

        const nextFolder =
            node.type === "folder" && name
                ? (folder ? folder + " / " + name : name)
                : folder;

        if (Array.isArray(node.children)) {
            node.children.forEach(child => visit(child, nextFolder));
        }

        if (node.roots) visit(node.roots, folder);
        if (node.bookmarks) visit(node.bookmarks, folder);
    }

    visit(data);

    return dedupeBookmarks(results);
}

function parseBookmarkHTML(text) {
    const documentHTML = new DOMParser()
        .parseFromString(text, "text/html");

    return dedupeBookmarks(
        Array.from(documentHTML.querySelectorAll("a[href]"))
            .map(anchor => {
                const url = validWebURL(anchor.getAttribute("href"));

                if (!url) return null;

                return {
                    title: anchor.textContent.trim() || fallbackTitle(url),
                    url,
                    folder: ""
                };
            })
            .filter(Boolean)
    );
}

async function importBookmarksFile(file) {
    const text = await file.text();

    let imported;

    if (
        /\.(html?|htm)$/i.test(file.name) ||
        /<html|<!doctype|<a\s+href/i.test(text)
    ) {
        imported = parseBookmarkHTML(text);
    } else {
        imported = collectBookmarks(JSON.parse(text));
    }

    const existing = new Set(
        bookmarks.map(item => bookmarkKey(item.url))
    );

    const fresh = imported.filter(
        item => !existing.has(bookmarkKey(item.url))
    );

    bookmarks = dedupeBookmarks([...fresh, ...bookmarks]);

    save("creativium_bookmarks", bookmarks);

    renderBookmarks();
    refreshBookmarkStar();

    return fresh.length;
}

/* HISTORY IMPORT */

function convertImportedDate(item) {
    const value = item.date ?? item.time ?? item.lastVisitTime;

    if (value == null) return new Date().toLocaleString();

    let date;

    if (typeof value === "number" || /^\d+$/.test(String(value))) {
        let number = Number(value);

        if (number > 10000000000000000) {
            number = number / 1000 - 11644473600000;
        } else if (number > 1000000000000) {
            // Unix milliseconds.
        } else {
            number *= 1000;
        }

        date = new Date(number);
    } else {
        date = new Date(value);
    }

    return Number.isNaN(date.getTime())
        ? new Date().toLocaleString()
        : date.toLocaleString();
}

function collectHistory(data) {
    const results = [];

    function visit(node) {
        if (!node || typeof node !== "object") return;

        if (Array.isArray(node)) {
            node.forEach(visit);
            return;
        }

        if (typeof node.url === "string") {
            const url = validWebURL(node.url);

            if (url) {
                results.push({
                    title: String(node.title || fallbackTitle(url)),
                    url,
                    date: convertImportedDate(node)
                });
            }
        }

        if (Array.isArray(node.history)) visit(node.history);
        if (Array.isArray(node.entries)) visit(node.entries);
    }

    visit(data);

    const unique = new Map();

    results.forEach(item => {
        unique.set(item.url + "|" + item.date, item);
    });

    return [...unique.values()];
}

/* FILE IMPORT */

$("bookmark-file").addEventListener("change", async event => {
    const file = event.target.files?.[0];

    if (!file) return;

    try {
        const count = await importBookmarksFile(file);

        setStatus("Imported " + count + " bookmarks.");

        showBookmarksPanel();
    } catch (error) {
        showModal(
            "Bookmark Import Failed",
            `<h3>Unable to import bookmarks.</h3>
             <p>Select a valid JSON or browser bookmark HTML file.</p>
             <p>${esc(error.message)}</p>`
        );
    }

    event.target.value = "";
});

$("history-file").addEventListener("change", async event => {
    const file = event.target.files?.[0];

    if (!file) return;

    try {
        const data = JSON.parse(await file.text());
        const imported = collectHistory(data);

        historyData = [...imported, ...historyData].slice(0, 1000);

        save("creativium_history", historyData);

        setStatus("Imported " + imported.length + " history entries.");

        showHistoryPanel();
    } catch (error) {
        showModal(
            "History Import Failed",
            `<h3>Unable to import history.</h3>
             <p>Choose a valid JSON history file.</p>
             <p>${esc(error.message)}</p>`
        );
    }

    event.target.value = "";
});

/* EXPORT */

function downloadFile(filename, contents, type) {
    const blob = new Blob([contents], {type});
    const url = URL.createObjectURL(blob);

    const anchor = document.createElement("a");

    anchor.href = url;
    anchor.download = filename;

    document.body.appendChild(anchor);
    anchor.click();
    anchor.remove();

    setTimeout(() => URL.revokeObjectURL(url), 1500);

    if (!isIncognitoTab()) {
        downloads.unshift({
            name: filename,
            date: new Date().toLocaleString()
        });

        downloads = downloads.slice(0, 100);

        save("creativium_downloads", downloads);
    }

    setStatus("Exported: " + filename);
}

function exportJSON(filename, data) {
    downloadFile(
        filename,
        JSON.stringify(data, null, 2),
        "application/json"
    );
}

function exportBookmarksHTML() {
    const links = bookmarks.map(item =>
        `<DT><A HREF="${esc(item.url)}">${esc(item.title)}</A>`
    ).join("\n");

    const html = `<!DOCTYPE NETSCAPE-Bookmark-file-1>
<META HTTP-EQUIV="Content-Type" CONTENT="text/html; charset=UTF-8">
<TITLE>Creativium Bookmarks</TITLE>
<H1>Creativium Bookmarks</H1>
<DL><p>
${links}
</DL><p>`;

    downloadFile(
        "creativium-bookmarks.html",
        html,
        "text/html;charset=utf-8"
    );
}

/* BOOKMARKS MANAGER */

function showBookmarksPanel() {
    const rows = bookmarks.map((item,index) =>
        panelItem(
            item,
            `<button data-open-bookmark="${index}">Open</button>
             <button class="round-x"
                     data-remove-bookmark="${index}"
                     title="Remove bookmark"
                     aria-label="Remove bookmark">×</button>`
        )
    ).join("");

    openPanel(
        "Creativium - Bookmarks",
        `<h3 class="panel-heading">Bookmarks</h3>

         <p class="panel-description">
            Your saved websites. Use the star in the address bar
            to add or remove the current page.
         </p>

         <input class="panel-search"
                id="bookmark-search"
                type="search"
                placeholder="Search bookmarks...">

         <div class="panel-actions">
            <button id="import-bookmarks">Import</button>
            <button id="export-bookmarks">Export JSON</button>
            <button id="export-bookmarks-html">Export HTML</button>
         </div>

         <div id="bookmark-list">
            ${rows || "<p>No bookmarks saved yet.</p>"}
         </div>`
    );

    $("import-bookmarks").onclick =
        () => $("bookmark-file").click();

    $("export-bookmarks").onclick =
        () => exportJSON("creativium-bookmarks.json", bookmarks);

    $("export-bookmarks-html").onclick =
        exportBookmarksHTML;

    $("bookmark-search").oninput = event => {
        const query = event.target.value.toLowerCase();

        document.querySelectorAll("#bookmark-list .panel-item")
            .forEach((row, index) => {
                const item = bookmarks[index];

                if (!item) return;

                row.hidden = !(
                    item.title.toLowerCase().includes(query) ||
                    item.url.toLowerCase().includes(query) ||
                    String(item.folder || "").toLowerCase().includes(query)
                );
            });
    };

    document.querySelectorAll("[data-open-bookmark]").forEach(button => {
        button.onclick = () => {
            const item = bookmarks[Number(button.dataset.openBookmark)];

            if (item) navigate(item.url);

            closePanel();
        };
    });

    document.querySelectorAll("[data-remove-bookmark]").forEach(button => {
        button.onclick = () => {
            const item = bookmarks[Number(button.dataset.removeBookmark)];

            if (item) removeBookmark(item.url);

            showBookmarksPanel();
        };
    });
}

/* HISTORY MANAGER */

function showHistoryPanel() {
    const rows = historyData.map((item,index) =>
        panelItem(
            item,
            `<button data-open-history="${index}">Open</button>
             <button class="round-x"
                     data-remove-history="${index}"
                     title="Remove history entry"
                     aria-label="Remove history entry">×</button>`
        )
    ).join("");

    openPanel(
        "Creativium - History",
        `<h3 class="panel-heading">Browsing History</h3>

         <p class="panel-description">
            Review and manage your browsing activity.
            Incognito tabs are not recorded here.
         </p>

         <input class="panel-search"
                id="history-search"
                type="search"
                placeholder="Search history...">

         <div class="panel-actions">
            <button id="import-history">Import JSON</button>
            <button id="export-history">Export JSON</button>
            <button id="clear-history">Clear History</button>
         </div>

         <div id="history-list">
            ${rows || "<p>No browsing history yet.</p>"}
         </div>`
    );

    $("import-history").onclick =
        () => $("history-file").click();

    $("export-history").onclick =
        () => exportJSON("creativium-history.json", historyData);

    $("clear-history").onclick = () => {
        historyData = [];
        save("creativium_history", []);
        showHistoryPanel();
        setStatus("History cleared.");
    };

    $("history-search").oninput = event => {
        const query = event.target.value.toLowerCase();

        document.querySelectorAll("#history-list .panel-item")
            .forEach((row, index) => {
                const item = historyData[index];

                if (!item) return;

                row.hidden = !(
                    item.title.toLowerCase().includes(query) ||
                    item.url.toLowerCase().includes(query)
                );
            });
    };

    document.querySelectorAll("[data-open-history]").forEach(button => {
        button.onclick = () => {
            const item = historyData[Number(button.dataset.openHistory)];

            if (item) navigate(item.url);

            closePanel();
        };
    });

    document.querySelectorAll("[data-remove-history]").forEach(button => {
        button.onclick = () => {
            historyData.splice(Number(button.dataset.removeHistory), 1);

            save("creativium_history", historyData);

            showHistoryPanel();
        };
    });
}

$("history-button").onclick = showHistoryPanel;

/* DOWNLOADS MANAGER */

$("downloads-button").onclick = () => {
    const rows = downloads.map(item => `
        <div class="panel-item">
            <div class="panel-info">
                <strong>${esc(item.name)}</strong>
                <small>${esc(item.date)}</small>
            </div>
        </div>
    `).join("");

    openPanel(
        "Creativium - Downloads",
        `<h3 class="panel-heading">Downloads</h3>

         <p class="panel-description">
            Creativium exports and files created by its interface.
            Webpage downloads are handled by the host browser.
         </p>

         <div class="panel-actions">
            <button id="download-bookmarks">Export Bookmarks</button>
            <button id="download-history">Export History</button>
         </div>

         <div class="panel-section">
            <h4>Recent exports</h4>
            ${rows || "<p>No exports recorded.</p>"}
         </div>`
    );

    $("download-bookmarks").onclick =
        () => exportJSON("creativium-bookmarks.json", bookmarks);

    $("download-history").onclick =
        () => exportJSON("creativium-history.json", historyData);
};

/* EXTENSIONS */

function showExtensions() {
    openPanel(
        "Creativium Extensions",
        `<h3 class="panel-heading">Extensions</h3>

         <p class="panel-description">
            Manage your extension interface.
         </p>

         <div class="extension-card">

            <div class="extension-header">
                <img src="${EXTENSION_ICON}" alt="Extensions">

                <div>
                    <strong>AutoVPN</strong>
                    <small>Network privacy extension preview</small>
                </div>
            </div>

            <p>
                AutoVPN configuration interface.
                A real VPN requires native browser or operating
                system network integration.
            </p>

            <div class="extension-status" id="vpn-status">
                Preview status: ${settings.autoVPN ? "Enabled" : "Disabled"}
            </div>

            <div class="extension-toggle">
                <input type="checkbox"
                       id="vpn-toggle"
                       ${settings.autoVPN ? "checked" : ""}>

                <label for="vpn-toggle">
                    Enable AutoVPN preview
                </label>
            </div>

            <div class="panel-actions">
                <button id="vpn-details">Extension details</button>
            </div>
         </div>

         <div class="extension-card">
            <div class="extension-header">
                <img src="${EXTENSION_ICON}" alt="Extension">
                <div>
                    <strong>Extension Manager</strong>
                    <small>Creativium extension framework</small>
                </div>
            </div>

            <p>
                Native Chrome extensions are not supported
                by this standalone HTML browser shell.
            </p>
         </div>`
    );

    $("vpn-toggle").onchange = event => {
        settings.autoVPN = event.target.checked;

        save("creativium_settings", settings);

        $("vpn-status").textContent =
            "Preview status: " +
            (settings.autoVPN ? "Enabled" : "Disabled");

        setStatus(
            settings.autoVPN
                ? "AutoVPN preview enabled."
                : "AutoVPN preview disabled."
        );
    };

    $("vpn-details").onclick = () => {
        showModal(
            "AutoVPN Details",
            `<h3>AutoVPN</h3>
             <p>This is a simulated extension interface.</p>
             <p>The switch saves a preference only. It does not
             create a VPN tunnel, route web traffic or change your IP.</p>`
        );
    };
}

$("extensions-button").onclick = showExtensions;

/* SETTINGS */

function showSettings() {
    openPanel(
        "Creativium - Settings",
        `<h3 class="panel-heading">Settings</h3>

         <p class="panel-description">
            Configure your Creativium browser.
         </p>

         <section class="settings-section">
            <h4>Search</h4>

            <label for="engine">Default search engine</label>

            <select id="engine">
                <option>Google</option>
                <option>Bing</option>
                <option>DuckDuckGo</option>
            </select>

            <label for="homepage-setting">Homepage URL</label>

            <input type="text"
                   id="homepage-setting"
                   value="${esc(settings.homepage)}">
         </section>

         <section class="settings-section">
            <h4>Appearance</h4>
            <p>Windows 7 Aero</p>
            <p>Framework: 7.css</p>
            <p>Version: ${BROWSER_VERSION}</p>
         </section>

         <section class="settings-section">
            <h4>Data Management</h4>

            <div class="panel-actions">
                <button id="settings-import-bookmarks">Import Bookmarks</button>
                <button id="settings-import-history">Import History</button>
                <button id="settings-export-bookmarks">Export Bookmarks</button>
                <button id="settings-export-history">Export History</button>
            </div>
         </section>

         <div class="panel-actions">
            <button id="save-settings" class="default">Save Settings</button>
            <button id="reset-settings">Reset Defaults</button>
         </div>`
    );

    $("engine").value = settings.engine;

    $("settings-import-bookmarks").onclick =
        () => $("bookmark-file").click();

    $("settings-import-history").onclick =
        () => $("history-file").click();

    $("settings-export-bookmarks").onclick =
        () => exportJSON("creativium-bookmarks.json", bookmarks);

    $("settings-export-history").onclick =
        () => exportJSON("creativium-history.json", historyData);

    $("save-settings").onclick = () => {
        const homepage = validWebURL(
            $("homepage-setting").value.trim()
        );

        if (!homepage) {
            setStatus("Enter a valid HTTP or HTTPS homepage.");
            return;
        }

        settings.engine = $("engine").value;
        settings.homepage = homepage;

        save("creativium_settings", settings);

        closePanel();

        setStatus("Settings saved.");
    };

    $("reset-settings").onclick = () => {
        settings.engine = "Google";
        settings.homepage = GOOGLE_HOME;

        save("creativium_settings", settings);

        showSettings();

        setStatus("Settings restored.");
    };
}

$("settings-button").onclick = showSettings;

/* MAIN MENU */

function menuButton(id, icon, label) {
    return `
        <button type="button" id="${id}">
            <span class="menu-button-icon">${icon}</span>
            <span class="menu-button-label">${label}</span>
            <span class="menu-button-arrow">›</span>
        </button>
    `;
}

const MENU_ICONS = {
    newTab: `
        <svg viewBox="0 0 24 24">
            <path d="M12 5v14M5 12h14"/>
        </svg>
    `,
    incognito: `
        <svg viewBox="0 0 24 24">
            <path d="M5.5 8.5 7.2 3h9.6l1.7 5.5H5.5Z"
                  fill="currentColor"/>
            <path d="M2.5 9h19"/>
            <circle cx="7.5" cy="14" r="3.1"/>
            <circle cx="16.5" cy="14" r="3.1"/>
            <path d="M10.6 14h2.8"/>
        </svg>
    `,
    home: `
        <svg viewBox="0 0 24 24">
            <path d="m3 10 9-7 9 7"/>
            <path d="M5 9v12h14V9M9 21v-7h6v7"/>
        </svg>
    `,
    fullscreen: `
        <svg viewBox="0 0 24 24">
            <path d="M8 3H3v5M16 3h5v5M3 16v5h5M21 16v5h-5"/>
        </svg>
    `,
    bookmarks: `
        <svg viewBox="0 0 24 24">
            <path d="M6 3h12v18l-6-4-6 4z"/>
        </svg>
    `,
    history: `
        <svg viewBox="0 0 24 24">
            <path d="M3 12a9 9 0 1 0 3-6.7L3 8"/>
            <path d="M3 3v5h5M12 7v5l3 2"/>
        </svg>
    `,
    extensions: `
        <svg viewBox="0 0 24 24">
            <path d="M9 3H5a2 2 0 0 0-2 2v4h3a2 2 0 1 1 0 4H3v4a2 2 0 0 0 2 2h4v-3a2 2 0 1 1 4 0v3h6a2 2 0 0 0 2-2v-6h-3a2 2 0 1 1 0-4h3V5a2 2 0 0 0-2-2h-6v3a2 2 0 1 1-4 0z"/>
        </svg>
    `,
    settings: `
        <svg viewBox="0 0 24 24">
            <circle cx="12" cy="12" r="3"/>
            <path d="M19 13.5a1.7 1.7 0 0 0 .4 1.8l.1.1-2.8 2.8-.1-.1a1.7 1.7 0 0 0-1.8-.4 1.7 1.7 0 0 0-1 1.5v.2h-4v-.2a1.7 1.7 0 0 0-1-1.5 1.7 1.7 0 0 0-1.8.4l-.1.1-2.8-2.8.1-.1a1.7 1.7 0 0 0 .4-1.8 1.7 1.7 0 0 0-1.5-1H3v-4h.2a1.7 1.7 0 0 0 1.5-1 1.7 1.7 0 0 0-.4-1.8l-.1-.1 2.8-2.8.1.1a1.7 1.7 0 0 0 1.8.4 1.7 1.7 0 0 0 1-1.5V2h4v.2a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.4l.1-.1 2.8 2.8-.1.1a1.7 1.7 0 0 0-.4 1.8 1.7 1.7 0 0 0 1.5 1h.2v4h-.2a1.7 1.7 0 0 0-1.5 1z"/>
        </svg>
    `,
    downloads: `
        <svg viewBox="0 0 24 24">
            <path d="M12 3v12m-5-5 5 5 5-5"/>
            <path d="M4 19v2h16v-2"/>
        </svg>
    `,
    about: `
        <svg viewBox="0 0 24 24">
            <circle cx="12" cy="12" r="9"/>
            <path d="M12 11v5M12 7h.01"/>
        </svg>
    `,
    userAgent: `
        <svg viewBox="0 0 24 24">
            <rect x="3" y="4" width="18" height="13" rx="2"/>
            <path d="M8 21h8M12 17v4M7 9h10M7 12h6"/>
        </svg>
    `
};

function showMainMenu() {
    openPanel(
        "Creativium Menu",
        `
        <h3 class="panel-heading">Creativium Menu</h3>

        <p class="panel-description">
            Browse and manage your browser.
        </p>

        <section class="menu-section">
            <h4>
                <span>Navigation</span>
            </h4>

            <div class="menu-button-list">
                ${menuButton("menu-new", MENU_ICONS.newTab, "New Tab")}
                ${menuButton("menu-incognito", MENU_ICONS.incognito, "New Incognito Tab")}
                ${menuButton("menu-home", MENU_ICONS.home, "Homepage")}
                ${menuButton("menu-fullscreen", MENU_ICONS.fullscreen, "Fullscreen")}
            </div>
        </section>

        <section class="menu-section">
            <h4>
                <span>Manage</span>
            </h4>

            <div class="menu-button-list">
                ${menuButton("menu-bookmarks", MENU_ICONS.bookmarks, "Bookmarks")}
                ${menuButton("menu-history", MENU_ICONS.history, "History")}
                ${menuButton("menu-extensions", MENU_ICONS.extensions, "Extensions")}
                ${menuButton("menu-settings", MENU_ICONS.settings, "Settings")}
                ${menuButton("menu-downloads", MENU_ICONS.downloads, "Downloads")}
            </div>
        </section>

        <section class="menu-section">
            <h4>Information</h4>

            <div class="menu-button-list">
                ${menuButton("menu-user-agent", MENU_ICONS.userAgent, "User-Agent Check")}
                ${menuButton("menu-about", MENU_ICONS.about, "About Creativium")}
            </div>
        </section>

        <div class="menu-version">
            Creativium ${BROWSER_VERSION}
        </div>
        `
    );

    $("menu-new").onclick = () => {
        closePanel();
        createTab();
    };

    $("menu-incognito").onclick = createIncognitoTab;

    $("menu-home").onclick = () => {
        closePanel();
        goHome();
    };

    $("menu-fullscreen").onclick = async () => {
        closePanel();

        try {
            if (!document.fullscreenElement) {
                await document.documentElement.requestFullscreen();
            } else {
                await document.exitFullscreen();
            }
        } catch {
            setStatus("Fullscreen unavailable.");
        }
    };

    $("menu-bookmarks").onclick = () => {
        closePanel();
        showBookmarksPanel();
    };

    $("menu-history").onclick = () => {
        closePanel();
        showHistoryPanel();
    };

    $("menu-extensions").onclick = () => {
        closePanel();
        showExtensions();
    };

    $("menu-settings").onclick = () => {
        closePanel();
        showSettings();
    };

    $("menu-downloads").onclick = () => {
        closePanel();
        $("downloads-button").click();
    };

    $("menu-user-agent").onclick = () => {
        closePanel();
        showUserAgentCheck();
    };

    $("menu-about").onclick = () => {
        showModal(
            "About Creativium",
            `
            <div style="text-align:center;padding:12px 5px;">
                <img
                    src="https://i.postimg.cc/CRgv1Nmd/image.png"
                    alt="Creativium icon"
                    style="
                        width:88px;
                        height:88px;
                        object-fit:contain;
                        margin-bottom:12px;
                    "
                >

                <h2 style="margin:0 0 12px;">
                    Creativium ${BROWSER_VERSION}
                </h2>

                <p>An Chromium-like interface built using HTML.</p>
                <p>Includes Incognito tab mode for secure browsing.</p>
                <p>Colorful web. On your way.</p>
                <p>Copyright © 2023-2026 Creativium</p>
                <p>
                    <small>
                        This is running on your web browser. 
                        To check your browser, you can use a User-Agent detector built in.
                    </small>
                </p>
            </div>
            `
        );
    };
}

$("menu-button").onclick = showMainMenu;

/* USER-AGENT CHECK */

function showUserAgentCheck() {
    const info = {
        "User-Agent": navigator.userAgent || "Not available",
        "Platform": navigator.platform || "Not available",
        "Language": navigator.language || "Not available",
        "Languages": Array.isArray(navigator.languages)
            ? navigator.languages.join(", ")
            : "Not available",
        "Browser vendor": navigator.vendor || "Not available",
        "Cookies enabled": String(navigator.cookieEnabled),
        "Logical CPU cores": navigator.hardwareConcurrency ?? "Not available",
        "Device memory (GB)": navigator.deviceMemory ?? "Not exposed by this browser",
        "Screen resolution": `${screen.width} × ${screen.height}`,
        "Viewport size": `${window.innerWidth} × ${window.innerHeight}`,
        "Timezone": Intl.DateTimeFormat().resolvedOptions().timeZone || "Not available",
        "Online status": navigator.onLine ? "Online" : "Offline"
    };

    showModal(
        "User-Agent Check",
        `
        <div class="ua-check">
            <p class="panel-description">
                Browser and device information reported to this page by the
                browser running Creativium. This information is displayed locally
                and is not sent to a server by this feature.
            </p>

            <div class="ua-check-list">
                ${Object.entries(info).map(([label, value]) => `
                    <div class="ua-check-row">
                        <strong>${esc(label)}</strong>
                        <code>${esc(value)}</code>
                    </div>
                `).join("")}
            </div>

            <div class="ua-check-client-hints">
                <strong>User-Agent Client Hints</strong>
                <pre id="ua-client-hints">Checking availability...</pre>
            </div>
        </div>
        `
    );

    const hintsOutput = $("ua-client-hints");

    if (!hintsOutput) return;

    if (!navigator.userAgentData?.getHighEntropyValues) {
        hintsOutput.textContent =
            "Not supported. This browser does not expose User-Agent Client Hints.";
        return;
    }

    navigator.userAgentData.getHighEntropyValues([
        "architecture",
        "bitness",
        "model",
        "platform",
        "platformVersion",
        "fullVersionList"
    ]).then(data => {
        const currentOutput = $("ua-client-hints");
        if (currentOutput) {
            currentOutput.textContent = JSON.stringify(data, null, 2);
        }
    }).catch(() => {
        const currentOutput = $("ua-client-hints");
        if (currentOutput) {
            currentOutput.textContent =
                "Client hints are unavailable or permission was not granted.";
        }
    });
}

/* MODAL */

function showModal(title, content) {
    $("modal-title").textContent = title;
    $("modal-content").innerHTML = content;
    $("modal-overlay").hidden = false;
}

function closeModal() {
    $("modal-overlay").hidden = true;
}

$("modal-close").onclick = closeModal;

$("modal-overlay").onclick = event => {
    if (event.target === $("modal-overlay")) closeModal();
};

/* WINDOW CONTROLS */

$("minimize").onclick = () => {
    $("browser").hidden = true;
    $("minimized").hidden = false;
};

$("minimized").onclick = () => {
    $("browser").hidden = false;
    $("minimized").hidden = true;
};

$("maximize").onclick = async () => {
    try {
        if (!document.fullscreenElement) {
            await document.documentElement.requestFullscreen();
        } else {
            await document.exitFullscreen();
        }
    } catch {
        setStatus("Fullscreen is unavailable.");
    }
};

$("close-app").onclick = () => {
    clearIncognitoTabs();

    $("browser").hidden = true;
    $("minimized").hidden = true;
    $("closed-screen").hidden = false;
};

$("reopen-browser").onclick = () => {
    $("closed-screen").hidden = true;
    $("browser").hidden = false;

    if (!tabs.length) {
        createTab(settings.homepage || GOOGLE_HOME);
    }
};

/* KEYBOARD SHORTCUTS */

document.addEventListener("keydown", event => {
    if (event.ctrlKey && event.key.toLowerCase() === "t") {
        event.preventDefault();
        createTab();
    }

    if (
        event.ctrlKey &&
        event.shiftKey &&
        event.key.toLowerCase() === "n"
    ) {
        event.preventDefault();
        createIncognitoTab();
    }

    if (event.ctrlKey && event.key.toLowerCase() === "w") {
        event.preventDefault();

        const tab = activeTab();
        if (tab) closeTab(tab.id);
    }

    if (event.ctrlKey && event.key.toLowerCase() === "l") {
        event.preventDefault();
        $("address").focus();
        $("address").select();
    }

    if (event.ctrlKey && event.key.toLowerCase() === "r") {
        event.preventDefault();
        reloadPage();
    }

    if (event.altKey && event.key === "ArrowLeft") {
        event.preventDefault();
        moveHistory(-1);
    }

    if (event.altKey && event.key === "ArrowRight") {
        event.preventDefault();
        moveHistory(1);
    }

    if (event.ctrlKey && event.key === "Tab") {
        event.preventDefault();

        if (tabs.length > 1) {
            const index = tabs.findIndex(tab => tab.id === activeId);
            activeId = tabs[(index + 1) % tabs.length].id;

            renderTabs();
            activateTab();
        }
    }

    if (event.key === "Escape") {
        closePanel();
        closeModal();
    }
});

/* INITIALIZE */

renderBookmarks();
createTab(settings.homepage || GOOGLE_HOME);
