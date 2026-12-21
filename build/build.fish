
#!/usr/bin/env fish

# ==========================================
# Creativium Build System
# Version: 162.6.9923.1147
# Shell: Fish
# ==========================================

set -l PROJECT_NAME "Creativium"
set -l VERSION "162.6.9923.1147"
set -l BUILD_DIR "dist"

echo ""
echo "=========================================="
echo "          $PROJECT_NAME Builder"
echo "=========================================="
echo "Version: $VERSION"
echo ""

# Check project directory
if not test -f "index.html"
    echo "ERROR: index.html not found!"
    exit 1
end

# Clean previous build
echo "[1/4] Cleaning previous build..."

if test -d $BUILD_DIR
    rm -rf $BUILD_DIR
end

mkdir -p $BUILD_DIR

# Copy project files
echo "[2/4] Copying project files..."

cp -r index.html $BUILD_DIR/

for directory in css js assets libraries
    if test -d $directory
        cp -r $directory $BUILD_DIR/
    end
end

# Copy additional project files
for file in favicon.ico manifest.json robots.txt
    if test -f $file
        cp $file $BUILD_DIR/
    end
end

# Generate version file
echo "[3/4] Generating version information..."

echo "Creativium $VERSION" > $BUILD_DIR/version.txt

# Finish
echo "[4/4] Build complete!"

echo ""
echo "=========================================="
echo " BUILD SUCCESSFUL"
echo " Output: $BUILD_DIR/"
echo "=========================================="
