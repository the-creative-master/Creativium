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

