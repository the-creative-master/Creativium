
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
