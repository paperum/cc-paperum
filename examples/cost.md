# What cc-paperum costs

Written by the mod itself. It counts the tokens of every model call the pane makes and prices them at list price.

- Session started: 2026-12-04 10:22 (UTC). Updated: 2026-12-04 10:22 (UTC).
- Calls: 35. Tokens in: 45.6k. Tokens out: 9.4k.
- **Total: $0.08** at list price.

| Kind | What it is | Calls | $ |
|---|---|---|---|
| picture | task picture: draw, choose moving or still, repair | 12 | $0.0043 |
| map | whole map of the session | 2 | $0.0006 |
| check | check of a picture against the source | 7 | $0.0010 |
| flows | NOW block: families of work, one batch of steps every 30 s | 7 | $0.04 |
| scene | real meme picture of the main change, shown after the picture | 4 | $0.0079 |
| product | WHAT picture: the product as its user sees it | 2 | $0.03 |
| comic | session comic when a turn ends | 1 | $0.0001 |

## How it is priced

- Models: Opus for `product`; Sonnet for `scene`, `flows` and `ask`; Haiku for the rest.
- Haiku 5.5 per 1M tokens: $0.1 in, $0.5 out, cache read $0.01, cache write $0.125.
- Sonnet 5.5 per 1M tokens: $2 in, $10 out, cache read $0.1, cache write $2.5.
- Opus 5.5 per 1M tokens: $4 in, $20 out, cache read $0.2, cache write $5.
- On a claude.ai login nothing is billed. This is the list price, not a bill.
- The count covers this session. A new session starts again from 0.
