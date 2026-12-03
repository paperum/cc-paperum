import type { Canvas } from './canvas.js'
// A WHAT picture: the old kind has frames; the flow kind (2026-12-03) is one picture with a path through it.
export type Product = { title: string; frames?: { rows: string[]; say: string }[]; rows?: string[]; path?: { at: string; x: number; y: number; w: number; say: string }[] }
export const PROD_W: number
export const PROD_H: number
type Input = { task: string; steps?: string[]; answer?: string; history?: string[]; files?: string[] }
export function productPrompt(a: Input): string
export function productFlowPrompt(a: Input): string
export function fitProduct(text: string): Product
export function fitProductFlow(text: string): Product
export function productFrames(p: Product): number
export function productScene(cv: Canvas, f: number, p: Product): void
