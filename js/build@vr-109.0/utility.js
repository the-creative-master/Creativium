let tabs = [];
let activeId = null;
let nextId = 1;

let historyData = load("creativium_history", []);
let bookmarks = load("creativium_bookmarks", []);
let downloads = load("creativium_downloads", []);

let settings = {
    engine: "Google",
    homepage: GOOGLE_HOME,
    autoVPN: false,
    ...load("creativium_settings", {})
};
