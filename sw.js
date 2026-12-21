/* Creativium Scramjet 3 service-worker entry point.
   Keep this file classic: Scramjet's generated controller bundle is loaded
   with importScripts and installs its own lifecycle handlers. */
importScripts("./public/scramjet/controller.sw.js");

const scramjetController = self.$scramjetController;
if (
    !scramjetController
    || typeof scramjetController.shouldRoute !== "function"
    || typeof scramjetController.route !== "function"
) {
    throw new Error("Scramjet 3 service-worker runtime failed to initialize.");
}

/* A routed request sometimes fails on its first try: the service worker
   has just been replaced and is finding the page again, or the Wisp
   connection is not open yet. Scramjet answers a failure with a network
   error, which the browser shows inside the frame as "might be
   temporarily down" until the page is reloaded. So a failed request is
   tried again, from copies made before the first try reads the body. */

/* Idle proxy connections can expire after a page has been open for a
   while. Make 50 retries, with each retry waiting longer than the last,
   before exposing Chromium's generic "temporarily down" error page.
   Delays increase linearly from 500 ms to 25 seconds. */
const RETRY_WAITS = Array.from(
    { length: 50 },
    (_, index) => (index + 1) * 500
);

function sleep(ms) {
    return new Promise(resolve => setTimeout(resolve, ms));
}

function failed(response) {
    return !response || response.type === "error";
}

function copiesOf(request) {
    const copies = [];

    try {
        let copy = request.clone();

        copies.push(copy);

        for (let index = 1; index < RETRY_WAITS.length; index++) {
            copy = copy.clone();

            copies.push(copy);
        }
    } catch (error) {
        /* A request that cannot be copied is simply not retried. */

        copies.length = 0;
    }

    return copies;
}

async function routeWithRetry(event) {
    const copies = copiesOf(event.request);

    let response = null;

    try {
        response = await scramjetController.route(event);
    } catch (error) {
        console.error("Service Worker route failed:", error);
    }

    for (let attempt = 0; attempt < copies.length && failed(response); attempt++) {
        await sleep(RETRY_WAITS[attempt]);

        try {
            response = await scramjetController.route({
                request: copies[attempt],
                clientId: event.clientId,
                resultingClientId: event.resultingClientId,
                respondWith() {},
                waitUntil() {}
            });
        } catch (error) {
            console.error("Service Worker route failed again:", error);

            response = null;
        }
    }

    return response || Response.error();
}

self.addEventListener("fetch", (event) => {
    if (scramjetController.shouldRoute(event)) {
        event.respondWith(routeWithRetry(event));
    }
});
