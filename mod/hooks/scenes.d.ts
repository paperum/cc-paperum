import type { Canvas } from './canvas.js'
export const scenes: Record<string, (cv: Canvas, t: number, params: object) => void>
