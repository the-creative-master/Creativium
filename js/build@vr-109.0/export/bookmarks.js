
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
