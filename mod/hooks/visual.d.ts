import type { Canvas } from './canvas.js'
export function bigWidth(s: string): number
export function big(cv: Canvas, x: number, y: number, s: string, c?: string): number
export function chip(cv: Canvas, x: number, y: number, text: string, color?: string): number
export function stamp(cv: Canvas, x: number, y: number, ok: boolean, p?: number): void
export function arrow(cv: Canvas, x: number, y: number, len: number, p?: number, c?: string): void
export function down(cv: Canvas, x: number, y: number, h: number, p?: number, c?: string): void
export function flow(cv: Canvas, x: number, y: number, nodes: [string, string][], p?: number, gap?: number): void
export function bars(cv: Canvas, x: number, y: number, w: number, rows: { label: string; value: number; max: number; color: string; text?: string }[], p?: number, labelW?: number): void
export function counter(cv: Canvas, x: number, y: number, n: number, p?: number, c?: string, fmt?: (v: number) => string): number
export function icon(cv: Canvas, x: number, y: number, kind: 'doc' | 'table' | 'person' | 'model' | 'board' | 'game', c?: string, mark?: string): void
export function burst(cv: Canvas, x: number, y: number, w: number, gap: number, p?: number, rows?: number): void
export function say(cv: Canvas, x: number, y: number, s: string, p?: number, c?: string): void
