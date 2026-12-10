// The page as one SVG picture, for the desktop app only (NJJ-122). Text rows there had gaps between
// lines and could not shrink to the panel; a picture has no gaps and scales to the panel's width.
// The terminal never calls this file.
import { bgOf, colorOf, hex } from './cells.js'

const CW = 6 // a cell's width in the picture's own units
const CH = 12 // a cell's height: the rows touch, so solid blocks have no gaps
const FONT = 10 // a monospaced face at this size is about CW wide
// The terminal's ANSI names, as fixed colors that read on light and dark.
const ANSI = { red: '#d04848', green: '#2f9e44', yellow: '#c08a10', cyan: '#2f8fb0', magenta: '#a060c0', blue: '#4070d0' }
const esc = (s) => s.split('&').join('&amp;').split('<').join('&lt;').split('>').join('&gt;')
// A fill: a fixed color, else a class that follows the app's light or dark look.
const fillOf = (v, cls) => {
  if (v === undefined) return ` class="${cls}"`
  if (ANSI[v]) return ` fill="${ANSI[v]}"`
  if (v.startsWith('#')) return ` fill="${v}"`
  return ` class="${cls}"` // a Claude Code theme key: the theme's own block color
}

export function svgPage(cv) {
  const out = []
  for (let y = 0; y < cv.g.length; y++) {
    const row = cv.g[y]
    // Backgrounds first, as runs of one color.
    let x = 0
    while (x < row.length) {
      const b = hex(bgOf(row[x][1]))
      let e = x + 1
      while (e < row.length && hex(bgOf(row[e][1])) === b) e++
      if (b !== undefined) out.push(`<rect x="${x * CW}" y="${y * CH}" width="${(e - x) * CW}" height="${CH}"${fillOf(b, 'k')}/>`)
      x = e
    }
    // Then the text, as runs of one look. The empty second cell of a wide character is skipped.
    x = 0
    while (x < row.length) {
      const c = row[x][1]
      let e = x
      let s = ''
      // A run ends after a wide character, so the text after it starts at its own cell.
      while (e < row.length && row[e][1] === c) {
        const ch = row[e][0]
        e++
        if (ch === '') break
        s += ch
      }
      if (s.trim()) {
        const w = c.split(' ')
        const look = (w.includes('bold') ? ' font-weight="bold"' : '') + (w.includes('dim') ? ' opacity=".55"' : '')
        out.push(`<text x="${x * CW}" y="${y * CH + CH - 3}"${fillOf(hex(colorOf(c)), 't')}${look}>${esc(s)}</text>`)
      }
      x = e
    }
  }
  const W = cv.w * CW
  const H = cv.g.length * CH
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" font-family="Menlo,SF Mono,monospace" font-size="${FONT}" xml:space="preserve">` +
    '<style>.t{fill:#222}.k{fill:#ddd}@media (prefers-color-scheme:dark){.t{fill:#ddd}.k{fill:#444}}</style>' +
    out.join('') + '</svg>'
}
