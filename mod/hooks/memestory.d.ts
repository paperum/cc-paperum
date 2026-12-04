import type { Canvas } from './canvas.js'
// A task told as meme pictures: one panel per step. labels: [x, y, text, tone] with x and y as parts of the picture.
export type MemeStory = { title: string; point: string; template?: string; panels: { pic: string; big: string; tone: string; say: string[]; labels: [number, number, string, string][]; words: string[] }[] }
export const STORY_W: number, STORY_H: number
export const SAMPLE_STORY: MemeStory
export function memeStoryStill(s: MemeStory, w?: number, h?: number): Canvas
