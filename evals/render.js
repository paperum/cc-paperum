import { Canvas, paint } from '../mod/hooks/canvas.js';
import { scenes } from '../mod/hooks/scenes.js';

export const W = 64;
export const H = 7;
export const LINES = H + 2;

/** One frame as an array of text lines. A spec is { scene, prompt, point, params }. */
export function frame(spec, t, { color = true, bare = false } = {}) {
  const draw = scenes[spec.scene];
  if (!draw) throw new Error(`unknown scene "${spec.scene}". Known: ${Object.keys(scenes).join(', ')}`);
  const cv = new Canvas(W, H);
  draw(cv, t, spec.params || {});
  const body = cv.lines(color);
  if (bare) return body;
  const title = '▸ ' + [...(spec.prompt || spec.scene)].slice(0, W - 2).join('');
  return [paint(title, 'bold', color), ...body, paint('  ' + (spec.point || ''), t > 0.8 ? 'bold yellow' : 'dim', color)];
}

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

/** Plays specs one after another, redrawing the same 9 lines in place. */
export async function play(specs, { loops = 1, fps = 20, secs = 4.5, hold = 1.2, out = process.stdout } = {}) {
  const n = Math.round(fps * secs);
  let first = true;
  const restore = () => out.write('\x1b[?25h');
  const onInt = () => {
    restore();
    process.exit(130);
  };
  process.on('SIGINT', onInt);
  out.write('\x1b[?25l');
  try {
    for (const spec of specs) {
      for (let l = 0; l < loops; l++) {
        for (let i = 0; i <= n; i++) {
          const lines = frame(spec, i / n);
          out.write((first ? '' : `\x1b[${LINES}A`) + lines.map((s) => '\x1b[2K' + s).join('\n') + '\n');
          first = false;
          await sleep(1000 / fps);
        }
        await sleep(hold * 1000);
      }
    }
  } finally {
    restore();
    process.off('SIGINT', onInt);
  }
}

/** Still frames, for places that cannot animate (pipes, the CC transcript). */
export function storyboard(spec, { n = 3, color = false, bare = false } = {}) {
  const ts = n === 1 ? [1] : Array.from({ length: n }, (_, i) => 0.2 + (0.8 * i) / (n - 1));
  return ts.map((t) => frame(spec, t, { color, bare }).join('\n')).join('\n' + '┄'.repeat(W) + '\n');
}
