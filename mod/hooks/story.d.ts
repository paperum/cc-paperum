import type { Canvas } from './canvas.js'
export type Story = { title: string; point: string; nodes: object[]; edges: string[][]; beats: object[] }
export const storySystem: string
export function storyPrompt(a: { task: string; steps?: string[]; answer?: string }): string
export function fitStory(text: string): Story
export function storyFrames(story: Story): number
export function storyScene(cv: Canvas, t: number, story: Story): void
