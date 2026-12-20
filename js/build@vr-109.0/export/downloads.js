/* DOWNLOADS MANAGER */

$("downloads-button").onclick = () => {
    const rows = downloads.map(item => `
        <div class="panel-item">
            <div class="panel-info">
                <strong>${esc(item.name)}</strong>
                <small>${esc(item.date)}</small>
            </div>
        </div>
    `).join("");

    openPanel(
        "Creativium - Downloads",
        `<h3 class="panel-heading">Downloads</h3>

         <p class="panel-description">
            Creativium exports and files created by its interface.
            Webpage downloads are handled by the host browser.
         </p>

         <div class="panel-actions">
            <button id="download-bookmarks">Export Bookmarks</button>
            <button id="download-history">Export History</button>
         </div>

         <div class="panel-section">
            <h4>Recent exports</h4>
            ${rows || "<p>No exports recorded.</p>"}
         </div>`
    );

    $("download-bookmarks").onclick =
        () => exportJSON("creativium-bookmarks.json", bookmarks);

    $("download-history").onclick =
        () => exportJSON("creativium-history.json", historyData);
};
