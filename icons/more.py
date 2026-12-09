# 100 more pictures (batch files below), drawn with icons/draw.py. Merged into ICONS by icons.py.
from draw import C, block
MORE = {}
def add(name, text): MORE[name] = block(text, name)
def code(name, fn):
    c = C(); fn(c); MORE[name] = c.out()

add('hammer', '''
............
.kkkkkkkkkk.
kWLLLLLLLLKk
kLLLLLLLLLKk
kLLLLLLLLLKk
.kkkkkkkkkk.
.....Nn.....
.....Nn.....
.....Nn.....
.....Nn.....
.....Nn.....
.....NN.....''')
add('wrench', '''
..KKK..KKK..
.KLLK..KLLK.
.KLLK..KLLK.
.KLLKKKKLLK.
..KLLLLLLK..
...KLLLLK...
....KLWK....
....KLWK....
....KLWK....
....KLWK....
....KLLK....
.....KK.....''')
add('scissors', '''
.L........L.
.LL......LL.
..LL....LL..
...LL..LL...
....LLLL....
.....LL.....
....LLLL....
...LL..LL...
.RRRR..RRRR.
R....RR....R
R....RR....R
.RRRR..RRRR.''')
add('paperclip', '''
....KKKK....
...KLLLLK...
..KL....LK..
..KL.KK.LK..
..KL.KL.LK..
..KL.KL.LK..
..KL.KL.LK..
..KL.KL.LK..
..KL.KL.LK..
..KL.KKKLK..
...KLLLLK...
....KKKK....''')
def link(c):
    c.ring(3.6, 5.5, 3.6, 'B', 1.6); c.ring(8.4, 5.5, 3.6, 'C', 1.6)
    c.ring(3.6, 5.5, 3.6, 'B', 1.6)
    for y in (3, 4, 7, 8): c.p(5, y, 'B')
    c.p(6, 3, 'B'); c.p(6, 8, 'B')
code('link', link)
add('key', '''
...YYYYYY...
..YYDDDDYY..
.YYD....DYY.
.YYD....DYY.
..YYDDDDYY..
...YYYYYY...
.....YY.....
.....YD.....
.....YYYY...
.....YD.....
.....YYYY...
.....YD.....''')
add('bell', '''
.....YY.....
....YYYY....
...YYYYYY...
...YWYYYY...
..YYWYYYYY..
..YWYYYYYY..
..YWYYYYYY..
.YYYYYYYYYY.
YYYYYYYYYYYY
DDDDDDDDDDDD
.....OO.....
....OOOO....''')
add('tag', '''
.....kk.....
....k..k....
...OOOOOO...
..OOOWWOOO..
..OOOWWOOO..
..OOOOOOOO..
..OOWWWWOO..
..OOOOOOOO..
..OOWWWOOO..
..OOOOOOOO..
..OOOOOOOO..
..OOOOOOOO..''')
add('bookmark', '''
..RRRRRRRR..
..RpRRRRRR..
..RpRRRRRR..
..RRRRRRRR..
..RRRRRRRR..
..RRRRRRRR..
..RRRRRRRR..
..RRRRRRRR..
..RRRRRRRR..
..RRRRRRRR..
..RRR..RRR..
..RR....RR..''')
add('calendar', '''
.KK......KK.
KKKKKKKKKKKK
KRRRRRRRRRRK
KRRRRRRRRRRK
KWWWWWWWWWWK
KWkWkWkWkWWK
KWWWWWWWWWWK
KWkWkWRRkWWK
KWWWWWWWWWWK
KWkWkWkWWWWK
KWWWWWWWWWWK
KKKKKKKKKKKK''')
add('star', '''
.....YY.....
.....YY.....
....YYYY....
YYYYYYYYYYYY
.YYYYWYYYYY.
..YYYYYYYY..
..YYYYYYYY..
.YYYYYYYYYY.
.YYYY..YYYY.
YYYY....YYYY
YYY......YYY
YY........YY''')
add('heart', '''
............
.RRRR..RRRR.
RRRRRRRRRRRR
RRWRRRRRRRRR
RRRRRRRRRRRR
RRRRRRRRRRRR
.RRRRRRRRRR.
..RRRRRRRR..
...RRRRRR...
....RRRR....
.....RR.....
............''')
add('home', '''
.....RR.....
....RRRR....
...RRRRRR...
..RRRRRRRR..
.RRRRRRRRRR.
RRRRRRRRRRRR
.WWWWWWWWWW.
.WWWWWWWWWW.
.WWBBWWNNWW.
.WWBBWWNNWW.
.WWWWWWNNWW.
.KKKKKKKKKK.''')
add('magnet', '''
WWW......WWW
WWW......WWW
RRR......BBB
RRR......BBB
RRR......BBB
RRR......BBB
RRRR....BBBB
.RRR....BBB.
..RRR..BBB..
...RRRBBB...
....RRBB....
............''')
add('battery', '''
............
............
KKKKKKKKKKK.
KGGGGGGzzzK.
KGEGGGGzzzKK
KGGGGGGzzzKK
KGGGGGGzzzK.
KKKKKKKKKKK.
............
............
............
............''')
add('plug', '''
...L....L...
...L....L...
...L....L...
..kkkkkkkk..
.kKKKKKKKKk.
.kKkkkkkkKk.
..kkkkkkkk..
...kkkkkk...
....kkkk....
.....kk.....
.....kk.....
.....kk.....''')
add('wifi', '''
............
..BBBBBBBB..
.BB......BB.
BB........BB
...BBBBBB...
..BB....BB..
....BBBB....
...BB..BB...
............
.....BB.....
.....BB.....
............''')
add('printer', '''
...WWWWWW...
...WkkkkW...
...WWWWWW...
KKKKKKKKKKKK
KLLLLLLLLLGK
KLLLLLLLLLLK
KKKKKKKKKKKK
...WWWWWW...
...WkkkkW...
...WWWWWW...
...WkkkkW...
............''')
def camera(c):
    c.r(0, 3, 11, 10, 'k'); c.r(3, 1, 7, 2, 'k')
    c.ring(5.5, 6.5, 3.3, 'L', 1.1); c.disc(5.5, 6.5, 2.2, 'B'); c.p(4, 5, 'W'); c.p(5, 5, 'l')
    c.r(9, 4, 10, 4, 'Y'); c.r(0, 4, 1, 4, 'R')
code('camera', camera)
add('microphone', '''
....LLLL....
...LWWWWL...
...LWkWWL...
...LWWWWL...
...LWkWWL...
...LWWWWL...
.L..LLLL..L.
.L........L.
..L......L..
...LLLLLL...
.....LL.....
...LLLLLL...''')
add('speaker', '''
............
....K.......
...KK....B..
KKKKK..B..B.
KLLLK...B.B.
KLLLK...B.B.
KKKKK..B..B.
...KK....B..
....K.......
............
............
............''')
add('phone', '''
..kkkkkkkk..
..kBBBBBBk..
..kBWWWWBk..
..kBBBBBBk..
..kBWWWBBk..
..kBBBBBBk..
..kBWWWWBk..
..kBBBBBBk..
..kBBBBBBk..
..kBBBBBBk..
..kkkLLkkk..
..kkkkkkkk..''')
add('laptop', '''
............
.kkkkkkkkkk.
.kzzzzzzzzk.
.kzGzzzzzzk.
.kzzGzzzzzk.
.kzGGzzGGzk.
.kzzzzzzzzk.
.kkkkkkkkkk.
KKKKKKKKKKKK
KLLLLLLLLLLK
KKKKKKKKKKKK
............''')
add('monitor', '''
KKKKKKKKKKKK
KBBBBBBBBBBK
KBWWWWWBBBBK
KBBBBBBBBBBK
KBWWWWWWWBBK
KBBBBBBBBBBK
KBWWWBBBBBBK
KKKKKKKKKKKK
.....KK.....
.....KK.....
...KKKKKK...
............''')
add('floppy', '''
BBBBBBBBBBb.
BLLLLLLLLBBb
BLLLLKKLLBBB
BLLLLLLLLBBB
BBBBBBBBBBBB
BBWWWWWWWWBB
BBWkkkkkkWBB
BBWWWWWWWWBB
BBWkkkkkkWBB
BBWWWWWWWWBB
BBBBBBBBBBBB
............''')

add('inbox', '''
............
..WWWWWWWW..
..WkkkkkkW..
..WWWWWWWW..
..WkkkkkkW..
..WWWWWWWW..
K.WkkkkkkW.K
KKWWWWWWWWKK
KLLLLLLLLLLK
KLLLLLLLLLLK
KKKKKKKKKKKK
............''')
add('archive', '''
............
KKKKKKKKKKKK
KLLLLLLLLLLK
KKKKKKKKKKKK
.nnnnnnnnnn.
.nnnnnnnnnn.
.nnnWWWWnnn.
.nnnkkkknnn.
.nnnWWWWnnn.
.nnnnnnnnnn.
.NNNNNNNNNN.
............''')
def copy(c):
    c.r(1, 0, 7, 8, 'K'); c.r(2, 1, 6, 7, 'W')
    for y in (2, 4, 6): c.r(3, y, 5, y, 'k')
    c.r(4, 3, 10, 11, 'K'); c.r(5, 4, 9, 10, 'W')
    for y in (5, 7, 9): c.r(6, y, 8, y, 'B')
code('copy', copy)
add('download', '''
....BBBB....
....BBBB....
....BBBB....
..BBBBBBBB..
...BBBBBB...
....BBBB....
.....BB.....
............
K..........K
KK........KK
KLLLLLLLLLLK
KKKKKKKKKKKK''')
add('upload', '''
.....GG.....
....GGGG....
...GGGGGG...
..GGGGGGGG..
....GGGG....
....GGGG....
....GGGG....
............
K..........K
KK........KK
KLLLLLLLLLLK
KKKKKKKKKKKK''')
add('sync', '''
.......G....
.......GG...
GGGGGGGGGG..
GGGGGGGGGG..
.......GG...
.......G....
....B.......
...BB.......
..BBBBBBBBBB
..BBBBBBBBBB
...BB.......
....B.......''')
def nxt(c):
    c.r(0, 5, 7, 6, 'G')
    for x in range(6, 12):
        d = round((11 - x) * 0.8); c.r(x, 5 - d, x, 6 + d, 'G')
code('next', nxt)
add('undo', '''
............
....B.......
...BB.......
..BBBBBBBB..
.BBBBBBBBBB.
..BBB...BBBB
...BB....BBB
.........BBB
........BBB.
.....BBBBB..
............
............''')
def circ(name, col, glyph):
    def f(c):
        c.disc(5.5, 5.5, 5.6, col); c.put(4, 2, glyph, ) if False else None
        c.put(4, 2, glyph)
    code(name, f)
circ('question', 'B', '''
.WW.
W..W
...W
..W.
.W..
.W..
....
.W..''')
circ('exclaim', 'R', '''
.WW.
.WW.
.WW.
.WW.
.WW.
.WW.
....
.WW.
.WW.''')
circ('info', 'B', '''
.WW.
.WW.
....
.WW.
.WW.
.WW.
.WW.
.WW.
.WW.''')
circ('plus', 'G', '''
..WW..
..WW..
......
''') if False else None
def plus(c):
    c.disc(5.5, 5.5, 5.6, 'G'); c.r(5, 2, 6, 9, 'W'); c.r(2, 5, 9, 6, 'W')
code('plus', plus)
add('spider', '''
.k........k.
..k......k..
k..k.kk.k..k
.k.kkRRkk.k.
..kkkkkkkk..
..kkkkkkkk..
.k.kkkkkk.k.
k..k.kk.k..k
...k....k...
............
............
............''')
def target(c):
    c.disc(5.5, 5.5, 5.6, 'R'); c.disc(5.5, 5.5, 4.3, 'W'); c.disc(5.5, 5.5, 3.0, 'R'); c.disc(5.5, 5.5, 1.5, 'W')
code('target', target)
def dice(c):
    c.r(0, 0, 11, 11, 'k'); c.r(1, 1, 10, 10, 'W')
    for x, y in ((2, 2), (8, 2), (5, 5), (2, 8), (8, 8)): c.r(x, y, x + 1, y + 1, 'k')
    c.r(5, 5, 6, 6, 'R')
code('dice', dice)
add('hourglass', '''
NNNNNNNNNNNN
.lYYYYYYYYl.
..lYYYYYYl..
...lYYYYl...
....lYYl....
.....YY.....
....l..l....
...l.YY.l...
..l.YYYY.l..
.l.YYYYYY.l.
.lYYYYYYYYl.
NNNNNNNNNNNN''')
def stopwatch(c):
    c.r(5, 0, 6, 1, 'K'); c.r(4, 0, 7, 0, 'K'); c.r(9, 2, 10, 3, 'K')
    c.disc(5.5, 6.5, 5.0, 'K'); c.disc(5.5, 6.5, 4.0, 'W'); c.r(5, 3, 6, 6, 'R'); c.r(5, 6, 6, 6, 'k'); c.p(5, 2, 'k'); c.p(6, 2, 'k')
code('stopwatch', stopwatch)
add('rocket', '''
.....RR.....
....RRRR....
...RRRRRR...
...WWWWWW...
...WWBBWW...
...WWBBWW...
...WWWWWW...
..RWWWWWWR..
.RRWWWWWWRR.
.RR.OOOO.RR.
.....OO.....
.....YY.....''')
def compass(c):
    c.disc(5.5, 5.5, 5.6, 'K'); c.disc(5.5, 5.5, 4.4, 'W')
    c.line(3, 8, 8, 3, 'L'); c.line(4, 8, 8, 4, 'L'); c.line(5, 6, 8, 3, 'R'); c.line(6, 6, 8, 4, 'R'); c.line(3, 8, 5, 6, 'k')
    for x, y in ((5, 1), (5, 10), (1, 5), (10, 5)): c.p(x, y, 'k')
code('compass', compass)
def tree(c):
    c.disc(5.5, 4.5, 4.6, 'g'); c.disc(4.5, 3.5, 2.2, 'e'); c.r(5, 8, 6, 11, 'N'); c.p(5, 8, 'n')
code('tree', tree)
def sun(c):
    c.disc(5.5, 5.5, 3.2, 'Y'); c.p(4, 4, 'W')
    for r in ((5, 0, 6, 1), (5, 10, 6, 11), (0, 5, 1, 6), (10, 5, 11, 6)): c.r(*r, 'O')
    for x, y in ((1, 1), (2, 2), (9, 2), (10, 1), (1, 10), (2, 9), (9, 9), (10, 10)): c.p(x, y, 'O')
code('sun', sun)
def moon(c):
    c.disc(5.5, 5.5, 5.4, 'Y'); c.disc(8.2, 4.0, 4.4, '.'); c.p(2, 8, 'D'); c.p(3, 9, 'D'); c.p(1, 6, 'D')
    c.p(9, 8, 'W'); c.p(10, 2, 'W')
code('moon', moon)
def snow(c):
    for a, b, d, e in ((5, 0, 5, 11), (6, 0, 6, 11), (0, 5, 11, 5), (0, 6, 11, 6)): c.line(a, b, d, e, 'C')
    c.line(1, 1, 10, 10, 'l'); c.line(10, 1, 1, 10, 'l')
    for x, y in ((4, 1), (7, 1), (4, 10), (7, 10), (1, 4), (1, 7), (10, 4), (10, 7)): c.p(x, y, 'W')
code('snowflake', snow)
add('drop', '''
.....BB.....
.....BB.....
....BBBB....
....BBBB....
...BBBBBB...
..BBBBBBBB..
..BWBBBBBB..
.BBWBBBBBBB.
.BBBBBBBBBB.
.BBBBBBBBBB.
..BBBBBBBB..
...BBBBBB...''')
add('broom', '''
.........NN.
........NN..
.......NN...
......NN....
.....NN.....
....YYYY....
..YYYYYYYY..
.YYYDYYDYYY.
.YYYDYYDYYY.
YYYYDYYDYYYY
YYYYDYYDYYYY
.DDD.DD.DDD.''')

add('ruler', '''
............
............
............
DDDDDDDDDDDD
YkYkYkYkYkYk
YkYYYkYYYkYY
YkYYYYYYYkYY
YYYYYYYYYYYY
DDDDDDDDDDDD
............
............
............''')
add('microscope', '''
....WWWW....
....LLLL.KK.
....LLLL.KK.
....KKKK.KK.
....KKKK.KK.
.....KK..KK.
.....BB..KK.
..LLLLLLLKK.
........KKK.
.......KK...
.KKKKKKKKKK.
KKKKKKKKKKKK''')
add('ghost', '''
...WWWWWW...
..WWWWWWWW..
.WWWWWWWWWW.
.WWkkWWkkWW.
.WWkkWWkkWW.
.WWWWWWWWWW.
.WWWWkkWWWW.
.WWWWWWWWWW.
.WWWWWWWWWW.
.WWWWWWWWWW.
.WW.WWWW.WW.
.W...WW...W.''')
add('skull', '''
..WWWWWWWW..
.WWWWWWWWWW.
WWWWWWWWWWWW
WWkkkWWkkkWW
WWkkkWWkkkWW
WWWWWkkWWWWW
.WWWWWWWWWW.
..WWWWWWWW..
..WkWkWkWW..
..WkWkWkWW..
...WWWWWW...
............''')
def brain(c):
    c.disc(3.8, 4.0, 3.6, 'p'); c.disc(8.2, 4.0, 3.6, 'p'); c.disc(5.5, 7.0, 3.6, 'p'); c.r(5, 2, 5, 9, 'm')
    for x, y in ((2, 3), (3, 3), (3, 5), (2, 6), (8, 3), (9, 3), (8, 5), (9, 6), (3, 8), (8, 8)): c.p(x, y, 'm')
    c.r(5, 10, 6, 11, 'p')
code('brain', brain)
add('diamond', '''
............
..aaCCCCBB..
.aaCCCCCCBB.
aaaCCCCCCBBB
.CCCCCCCBBB.
..CCCCCCBB..
...CCCCBB...
....CCBB....
.....CB.....
.....B......
............
............''')
add('gift', '''
............
...YY..YY...
..YYYYYYYY..
...YYYYYY...
RRRRRYYRRRRR
RRRRRYYRRRRR
rrrrrYYrrrrr
.RRRRYYRRRR.
.RRRRYYRRRR.
.RRRRYYRRRR.
.RRRRYYRRRR.
.rrrrYYrrrr.''')
add('umbrella', '''
.....KK.....
...RRRRRR...
..RRRWWRRR..
.RRRRWWRRRR.
RRRWRWWRWRRR
RRWWRWWRWWRR
R.RR.NN.RR.R
.....NN.....
.....NN.....
.....NN.....
.....NN.....
..NN.NN.....''')
def hashs(c):
    c.r(3, 1, 4, 10, 'P'); c.r(7, 1, 8, 10, 'P'); c.r(1, 3, 10, 4, 'P'); c.r(1, 7, 10, 8, 'P')
code('hash', hashs)
def braces(c):
    c.put(0, 1, 'cc\n.c\n.c\n.c\nc.\nc.\n.c\n.c\n.c\n.cc'.replace('cc', '..OO').replace('.c', '.O.') if False else '')
    L = ['...OO', '..O..', '..O..', '..O..', 'OO...', 'OO...', '..O..', '..O..', '..O..', '...OO']
    c.put(0, 1, '\n'.join(L)); c.put(7, 1, '\n'.join(r[::-1] for r in L))
code('braces', braces)
def brackets(c):
    c.r(1, 1, 4, 2, 'G'); c.r(1, 1, 2, 10, 'G'); c.r(1, 9, 4, 10, 'G')
    c.r(7, 1, 10, 2, 'G'); c.r(9, 1, 10, 10, 'G'); c.r(7, 9, 10, 10, 'G')
code('brackets', brackets)
def percent(c):
    c.ring(2.5, 2.5, 2.4, 'O', 1.2); c.ring(9.0, 9.0, 2.4, 'O', 1.2); c.line(10, 1, 1, 10, 'O'); c.line(11, 1, 2, 10, 'O')
code('percent', percent)
def toggle(c):
    c.disc(3, 5.5, 3, 'G'); c.disc(9, 5.5, 3, 'G'); c.r(3, 3, 9, 8, 'G'); c.disc(9, 5.5, 2.1, 'W')
code('toggle', toggle)
def sliders(c):
    for y, x, col in ((2, 7, 'B'), (6, 2, 'G'), (10, 8, 'R')):
        c.r(0, y, 11, y, 'L'); c.r(x, y - 1, x + 1, y + 1, col)
code('sliders', sliders)
def checkbox(c):
    c.r(0, 0, 11, 11, 'K'); c.r(1, 1, 10, 10, 'W'); c.line(2, 6, 4, 8, 'G'); c.line(3, 6, 5, 8, 'G'); c.line(4, 8, 9, 2, 'G'); c.line(5, 8, 10, 2, 'G')
code('checkbox', checkbox)
def menu(c):
    c.r(0, 0, 11, 11, 'B')
    for y in (2, 5, 8): c.r(2, y, 9, y + 1, 'W')
code('menu', menu)
def table(c):
    c.r(0, 1, 11, 10, 'K'); c.r(1, 2, 10, 3, 'B'); c.r(1, 4, 10, 9, 'W')
    c.r(4, 4, 4, 9, 'K'); c.r(7, 4, 7, 9, 'K'); c.r(1, 6, 10, 6, 'K')
code('table', table)
def trend(c, col='G', down=False):
    c.r(0, 0, 0, 11, 'K'); c.r(0, 11, 11, 11, 'K')
    pts = [(2, 9), (4, 6), (6, 7), (10, 2)] if not down else [(2, 2), (4, 5), (6, 4), (10, 9)]
    for a, b in zip(pts, pts[1:]):
        c.line(*a, *b, col); c.line(a[0], a[1] + 1, b[0], b[1] + 1, col)
    x, y = pts[-1]
    c.r(x - 2, y, x, y, col) if not down else c.r(x - 2, y, x, y, col)
code('trend', trend)
code('trenddown', lambda c: trend(c, 'R', True))
def podium(c):
    c.r(4, 2, 7, 11, 'Y'); c.r(0, 5, 3, 11, 'L'); c.r(8, 7, 11, 11, 'q')
    c.r(4, 2, 7, 2, 'W'); c.r(0, 5, 3, 5, 'W'); c.r(8, 7, 11, 7, 'n')
    c.r(5, 0, 6, 1, 'Y'); c.r(6, 4, 6, 9, 'D'); c.r(1, 7, 2, 7, 'k'); c.r(1, 9, 2, 9, 'k'); c.r(9, 9, 10, 9, 'N')
code('podium', podium)
def medal(c):
    c.line(2, 0, 5, 5, 'R'); c.line(3, 0, 6, 5, 'R'); c.line(9, 0, 6, 5, 'B'); c.line(8, 0, 5, 5, 'B')
    c.disc(5.5, 8.0, 3.7, 'D'); c.disc(5.5, 8.0, 2.8, 'Y'); c.r(5, 7, 6, 9, 'W')
code('medal', medal)
add('stamp', '''
....NNNN....
....NNNN....
.....NN.....
.....NN.....
..RRRRRRRR..
.RRRRRRRRRR.
.RRRRRRRRRR.
KKKKKKKKKKKK
............
rrrrrrrrrrrr
............
............''')

def atom(c):
    import math
    for a in (0, 60, 120):
        r = math.radians(a)
        for y in range(12):
            for x in range(12):
                dx, dy = x - 5.5, y - 5.5
                u, v = dx * math.cos(r) + dy * math.sin(r), -dx * math.sin(r) + dy * math.cos(r)
                f = (u / 5.6) ** 2 + (v / 2.2) ** 2
                if 0.55 < f < 1.15: c.p(x, y, 'B')
    c.disc(5.5, 5.5, 1.5, 'R')
code('atom', atom)
def pie(c):
    for y in range(12):
        for x in range(12):
            if (x - 5) ** 2 + (y - 6.5) ** 2 <= 4.9 ** 2 and not (x >= 5 and y <= 6): c.p(x, y, 'B')
            if (x - 6) ** 2 + (y - 5.5) ** 2 <= 4.9 ** 2 and x >= 6 and y <= 5: c.p(x, y, 'Y')
code('pie', pie)
add('cube', '''
.....ll.....
...llllll...
.llllllllll.
BBllllllllbb
BBBBllllbbbb
BBBBBllbbbbb
BBBBBBbbbbbb
BBBBBBbbbbbb
BBBBBBbbbbbb
.BBBBBbbbbb.
..BBBBbbbb..
....BBbb....''')
def brush(c):
    c.line(10, 0, 6, 4, 'N'); c.line(11, 1, 7, 5, 'N'); c.line(6, 5, 5, 6, 'L'); c.line(7, 6, 5, 8, 'L')
    c.disc(3.5, 8.0, 2.6, 'R'); c.r(0, 11, 7, 11, 'R')
code('brush', brush)
def palette(c):
    c.disc(5.5, 6.0, 5.5, 'n'); c.disc(8.0, 8.5, 1.4, '.')
    for x, y, col in ((2, 5, 'R'), (4, 2, 'Y'), (8, 3, 'B'), (9, 6, 'G')): c.r(x, y, x + 1, y + 1, col)
code('palette', palette)
def sort(c):
    for y, w, col in ((0, 12, 'B'), (3, 9, 'l'), (6, 6, 'C'), (9, 3, 'a')): c.r(0, y, w - 1, y + 1, col)
code('sort', sort)
def shuffle(c):
    c.line(1, 1, 8, 8, 'G'); c.line(2, 1, 9, 8, 'G'); c.r(8, 10, 10, 10, 'G'); c.r(10, 8, 10, 10, 'G'); c.r(9, 9, 9, 9, 'G')
    c.line(1, 10, 8, 3, 'B'); c.line(2, 10, 9, 3, 'B'); c.r(8, 1, 10, 1, 'B'); c.r(10, 1, 10, 3, 'B'); c.r(9, 2, 9, 2, 'B')
code('shuffle', shuffle)
def merge(c):
    c.line(2, 3, 5, 8, 'K'); c.line(3, 3, 6, 8, 'K'); c.line(9, 3, 6, 8, 'K'); c.line(8, 3, 5, 8, 'K')
    c.disc(2.5, 2.5, 2.0, 'O'); c.disc(9.0, 2.5, 2.0, 'B'); c.disc(5.5, 9.0, 2.2, 'G')
code('merge', merge)
def commit(c):
    c.r(0, 5, 11, 6, 'K'); c.disc(5.5, 5.5, 4.2, 'B'); c.disc(5.5, 5.5, 2.0, 'W')
code('commit', commit)
def diff(c):
    c.r(0, 0, 11, 11, 'K'); c.r(1, 1, 5, 10, 'p'); c.r(6, 1, 10, 10, 'E')
    for y, x0, x1 in ((3, 2, 4), (6, 2, 4), (8, 2, 3)): c.r(x0, y, x1, y, 'R')
    for y, x0, x1 in ((3, 7, 9), (5, 7, 9), (8, 7, 8)): c.r(x0, y, x1, y, 'G')
code('diff', diff)
def bandage(c):
    for y in range(12):
        for x in range(12):
            if abs((x + y) - 11) <= 2.2: c.p(x, y, 'n')
            if abs((x + y) - 11) <= 2.2 and abs(x - y) <= 2.0: c.p(x, y, 'W')
    for x, y in ((5, 5), (6, 6), (5, 6), (6, 5)): c.p(x, y, 'h')
    for x, y in ((2, 8), (3, 7), (8, 4), (9, 3)): c.p(x, y, 'N')
code('bandage', bandage)
def safe(c):
    c.r(0, 0, 11, 10, 'K'); c.r(1, 1, 10, 9, 'L'); c.disc(6.0, 5.0, 2.8, 'k'); c.disc(6.0, 5.0, 1.2, 'Y')
    c.r(2, 4, 2, 6, 'D'); c.r(1, 11, 2, 11, 'k'); c.r(9, 11, 10, 11, 'k'); c.p(6, 2, 'W'); c.p(6, 8, 'W'); c.p(3, 5, 'D')
code('safe', safe)
def finger(c):
    for rad in (2.0, 3.8, 5.6):
        for y in range(12):
            for x in range(12):
                d = ((x - 5.5) ** 2 + (y - 6.0) ** 2) ** 0.5
                if rad - 1.0 < d <= rad and y <= 9 and not (rad == 3.8 and x == 8 and y > 7): c.p(x, y, 'B')
    c.r(3, 7, 3, 11, 'B'); c.r(8, 8, 8, 11, 'B'); c.r(5, 8, 5, 11, 'l'); c.r(10, 7, 10, 9, 'B'); c.r(1, 8, 1, 10, 'l')
code('fingerprint', finger)
def idcard(c):
    c.r(0, 2, 11, 10, 'K'); c.r(1, 3, 10, 9, 'W'); c.r(2, 4, 4, 8, 'B'); c.disc(3.0, 5.5, 1.0, 'S'); c.r(2, 7, 4, 8, 'l')
    for y, x1 in ((4, 9), (6, 9), (8, 8)): c.r(6, y, x1, y, 'k')
code('idcard', idcard)
add('cart', '''
KK..........
.K..........
.KRRRRRRRRR.
.KRRRRRRRRR.
..RRRRRRRR..
..RRRRRRRR..
...RRRRRR...
...KKKKKK...
............
..LL....LL..
..LL....LL..
............''')
def card(c):
    c.r(0, 2, 11, 9, 'B'); c.r(0, 4, 11, 5, 'z'); c.r(1, 7, 3, 8, 'Y'); c.r(6, 7, 10, 7, 'W'); c.r(6, 8, 8, 8, 'W')
code('card', card)
add('receipt', '''
.WWWWWWWWWW.
.WkkkkkkWWW.
.WWWWWWWWWW.
.WkkkkkkkkW.
.WWWWWWWWWW.
.WkkkkkkWWW.
.WWWWWWWWWW.
.WkkkWWGGGW.
.WWWWWWWWWW.
.WWWWWWWWWW.
.WW.WW.WW.W.
.W..W..W..W.''')
add('truck', '''
............
WWWWWWWW....
WWWWWWWW....
WBBBBBBWOOO.
WWWWWWWWOLLO
WWWWWWWWOOOO
WWWWWWWWOOOO
WWWWWWWWOOOO
KKKKKKKKKKKK
..kk....kk..
.kkkk..kkkk.
..kk....kk..''')
add('send', '''
............
..........WW
........WWWW
......WWWWWW
BBBBBBBBBBBB
..BBBBBBBBB.
....llBBBB..
....lllBB...
....ll.B....
....l.......
............
............''')
def traffic(c):
    c.r(3, 0, 8, 11, 'k'); c.disc(5.5, 2.5, 1.7, 'R'); c.disc(5.5, 5.5, 1.7, 'D'); c.disc(5.5, 8.5, 1.7, 'g')
    c.p(5, 2, 'p')
code('traffic', traffic)
add('cone', '''
.....OO.....
....OOOO....
....OOOO....
...WWWWWW...
...WWWWWW...
..OOOOOOOO..
..OOOOOOOO..
.WWWWWWWWWW.
.WWWWWWWWWW.
.OOOOOOOOOO.
KKKKKKKKKKKK
KKKKKKKKKKKK''')
def bridge(c):
    c.r(0, 4, 11, 5, 'N'); c.r(0, 2, 0, 3, 'n'); c.r(5, 2, 6, 3, 'n'); c.r(11, 2, 11, 3, 'n')
    for y in range(12):
        for x in range(12):
            d = ((x - 5.5) ** 2 + (y - 11.0) ** 2) ** 0.5
            if 4.6 < d <= 5.7 and 6 <= y <= 9: c.p(x, y, 'L')
    c.r(0, 10, 11, 11, 'B'); c.r(2, 10, 3, 10, 'l'); c.r(8, 11, 9, 11, 'l'); c.r(0, 6, 0, 9, 'K'); c.r(11, 6, 11, 9, 'K')
code('bridge', bridge)
def building(c):
    c.r(2, 0, 9, 11, 'b')
    for y in (1, 3, 5, 7):
        for x in (3, 6): c.r(x, y, x + 1, y, 'Y' if (x + y) % 3 else 'a')
    c.r(5, 9, 6, 11, 'N')
code('building', building)
def door(c):
    c.r(2, 0, 9, 11, 'K'); c.r(3, 1, 8, 11, 'N'); c.r(4, 2, 7, 5, 'n'); c.r(4, 7, 7, 10, 'n'); c.r(4, 2, 7, 5, 'N'); c.r(5, 3, 6, 4, 'n')
    c.r(5, 8, 6, 9, 'n'); c.p(7, 6, 'Y')
code('door', door)
THUMB = '''
.....SS.....
....SSS.....
....SSS.....
BBBSSSSSSSS.
BBBSSSSSSSSS
BBBSSSSSSSSS
BBBSSSSSSSS.
BBBSSSSSSSS.
BBBSSSSSSS..
BBBSSSSSS...
............
............'''
add('thumbup', THUMB)
add('thumbdown', '\n'.join(MORE['thumbup'][::-1]).replace('B', 'R'))
add('cursor', '''
k...........
kk..........
kWk.........
kWWk........
kWWWk.......
kWWWWk......
kWWWWWk.....
kWWWWWWk....
kWWWWkkkk...
kWWkWWk.....
kWk.kWWk....
kk...kWWk...''')
def notebook(c):
    c.r(1, 0, 10, 11, 'B'); c.r(4, 1, 9, 10, 'W')
    for y in (1, 3, 5, 7, 9): c.r(0, y, 3, y, 'L')
    for y in (3, 5, 7): c.r(5, y, 8, y, 'l')
code('notebook', notebook)
add('fingerprint', '''
...BBBBBB...
..BB....BB..
.BB.BBBB.BB.
.B.BB..BB.B.
BB.B.BB.B.BB
B.BB.BB.BB.B
B.B.BB.B.B.B
B.B.B..B.B.B
..B.B.BB.B..
..B.BB.B.B..
..B..B.B....
.....B..B...''')
add('brush', '''
..........NN
.........NNN
........NNN.
.......NNN..
......NNN...
.....LLL....
....LLL.....
...RRR......
..RRRR......
.RRRRR......
RRRRR.......
RRR.........''')
add('traffic', '''
...kkkkkk...
...kRRRRk...
...kRRRRk...
...kkkkkk...
...kDDDDk...
...kDDDDk...
...kkkkkk...
...kGGGGk...
...kGGGGk...
...kkkkkk...
.....kk.....
....kkkk....''')
add('undo', '''
............
...B........
..BB........
.BBBBBBBB...
BBBBBBBBBB..
.BBB....BBB.
..BB.....BB.
.........BB.
........BBB.
..BBBBBBBB..
...BBBBBB...
............''')
add('broom', '''
.........NN.
........NN..
.......NN...
......NN....
.....NN.....
....YYYY....
...YYYYYY...
..YYYYYYYY..
..YDYDYDYY..
.YYDYDYDYYY.
.YYDYDYDYYY.
.YY.D.D.D.Y.''')
add('snowflake', '''
.....CC.....
..C..CC..C..
...C.CC.C...
....CCCC....
CCC.CCCC.CCC
CCCCCCCCCCCC
CCC.CCCC.CCC
....CCCC....
...C.CC.C...
..C..CC..C..
.....CC.....
............''')
add('spider', '''
k..........k
.k...kk...k.
..k.kkkk.k..
k.kkkRRkkk.k
.kkkkkkkkkk.
k.kkkkkkkk.k
..k.kkkk.k..
.k...kk...k.
k..........k
............
............
............''')
def pie2(c):
    for y in range(12):
        for x in range(12):
            d = ((x - 5.5) ** 2 + (y - 6.0) ** 2) ** 0.5
            if d > 5.2: continue
            if x >= 6 and y <= 5: c.p(x + 1 if x < 11 else x, y - 1 if y > 0 else y, 'Y')
            elif x - 5.5 < 0 and y - 6.0 < 0 or (x < 6 and y <= 5): c.p(x, y, 'G')
            elif x >= 6: c.p(x, y, 'B')
            else: c.p(x, y, 'R')
code('pie', pie2)


# Redrawn by Opus and checked by the recognition eval (evals/recognize/icons_improve.js, then a re-score with the
# icon's context and 3 pooled crowds). Each replaces the earlier drawing of the same name. Score: share of people
# the eval predicts would name the intended idea, before -> after.
# atom: 69% -> 91%
add('atom', '''
.YY......CC.
YYYC....C..C
Y...C..C...C
.C...CC...C.
..C.C..C.C..
...C.RR.C...
...C.RR.C...
..C.C..C.C..
.C...CC...C.
C...C..C...Y
C..C....CYYY
.CC......YY.''')
# bookmark: 61% -> 90%
add('bookmark', '''
..WWWWWWWW..
..W......W..
..W......W..
..W......W..
..W......W..
..W......W..
..W......W..
..W......W..
..W......W..
..W..WW..W..
..W.W..W.W..
..WW....WW..''')
# brain: 4% -> 84%
add('brain', '''
............
..pppppppp..
.pprrrpprrp.
pprppprrpppp
pppprpppprrp
prrrprrrpppp
ppppppppprrp
prrrpprrrppp
.pppprpppppp
..pppppprrp.
......ppp...
............''')
# brush: 6% -> 91%
add('brush', '''
NN..........
NNN.........
.NNN........
..NNN.......
...NNLL.....
....LLLL....
.....LLyy...
......yyyy..
.......yyBB.
........BBB.
..BBBBBBBB..
BBBBBBB.....''')
# commit: 48% -> 62%
add('commit', '''
............
............
............
....GGGG....
...GG..GG...
KKGG....GGKK
KKGG....GGKK
...GG..GG...
....GGGG....
............
............
............''')
# cube: 11% -> 96%
add('cube', '''
...aaaaaaaaa
..aaaaaaaaab
.aaaaaaaaabb
BBBBBBBBBbbb
BBBBBBBBBbbb
BBBBBBBBBbbb
BBBBBBBBBbbb
BBBBBBBBBbbb
BBBBBBBBBbbb
BBBBBBBBBbb.
BBBBBBBBBb..
BBBBBBBBB...''')
# database: 69% -> 94%
add('database', '''
..llllllll..
.llllllllll.
.BBllllllBB.
.BBBBBBBBBB.
.bBBBBBBBBb.
.BbbbbbbbbB.
.BBBBBBBBBB.
.bBBBBBBBBb.
.BbbbbbbbbB.
.BBBBBBBBBB.
.bBBBBBBBBb.
..bbbbbbbb..''')
# diff: 67% -> 83%
add('diff', '''
............
rrrrr..ggggg
rrrrr..ggggg
rrrrr..ggggg
rrrrr..ggWgg
rWWWr..gWWWg
rrrrr..ggWgg
rrrrr..ggggg
rrrrr..ggggg
rrrrr..ggggg
............
............''')
# fingerprint: 0% -> 43%
add('fingerprint', '''
....WWWW....
..WW....WW..
.W...WW...W.
W..WW..WW..W
W.W..WW..W.W
W.W.W..W.W.W
W.W.W.WW.W.W
..W.W.W..W.W
W.W.W.W.W..W
W...W.W.W.W.
..W..W..W...
...W...W....''')
# idcard: 56% -> 94%
add('idcard', '''
............
.bbbbbbbbbb.
baaaaaaaaaab
baNNaaaaaaab
baSSababbaab
baSSabababab
baBBabababab
baBBababbaab
baaaaaaaaaab
bakkkkkkkkab
.bbbbbbbbbb.
............''')
# laptop: 51% -> 89%
add('laptop', '''
............
............
..LLLLLLLL..
..LCCCCCCL..
..LCCCCCCL..
..LCCCCCCL..
..LCCCCCCL..
..LLLLLLLL..
hhhhhzzhhhhh
.KKKKKKKKKK.
............
............''')
# link: 40% -> 91%
add('link', '''
.WWW........
WW.WW.......
WW..WW......
.WW..WW.....
..WW..WW....
...WWLLW....
...LLWW.L...
....LL..LL..
.....LL..LL.
......LL..LL
.......LL.LL
........LLL.''')
# microphone: 34% -> 100%
add('microphone', '''
....KKKK....
...KLLLLK...
...KkkkkK...
...KLLLLK...
...KkkkkK...
...KLLLLK...
.L..KKKK..L.
.L........L.
..L......L..
...LLLLLL...
.....LL.....
...LLLLLL...''')
# network: 29% -> 84%
add('network', '''
CC........CC
CCK......KCC
...K....K...
....K..K....
....CCCC....
CCKKCCCCKKCC
CCKKCCCCKKCC
....CCCC....
....K..K....
...K....K...
CCK......KCC
CC........CC''')
# package: 38% -> 84%
add('package', '''
............
qqqqqqqqqqqq
nnnnnDDnnnnn
nnnnnDDnnnnn
nnnnnDDnnnnn
nnnnnnnnnnnn
nWWWWWnnnnnn
nWkWkWnnnnnn
nWkWkWnnnnnn
nWWWWWnnnnnn
nnnnnnnnnnnn
qqqqqqqqqqqq''')
# palette: 0% -> 100%
add('palette', '''
............
..nnnnnnnn..
.nRRnnnnYYn.
nnRRnnnnYYnn
nnnnnnnnnnnn
nBBnnn..nGGn
nBBnnn..nGGn
nnnnnnnnnnnn
nnPPnnnnOOnn
.nPPnnnnOOn.
..nnnnnnnn..
............''')
# paperclip: 0% -> 97%
add('paperclip', '''
....WWWWW...
...W.....W..
...W.WWW.W..
...W.W.W.W..
...W.W.W.W..
...W.W.W.W..
...W.W.W.W..
...W.W.W.W..
...W.W...W..
...W.W...W..
.....W...W..
......WWW...''')
# pin: 63% -> 97%
add('pin', '''
....RRRR....
..RRRRRRRR..
..RRR..RRR..
.RRR....RRR.
.RRR....RRR.
..RRR..RRR..
..RRRRRRRR..
...RRRRRR...
....RRRR....
.....RR.....
..kkkRRkkk..
...kkkkkk...''')
# podium: 6% -> 100%
add('podium', '''
...YYYYYY...
.YYYYYYYYYY.
.Y.YYYYYY.Y.
..YYYYYYYY..
.....YY.....
....YYYY....
....WWWW....
....WWWW....
KKKKWWWW....
KKKKWWWWkkkk
KKKKWWWWkkkk
KKKKWWWWkkkk''')
# send: 12% -> 96%
add('send', '''
............
......B.....
......BB....
......BBB...
BBBBBBBBBB..
BBBBBBBBBBB.
BBBBBBBBBBB.
BBBBBBBBBB..
......BBB...
......BB....
......B.....
............''')
# shuffle: 67% -> 98%
add('shuffle', '''
.........W..
WW.......WW.
WWW....WWWWW
..W...WW.WW.
.....WW..W..
....WW......
...WW.WW....
..WW...WW.W.
WWW.....WWW.
WW......WWWW
.........WW.
.........W..''')
# sort: 10% -> 100%
add('sort', '''
.WWW.....Y..
W...W....Y..
WWWWW....Y..
W...W....Y..
W...W....Y..
.........Y..
.........Y..
WWWWW....Y..
...W.....Y..
..W....YYYYY
.W......YYY.
WWWWW....Y..''')
# test: 43% -> 99%
add('test', '''
WWWWWWWWWWWW
W..........W
W.........GW
W........GGW
W.......GG.W
WG.....GG..W
WGG...GG...W
W.GG.GG....W
W..GGG.....W
W...G......W
W..........W
WWWWWWWWWWWW''')
# toggle: 39% -> 90%
add('toggle', '''
............
.GGGGGGGWWW.
GGGGGGGWWWWW
GGGGGGGWWWWW
.GGGGGGGWWW.
............
............
.WWWkkkkkkk.
WWWWWkkkkkkk
WWWWWkkkkkkk
.WWWkkkkkkk.
............''')
# umbrella: 7% -> 94%
add('umbrella', '''
.....K......
...BBBBB....
.BBBBBBBBB..
BBBBBBBBBBB.
BBBBBBBBBBB.
B..BBKBB..B.
.....K......
.....K......
.....K......
.....K......
.....K..K...
......KK....''')
# wrench: 2% -> 93%
add('wrench', '''
......KK....
.....KLLK...
.....KLLKYYY
.....KLLKKYK
....KLLLLLLK
...KLLLLLKK.
..KLLLK.....
.KLLLK......
KLLLK.......
KLLK........
.KK.........
............''')
