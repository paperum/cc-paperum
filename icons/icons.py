# Flat color icons drawn for the terminal grid: 12 x 12 pixels = 12 cells x 6 rows (half-blocks, 256 colors).
#   python3 icons/icons.py            writes icons/icons.json (name -> bitmap) and mod/hooks/icons.js
import json, os, sys
sys.path.insert(0, os.path.join(os.path.dirname(__file__), '..', 'evals', 'facts'))
try: from halfblock import cells as emoji_cells  # only for the emoji copies in icons.json
except ImportError: emoji_cells = None

PAL = {'R': 196, 'G': 40, 'W': 255, 'K': 245, 'k': 240, 'S': 223, 'B': 33, 'Y': 220, 'D': 136, 'C': 51, 'O': 208,
       'L': 250, 'z': 236, 'n': 180, 'N': 94, 'c': 30, 'l': 117, 'P': 135, 'b': 25, 'g': 28,
       'p': 211, 'r': 124, 'm': 201, 'y': 229, 'a': 153, 'E': 118, 'q': 130, 'h': 253, 'u': 99, 'e': 34, 'T': 37}
ICONS = {
 'done': ['............', '..........GG', '.........GGG', '........GGG.', '.......GGG..', 'GG....GGG...', 'GGG..GGG....', '.GGGGGG.....', '..GGGG......', '...GG.......', '............', '............'],
 'fail': ['RR........RR', 'RRR......RRR', '.RRR....RRR.', '..RRR..RRR..', '...RRRRRR...', '....RRRR....', '....RRRR....', '...RRRRRR...', '..RRR..RRR..', '.RRR....RRR.', 'RRR......RRR', 'RR........RR'],
 'stop': ['...RRRRRR...', '..RRRRRRRR..', '.RRRRRRRRRR.', 'RRRRRRRRRRRR', 'RRRRRRRRRRRR', 'RWWWWWWWWWWR', 'RWWWWWWWWWWR', 'RRRRRRRRRRRR', 'RRRRRRRRRRRR', '.RRRRRRRRRR.', '..RRRRRRRR..', '...RRRRRR...'],
 'doc': ['.WWWWWWWk...', '.WWWWWWWkk..', '.WWWWWWWkkk.', '.WkkkkkWWWW.', '.WWWWWWWWWW.', '.WkkkkkkkWW.', '.WWWWWWWWWW.', '.WkkkkkkkWW.', '.WWWWWWWWWW.', '.WkkkkkWWWW.', '.WWWWWWWWWW.', '.WWWWWWWWWW.'],
 'person': ['...NNNNNN...', '..NNNNNNNN..', '..NSSSSSSN..', '..SSzSSzSS..', '..SSSSSSSS..', '...SSSSSS...', '....SSSS....', '..BBBBBBBB..', '.BBBBBBBBBB.', 'BBBBBBBBBBBB', 'BBBBBBBBBBBB', 'BBBBBBBBBBBB'],
 'model': ['.....YY.....', '.....KK.....', '.KKKKKKKKKK.', '.KKKKKKKKKK.', '.KKCCKKCCKK.', '.KKCCKKCCKK.', '.KKKKKKKKKK.', '.KKWWWWWWKK.', '.KKKKKKKKKK.', '............', '...KKKKKK...', '..KKKKKKKK..'],
 'loop': ['...BBBBBB...', '..BBBBBBBBB.', '.BB.....BBB.', 'BB.....BBBB.', 'BB..........', 'BB..........', '..........BB', '..........BB', '.BBBB.....BB', '.BBB.....BB.', '.BBBBBBBBB..', '...BBBBBB...'],
 'money': ['...YYYYYY...', '..YYYYYYYY..', '.YYYYDDYYYY.', 'YYYDDDDDDYYY', 'YYYDDYYYYYYY', 'YYYYDDDDYYYY', 'YYYYYYYDDYYY', 'YYYDDDDDDYYY', '.YYYYDDYYYY.', '..YYYYYYYY..', '...YYYYYY...', '............'],
 'bug': ['..K......K..', '...K....K...', '....KKKK....', '...KKKKKK...', 'K.RRRKKRRR.K', '.KRRRRKRRRK.', '..RRRRKRRRR.', 'K.RRRRKRRR.K', '.KRRRRKRRRK.', '..RRRRKRRR..', '...RRRKRR...', '............'],
 'fire': ['.....R......', '....RR......', '....RRR..R..', '...RRRR.RR..', '..RRRRRRRR..', '..RROORRRRR.', '.RROOOORRRR.', '.RROOYYOORR.', '.RROYYYYORR.', '.RROYYYYORR.', '..RROYYORR..', '...RRRRRR...'],
 'time': ['...KKKKKK...', '..KWWWWWWK..', '.KWWWWKWWWK.', 'KWWWWWKWWWWK', 'KWWWWWKWWWWK', 'KWWWWWKKKKWK', 'KWWWWWWWWWWK', 'KWWWWWWWWWWK', '.KWWWWWWWWK.', '..KWWWWWWK..', '...KKKKKK...', '............'],
 'gear': ['.....KK.....', '.KK..KK..KK.', '.KKKKKKKKKK.', '..KKKKKKKK..', '..KKK..KKK..', 'KKKK....KKKK', 'KKKK....KKKK', '..KKK..KKK..', '..KKKKKKKK..', '.KKKKKKKKKK.', '.KK..KK..KK.', '.....KK.....'],
 'server': ['.kkkkkkkkkk.', '.kLLLLLLLLk.', '.kLGLzzzzLk.', '.kLLLLLLLLk.', '.kkkkkkkkkk.', '.kLLLLLLLLk.', '.kLGLzzzzLk.', '.kLLLLLLLLk.', '.kkkkkkkkkk.', '.kLLLLLLLLk.', '.kLYLzzzzLk.', '.kkkkkkkkkk.'],
 'code': ['KKKKKKKKKKKK', 'KKKKKKKKKKKK', 'zzzzzzzzzzzz', 'zzzzzzzzzzzz', 'zzzCzzzLCzzz', 'zzCzzzLzzCzz', 'zCzzzzLzzzCz', 'zzCzzLzzzCzz', 'zzzCLzzzCzzz', 'zzzzzzzzzzzz', 'zzzzzzzzzzzz', 'zzzzzzzzzzzz'],
 'terminal': ['.zzzzzzzzzz.', 'zzzzzzzzzzzz', 'zGGzzzzzzzzz', 'zzGGzzzzzzzz', 'zzzGGzzzzzzz', 'zzzzGGzzzzzz', 'zzzGGzzzzzzz', 'zzGGzzzzzzzz', 'zGGzzzGGGGGz', 'zzzzzzGGGGGz', 'zzzzzzzzzzzz', '.zzzzzzzzzz.'],
 'browser': ['BBBBBBBBBBBB', 'BRBYBGBBBBBB', 'BWWWWWWWWWWB', 'BWWWWWWWWWWB', 'BWllllWWWWWB', 'BWllllWLLLWB', 'BWllllWWWWWB', 'BWllllWLLLWB', 'BWWWWWWWWWWB', 'BWLLLLLLLLWB', 'BWWWWWWWWWWB', 'BBBBBBBBBBBB'],
 'database': ['...llllll...', '.llllllllll.', '.BllllllllB.', '.BBBllllBBB.', '.BBBBBBBBBB.', '.BBBBBBBBBB.', '.bBBBBBBBBb.', '.BbbBBBBbbB.', '.BBBbbbbBBB.', '.BBBBBBBBBB.', '.bBBBBBBBBb.', '...bbbbbb...'],
 'board': ['nnnNNNnnnNNN', 'nnnNNNnnnNNN', 'nnnNNNnnnNNN', 'NNNnnnNNNnnn', 'NNNnnnNNNnnn', 'NNNnnnNNNnnn', 'nnnNNNnnnNNN', 'nnnNNNnnnNNN', 'nnnNNNnnnNNN', 'NNNnnnNNNnnn', 'NNNnnnNNNnnn', 'NNNnnnNNNnnn'],
 'game': ['............', '............', '..PPPPPPPP..', '.PPPPPPPPPP.', 'PPWPPPPPYPPP', 'PWWWPPPYPRPP', 'PPWPPPPPGPPP', 'PPPPPPPPPPPP', 'PPP......PPP', '.P........P.', '............', '............'],
 'lock': ['...KKKKKK...', '..KK....KK..', '..K......K..', '..K......K..', '..K......K..', '.YYYYYYYYYY.', '.YYYYYYYYYY.', '.YYYYzzYYYY.', '.YYYYzzYYYY.', '.YYYYzzYYYY.', '.YYYYYYYYYY.', '.YYYYYYYYYY.'],
 'search': ['..KKKK......', '.KlllWK.....', 'KllllWlK....', 'KllllllK....', 'KllllllK....', '.KllllK.....', '..KKKKNN....', '......NNN...', '.......NNN..', '........NNN.', '.........NN.', '............'],
 'chart': ['K.........GG', 'K.........GG', 'K......YY.GG', 'K......YY.GG', 'K...BB.YY.GG', 'K...BB.YY.GG', 'K...BB.YY.GG', 'KRR.BB.YY.GG', 'KRR.BB.YY.GG', 'KRR.BB.YY.GG', 'KKKKKKKKKKKK', '............'],
 'folder': ['............', '.DDDD.......', 'DYYYYD......', 'DYYYYYDDDDD.', 'DDDDDDDDDDDD', 'DYYYYYYYYYYD', 'DYYYYYYYYYYD', 'DYYYYYYYYYYD', 'DYYYYYYYYYYD', 'DYYYYYYYYYYD', 'DYYYYYYYYYYD', 'DDDDDDDDDDDD'],
 'message': ['.BBBBBBBBBB.', 'BBBBBBBBBBBB', 'BBWWWWWWWWBB', 'BBBBBBBBBBBB', 'BBWWWWWWBBBB', 'BBBBBBBBBBBB', 'BBWWWWWWWBBB', '.BBBBBBBBBB.', '..BBB.......', '..BB........', '..B.........', '............'],
 'network': ['....CCCC....', '....CCCC....', '....CCCC....', '.....KK.....', '....K..K....', '...K....K...', '..K......K..', '.K........K.', 'GGGG....OOOO', 'GGGG....OOOO', 'GGGG....OOOO', '............'],
 'flag': ['KKRRRRRRR...', 'KKRRRRRRRRR.', 'KKRRRRRRRRRR', 'KKRRRRRRRRR.', 'KKRRRRRRR...', 'KK..........', 'KK..........', 'KK..........', 'KK..........', 'KK..........', 'KK..........', 'KK..........'],
 'package': ['............', '..nnnnnnnn..', '.nnnnYYnnnn.', 'NNNNNYYNNNNN', 'nnnnnYYnnnnn', 'nnnnnYYnnnnn', 'nnnnnYYnnnnn', 'nnnnnnnnnnnn', 'nnnnnnnnnnnn', 'nnnnnnnnnnnn', 'nnnnnnnnnnnn', 'NNNNNNNNNNNN'],
 'branch': ['.OOO........', '.OOO........', '..K......OOO', '..K......OOO', '..K.......K.', '..K......K..', '..K.....K...', '..KKKKKK....', '..K.........', '..K.........', '.OOO........', '.OOO........'],
 'warning': ['.....YY.....', '.....YY.....', '....YYYY....', '....YzzY....', '...YYzzYY...', '...YYzzYY...', '..YYYzzYYY..', '..YYYzzYYY..', '.YYYYYYYYYY.', '.YYYYzzYYYY.', 'YYYYYzzYYYYY', 'YYYYYYYYYYYY'],
 'idea': ['...YYYYYY...', '..YYWWYYYY..', '.YYWYYYYYYY.', '.YYYYYYYYYY.', '.YYYYYYYYYY.', '..YYYYYYYY..', '...YYYYYY...', '....YYYY....', '....KKKK....', '....kkkk....', '....KKKK....', '.....kk.....'],
 'bolt': ['.....YYYYY..', '....YYYYY...', '...YYYYY....', '..YYYYY.....', '.YYYYYYYYYY.', '.YYYYYYYYY..', '.....YYYY...', '....YYYY....', '...YYYY.....', '..YYY.......', '.YY.........', 'Y...........'],
 'list': ['...KKKKKK...', '.NNKKKKKKNN.', '.NSSSSSSSSN.', '.NSGGSnnnSN.', '.NSGGSSSSSN.', '.NSSSSSSSSN.', '.NSGGSnnnSN.', '.NSGGSSSSSN.', '.NSSSSSSSSN.', '.NSkkSnnnSN.', '.NSkkSSSSSN.', '.NNNNNNNNNN.'],
 'test': ['...KKKKKK...', '....KLLK....', '....KLLK....', '....KLLK....', '...KLLLLK...', '..KLLLLLLK..', '.KGGGGGGGGK.', '.KGGWGGGGGK.', 'KGGGGGGWGGGK', 'KGGGGGGGGGGK', 'KGGGGGGGGGGK', '.KKKKKKKKKK.'],
 'cloud': ['............', '............', '....lll.....', '..llllll.ll.', '.lllllllllll', 'llllllllllll', 'llllllllllll', 'llllllllllll', '.llllllllll.', '............', '............', '............'],
 'image': ['KKKKKKKKKKKK', 'KllllllllYYK', 'KllllllllYYK', 'KllllllllllK', 'KlllGllllllK', 'KllGGGlllllK', 'KlGGGGGllGlK', 'KGGGGGGGGGGK', 'KggggggggggK', 'KKKKKKKKKKKK', '............', '............'],
 'play': ['.GG.........', '.GGGG.......', '.GGGGGG.....', '.GGGGGGGG...', '.GGGGGGGGGG.', '.GGGGGGGGGGG', '.GGGGGGGGGGG', '.GGGGGGGGGG.', '.GGGGGGGG...', '.GGGGGG.....', '.GGGG.......', '.GG.........'],
 'trash': ['....KKKK....', 'KKKKKKKKKKKK', '............', '.KKKKKKKKKK.', '.KLKKLKKLKK.', '.KLKKLKKLKK.', '.KLKKLKKLKK.', '.KLKKLKKLKK.', '.KLKKLKKLKK.', '.KLKKLKKLKK.', '.KKKKKKKKKK.', '..KKKKKKKK..'],
 'eye': ['............', '............', '............', '....KKKK....', '..KKWBBWKK..', '.KWWBzzBWWK.', 'KWWWBzzBWWWK', '.KWWBBBBWWK.', '..KKWWWWKK..', '....KKKK....', '............', '............'],
 'shield': ['BBBBBBBBBBBB', 'BBBBBBBBBBBB', 'BBBBBBBBBWBB', 'BBBBBBBBWWBB', 'BBWBBBBWWBBB', 'BBWWBBWWBBBB', '.BBWWWWBBBB.', '.BBBWWBBBBB.', '..BBBBBBBB..', '...BBBBBB...', '....BBBB....', '.....BB.....'],
 'pin': ['...RRRRRR...', '..RRRRRRRR..', '.RRRRWWRRRR.', '.RRRWWWWRRR.', '.RRRWWWWRRR.', '.RRRRWWRRRR.', '..RRRRRRRR..', '...RRRRRR...', '....RRRR....', '.....RR.....', '...KKKKKK...', '............'],
 'trophy': ['YYYYYYYYYYYY', 'Y.YYYYYYYY.Y', 'Y.YYYYYYYY.Y', '.YYYYYYYYYY.', '..YYYYYYYY..', '...YYYYYY...', '....YYYY....', '.....YY.....', '.....YY.....', '....DDDD....', '...DDDDDD...', '...DDDDDD...'],
 'puzzle': ['....GG......', '...GGGG.....', '....GG......', 'GGGGGGGGGG..', 'GGGGGGGGGG..', 'GGGGGGGGGG..', '..GGGGGGGGGG', '.GGGGGGGGGGG', '..GGGGGGGGGG', 'GGGGGGGGGG..', 'GGGGGGGGGG..', 'GGGGGGGGGG..'],
 'pen': ['.........RR.', '........RRRR', '.......YRRR.', '......YYYR..', '.....YYYY...', '....YYYY....', '...YYYY.....', '..YYYY......', '.nYYY.......', '.nnY........', 'zzn.........', 'z...........'],
 'funnel': ['OOOOOOOOOOOO', '.OOOOOOOOOO.', '..OOOOOOOO..', '...OOOOOO...', '....OOOO....', '....OOOO....', '....OOOO....', '....OOOO....', '.....OO.....', '.....OO.....', '.....OO.....', '............'],
 'book': ['............', '............', '.SSSSDDSSSS.', 'SSSSSDDSSSSS', 'SnnnSDDSnnnS', 'SSSSSDDSSSSS', 'SnnnnDDnnnnS', 'SSSSSDDSSSSS', 'SnnnSDDSnnnS', 'SSSSSDDSSSSS', 'NNNNNDDNNNNN', '.NNNNNNNNNN.'],
 'mail': ['............', 'kkkkkkkkkkkk', 'kKWWWWWWWRRk', 'kWKWWWWWWRRk', 'kWWKWWWWKWWk', 'kWWWKWWKWWWk', 'kWWWWKKWWWWk', 'kWWWWWWWWWWk', 'kWWWWWWWWWWk', 'kWWWWWWWWWWk', 'kkkkkkkkkkkk', '............'],
 'people': ['.NNN....DDD.', 'NSSSN..DSSSD', 'SzSzS..SzSzS', '.SSS....SSS.', '............', '.OOO....BBB.', 'OOOOO..BBBBB', 'OOOOO..BBBBB', 'OOOOO..BBBBB', 'OOOOO..BBBBB', 'OOOOO..BBBBB', '............'],
 'keyboard': ['............', '............', 'KKKKKKKKKKKK', 'KWKWKWKWKWKK', 'KKKKKKKKKKKK', 'KKWKWKWKWKWK', 'KKKKKKKKKKKK', 'KWKWWWWWWKWK', 'KKKKKKKKKKKK', '............', '............', '............'],
}
try: from more import MORE; ICONS.update(MORE)  # the second set of pictures, icons/more.py
except ImportError: pass
# Not shipped (NJJ-126): a viewer cannot tell what they are at pane size, from the recognition eval
# (evals/recognize/results/icons-score.json, icons-recheck.json) and a look at all of them on a light background.
# Too faint, a blob, or read as something else. The drawings stay here; a part with none gets its name in a box.
DROPPED = ('cloud', 'paperclip', 'link', 'bookmark', 'fingerprint', 'sort', 'shuffle', 'tag', 'stamp', 'pie', 'compass',
           'merge', 'commit', 'atom', 'bandage', 'brush', 'cart', 'archive', 'diff', 'podium', 'test', 'receipt', 'toggle', 'scissors')
SHIPPED = {k: v for k, v in ICONS.items() if k not in DROPPED}
EMOJI ={'done': '✅', 'fail': '❌', 'stop': '🛑', 'doc': '📄', 'person': '🧑', 'model': '🤖', 'loop': '🔁', 'money': '💰', 'bug': '🐛', 'fire': '🔥', 'time': '⏰', 'gear': '⚙️'}

def flat(bm):
    # Each cell: top pixel and bottom pixel; -1 = empty. Hex: 2 digits each, ff = empty.
    bm = [r.ljust(12, '.')[:12] for r in bm]
    rows = []
    for y in range(0, 12, 2):
        rows.append(''.join('%02x%02x' % (PAL.get(bm[y][x], 255) if bm[y][x] != '.' else 0, PAL.get(bm[y + 1][x], 255) if bm[y + 1][x] != '.' else 0) for x in range(12)))
    return rows

def from_emoji(ch):
    if emoji_cells is None: return None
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
    data = {'flat': {k: flat(v) for k, v in SHIPPED.items()}, 'emoji': {k: from_emoji(e) for k, e in EMOJI.items()}}
    json.dump(data, open(os.path.join(here, 'icons.json'), 'w'))
    js = ('// Color icons for the pane, 12 cells x 6 rows (12 x 12 pixels as half-blocks). Written by icons/icons.py.\n'
          '// Each row is hex, 4 digits a cell: the 256-color index of the top pixel, then of the bottom pixel; 00 = empty.\n'
          f'export const ICONS = {json.dumps(data["flat"], separators=(",", ":"))};\n')
    open(os.path.join(here, '..', 'mod/hooks', 'icons.js'), 'w').write(js)
    print(len(js), 'bytes')
