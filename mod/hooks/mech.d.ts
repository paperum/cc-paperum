import type { Canvas } from './canvas.js'
export type Mech = { title: string; point: string; facts: string[]; parts: object[]; pipes: string[][]; beats: object[]; notes: string[]; here?: string; show?: 'motion' | 'still' | 'none'; isNew?: boolean }
export type MechInput = { task: string; steps?: string[]; answer?: string; history?: string[]; whole?: boolean; part?: { label: string; files?: string[] } }
export const MECH_W: number
export const MECH_H: number
export const mechSystem: string
export function mechPrompt(a: MechInput): string
export function mechRepairPrompt(a: MechInput, lastJson: string, problems: string[]): string
export function fitMech(text: string, map?: boolean): Mech
export function mapPrompt(a: MechInput): string
export function fitMap(text: string): Mech
export function checkMech(m: Mech, o?: { done?: boolean }): string[]
export function mechFrames(m: Mech): number
export function mechScene(cv: Canvas, t: number, m: Mech): void
export function mechCoverPrompt(a: MechInput, m: Mech, links?: string[]): string
export function fitCover(text: string): { links: string[]; problems: string[] }
export function keepSourced(m: Mech, source: string): Mech
export function mechShowPrompt(a: MechInput): string
export function fitShow(text: string): 'motion' | 'still' | 'none'
