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
