# Qt WebEngine Browser - C++ Version
# Build with: qmake && make

QT += core gui webenginewidgets

greaterThan(QT_MAJOR_VERSION, 4): QT += widgets

TARGET = CreativiumBrowser
TEMPLATE = app

# Source files
SOURCES += \
    main.cpp \
    browser.cpp

# Header files
HEADERS += \
    browser.h

# Default path
DEFAULT_PATH = /Users/aldo188/Documents/Default Project/cpp_browser