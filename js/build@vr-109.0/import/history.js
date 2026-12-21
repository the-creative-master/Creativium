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
