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
