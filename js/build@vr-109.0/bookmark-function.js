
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
