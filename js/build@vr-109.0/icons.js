/* include modals as well */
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
