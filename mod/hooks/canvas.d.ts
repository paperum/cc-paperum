export class Canvas {
  constructor(w?: number, h?: number)
  w: number
  h: number
  g: [string, string][][]
  put(x: number, y: number, s: string, c?: string): void
}
/** True for an emoji, which a terminal draws two cells wide. */
export function isWide(ch: string): boolean
