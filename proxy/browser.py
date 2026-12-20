#!/usr/bin/env python3
"""A minimal PySide6 browser that opens the specified URL.

Features:
- Opens the given URL in a QWebEngineView
- No refresh button, no back/forward buttons, no toolbar buttons
- Clean display of the webpage only
- Keeps browser open - NO auto-close
- Uses app.exec() to stay open indefinitely
- Uses Pyside 6 Required To run on python Without The compiled
"""

import sys
from PySide6.QtWidgets import QApplication, QMainWindow
from PySide6.QtWebEngineWidgets import QWebEngineView
from PySide6.QtCore import QUrl, Qt, QTimer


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
