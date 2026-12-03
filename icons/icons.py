# Flat color icons drawn for the terminal grid: 12 x 12 pixels = 12 cells x 6 rows (half-blocks, 256 colors).
#   python3 icons/icons.py            writes icons/icons.json (name -> bitmap) and mod/hooks/icons.js
import json, os, sys
sys.path.insert(0, os.path.join(os.path.dirname(__file__), '..', 'evals', 'facts'))
from halfblock import cells as emoji_cells

PAL = {'R': 196, 'G': 40, 'W': 255, 'K': 245, 'k': 240, 'S': 223, 'B': 33, 'Y': 220, 'D': 136, 'C': 51, 'O': 208}
ICONS = {
 'done': ['............', '..........GG', '.........GGG', '........GGG.', '.......GGG..', 'GG....GGG...', 'GGG..GGG....', '.GGGGGG.....', '..GGGG......', '...GG.......', '............', '............'],
 'fail': ['RR........RR', 'RRR......RRR', '.RRR....RRR.', '..RRR..RRR..', '...RRRRRR...', '....RRRR....', '....RRRR....', '...RRRRRR...', '..RRR..RRR..', '.RRR....RRR.', 'RRR......RRR', 'RR........RR'],
 'stop': ['...RRRRRR...', '..RRRRRRRR..', '.RRRRRRRRRR.', 'RRRRRRRRRRRR', 'RRRRRRRRRRRR', 'RWWWWWWWWWWR', 'RWWWWWWWWWWR', 'RRRRRRRRRRRR', 'RRRRRRRRRRRR', '.RRRRRRRRRR.', '..RRRRRRRR..', '...RRRRRR...'],
 'doc': ['.WWWWWWWk...', '.WWWWWWWkk..', '.WWWWWWWkkk.', '.WkkkkkWWWW.', '.WWWWWWWWWW.', '.WkkkkkkkWW.', '.WWWWWWWWWW.', '.WkkkkkkkWW.', '.WWWWWWWWWW.', '.WkkkkkWWWW.', '.WWWWWWWWWW.', '.WWWWWWWWWW.'],
 'person': ['....SSSS....', '...SSSSSS...', '...SSSSSS...', '...SSSSSS...', '....SSSS....', '............', '..BBBBBBBB..', '.BBBBBBBBBB.', 'BBBBBBBBBBBB', 'BBBBBBBBBBBB', 'BBBBBBBBBBBB', 'BBBBBBBBBBBB'],
 'model': ['.....YY.....', '.....KK.....', '.KKKKKKKKKK.', '.KKKKKKKKKK.', '.KKCCKKCCKK.', '.KKCCKKCCKK.', '.KKKKKKKKKK.', '.KKWWWWWWKK.', '.KKKKKKKKKK.', '............', '...KKKKKK...', '..KKKKKKKK..'],
 'loop': ['...BBBBBB...', '..BBBBBBBBB.', '.BB.....BBB.', 'BB.....BBBB.', 'BB..........', 'BB..........', '..........BB', '..........BB', '.BBBB.....BB', '.BBB.....BB.', '.BBBBBBBBB..', '...BBBBBB...'],
 'money': ['...YYYYYY...', '..YYYYYYYY..', '.YYYYDDYYYY.', 'YYYDDDDDDYYY', 'YYYDDYYYYYYY', 'YYYYDDDDYYYY', 'YYYYYYYDDYYY', 'YYYDDDDDDYYY', '.YYYYDDYYYY.', '..YYYYYYYY..', '...YYYYYY...', '............'],
 'bug': ['..K......K..', '...K....K...', '....KKKK....', '...KKKKKK...', 'K.RRRKKRRR.K', '.KRRRRKRRRK.', '..RRRRKRRRR.', 'K.RRRRKRRR.K', '.KRRRRKRRRK.', '..RRRRKRRR..', '...RRRKRR...', '............'],
 'fire': ['.....R......', '....RR......', '....RRR..R..', '...RRRR.RR..', '..RRRRRRRR..', '..RROORRRRR.', '.RROOOORRRR.', '.RROOYYOORR.', '.RROYYYYORR.', '.RROYYYYORR.', '..RROYYORR..', '...RRRRRR...'],
 'time': ['...KKKKKK...', '..KWWWWWWK..', '.KWWWWKWWWK.', 'KWWWWWKWWWWK', 'KWWWWWKWWWWK', 'KWWWWWKKKKWK', 'KWWWWWWWWWWK', 'KWWWWWWWWWWK', '.KWWWWWWWWK.', '..KWWWWWWK..', '...KKKKKK...', '............'],
 'gear': ['....KKKK....', '.KK.KKKK.KK.', '.KKKKKKKKKK.', '..KKKKKKKK..', 'KKKK....KKKK', 'KKKK....KKKK', 'KKKK....KKKK', 'KKKK....KKKK', '..KKKKKKKK..', '.KKKKKKKKKK.', '.KK.KKKK.KK.', '....KKKK....'],
}
EMOJI = {'done': '✅', 'fail': '❌', 'stop': '🛑', 'doc': '📄', 'person': '🧑', 'model': '🤖', 'loop': '🔁', 'money': '💰', 'bug': '🐛', 'fire': '🔥', 'time': '⏰', 'gear': '⚙️'}

def flat(bm):
    # Each cell: top pixel and bottom pixel; -1 = empty. Hex: 2 digits each, ff = empty.
    bm = [r.ljust(12, '.')[:12] for r in bm]
    rows = []
    for y in range(0, 12, 2):
        rows.append(''.join('%02x%02x' % (PAL.get(bm[y][x], 255) if bm[y][x] != '.' else 0, PAL.get(bm[y + 1][x], 255) if bm[y + 1][x] != '.' else 0) for x in range(12)))
    return rows

def from_emoji(ch):
    g = emoji_cells(ch, 12)[:6]
    out = []
    for row in g:
        h = ''
        for sym, c in row:
            ks = c.split()
            fg = next((int(k[1:]) for k in ks if k.startswith('x')), 0)
            bg = next((int(k[4:]) for k in ks if k.startswith('on-x')), 0)
            h += '%02x%02x' % ((fg, bg) if sym == '▀' else (0, fg) if sym == '▄' else (0, 0))
        out.append(h.ljust(48, '0'))
    while len(out) < 6: out.append('0' * 48)
    return out

if __name__ == '__main__':
    here = os.path.dirname(os.path.abspath(__file__))
    data = {'flat': {k: flat(v) for k, v in ICONS.items()}, 'emoji': {k: from_emoji(e) for k, e in EMOJI.items()}}
    json.dump(data, open(os.path.join(here, 'icons.json'), 'w'))
    js = ('// Color icons for the pane, 12 cells x 6 rows (12 x 12 pixels as half-blocks). Written by icons/icons.py.\n'
          '// Each row is hex, 4 digits a cell: the 256-color index of the top pixel, then of the bottom pixel; 00 = empty.\n'
          f'export const ICONS = {json.dumps(data["flat"], separators=(",", ":"))};\n'
          f'export const EMOJI_ICONS = {json.dumps(data["emoji"], separators=(",", ":"))};\n')
    for d in ('src', 'mod/hooks'): open(os.path.join(here, '..', d, 'icons.js'), 'w').write(js)
    print(len(js), 'bytes')
