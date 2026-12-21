# Creativium - A web browser running in a web browser


<img width="1364" height="766" alt="image" src="https://github.com/user-attachments/assets/146925bd-1c2b-4bf1-bce0-1402e892790c" />

<img width="1364" height="767" alt="image" src="https://github.com/UserArham/creativium/blob/main/photos/Screenshot%202026-12-04%20at%2012.52.21.png" />


---


An **web UI** inspired by Windows 8/8.1 and 10, the latest Chrome updates, and a very lightweight look.
## Inspirations

Creativium inspires multiple products, including:

- **Windows 8/8.1**: Introduced the Metro theme
- **Windows 10**: Refined the whole Metro theme by bringing the start menu back
- **Windows 11**: Introduced the rounded theme

---

## Features

- **Incognito Windows** - Includes Incognito mode for browsing privately
- **Eight Windows looks** - Settings → Appearance, the Themes entry in the menu or `creativium://themes` switch the whole window between Windows 95, 98, XP, Vista, 7, 8, 10 and 11. The choice is applied at once, without a relaunch, and remembered. 95/98 use [98.css](https://github.com/jdan/98.css), XP uses [XP.css](https://github.com/botoxparty/XP.css), Vista and 7 use [7.css](https://github.com/khang-nd/7.css), and 8/10/11 are drawn by Creativium's own `public/themes/modern.css`, each its own look: Windows 8 with a sky-blue frame and the grey tab strip of its browser, Windows 10 in white over the deep blue of its desktop with a blue edge on the active tab, Windows 11 in Mica with rounded corners; all of them are shipped in `public/themes/`
- **Tabbed browsing** - Includes tabs for tabbed browsing, pinned tabs, a right-click menu on tabs (New tab, Reload, Duplicate, Pin, Reopen closed tab, Close tab, Close other tabs, Close tabs to the right), Ctrl+Shift+T to reopen the last closed tab, Ctrl+1 to Ctrl+9 and Ctrl+Shift+PageUp/PageDown to pick and move tabs, a double-click on the tab strip for a new tab, and a middle-click on a bookmark to open it in a new tab
- **Zoom** - The status bar has zoom out, the zoom level (click to reset) and zoom in; Ctrl and +/−/0 work too. Each tab has its own zoom, and an experiment can remember the zoom per website
- **Search engine** - Chrome (the default: Google's results), Bing, DuckDuckGo (at duckduckgo.com), Yahoo, Brave and Yandex, chosen with a button on `creativium://search-engine` (also reachable from Settings → Search). The choice is saved at once; searches from the address bar and the New Tab page go through it, and its own page is what the Home button and a new tab open. There is no separate homepage setting
- **Wisp URL support** - Websites are loaded through a Wisp server and shown inside Creativium, so websites that refuse to be embedded still work. It is enabled by default and set to `wss://anura.pro`; the server can be changed and tested under Settings → Network, and `creativium://wisp` shows a step-by-step report of the Wisp connection. A page whose request fails on its first try (the worker just replaced, the connection not open yet) is tried again instead of showing an error until reloaded
- **Split Tabs** - Settings → Tabs → Split Tabs, then click one tab and another: both are active side by side and the address bar follows the first one. The split button in the toolbar splits the current tab with the next one just as before
- **Closed screen** - Closing Creativium shows the shutdown screen of the chosen look (the amber "It's now safe to turn off your computer." of Windows 95 and 98, the orange blocks of XP, the ring of Vista and later) with a Reopen Creativium button, instead of a small dialog
- **Creativium Pig** - `creativium://pig` is the one game, the way Chrome has the dinosaur: an endless runner in the spirit of the dinosaur (jump the hay bales and fences, duck under the crows, night falls after 700 points) with pixel-art sprites, drawn in the colours of the chosen Windows look (the teal desktop and silver of 95 and 98, the Luna blue of XP, the Aero sky of Vista and 7, the flat blue of 8 and 10, the light of 11) and redrawn at once when the look changes; the best result is kept in the browser
- **Creativium URLs** - `creativium://creativium-urls` lists every page of Creativium itself (nothing but `creativium://` addresses), grouped and filterable, each one click away
- **Tool pages** - `creativium://bookmarks` (search, open, remove), `creativium://history` (search, clear), `creativium://notes` (a page of notes saved as you type), `creativium://todo`, `creativium://calculator`, `creativium://password` (a random password made in the page), `creativium://shortcuts` and `creativium://whats-new`
- **More creativium:// pages** - `creativium://about` (version, look, engine, homepage, user agent, what is stored), `creativium://themes`, `creativium://newtab`, `creativium://flags`, `creativium://wisp`, `creativium://pig` (the one game)
- **Creativium flags** - Type `creativium://flags` in the address bar to turn browser experiments on or off (28 of them): startup, tabs, privacy and appearance. A choice applies at once; only the two read at startup (restoring tabs, reopening the tabs from last time) wait for a refresh, and their notice goes away once Creativium has been refreshed. Among them: **Vertical Tabs** (the tab strip in a column down the left of the window), a clock in the status bar (with seconds if wanted), hiding the zoom buttons, tabs below the page, opening address bar searches in a new tab, the cursor in the address bar of a new tab, the search-tabs button, opening the bookmarks bar in a new tab, and **capturing the keyboard in full screen** (Chrome and Edge): in full screen every shortcut works, even keys the browser otherwise keeps for itself such as Ctrl+T, Ctrl+W, Ctrl+Shift+T and Ctrl+L; press F11 or hold Esc to leave
- **Creativium Docs** - `creativium://docs` explains everything: getting started, tabs, every keyboard shortcut, every Creativium page, the looks, Settings, search, every experiment and your data, with tables made from the browser's own lists. It is in the menu, on `creativium://creativium-urls` and on the About page
- **Search tabs, clear data, backup** - Ctrl+Shift+A (or the button in the tab strip) searches the open tabs by title or address; Clear Browsing Data (menu, or Ctrl+Shift+Delete) removes history, exports, bookmarks, notes, the to-do list or the settings each on its own; Settings → Data Management saves a backup of everything Creativium keeps and restores one. F11 is full screen and Alt+Enter opens the typed address in a new tab

And so much more!

## Credits

Credits © 2024-2026 Creativium. Chromium and epoxy-tls retain their respective upstream copyrights.

98.css is by Jordan Scales, XP.css by Adam Hammad and Jordan Scales, and 7.css by Khang Nguyen Duy; all three are MIT licensed (see `public/themes/LICENSE.*.txt`).

Wisp is a protocol by [MercuryWorkshop](https://github.com/MercuryWorkshop). Encrypted connections through the Wisp server are made with [epoxy-tls](https://github.com/MercuryWorkshop/epoxy-tls) 2.1.20-1 (AGPL-3.0, see `wisp/LICENSE.epoxy-tls`), which ships in the `wisp/` folder.

## Version

Version: 163.0.1214.0001


## HTTP/2 proxy backend

The separate `proxy/` app is a server-side HTTPS fetcher. Its Python backend uses
`httpx[http2]` with HTTP/2 enabled and **requires the destination to negotiate
HTTP/2**; destinations that only support HTTP/1.1 are rejected instead of silently
downgrading. Redirect targets are revalidated, response bodies are size-limited,
and only public HTTPS destinations on port 443 are accepted.

Install dependencies from `proxy/backend/requirements.txt` and run the backend
with a WSGI server such as:

```sh
gunicorn --chdir proxy/backend --bind 0.0.0.0:8080 proxy:app
```

The frontend can use a separately hosted backend by opening it with
`?api=https://your-backend.example`. Configure HTTPS and CORS at the deployment
edge. HTTP/2 for inbound browser-to-backend traffic must be enabled by the
TLS-terminating reverse proxy; the Python app enforces HTTP/2 on outbound
backend-to-destination requests.

The browser's Wisp transport is separate from this fetcher. Creativium uses the
bundled `wisp/epoxy-bundled.js` client for Wisp/TLS requests and retries one
transient HTTP/2 stream/protocol failure with a fresh Wisp connection.

## Accounts and sync (optional)

Accounts are optional. Creativium works fully without one; the only things that
ask for a sign-in are the experiments (`creativium://flags`) and the looks
(`creativium://themes`, Settings → Appearance). Signed in, an account also
keeps bookmarks, history, settings, notes, the to-do list and the list of sites
to darken the same on every device: a change is pushed a moment after it is
made, and signing in on another device merges its lists with the ones on the
server and keeps the newer value for everything else.

The first start opens `creativium://setup`, a short setup page (welcome, look,
search engine, account, done) with Windows 11 preselected; it is offered again
from the menu and the Creativium URLs page. The account page is
`creativium://account`, also under Settings → Account.

### Hosting the account server

The backend is `backend.js` in this folder: one file, no packages, Node.js 22
or newer (its built-in SQLite keeps the accounts; without it, a JSON file
does). There is no limit on the number of accounts and no invite codes; the
only throttling is on repeated failed sign-ins, so that guessing a password is
slow. Passwords are hashed with scrypt; sessions last 30 days.

```sh
PORT=8787 DATA_DIR=/var/lib/creativium node backend.js
```

| Setting          | Meaning                                                       | Default        |
| ---------------- | ------------------------------------------------------------- | -------------- |
| `PORT`           | Port to listen on                                             | `8787`         |
| `DATA_DIR`       | Where the database lives                                      | `./data`       |
| `ORIGINS`        | Websites allowed to call the API, comma separated             | `*`            |
| `STATE_MAX_BYTES`| Largest synced data per account                               | `4194304` (4 MB) |

Serve it over HTTPS (the page is served over HTTPS, so a plain HTTP address
would be blocked) and put its address in `config.json` next to `index.html`:

```json
{ "accounts": "https://accounts.example.com" }
```

The browser reads `config.json` when it starts; with `"accounts"` empty (the
default) no account is ever asked for. The API is JSON with a token in the
`Authorization` header (`Bearer <token>`): `POST /api/signup`, `POST
/api/login`, `GET /api/me`, `POST /api/logout`, `GET /api/state` and `PUT
/api/state`, plus `GET /api/health` for a monitoring check.

---

# Lighthouse Score + PageSpeed Insights

Those are the scores PageSpeed generated below. If you don't think that's correct, please update the README.md.

## Mobile

Phone tested: Moto G Power

- **Performance**: 98
- **Accessibility**: 100
- **Best Practices**: 96
- **SEO**: 100

## Desktop

Laptop tested: Unknown

- **Performance**: 95
- **Accessibility**: 100
- **Best Practices**: 96
- **SEO**: 100


# Total Lighthouse score:

<img width="950" height="96" alt="image" src="https://github.com/user-attachments/assets/e6adc32b-0a4f-4a18-bf06-55fb5b6c1961" />
<img width="950" height="96" alt="image" src="https://github.com/user-attachments/assets/db852dc9-4baa-471c-9c71-845f2b85f71b" />

## GitHub Pages deployment recovery

If a Pages deployment fails because the run contains multiple artifacts named `github-pages`, do not rerun that same workflow run. Start a new deployment from a fresh commit so the build produces a new, single Pages artifact.
