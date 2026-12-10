import type { Mech } from './mech.js'
import type { Canvas } from './canvas.js'
export const PAGE_W: number
export const PAGE_H: number
export const ZOOM_X: number
export const ACCENTS: number[]
export const accent: { n: number; fg: string; on: string }
export function setAccent(n: number | string): void
export function pageHeight(zoomRows?: number, top?: number): number
export function zoomRows(draw: (c: Canvas, t: number) => void): number
export function partOf(whole: Mech | undefined, step: string): string | undefined
export function plainStep(tool: string, f: Record<string, unknown>): string
export function doingScene(cv: Canvas, doing: string[], drawing: boolean, state?: string, tick?: number): void
export function busiestPart(whole: Mech | undefined, changed?: string[]): string | undefined
export function sameThing(a: string, b: string): boolean
export function waitScene(cv: Canvas, part: string, drawing: boolean, tick?: number): void
export type Page = { cols?: number; whole?: Mech; tasks?: string[]; changed?: string[]; title?: string; step?: string; note?: string; zoom?: boolean; drawWhat?: (c: Canvas) => void; drawZoom?: (c: Canvas) => void; zoomTitle?: string; zoomPoint?: string; zoomFacts?: string[]; zoomCaption?: boolean; memeReady?: boolean; whatSize?: { w: number; h: number } }
export function pageScene(cv: Canvas, page: Page): void
export function pageLayout(page: Page): { ww: number; wh: number; wx: number; sx: number; sw: number; top: number }
