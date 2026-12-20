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
