# Small helpers to draw 12 x 12 pictures: a canvas with shapes, plus a block parser that checks every row.
import math

class C:
    def __init__(s): s.g = [['.'] * 12 for _ in range(12)]
    def p(s, x, y, ch):
        if 0 <= x < 12 and 0 <= y < 12: s.g[y][x] = ch
    def r(s, x0, y0, x1, y1, ch):
        for y in range(y0, y1 + 1):
            for x in range(x0, x1 + 1): s.p(x, y, ch)
    def line(s, x0, y0, x1, y1, ch):
        n = max(abs(x1 - x0), abs(y1 - y0), 1)
        for i in range(n + 1): s.p(round(x0 + (x1 - x0) * i / n), round(y0 + (y1 - y0) * i / n), ch)
    def disc(s, cx, cy, rad, ch):
        for y in range(12):
            for x in range(12):
                if (x - cx) ** 2 + (y - cy) ** 2 <= rad * rad: s.p(x, y, ch)
    def ring(s, cx, cy, rad, ch, w=1.0):
        for y in range(12):
            for x in range(12):
                d = math.hypot(x - cx, y - cy)
                if rad - w < d <= rad: s.p(x, y, ch)
    def put(s, x, y, rows):
        for j, row in enumerate(rows.split()):
            for i, ch in enumerate(row):
                if ch != '.': s.p(x + i, y + j, ch)
    def out(s):
        return [''.join(r) for r in s.g]

def block(text, name=''):
    rows = text.split()
    if len(rows) != 12: print('WARN', name, len(rows), 'rows')
    fixed = []
    for i, r in enumerate(rows[:12]):
        if len(r) != 12: print('WARN', name, 'row', i, 'has', len(r), 'chars')
        fixed.append(r.ljust(12, '.')[:12])
    return fixed + ['.' * 12] * (12 - len(fixed))
