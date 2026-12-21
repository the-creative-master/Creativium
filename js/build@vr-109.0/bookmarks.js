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
