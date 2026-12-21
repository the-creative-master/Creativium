#!/usr/bin/env bash
# Build the Windows (WebView2) C++ Creativium Browser from macOS with Zig.
#
# Outputs 64-bit and 32-bit Windows executables plus their matching
# WebView2Loader.dll into ~/Downloads/Build-Creativium/Windows by default.
#
# Overridable environment variables:
#   ZIG               path to the Zig executable
#   WEBVIEW2_DIR      directory containing include/ and x64/x86/ loaders
#   OUTPUT_DIR        destination directory (default ~/Downloads/Build-Creativium/Windows)
#   CXXSTD            C++ standard for the compiler (default c++17)
set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
REPO_ROOT="$(cd "$SCRIPT_DIR/../.." && pwd)"

SOURCE="$SCRIPT_DIR/CreativiumBrowserWindows.cpp"
RESOURCE_SOURCE="$SCRIPT_DIR/app.rc"
ICON="$SCRIPT_DIR/../assets/16x16.ico"
MINIGW_INCLUDE="$SCRIPT_DIR/minigw"

OUTPUT_DIR="${OUTPUT_DIR:-$HOME/Downloads/Build-Creativium/Windows}"
CXXSTD="${CXXSTD:-c++17}"

ZIG_BIN="${ZIG:-}"
if [[ -z "$ZIG_BIN" ]]; then
    if command -v zig >/dev/null 2>&1; then
        ZIG_BIN="$(command -v zig)"
    elif [[ -x "$REPO_ROOT/Blockintosh-Web/.tools/zig-aarch64-macos-0.17.1/zig" ]]; then
        ZIG_BIN="$REPO_ROOT/Blockintosh-Web/.tools/zig-aarch64-macos-0.17.1/zig"
    else
        echo "error: Zig not found. Install Zig or set ZIG=/path/to/zig." >&2
        exit 1
    fi
fi

WEBVIEW2_DIR="${WEBVIEW2_DIR:-$HOME/Library/Containers/com.franke.Whisky/Bottles/84F248F2-5531-4DDE-B9BC-FB114433767E/drive_c/WebView2}"
WEBVIEW2_INCLUDE="$WEBVIEW2_DIR/include"
WEBVIEW2_X64_DLL="$WEBVIEW2_DIR/x64/WebView2Loader.dll"
WEBVIEW2_X86_DLL="$WEBVIEW2_DIR/x86/WebView2Loader.dll"

for required in "$SOURCE" "$RESOURCE_SOURCE" "$ICON" "$MINIGW_INCLUDE/wrl.h" \
                "$WEBVIEW2_INCLUDE/WebView2.h" "$WEBVIEW2_X64_DLL" "$WEBVIEW2_X86_DLL"; do
    if [[ ! -e "$required" ]]; then
        echo "error: required file not found: $required" >&2
        echo "Set WEBVIEW2_DIR to an extracted Microsoft.Web.WebView2 SDK tree." >&2
        exit 1
    fi
done

mkdir -p "$OUTPUT_DIR/x64" "$OUTPUT_DIR/x86"

TMP_DIR="$(mktemp -d "${TMPDIR:-/tmp}/creativium-cpp-build.XXXXXX")"
trap 'rm -rf "$TMP_DIR"' EXIT

build_arch() {
    local arch="$1"          # x64 or x86
    local target="$2"        # Zig target triple
    local rc_target="$3"     # Zig/LLVM CPU name for the resource compiler
    local loader="$4"        # WebView2Loader.dll for this architecture
    local exe_name="$5"
    local resource_obj="$TMP_DIR/app-res-$arch.o"
    local output="$OUTPUT_DIR/$arch/$exe_name"

    echo "==> [$arch] compiling resources"
    "$ZIG_BIN" rc \
        /:output-format coff \
        "/:target" "$rc_target" \
        -- "$RESOURCE_SOURCE" "$resource_obj"

    echo "==> [$arch] compiling $exe_name"
    "$ZIG_BIN" c++ \
        -target "$target" \
        -std="$CXXSTD" \
        -O2 \
        -Wall \
        -Wextra \
        -I "$WEBVIEW2_INCLUDE" \
        -I "$MINIGW_INCLUDE" \
        "$SOURCE" \
        "$resource_obj" \
        -o "$output" \
        "$loader" \
        -lole32 \
        -luuid \
        -lshell32

    cp "$loader" "$OUTPUT_DIR/$arch/WebView2Loader.dll"
    rm -f "${output%.exe}.pdb"
    echo "==> [$arch] built $output"
}

build_arch x64 x86_64-windows-gnu x86_64 "$WEBVIEW2_X64_DLL" CreativiumBrowserX64.exe
build_arch x86 x86-windows-gnu x86 "$WEBVIEW2_X86_DLL" CreativiumBrowser32.exe

echo
echo "Done. Output in $OUTPUT_DIR:"
find "$OUTPUT_DIR" -type f | sort
