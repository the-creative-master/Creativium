/* FRAME CREATION */

function createFrame(tab) {
    const article = document.createElement("article");

    article.className = "page";
    article.id = "page-" + tab.id;
    article.setAttribute("role", "tabpanel");
    article.hidden = true;

    const frame = document.createElement("iframe");

    frame.className = "webpage";
    frame.title = tab.isIncognito
        ? "Creativium Incognito webpage"
        : "Creativium webpage";

    frame.referrerPolicy = "strict-origin-when-cross-origin";

    frame.setAttribute(
        "sandbox",
        "allow-scripts allow-forms allow-popups allow-popups-to-escape-sandbox allow-downloads"
    );

    frame.addEventListener("load", () => {
        if (tab.url) updatePageTitle(tab);
    });

    tab.frame = frame;
    tab.article = article;

    article.appendChild(frame);
    $("pages").appendChild(article);
}
