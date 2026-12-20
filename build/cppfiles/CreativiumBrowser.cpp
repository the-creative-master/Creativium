// CreativiumBrowser - C++ Qt WebEngine Browser
// ========================================
// A minimal C++ browser application using Qt WebEngine
// Opens: https://userarham.github.io/creativium/
// Features: No toolbar buttons, clean webpage display
//
// NOTE: This requires the Qt C++ framework with WebEngine module:
//   - Qt 6 with webengine module installed
//   - Build with: qmake && make
//   OR use: g++ with Qt mkspecs and proper includes
//
// This is a source file demonstration. To compile, you need:
//   - Qt 6 SDK with WebEngine module
//   - qmake build system
//   - MacOS development tools

#include <QCoreApplication>
#include <QApplication>
#include <QWebEngineView>
#include <QUrl>
#include <QMainWindow>
#include <QDebug>
#include <QWindow>

// ========================================
// Browser Window Class
// ========================================
class BrowserWindow : public QMainWindow
{
    Q_OBJECT

public:
    explicit BrowserWindow(QWidget *parent = nullptr)
        : QMainWindow(parent)
    {
        // Set window title
        setWindowTitle("Creativium Browser");

        // Set fixed size
        resize(1280, 800);

        // Create the web engine view
        web_view = new QWebEngineView(this);
        setCentralWidget(web_view);

        // Hide menubar and status bar for clean look
        setMenuBar(nullptr);
        statusBar()->hide();

        // Load the specified URL
        web_view->setUrl(QUrl("https://userarham.github.io/creativium/"));

        // Show the window
        show();
        raise();
        activateWindow();

        qDebug() << "BrowserWindow created - URL loaded";
    }

    ~BrowserWindow()
    {
        qDebug() << "BrowserWindow destroyed";
    }

private:
    QWebEngineView *web_view;
};

// ========================================
// Main Entry Point
// ========================================
int main(int argc, char *argv[])
{
    // Initialize application
    QApplication app(argc, argv);

    // Set application metadata
    app.setApplicationName("CreativiumBrowser");
    app.setApplicationVersion("1.0.0");
    app.setOrganizationName("UserArham");

    // Create and show the browser window
    BrowserWindow window;

    // Start the event loop
    return app.exec();
}

// ========================================
// End of CreativiumBrowser.cpp
// ========================================

#include "moc_browser.cpp"  // Meta-object compiler output