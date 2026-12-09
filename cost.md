# What cc-paperum costs

Written by the mod itself. It counts the tokens of every model call the pane makes and prices them at list price.

- Session started: 2026-12-04 10:22 (UTC). Updated: 2026-12-04 10:23 (UTC).
- Calls: 11. Tokens in: 11.8k. Tokens out: 2.6k.
- **Total: $0.05** at list price.

| Kind | What it is | Calls | $ |
|---|---|---|---|
| flows | NOW block: families of work, one batch of steps every 30 s | 4 | $0.05 |
| ask | NOW block: the person's asks in short | 7 | $0.0037 |

## How it is priced

- Models: Opus for `product`; Sonnet for `scene`, `flows` and `ask`; Haiku for the rest.
- Haiku 5.5 per 1M tokens: $0.1 in, $0.5 out, cache read $0.01, cache write $0.125.
- Sonnet 5.5 per 1M tokens: $2 in, $10 out, cache read $0.1, cache write $2.5.
- Opus 5.5 per 1M tokens: $4 in, $20 out, cache read $0.2, cache write $5.
- On a claude.ai login nothing is billed. This is the list price, not a bill.
- The count covers this session. A new session starts again from 0.
