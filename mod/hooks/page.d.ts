import type { Mech } from './mech.js'
import type { Canvas } from './canvas.js'
export const PAGE_W: number
export const PAGE_H: number
export const ZOOM_TOP: number
export function pageHeight(zoomRows?: number): number
export function zoomRows(draw: (c: Canvas, t: number) => void): number
export function partOf(whole: Mech | undefined, step: string): string | undefined
export function shortStep(step: string): string
export function plainStep(tool: string, f: Record<string, unknown>): string
export function doingScene(cv: Canvas, doing: string[], drawing: boolean, state?: string, tick?: number): void
export function busiestPart(whole: Mech | undefined, changed?: string[]): string | undefined
export function sameThing(a: string, b: string): boolean
export function waitScene(cv: Canvas, part: string, drawing: boolean, tick?: number): void
export type PlanItem = { id: string; text: string; status: string }
export function pageScene(cv: Canvas, page: { whole?: Mech; tasks?: string[]; changed?: string[]; mapBusy?: boolean; plan?: PlanItem[]; doing?: string[]; state?: string; title?: string; step?: string; stepText?: string; note?: string; zoom?: boolean; drawWhat?: (c: Canvas) => void; flow?: number; drawZoom?: (c: Canvas) => void; zoomTitle?: string; zoomCaption?: boolean; memeReady?: boolean }): void
