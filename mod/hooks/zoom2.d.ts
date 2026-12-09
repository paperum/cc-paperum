import type { Mech, MechInput } from './mech.js'
export const ZOOM2_DRAW: { model: string; ms: number; tokens: number }
export function zoom2Prompt(a: MechInput): string
export function zoom2RepairPrompt(a: MechInput, lastJson: string, problems: string[]): string
export function fitZoom2(text: string): Mech & { readOrder?: boolean }
