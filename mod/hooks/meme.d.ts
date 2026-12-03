import type { Canvas } from './canvas.js'
export type Meme = { template: string; title: string; point: string; slots: { emoji: string; label: string }[]; beats: object[] }
export const SCENES: Record<string, [string, string, number, number]>
export function memePrompt(a: { task: string; answer?: string; steps?: string[] }): string
export function fitMeme(text: string): Meme
export function memeFrames(m: Meme): number
export function memeScene(cv: Canvas, t: number, m: Meme): void
