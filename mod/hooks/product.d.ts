import type { Canvas } from './canvas.js'
// A WHAT picture: one picture with a path through it.
export type Product = { title: string; rows: string[]; path: { at: string; x: number; y: number; w: number; say: string; sign?: string }[]; paint?: { at: string; color: string }[] }
export const PROD_W: number
export const PROD_H: number
type Input = { task: string; steps?: string[]; answer?: string; history?: string[]; files?: string[] }
export function productFlowPrompt(a: Input): string
export function fitProductFlow(text: string): Product
export function refitProduct(p: Product): Product
export function productFrames(p: Product): number
export function productSize(p: Product): { w: number; h: number }
export function productScene(cv: Canvas, f: number, p: Product): void
