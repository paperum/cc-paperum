import type { Canvas } from './canvas.js'
export const DEF: number
export const colorOf: (c: string) => number | string
export const bgOf: (c: string) => number
export const hex: (n: number | string) => string | undefined
export type Span = { text: string; c: string }
export function rows(cv: Canvas): Span[][]
