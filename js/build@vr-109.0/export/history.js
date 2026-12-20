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
