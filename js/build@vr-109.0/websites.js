"use strict";

const $ = id => document.getElementById(id);

const BROWSER_VERSION = "158.4.1722.9423";
const BROWSER_NAME = "Creativium " + BROWSER_VERSION;

const GOOGLE_HOME = "https://www.google.com/?igu=1";

const GITHUB_ICON =
"https://cdn-icons-png.flaticon.com/512/2111/2111432.png";

const EXTENSION_ICON =
"https://images.icon-icons.com/1863/PNG/512/extension_119166.png";

const ENGINES = {
    Google: "https://www.google.com/search?q=",
    Bing: "https://www.bing.com/search?q=",
    DuckDuckGo: "https://duckduckgo.com/?q="
};

const DEFAULT_SITES = [
    ["Google", GOOGLE_HOME],
    ["YouTube", "https://www.youtube.com"],
    ["GitHub", "https://github.com"],
    ["Wikipedia", "https://www.wikipedia.org"],
    ["Scratch", "https://scratch.mit.edu"]
];

const GLOBE =
"data:image/svg+xml," + encodeURIComponent(
    '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24"><circle cx="12" cy="12" r="10" fill="#7199bb"/><path d="M2 12h20M12 2a15 15 0 0 1 0 20M12 2a15 15 0 0 0 0 20" stroke="white" fill="none"/></svg>'
);
