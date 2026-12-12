# cc-paperum

**See what your AI agent is doing, without reading the code.**

A Claude Code mod. It draws small moving panels beside the chat that explain what the current task is doing. It uses terminal text cells only, so it works in Apple Terminal.

**Created and maintained by Ran Tene.**

cc-paperum is an independent open-source project created and maintained by Ran Tene.

> Not affiliated with Anthropic. See [NOTICE.md](NOTICE.md).

You do not need to read source code to follow your agent. You watch a small picture of the problem instead.

<p align="center"><img src="docs/media/real-claude-code.gif" alt="Screen recording of real Claude Code: the chat on the left builds tic tac toe, the cc-paperum panels on the right draw the same work" width="860"></p>

*Real Claude Code, one task: "create tic tac toe as one index.html file, then test the win check with node". Left: the chat. Right: WHAT draws the game, ZOOM shows how the win check works, NOW lists the steps.*

## Why "Paperum"?

The *Biblia pauperum* ("poor man's Bible") was a picture Bible for people who could not read.

cc-paperum is a Claude Code companion for people who don't remember the funny lines on the right.

<p align="center"><img src="docs/media/paperum-explained.gif" alt="Screen recording: the chat on the left, the cc-paperum pictures on the right" width="720"></p>
## In a real session

This is a screen recording of the pane during one Claude Code task: `create tic tac toe`. WHAT draws the game as its player sees it. ZOOM shows the inside of the part the task changes. NOW logs the steps in plain words.

<p align="center"><img src="docs/media/real-session.gif" alt="Screen recording of the cc-paperum pane while Claude Code builds a tic tac toe game" width="480"></p>

## Panels

- **1 WHAT** shows the product the task works on, as its user would see it.
- **2 ZOOM** shows the inside of the part the task changes now, as a moving picture.
- **3 NOW** is a short plain-words log of what the session did.

Each Claude Code session has its own accent color, so you can tell tabs apart.

## What each panel looks like

The three GIFs below show one task, `create tic tac toe`. The mod's own renderers draw them (`tools/dump-panels.js`). The model replies are written by hand, so no model call is made. A meme example is in [`examples/memes/choice.svg`](examples/memes/choice.svg).

**1 WHAT**: the game as its player sees it. A dot walks through one use of it.

![WHAT panel: a tic tac toe screen, with a dot walking through one game](docs/media/what.gif)

**2 ZOOM**: inside the part the task changes. Here it is the win check.

![ZOOM panel: a move goes through the win check until X wins](docs/media/zoom.gif)

**3 NOW**: the session log in plain words, newest on top.

![NOW panel: the steps of the session, one family of work at a time](docs/media/now.gif)

## Install

You need Claude Code and Node 20 or newer. The mod has no runtime dependencies.

**One command, inside Claude Code:**

```
/plugin marketplace add paperum/cc-paperum
/plugin install cc-paperum@paperum
```

Then restart Claude Code. The pane needs a wide terminal (about 110 columns or more).

**Or from a clone:**

1. Clone the repo:

   ```sh
   git clone https://github.com/paperum/cc-paperum.git
   cd cc-paperum
   ```

2. Start Claude Code with the mod folder:

   ```sh
   claude --plugin-dir ./mod
   ```

3. Check the mod, if you want to:

   ```sh
   claude plugin validate ./mod
   ```

The entry point is `mod/hooks/register.tsx`. The pane needs a wide terminal (about 110 columns or more).

The mod writes small files (cost and error notes) to `~/.claude/` as `cc-paperum-*`.

The MEME panel ships with one original example picture, "Choice (example)". To add your own templates, see the comments in `mod/hooks/memepick.js` and [NOTICE.md](NOTICE.md).

## Cost

The mod makes its own small model calls. They count as extra tokens next to your normal session.

| Part | Model | List price per 1M tokens |
|---|---|---|
| Task pictures (ZOOM), session map, NOW log | Haiku 5.5 | $0.10 in, $0.50 out |


Cache reads cost 0.1x and cache writes 1.25x of the input price.

**What it sends:** the mod's model calls go through Claude Code's own model access, on your login. It sends no data to any other service.

**One short sample session:** 5 calls, 5.0k tokens in, 973 tokens out, **$0.0065** in total. About 85% of that was one NOW call.

| Kind | Calls | $ |
|---|---|---|
| picture | 2 | $0.0004 |
| map | 1 | $0.0003 |
| flows (NOW) | 1 | $0.0055 |
| ask | 1 | $0.0004 |

This is one small sample, not a promise. Longer sessions make more calls. The NOW log adds one batch every 30 seconds.

- The mod counts its own calls and rewrites `~/.claude/cc-paperum-cost.md` after each save. Open it to see your real number.
- These are list prices, not a bill. On a claude.ai login nothing is billed per token.
- A new session starts the count again from 0.
- `npm run eval` and `npm run blind` make no model calls. The sample pictures are drawn by code.

## Make the media yourself

The real-session GIF is a macOS screen recording (Cmd+Shift+5) cropped to the pane and encoded with `ffmpeg`. Check every frame for private text before you publish one.

The panel GIFs (WHAT, ZOOM, NOW):

```sh
node tools/dump-panels.js | python3 tools/make-media.py docs/media
```

This needs [Pillow](https://pypi.org/project/pillow/) and a monospace font (Menlo on macOS).

## Layout

- `mod/hooks/` is the source. One file draws one thing (`page.js` the panels, `mech.js` the task pictures, `flows.js` the NOW log).
- `icons/` holds the hand-drawn 12×12 icons.
- `docs/media/` holds the images and GIFs above.
- `tools/` holds the scripts that make them.

`evals/` holds two checks with generic sample tasks: `npm run eval` (is each diagram small, fast, moving and settled) and `npm run blind` (writes a sheet a reader must match to prompts). Evals on real session data are not published.

## Maintainer

Project Maintainer: Ran Tene

## Status

Early prototype. A plugin API for adding your own panels is planned. See [CONTRIBUTING.md](CONTRIBUTING.md).

## License

MIT. See [LICENSE](LICENSE).
