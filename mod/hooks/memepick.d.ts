import type { MemeStory } from './memestory.js'
type Input = { task: string; answer?: string; steps?: string[] }
export function room(key: string): unknown
export function memePickPrompt(a: Input, only?: string): string
export function fitPick(text: string, source: string, only?: string): MemeStory
