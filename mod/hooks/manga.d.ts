import type { Canvas } from './canvas.js'
export type Panel = { text: string; weight: number; who?: 'you' | 'cc'; right?: boolean; twist?: boolean }
export type Manga = { panels: Panel[] }
export function mangaScene(cv: Canvas, t: number, page: Manga, play?: boolean): void
export function mangaPrompt(a: { history?: string[]; task?: string; answer?: string }): string
export function fitManga(text: string): Manga
