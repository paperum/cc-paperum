// What cc-paperum keeps for the session, so a reload of the mod does not lose it.
// The cost of the mod's own model calls this session, at list price.
export type Cost = { calls: number; tokIn: number; tokOut: number; usd: number; by: Record<string, { calls: number; usd: number }> }
export type Saved = { history: string[]; task: string; cost?: Cost; comic?: { panels: { text: string; weight: number; who?: 'you' | 'cc'; right?: boolean; twist?: boolean }[] }; big?: { story: object; secs: string }; zoom?: { story: object; secs: string; pick?: object }; tasks?: string[]; flows?: { lines: [number, string, number][]; oldest: number; at: number; last: number; asks: { at: number; text: string }[] }; product?: { title: string; frames?: { rows: string[]; say: string }[]; rows?: string[]; path?: { at: string; x: number; y: number; w: number; say: string }[] } }

declare module 'claude-code' {
  interface PluginState {
    'cc-paperum': { saved: Saved }
  }
}
