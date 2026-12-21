# -*- mode: python ; coding: utf-8 -*-

a = Analysis(
    ['browser.py'],
    pathex=[],
    binaries=[],
    datas=[
        ('creativium-devmode/DevloperMode.html', 'creativium-devmode'),
        ('creativium-devmode/Gui.css', 'creativium-devmode'),
        ('creativium-devmode/CookiesWorker_.JS', 'creativium-devmode'),
        ('creativium-devmode/CachesWorker.js', 'creativium-devmode'),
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
    name='CreativiumBrowser',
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
    name='CreativiumBrowser.app',
    icon='download/g3d/16x16.png',
    bundle_identifier=None,
)
