export type KeyStep = { kind: 'test' | 'build' | 'error' | 'commit' | 'new'; line: string }
export function outcome(text?: string, isError?: boolean): { ok: boolean; why: string }
export function milestones(): {
  see(tool: string, input?: Record<string, unknown>, r?: { text?: string; isError?: boolean; isReadOnly?: boolean }): KeyStep | undefined
  keys(): string[]
}
