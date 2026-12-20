#!/usr/bin/env python3
"""A minimal PySide6 browser that opens the specified URL.

Features:
- Opens the given URL in a QWebEngineView
- No refresh button, no back/forward buttons, no toolbar buttons
- Clean display of the webpage only
- Keeps browser open - NO auto-close
- Uses app.exec() to stay open indefinitely
- Developer mode (Ctrl+Shift+D): injects the GUI built from
  creativium-devmode/DevloperMode.html, Gui.css, CookiesWorker_.JS and
  CachesWorker.js
"""

import json
import os
import re
import sys
from PySide6.QtWidgets import QApplication, QMainWindow
from PySide6.QtWebEngineWidgets import QWebEngineView
from PySide6.QtCore import QUrl, Qt, QTimer
from PySide6.QtGui import QKeySequence, QShortcut

DEV_DIR = "creativium-devmode"


def resource_dir():
    """Find the folder holding the script (or PyInstaller's bundle folder)."""
    if getattr(sys, "frozen", False) and hasattr(sys, "_MEIPASS"):
        return sys._MEIPASS
    return os.path.dirname(os.path.abspath(__file__))


def load_dev_resources():
    """Load the developer-mode files so they can be injected into any page."""
    folder = os.path.join(resource_dir(), DEV_DIR)
    names = {
        "html": "DevloperMode.html",
        "css": "Gui.css",
        "cookies_worker": "CookiesWorker_.JS",
        "caches_worker": "CachesWorker.js",
    }
    try:
        data = {}
        for key, filename in names.items():
            with open(os.path.join(folder, filename), encoding="utf-8") as handle:
                data[key] = handle.read()
        return data
    except OSError:
        return None


def extract_gui(html):
    """Pull the panel markup and its inline script out of DevloperMode.html."""
    body = re.search(r"<body[^>]*>(.*?)</body>", html, re.S | re.I)
    if not body:
        return None
    content = body.group(1)

    intro = re.search(r'<main id="creativium-devmode-intro".*?</main>', content, re.S | re.I)
    if intro:
        content = content.replace(intro.group(0), "")

    script = re.search(
        r'<script[^>]*id="creativium-devmode-script"[^>]*>(.*?)</script>',
        content, re.S | re.I
    )
    if not script:
        return None

    markup = content.replace(script.group(0), "")
    return markup, script.group(1)


def build_dev_payload(res):
    """Combine the files into one script that is safe to run in a web page."""
    parts = extract_gui(res["html"])
    if not parts:
        return None
    markup, script = parts
    return (
        "window.__CREATIVIUM_COOKIES_WORKER__ = " + json.dumps(res["cookies_worker"]) + ";\n"
        "window.__CREATIVIUM_CACHES_WORKER__ = " + json.dumps(res["caches_worker"]) + ";\n"
        "window.__CREATIVIUM_QT_SHORTCUT__ = true;\n"
        "(function () {\n"
        "  if (document.getElementById('creativium-devmode-gui')) return;\n"
        "  var st = document.createElement('style');\n"
        "  st.id = 'creativium-gui-style';\n"
        "  st.textContent = " + json.dumps(res["css"]) + ";\n"
        "  (document.head || document.documentElement).appendChild(st);\n"
        "  var holder = document.createElement('div');\n"
        "  holder.innerHTML = " + json.dumps(markup) + ";\n"
        "  while (holder.firstChild) document.body.appendChild(holder.firstChild);\n"
        "  var s = document.createElement('script');\n"
        "  s.textContent = " + json.dumps(script) + ";\n"
        "  document.body.appendChild(s);\n"
        "})();\n"
    )


class BrowserWindow(QMainWindow):
    """A browser window that displays a single URL without navigation UI."""

    def __init__(self, url: str):
        super().__init__()

        self.setWindowTitle("Creativium Browser")
        # Set a reasonable default size
        self.resize(1280, 800)

        # Make window stay on top and be visible
        # REMOVED WindowTransparentForInput so clicks work on the webpage
        self.setWindowFlags(
            self.windowFlags()
            | Qt.WindowType.WindowStaysOnTopHint
        )

        # Create the web engine view as the central widget
        self.web_view = QWebEngineView()
        self.setCentralWidget(self.web_view)

        # Load the specified URL
        self.web_view.setUrl(QUrl(url))

        # Hide the menubar and status bar for a clean browser experience
        self.setMenuBar(None)
        self.statusBar().hide()

        # ---- Developer mode -------------------------------------------------
        resources = load_dev_resources()
        self.dev_payload = build_dev_payload(resources) if resources else None
        self.dev_active = False

        shortcut = QShortcut(QKeySequence("Ctrl+Shift+D"), self)
        shortcut.setContext(Qt.ShortcutContext.WindowShortcut)
        shortcut.activated.connect(self.toggle_dev_mode)
        self.dev_shortcut = shortcut

        self.web_view.loadFinished.connect(self._on_load_finished)

        # Show the window and ensure it's visible and active
        self.show()
        self.raise_()
        self.activateWindow()

        # Process events to ensure window creation
        QApplication.processEvents()

        # Schedule additional raise attempts to bring window to front
        # These are NOT timeouts that close the app - they only raise the window
        QTimer.singleShot(50, self._force_raise)
        QTimer.singleShot(150, self._force_raise_again)
        QTimer.singleShot(300, self._force_raise_final)

    def _inject_dev_mode(self):
        """Inject the developer-mode GUI into the current page."""
        if not self.dev_payload:
            return
        self.web_view.page().runJavaScript(self.dev_payload)

    def _on_load_finished(self, ok):
        """Re-apply developer mode after the page navigates or reloads."""
        if self.dev_active:
            self._inject_dev_mode()

    def toggle_dev_mode(self):
        """Ctrl+Shift+D: enable on first press, toggle visibility afterwards."""
        if not self.dev_payload:
            self.setWindowTitle("Creativium Browser (developer mode files missing)")
            return
        if not self.dev_active:
            self.dev_active = True
            self._inject_dev_mode()
        else:
            self.web_view.page().runJavaScript(
                "window.CreativiumDevModeGUI && window.CreativiumDevModeGUI.toggle();"
            )

    def _force_raise(self):
        """Force window to front - does NOT close the app."""
        self.raise_()
        self.activateWindow()
        try:
            self.setWindowState(
                self.windowState()
                | Qt.WindowState.WindowActive
            )
        except:
            pass

    def _force_raise_again(self):
        """Force window to front again - does NOT close the app."""
        self.raise_()
        self.activateWindow()
        try:
            self.setWindowState(
                self.windowState()
                | Qt.WindowState.WindowActive
                | Qt.WindowType.WindowStaysOnTopHint
            )
        except:
            pass

    def _force_raise_final(self):
        """Final force raise - does NOT close the app."""
        self.raise_()
        self.activateWindow()
        try:
            self.setWindowState(
                self.windowState()
                & ~Qt.WindowState.WindowModal
            )
        except:
            pass


def main():
    # NO sys.exit() wrapper - app.exec() keeps browser open indefinitely
    app = QApplication(sys.argv)
    url = "https://userarham.github.io/creativium/"
    window = BrowserWindow(url)
    # Start the application event loop
    # The window stays open via app.exec() - NO auto-close
    app.exec()


if __name__ == "__main__":
    main()
