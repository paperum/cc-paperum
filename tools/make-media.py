#!/usr/bin/env python3
"""Draws ANSI frames (from tools/dump-frames.js) as GIFs and PNGs with Pillow.
Usage: node tools/dump-frames.js bug find | python3 tools/make-media.py docs/media
"""
import json, re, sys
from PIL import Image, ImageDraw, ImageFont

FONT = next(p for p in ['/System/Library/Fonts/Menlo.ttc', '/System/Library/Fonts/Monaco.ttf',
                        '/usr/share/fonts/truetype/dejavu/DejaVuSansMono.ttf'] if __import__('os').path.exists(p))
SIZE = 15
font = ImageFont.truetype(FONT, SIZE)
bold = ImageFont.truetype(FONT, SIZE, index=1) if FONT.endswith('.ttc') else font
CW = round(font.getlength('M'))
# Emoji and symbols the mono font lacks come from fallback fonts (macOS), else they stay blank.
EMOJI_FONT = '/System/Library/Fonts/Apple Color Emoji.ttc'
SYMBOL_FONT = next((p for p in ['/System/Library/Fonts/Apple Symbols.ttf'] if __import__('os').path.exists(p)), None)
symbols = ImageFont.truetype(SYMBOL_FONT, SIZE) if SYMBOL_FONT else font
_emoji = {}

def emoji(ch):
    """A 2-cell image of one emoji, or None."""
    if ch not in _emoji:
        try:
            ef = ImageFont.truetype(EMOJI_FONT, 160)
            im = Image.new('RGBA', (200, 200), (0, 0, 0, 0))
            ImageDraw.Draw(im).text((0, 0), ch, font=ef, embedded_color=True)
            box = im.getbbox()
            s = min(2 * CW, round(SIZE * 1.15))
            _emoji[ch] = im.crop(box).resize((s, s), Image.LANCZOS) if box else None
        except OSError:
            _emoji[ch] = None
    return _emoji[ch]

def has(f, ch):
    try: return f.getmask(ch).getbbox() is not None and f.getbbox(ch) != f.getbbox('\uffff')
    except Exception: return False
CH = round(SIZE * 1.2)
PAD = 14
BG, FG, DIM = (30, 30, 36), (225, 225, 230), (125, 125, 135)
BASIC = {30: (0, 0, 0), 31: (240, 90, 90), 32: (110, 210, 120), 33: (240, 200, 80), 34: (90, 150, 240),
         35: (210, 120, 220), 36: (90, 210, 220), 37: FG}

def x256(n):
    if n < 16: return list(BASIC.values())[n % 8]
    if n >= 232: v = 8 + (n - 232) * 10; return (v, v, v)
    n -= 16; c = [0, 95, 135, 175, 215, 255]
    return (c[n // 36], c[n // 6 % 6], c[n % 6])

def parse(line):
    """-> list of (char, fg, bold, bg)"""
    fg, b, dim, bg = FG, False, False, None
    cells = []
    for part in re.split(r'(\x1b\[[0-9;]*m)', line):
        m = re.match(r'\x1b\[([0-9;]*)m', part)
        if not m:
            cells += [(ch, DIM if dim else fg, b, bg) for ch in part]; continue
        codes = [int(c or 0) for c in m.group(1).split(';')]
        i = 0
        while i < len(codes):
            c = codes[i]
            if c == 0: fg, b, dim, bg = FG, False, False, None
            elif c == 1: b = True
            elif c == 2: dim = True
            elif c in BASIC: fg = BASIC[c]
            elif 40 <= c <= 47: bg = BASIC[c - 10] if c != 40 else (20, 20, 26)
            elif c in (38, 48) and codes[i + 1:i + 2] == [5]:
                col = x256(codes[i + 2])
                if c == 38: fg = col
                else: bg = col
                i += 2
            i += 1
    return cells

def render(lines):
    w = max(len(parse(l)) for l in lines)
    img = Image.new('RGB', (w * CW + 2 * PAD, len(lines) * CH + 2 * PAD), BG)
    d = ImageDraw.Draw(img)
    for y, l in enumerate(lines):
        cells = parse(l)
        for x, (ch, fg, b, bg) in enumerate(cells):
            px, py = PAD + x * CW, PAD + y * CH
            if bg: d.rectangle([px, py, px + CW, py + CH], fill=bg)
            if ch in (' ', '\ufe0f'): continue
            base = ch
            # The canvas writes an emoji as its character and U+FE0F: two cells.
            if ord(ch) >= 0x1f000 or (x + 1 < len(cells) and cells[x + 1][0] == '\ufe0f'):
                e = emoji(ch)
                if e: img.paste(e, (px + (2 * CW - e.width) // 2, py + (CH - e.height) // 2), e)
                continue
            f = bold if b and (ch.isalnum() or ch in "▸.,:()") else font
            if not has(font, base): f = symbols
            d.text((px, py), base, fill=fg, font=f)
    return img

def main():
    out = sys.argv[1]
    data = json.load(sys.stdin)
    for name, frames in data.items():
        ms, hold = 50, 2500
        if isinstance(frames, dict):  # panel frames (tools/dump-panels.js): own pace, a title line, equal height
            ms, hold, title = frames['ms'], frames['hold'], frames['title']
            frames = frames['frames']
            rows = max(len(f) for f in frames)
            frames = [['\x1b[1m▸ ' + title + '\x1b[0m'] + f + [''] * (rows - len(f)) for f in frames]
        imgs = [render(f) for f in frames]
        durs = [ms] * len(imgs)
        durs[-1] = hold  # hold the settled end
        imgs[0].save(f'{out}/{name}.gif', save_all=True, append_images=imgs[1:], duration=durs, loop=0, optimize=True)
        imgs[int(len(imgs) * 0.7)].save(f'{out}/{name}.png')
        print(name, len(imgs), 'frames')

if __name__ == '__main__':
    main()
