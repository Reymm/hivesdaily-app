"""Builds the native launch-screen images from the approved app icon (assets/icon.png).

The icon is placed unchanged (only scaled) in the centre of a white canvas at the exact sizes the
Capacitor templates ship, so CI can copy them over the placeholder splash after `cap sync`.
iOS shows the image aspect-fill on a square, so the mark is kept inside the centre third that
survives the crop on a portrait phone. Run: python3 scripts/make-splash.py
"""
from pathlib import Path
from PIL import Image

ROOT = Path(__file__).resolve().parent.parent
ICON = Image.open(ROOT / 'assets/icon.png').convert('RGB')
OUT = ROOT / 'assets/splash'
# (file name, width, height); the Android names map to res/drawable*/splash.png in the CI step.
SIZES = [('ios-2732.png', 2732, 2732), ('android-drawable.png', 480, 320)]
for d, (w, h) in {'port-mdpi': (320, 480), 'port-hdpi': (480, 800), 'port-xhdpi': (720, 1280), 'port-xxhdpi': (960, 1600), 'port-xxxhdpi': (1280, 1920)}.items():
    SIZES.append((f'android-{d}.png', w, h))
    SIZES.append((f'android-{d.replace("port", "land")}.png', h, w))

for name, w, h in SIZES:
    # The icon covers 40% of the short side (the circles about 32%); on iOS that stays inside the portrait crop.
    side = round(0.40 * min(w, h))
    canvas = Image.new('RGB', (w, h), (255, 255, 255))
    canvas.paste(ICON.resize((side, side), Image.LANCZOS), ((w - side) // 2, (h - side) // 2))
    canvas.save(OUT / name, optimize=True)
    print(name, w, h)
