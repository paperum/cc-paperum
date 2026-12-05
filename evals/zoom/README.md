# ZOOM eval

Answers three questions about the ZOOM panel, so a change can be judged before it ships:

1. **Can a person understand it?** A reader who knows nothing about the task retells what the panel shows. The retell is graded against key links. Opus wrote those links from the real session, without seeing any picture, and they are frozen.
2. **Does it look good?** Lints with no model: empty picture boxes, grey share, ink inside the frame, words per frame, contrast, `checkMech` problems.
3. **Does it disturb the flow?** A motion budget over one minute of play: seconds moving, flashes, areas moving at once, the jump when the loop restarts, and how much the cast of parts changes between the mid and end picture of one task.

The judges are model stand-ins for people. `human.js` and `human-score.js` check how far to trust them.

## Run it

```sh
node evals/zoom/run.js --name base --samples 2            # mod/hooks as it is now
node evals/zoom/compare.js base                           # A/A: the noise between two samples
node evals/zoom/snap.js work new && node evals/zoom/run.js --variant evals/zoom/data/variants/new --name new
node evals/zoom/compare.js base new --prefer              # B against A, with the gate
```

A full run is 80 pictures (20 tasks × mid and end cut × 2 samples), about 20 minutes and $8–10 at CLI-reported prices. Replies are cached in `data/cache/`, keyed by the CLI version, so a rerun with the same prompts costs nothing. A render-only change (mech.js drawing, colours) reuses all Haiku replies.

It needs `claude` signed in and `python3` with Pillow (the PNGs are drawn by `tools/make-media.py`).

## The part pictures

```sh
node evals/zoom/icons.js --name after     # each picture alone, no name
```

- `guess`: Sonnet names what it sees, with no list. The name is graded against the meaning in `PICS`.
- `pick`: Sonnet picks the name from the full list of 48. A wrong pick shows what the picture is confused with.
- `look`: a 1–5 model rating. It is printed only. On 2026-12-05 it found 0 of the 8 pictures a person called strange, so looks are judged by people.
- `icons-human.json`: the pictures a person called strange, each stored with the hash of the drawing they saw. A redrawn picture shows as "needs a human look" until a person sees it again.

A picture is flagged when its guess is below 0.5, a pick is wrong, or a person called that drawing strange. The images are cached by drawing, so a redraw costs only the changed pictures (about $0.05 each).

## What is in each file

| file | does |
|---|---|
| `fixtures.js` | builds `data/fixtures.json` once from your session logs: 20 tasks, a mid and an end cut each, the part worked on, key links (Opus), 1-of-5 task choices. Frozen: it refuses to rebuild. |
| `pipeline.js` | makes the picture as `register.tsx` `draw()` does: picture + still/motion → check → one repair kept only if better. Same token caps and time limits. |
| `frames.js` | the panel as the pane shows it; masked (no letters or digits) and bare (no part name or title) forms; lints; motion budget. |
| `judges.js` | Sonnet: retell, grade (yes = 1, part = ½), 1-of-5 match, unsupported claims, pairwise preference. |
| `run.js` | runs one variant; numbers to `results/<name>.json`, pictures and texts to `data/` (git-ignored: it holds real session text). |
| `compare.js` | paired bootstrap over tasks; A/A mode; the gate. |
| `snap.js` | copies `mod/hooks` at a git ref (or `work`) to `data/variants/<name>/`. |
| `human.js`, `human-score.js` | the form for people and the agreement check. |

## The scores

**Understand**
- `links`: share of key links in the retell from the full picture.
- `linksMasked`: the same with every letter and digit shown as ▪. This is what the drawing alone says.
- `linksGlance`: two frames at random times, as a person who looks over for a moment sees them.
- `linksWords`: the panel's words (title, names, captions) as plain text, with no picture.
- `linksGain` = `links − linksWords`: what the drawing adds over its words. Near 0 means the picture is decoration.
- `match`, `matchMasked`: the judge picks the task from 5. The image leaves out the frame line's part name and title.
- `wrongShare`: claims the source does not support, divided by all claims.

**Look:** `emptyPics`, `dimShare`, `ink` (inside the frame), `maxWords`, `problems`, `actingShare`, `cutText`, `lowContrastLight` / `lowContrastDark`. The contrast check uses the variant's own `cells.js`, and leaves out text in ANSI colour names, because the terminal theme picks those.

**Flow:** `movingSecsPerMin`, `cellsPerMovingSec`, `maxRegions`, `flashesPerMin` (a tick that changes over 25% of the drawn cells), `jumpCells`, `loopSecs`, `stability`.

**Cost:** `shownSecs` (until the first picture shows), `finalSecs` (until the repaired one replaces it), `usd`, `repaired`.

## The gate

Few measures on purpose: each extra measure adds false alarms.

- understanding (mean of `links`, `linksMasked`, `linksGlance`, `match`): lower end of B − A ≥ −0.05
- `wrongShare`: upper end of B − A ≤ +0.05
- floors (`ink`, `beats`, `parts`, `actingShare`), per picture: B's share outside ≤ A's + 0.05
- motion (`movingSecsPerMin`, `flashesPerMin`, `maxRegions`): upper end of B − A ≤ 10% of A
- failed pictures: B ≤ A
- with `--prefer`: B preferred ≥ 50%, lower end ≥ 40%, judged in both orders

A failed picture scores 0 on understanding and gets the worst seen value on every "lower is better" measure. Failing on hard tasks never helps.

Run the A/A check first. If A/A fails the gate, the gate is too tight for the noise, so add samples.

## People: calibration and the flow test

**Calibration (do this before trusting the judges).**
1. `node evals/zoom/human.js base 30` makes `data/human-base.html`, with 30 panels as GIFs.
2. Two or three people who did not write the code fill it in (about 25 minutes) and download their answers.
3. `node evals/zoom/human-score.js answers-*.json` grades the human retells with the same grader. It prints the Spearman ρ between people and the judge.
4. ρ ≥ 0.5 means the judge can stand in for people on that measure. Below 0.3, do not gate on it.

**Flow test (what the models cannot judge).** Two sessions of 20 minutes each, on a real task of the person's own, with the pane on in one session and off in the other. Change the order between people. Record:
- task time, and how many times the person asks Claude to redo something
- how often the person's eyes go to the pane: self-report every 5 minutes on a 1–5 scale, or a webcam glance count if they agree to it
- at the end: "Did the pane help you follow what Claude did?" and "Did it distract you?", each on 1–5, and one sentence on the worst moment

Five people give a first signal. Look for a distraction score above 3, or a longer task time with the pane on.

## Known limits

- The judge (Sonnet) and the generator (Haiku) are both Claude models. They may share habits, so the human check matters.
- The PNG is drawn by `make-media.py`, not by the real terminal. Fonts, cell size and theme differ.
- `pipeline.js` follows `register.tsx` by hand. A variant that changes `draw()` there is not measured: the eval warns about it.
- WHAT, the panel above ZOOM, and the 12-second picture swaps are not modelled. The fixture history keeps 30 lines; the app keeps up to 60.
- 4 of the 20 tasks are near-copies (snake demo). 20 clusters give a slightly narrow interval, so treat a result at the edge as a tie.
