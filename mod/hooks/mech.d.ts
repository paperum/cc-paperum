import type { Canvas } from './canvas.js'
export type Mech = { template?: string; title: string; point: string; facts: string[]; parts: object[]; pipes: string[][]; beats: object[]; notes: string[]; here?: string; show?: 'motion' | 'still' | 'none'; isNew?: boolean; cartoon?: { rows: string[]; colors: string[]; col: number; row: number } }
export type MechInput = { task: string; steps?: string[]; keys?: string[]; answer?: string; history?: string[]; whole?: boolean; part?: { label: string; files?: string[] }; what?: { title: string; stops: string[] } }
export const MECH_W: number
export const MECH_H: number
export const mechSystem: string
export function mechPrompt(a: MechInput): string
export function mechRepairPrompt(a: MechInput, lastJson: string, problems: string[]): string
export function fitMech(text: string, map?: boolean): Mech
export function mapPrompt(a: MechInput): string
export function fitMap(text: string): Mech
export function repeatsWhat(m: Mech, what?: { title: string; stops: string[] }): string[]
export function checkMech(m: Mech, o?: { done?: boolean }): string[]
export function mechFrames(m: Mech): number
export function mechScene(cv: Canvas, t: number, m: Mech): void
export function mechCoverPrompt(a: MechInput, m: Mech, links?: string[]): string
export function fitCover(text: string): { links: string[]; problems: string[] }
export function keepSourced(m: Mech, source: string): Mech
export function mechShowPrompt(a: MechInput): string
export function fitShow(text: string): 'motion' | 'still' | 'none'

export const TEMPLATES: Record<string, { roles: string[]; shape: string; use: string; cells: Record<string, [number, number]> | ((has: Set<string>) => Record<string, [number, number]>); seqs: string[][]; pack?: string[][] }>
