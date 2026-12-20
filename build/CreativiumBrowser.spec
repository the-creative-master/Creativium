# -*- mode: python ; coding: utf-8 -*-

a = Analysis(
    ['browser.py'],
    pathex=[],
    binaries=[],
    datas=[
        ('clayium-devmode/DevloperMode.html', 'clayium-devmode'),
        ('clayium-devmode/Gui.css', 'clayium-devmode'),
        ('clayium-devmode/CookiesWorker_.JS', 'clayium-devmode'),
        ('clayium-devmode/CachesWorker.js', 'clayium-devmode'),
    ],
    hiddenimports=[],
    hookspath=[],
    hooksconfig={},
    runtime_hooks=[],
    excludes=[],
    noarchive=False,
    optimize=0,
)
pyz = PYZ(a.pure)

exe = EXE(
    pyz,
    a.scripts,
    a.binaries,
    a.datas,
    [],
    name='ClayiumBrowser',
    debug=False,
    bootloader_ignore_signals=False,
    strip=False,
    upx=True,
    upx_exclude=[],
    runtime_tmpdir=None,
    console=False,
    disable_windowed_traceback=False,
    argv_emulation=False,
    target_arch=None,
    codesign_identity=None,
    entitlements_file=None,
    icon=['download/g3d/16x16.png'],
)
app = BUNDLE(
    exe,
    name='ClayiumBrowser.app',
    icon='download/g3d/16x16.png',
    bundle_identifier=None,
)
