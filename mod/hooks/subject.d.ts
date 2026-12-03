import type { Canvas } from './canvas.js'
export function frame(cv: Canvas, x: number, y: number, w: number, h: number, cap: string, o?: object): void
export function big(cv: Canvas, x: number, y: number, s: string, c?: string): number
export function subjectScene(cv: Canvas, t: number, pages: object[][]): void
