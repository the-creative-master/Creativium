/* EXTENSIONS */

function showExtensions() {
    openPanel(
        "Creativium Extensions",
        `<h3 class="panel-heading">Extensions</h3>

         <p class="panel-description">
            Manage your extension interface.
         </p>

         <div class="extension-card">

            <div class="extension-header">
                <img src="${EXTENSION_ICON}" alt="Extensions">

                <div>
                    <strong>AutoVPN</strong>
                    <small>Network privacy extension preview</small>
                </div>
            </div>

            <p>
                AutoVPN configuration interface.
                A real VPN requires native browser or operating
                system network integration.
            </p>

            <div class="extension-status" id="vpn-status">
                Preview status: ${settings.autoVPN ? "Enabled" : "Disabled"}
            </div>

            <div class="extension-toggle">
                <input type="checkbox"
                       id="vpn-toggle"
                       ${settings.autoVPN ? "checked" : ""}>

                <label for="vpn-toggle">
                    Enable AutoVPN preview
                </label>
            </div>

            <div class="panel-actions">
                <button id="vpn-details">Extension details</button>
            </div>
         </div>

         <div class="extension-card">
            <div class="extension-header">
                <img src="${EXTENSION_ICON}" alt="Extension">
                <div>
                    <strong>Extension Manager</strong>
                    <small>Creativium extension framework</small>
                </div>
            </div>

            <p>
                Native Chrome extensions are not supported
                by this standalone HTML browser shell.
            </p>
         </div>`
    );

    $("vpn-toggle").onchange = event => {
        settings.autoVPN = event.target.checked;

        save("creativium_settings", settings);

        $("vpn-status").textContent =
            "Preview status: " +
            (settings.autoVPN ? "Enabled" : "Disabled");

        setStatus(
            settings.autoVPN
                ? "AutoVPN preview enabled."
                : "AutoVPN preview disabled."
        );
    };

    $("vpn-details").onclick = () => {
        showModal(
            "AutoVPN Details",
            `<h3>AutoVPN</h3>
             <p>This is a simulated extension interface.</p>
             <p>The switch saves a preference only. It does not
             create a VPN tunnel, route web traffic or change your IP.</p>`
        );
    };
}

$("extensions-button").onclick = showExtensions;
