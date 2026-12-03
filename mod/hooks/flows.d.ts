import type { Canvas } from './canvas.js'
export const FLOW_SYMBOLS: [string, [string, string][]][]
export const FLOW_FAMILIES: [string, string, string, number, number, string[]][]
export const FLOW_SESSION: string[]
export const FLOW_BATCH: number
export const FLOWS_H: number
export const ASK_WORDS: number
export function askPrompt(text: string): string
export function flowTile(n: number): [string, string]
export function ink(cv: Canvas, x: number, y: number, s: string): number
export function flowsPrompt(rows: string[], first?: number): string
export function fitFlowLines(text: string, first: number, last: number): { lines: [number, string, number][]; next: number }
export function flowStep(tool: string, f: Record<string, unknown>, failed: boolean): string
export function flowRows(jsonl: string): string[]
export function flowReader(): { add(text: string): void; rows(): string[] }
type Batch = { lines: [number, string, number?][]; first: number; last: number; asks?: { at: number; text: string }[] }
export function nowCanvas(w: number, batch: Batch | null): Canvas
export function flowsCanvas(w?: number, batch?: Batch | null): Canvas
