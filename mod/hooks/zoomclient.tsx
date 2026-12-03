// The ZOOM picture as a Client (surface module). It runs its own frame clock on the drawing thread, so a frame
// of the picture does not run the hooks module's ui.render, and the rest of the pane is not sent again.
// The hooks module sends the story and says when to play. This module posts { done: epoch } when the picture
// and its rest have played.
import type { ClientModule, JsonValue } from 'claude-code'
import { Canvas } from './canvas.js'
import { bgOf, colorOf, hex, rows } from './cells.js'
import { mechFrames, mechScene, MECH_H, MECH_W } from './mech.js'
import type { Mech } from './mech.js'

const TICK_MS = 50

export type ZoomProps = {
  story: Mech
  zh: number // rows of the region: the picture's rows, then its caption row
  play: boolean // true: play from frame 0 (again when epoch changes); false: show frame `at`
  at: number // the frame shown while not playing
  epoch: number // a new value starts the play again
  rest: number // frames the end frame rests after the play, before { done } is posted
}
type Live = { epoch: number; play: boolean; props: ZoomProps; n: number; posted: boolean }
type State = { live: Live; k: number }

const Zoom: ClientModule<JsonValue, State> = (raw, s) => {
  const p = raw as unknown as ZoomProps
  const { Box, Text } = s.elements
  let live = s.state?.live
  if (!live) {
    const made: Live = { epoch: p.epoch, play: p.play, props: p, n: 0, posted: false }
    live = made
    let k = 0
    s.setState({ live: made, k })
    s.every(TICK_MS, () => {
      if (!made.props.play) return
      const frames = mechFrames(made.props.story)
      if (made.n < frames + made.props.rest) {
        made.n++
        // Only the frames that move are drawn again; the rest on the end frame draws nothing.
        if (made.n <= frames) s.setState({ live: made, k: ++k })
      } else if (!made.posted) {
        made.posted = true
        s.post({ done: made.epoch })
      }
    })
  }
  live.props = p
  if (live.epoch !== p.epoch || live.play !== p.play) {
    live.epoch = p.epoch
    live.play = p.play
    live.n = 0
    live.posted = false
  }
  const frames = mechFrames(p.story)
  const f = p.play ? Math.min(live.n, frames) : p.at
  const cv = new Canvas(MECH_W, MECH_H)
  mechScene(cv, Math.min(1, f / frames), p.story)
  // The same rows the page takes: the picture's rows, then the caption row.
  const out = new Canvas(MECH_W, p.zh)
  for (let y = 0; y < p.zh - 1; y++) out.g[y] = cv.g[y]!
  out.g[p.zh - 1] = cv.g[MECH_H - 1]!
  return (
    <Box flexDirection="column">
      {rows(out).map((spans, y) => (
        <Text key={String(y)} wrap="clip">
          {spans.map((sp, i) => {
            const w = sp.c.split(' ')
            return <Text key={String(i)} color={hex(colorOf(sp.c))} backgroundColor={hex(bgOf(sp.c))} bold={w.includes('bold')} dimColor={w.includes('dim')}>{sp.text}</Text>
          })}
        </Text>
      ))}
    </Box>
  )
}

export default Zoom
