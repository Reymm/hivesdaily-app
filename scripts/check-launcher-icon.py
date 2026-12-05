#!/usr/bin/env python3
"""Launcher icon gate and launcher-view renders, read from the shipped files.

  python3 check-launcher-icon.py <app.aab | res dir> <out.png>

Reads the xxxhdpi adaptive layers (from the AAB's base/res, or a res folder), and fails unless:
  - the foreground is 432 x 432 (a proper xxxhdpi layer, not a raw master),
  - its corners are transparent and its artwork is centred, at most 66% of the canvas in both axes,
  - the background is opaque and full-bleed,
  - the adaptive icon XML carries no inset (the layers are used as they are).
Writes one sheet: circle and squircle launcher views, each at phone size and large, plus the themed
(monochrome) view, with the launcher's visible 66.7% drawn on the bare foreground for reference.
"""
import io
import re
import sys
import zipfile
import numpy as np
from PIL import Image, ImageDraw

LIMIT = 0.66

def load(src):
    files = {}
    if src.endswith('.aab') or src.endswith('.apk') or src.endswith('.zip'):
        z = zipfile.ZipFile(src)
        for n in z.namelist():
            m = re.search(r'res/mipmap-(xxxhdpi|anydpi)[^/]*/(ic_launcher[a-z_]*)\.(png|xml)$', n)
            if m: files[(m.group(1), m.group(2), m.group(3))] = z.read(n)
    else:
        import os
        for d in ('xxxhdpi', 'anydpi-v26'):
            p = os.path.join(src, f'mipmap-{d}')
            if not os.path.isdir(p): continue
            for f in os.listdir(p):
                stem, ext = f.rsplit('.', 1)
                files[(d.split('-')[0], stem, ext)] = open(os.path.join(p, f), 'rb').read()
    return files

def png(files, name):
    b = files.get(('xxxhdpi', name, 'png'))
    return Image.open(io.BytesIO(b)).convert('RGBA') if b else None

def shape(n, kind):
    big = n * 4
    if kind == 'circle':
        m = Image.new('L', (big, big), 0); ImageDraw.Draw(m).ellipse((0, 0, big - 1, big - 1), fill=255)
    else:  # squircle (superellipse, as Pixel and Samsung launchers draw it)
        y, x = np.mgrid[0:big, 0:big].astype(np.float64)
        u = np.abs((x + 0.5) / big * 2 - 1); v = np.abs((y + 0.5) / big * 2 - 1)
        m = Image.fromarray(((u ** 5 + v ** 5) <= 1).astype(np.uint8) * 255, 'L')
    return m.resize((n, n), Image.LANCZOS)

def launcher(bg, fg, kind, size):
    comp = bg.copy(); comp.alpha_composite(fg)
    n = comp.width; inner = round(n * 72 / 108); o = (n - inner) // 2
    comp = comp.crop((o, o, o + inner, o + inner)).resize((size, size), Image.LANCZOS)
    out = Image.new('RGBA', (size, size), (0, 0, 0, 0)); out.paste(comp, (0, 0), shape(size, kind)); return out

def main():
    src, out = sys.argv[1], sys.argv[2]
    files = load(src)
    fg, bg, mono = png(files, 'ic_launcher_foreground'), png(files, 'ic_launcher_background'), png(files, 'ic_launcher_monochrome')
    problems = []
    if fg is None or bg is None: print('FAIL: no xxxhdpi ic_launcher_foreground / ic_launcher_background in', src); sys.exit(1)
    if fg.size != (432, 432): problems.append(f'foreground is {fg.size[0]}x{fg.size[1]}, not 432x432')
    if bg.size != fg.size: problems.append(f'background {bg.size} differs from foreground {fg.size}')
    a = np.asarray(fg.getchannel('A')); n = fg.width
    if a[0, 0] or a[0, -1] or a[-1, 0] or a[-1, -1]: problems.append('foreground corners are not transparent (a full-bleed picture, not a mark)')
    ys, xs = np.where(a > 8)
    bw, bh = (xs.max() - xs.min() + 1) / n, (ys.max() - ys.min() + 1) / n
    cx, cy = (xs.max() + xs.min() + 1) / 2 / n, (ys.max() + ys.min() + 1) / 2 / n
    if bw > LIMIT or bh > LIMIT: problems.append(f'foreground artwork is {bw:.0%} x {bh:.0%} of the canvas (limit {LIMIT:.0%})')
    if abs(cx - .5) > .03 or abs(cy - .5) > .03: problems.append(f'foreground artwork is off centre ({cx:.2f}, {cy:.2f})')
    if np.asarray(bg.getchannel('A')).min() < 255: problems.append('background is not opaque and full-bleed')
    for k in (('anydpi', 'ic_launcher', 'xml'), ('anydpi', 'ic_launcher_round', 'xml')):
        if k not in files: problems.append(f'no mipmap-anydpi-v26/{k[1]}.xml')
        elif b'inset' in files[k]: problems.append(f'{k[1]}.xml wraps a layer in an inset')

    # Sheet: bare foreground with the safe zone, then circle and squircle at 192 px (phone) and 432 px, then themed.
    pad, big, small = 24, 432, 192
    W = pad + (big + pad) * 4 + (small + pad) * 2; H = pad * 2 + big
    sheet = Image.new('RGBA', (W, H), (236, 238, 242, 255)); d = ImageDraw.Draw(sheet)
    x = pad
    checker = Image.new('RGBA', fg.size, (255, 255, 255, 255)); cd = ImageDraw.Draw(checker)
    for i in range(0, n, 24):
        for j in range(0, n, 24):
            if (i // 24 + j // 24) % 2: cd.rectangle((i, j, i + 23, j + 23), fill=(215, 218, 224, 255))
    bare = checker.copy(); bare.alpha_composite(fg); bd = ImageDraw.Draw(bare)
    o = round(n * 18 / 108); bd.ellipse((o, o, n - o, n - o), outline=(220, 40, 40, 255), width=2)
    sheet.alpha_composite(bare, (x, pad)); x += big + pad
    for kind in ('circle', 'squircle'):
        sheet.alpha_composite(launcher(bg, fg, kind, big), (x, pad)); x += big + pad
    if mono is not None:
        tint = Image.new('RGBA', bg.size, (214, 227, 255, 255)); m2 = mono.copy()
        arr = np.asarray(m2).copy(); arr[..., :3] = (30, 60, 120); m2 = Image.fromarray(arr, 'RGBA')
        sheet.alpha_composite(launcher(tint, m2, 'circle', big), (x, pad))
    x += big + pad
    for kind in ('circle', 'squircle'):
        sheet.alpha_composite(launcher(bg, fg, kind, small), (x, pad + (big - small) // 2)); x += small + pad
    sheet.convert('RGB').save(out)
    print(f'launcher icon: foreground {n}x{n}, artwork {bw:.1%} x {bh:.1%}, centre ({cx:.2f}, {cy:.2f}); renders in {out}')
    if problems:
        for p in problems: print('FAIL: ' + p)
        sys.exit(1)
    print('launcher icon: OK')

if __name__ == '__main__':
    main()
