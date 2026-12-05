# Promotion kit for cc-paperum

Repo: https://github.com/paperum/cc-paperum

**One line to remember:** *Watch your agent. Don't read it.*

Posts for each social network (Bluesky, Mastodon, Threads, Shorts, TikTok, Reels, more subreddits, Hebrew version) are in [social-media.md](social-media.md).

## Rules for every post

- Put the repo link first or very early.
- Say "not affiliated with Anthropic" where there is room.
- Be honest: early prototype, needs a wide terminal (about 110 columns), tested in Apple Terminal on macOS.
- Write new text for each place. Communities notice copy-paste across sites.
- Do not post everywhere on one day. Follow the plan at the end.
- Reply to every comment in the first 2 hours. Use the ready answers below.
- Read each place's self-promotion rules before you post. Where I could not check them, the place says so.

## Images and video

All files are in `docs/media/`, except the icon.

| File | Size | Use it for |
|---|---|---|
| `social-preview.png` | 1280x640 | **New.** GitHub social preview (Settings > Social preview). Also the image for X, LinkedIn, Discord when you post only a link. |
| `paperum-explained.mp4` | 1920x1066, 45 s, 1.9 MB | **New.** LinkedIn and X. Video gets more reach than GIF there. |
| `paperum-explained.gif` | 900x500, 0.85 MB | Reddit, Discord, Terminal Trove, README. Chat on the left, panels on the right. |
| `real-session.gif` | 720x1125 (tall) | Proof it is real: one recorded task, `create tic tac toe`. Use it in replies and in the Show HN comment. |
| `what.gif`, `zoom.gif`, `now.gif` | small | One panel each. For the article and for the X thread. |
| `mod/.claude-plugin/icon.png` (= `icon-book.png`) | 1024x1024 | **New.** Icon A, the picture book. Plugin icon for the official directory. See the warning in place 1. |
| `icon-picpage.png` | 1024x1024 | **New.** Icon B, the picture page. Avatar for the `paperum` GitHub org (github.com/organizations/paperum/settings/profile), and profile picture for an X, Discord or dev.to account for the project. |

Both icons are drawn in the style of `icons/icons.py`: 12x12 pixels, same palette. Icon A is an open book with a picture on the left page and text on the right, like the *Biblia pauperum*. Icon B is a page that holds a picture in place of text.

The social preview and MP4 use only real project material. The social preview and the MP4 come from the original screen recording (`~/gits/הקלטת מסך 2026-12-03 ב-18.19.49.mov`, 2818x1566). The preview is the frame at 16.7 s, scaled down so it stays sharp, with no added text. The MP4 is 1920x1066. The icon is the hand-drawn `doc` icon from `icons/icons.py`, scaled up with its own colors.

## Before you post (15 minutes)

1. **GitHub topics:** repo page > gear next to "About" > add `claude-code`, `claude-code-plugin`, `terminal`, `tui`, `developer-tools`, `visualization`, `ai-agents`. Plugin indexes find repos by these.
2. **Social preview:** Settings > Social preview > upload `docs/media/social-preview.png`.
3. **Author in `plugin.json`:** I could not save this edit (the safety check blocked it). Replace `mod/.claude-plugin/plugin.json` with:

   ```json
   {
    "name": "cc-paperum",
    "version": "0.1.0",
    "description": "Moving panels beside the Claude Code chat that show what the task is doing: the product, the part that changes, and a plain-words log",
    "author": { "name": "Ran Tene" },
    "homepage": "https://github.com/paperum/cc-paperum",
    "repository": "https://github.com/paperum/cc-paperum",
    "license": "MIT",
    "keywords": ["visualization", "terminal", "explain", "tui"],
    "types": "./types/index.d.ts"
   }
   ```

   The old description ("plays a small moving diagram...") no longer matches the README. After this, `claude plugin validate ./mod` passes with no warnings.
4. **README, one line about data:** The directory's security scan wants the README to say what the plugin sends. Add under "Cost": *"The mod's model calls go through Claude Code's own model access, on your login. It sends no data to any other service."*
5. **Release:** create `v0.1.0` on GitHub with `paperum-explained.gif` in the notes.
6. **Check `real-session.gif` frame by frame** for private text again.

## Ready answers for comments

| Question | Answer |
|---|---|
| Does it send my code somewhere? | No other service. The mod asks the model through Claude Code's own model access, on your login, like Claude Code itself. Source: `mod/hooks/register.tsx`. |
| What does it cost? | One short sample session was about $0.0065 at list price. The mod counts its own calls and writes the real number to `~/.claude/cc-paperum-cost.md`. On a claude.ai login nothing is billed per token. |
| Does it work in iTerm / Linux / Windows? | Built and tested in Apple Terminal on macOS. It uses only text cells, so other terminals should work, but I have not tested them. Reports welcome. |
| Why not a web page? | You stay in the terminal. No browser, no extra window. |
| Is it accurate? Can the picture lie? | The pictures are a small model's summary, not a proof. They help you follow; the diff is still the truth. |
| Can I add my own panel? | Not yet. A plugin API for custom panels is planned. Tell me what panel you want. |
| Why the name? | The *Biblia pauperum* was a picture Bible for people who could not read. This is the same idea, for code. |

## Where to post

Ordered by value. "When" is days from launch day (Day 0).

### 1. Official Claude plugin directory (Anthropic)

The most valuable place: users find plugins there inside Claude.

- **URL:** https://claude.ai/directory/manage > Submit new > Plugin bundle. Docs: https://claude.com/docs/plugins/submit
- **Repo:** `paperum/cc-paperum`, plugin path `mod`.
- **Needs:** your GitHub account connected to claude.ai, with push access to the repo.
- **Status today:** `claude plugin validate ./mod` passes. The only warning is "no author" (fixed by step 3 above). The listing text is taken from `plugin.json` and the README, so finish steps 3 and 4 first.
- **Risk:** The validator says the directory has its own rules for hooks modules (mods) and does not check them locally. A mod may get held for review or refused. Submit anyway. The worst case is a "no".
- ⚠️ **The icon is taken only once,** at the first save or submit. Look at `mod/.claude-plugin/icon.png` now. If you want a different one, change it before you submit.
- **The form asks:** data handling (answer: no personal data collected, no undeclared services, writes cost and error notes to `~/.claude/`), a contact email, and four acknowledgements.
- **When:** Before Day 0. Review takes time, so start early.

### 2. Reddit: r/ClaudeAI

r/ClaudeAI is a Reddit forum for people who use Claude (about 1.3M members, approximate). People share tips and things they built.

- **URL:** https://www.reddit.com/r/ClaudeAI/
- **Rules:** I could not read the current rules. Check the sidebar for a self-promotion rule and a flair for projects you built. Say you made it.
- **When:** Day 0, a weekday, 15:00–17:00 UTC (US morning).
- **Image:** `paperum-explained.gif` as the post media. If link posts are not allowed, put the repo link in the body.

Title:

> I can't read code as fast as Claude Code writes it, so I made it draw me pictures instead

Body:

> Claude Code understands me. I often don't understand what it is doing. Diffs are slow to read and the agent is faster than me.
>
> So I made **cc-paperum**, a Claude Code mod. It adds three small panels beside the chat:
>
> - **WHAT**: the product as its user would see it. For "create tic tac toe", you see the game.
> - **ZOOM**: the inside of the part that changes now, as a short animation (here: the win check).
> - **NOW**: a plain-words log of the session.
>
> It draws with terminal text cells only, so it works in plain Apple Terminal.
>
> Honest notes:
> - Early prototype. Needs a wide terminal (~110 columns).
> - It makes its own small model calls through Claude Code. A short sample session cost $0.0065 at list price. The README has the full table.
> - Not affiliated with Anthropic. MIT.
>
> Install: clone, then `claude --plugin-dir ./mod`
>
> https://github.com/paperum/cc-paperum
>
> Question for you: what would you want to *see* while the agent works?

### 3. LinkedIn

- **Tracked in:** NJJ-85. The repo link goes first.
- **When:** Day 0 or Day 1, Tuesday to Thursday morning, your time.
- **Media:** `paperum-explained.mp4` (upload as a video, not a link).

> https://github.com/paperum/cc-paperum
>
> AI agents understand us. We also need to understand them.
>
> When Claude Code works, I get a fast stream of code and logs. I can't read that fast. Most people can't.
>
> So I built cc-paperum, an open-source mod. It puts small moving pictures beside the chat:
>
> → WHAT: the product, as its user sees it
> → ZOOM: the inside of the part that changes now
> → NOW: what happened, in plain words
>
> You don't read the code to follow your agent. You watch a picture of the problem.
>
> The name comes from the "Biblia pauperum", the picture Bible for people who could not read. Same idea, 600 years later, for code.
>
> Early prototype. MIT license. Not affiliated with Anthropic.
> What would you want to see while an agent works for you?
>
> #ClaudeCode #AIAgents #DeveloperTools #OpenSource

### 4. X (Twitter)

- **When:** Day 0, same hour as Reddit.
- **Media:** the video in post 1, GIFs in posts 2–3.

> 1/ Claude Code writes code faster than I can read it.
> So I made it draw me what it's doing, beside the chat. 👇
> github.com/paperum/cc-paperum
> [paperum-explained.mp4]
>
> 2/ ZOOM shows the inside of the part being changed. Here: the win check of a tic tac toe game, as a moving picture. All terminal text cells, works in Apple Terminal.
> [zoom.gif]
>
> 3/ WHAT shows the product as its user sees it. NOW logs the session in plain words.
> Early prototype, MIT, not affiliated with Anthropic. What should it show next?
> [what.gif]

### 5. Show HN (Hacker News)

- **URL:** https://news.ycombinator.com/submit (title + repo URL, leave the text empty, then post the comment below at once).
- **Rules:** Title starts with "Show HN:". People must be able to try it. Never ask anyone to upvote.
- **When:** Day 3, Tuesday to Thursday, 14:00–16:00 UTC. Do it after Reddit, so the README already has the fixes people asked for.
- **Image:** HN has no images. Link `real-session.gif` in the comment.

Title (68 characters):

> Show HN: cc-paperum – Claude Code draws what it's doing, in the terminal

First comment:

> Hi HN. Coding agents now write code faster than I can read it. I wanted a way to follow the work without reading every diff.
>
> cc-paperum is a Claude Code mod. Beside the chat it draws three small panels, using only terminal text cells:
>
> - WHAT: the product as its user would see it (for "create tic tac toe", the game)
> - ZOOM: the inside of the part that changes, as a short animation
> - NOW: a plain-words log of the session
>
> Real recording of one task: https://github.com/paperum/cc-paperum/blob/main/docs/media/real-session.gif
>
> How: the mod makes its own small model calls through Claude Code's model access (Haiku for ZOOM and the log, Opus for WHAT). A short sample session cost $0.0065 at list price. ZOOM runs on its own frame clock, so only the moving picture is redrawn.
>
> Limits: early prototype, ~110 columns, tested only in Apple Terminal. The pictures are a summary, not a proof. The diff is still the truth.
>
> The name comes from the Biblia pauperum, the medieval picture Bible for people who could not read.
>
> Two questions: is a picture of the work useful to you, or only fun? And what should a plugin API for custom panels look like?

### 6. Console.dev newsletter

A weekly email that reviews 2–3 developer tools. They do not take payment for reviews.

- **How:** email hello@console.dev (link on https://console.dev/selection-criteria). Read the criteria first.
- **When:** Day 3–5.
- **Attach:** `paperum-explained.gif` (or link it).

> Subject: Tool suggestion: cc-paperum (moving explainer panels for Claude Code)
>
> Hi,
>
> I'd like to suggest cc-paperum, an open-source (MIT) mod for Claude Code: https://github.com/paperum/cc-paperum
>
> It draws three small animated panels beside the chat, using only terminal text cells. They show the product being built, the inside of the part being changed, and a plain-words log. The goal: follow a coding agent without reading every diff.
>
> It is an early prototype. The README has install steps, a cost table for its own model calls, and screen recordings.
>
> I am the author. Thank you for reading.

### 7. Community indexes and lists

| Place | How | When | Text |
|---|---|---|---|
| **ClaudePluginHub** (claudepluginhub.com) | Submit the GitHub URL. It may also find the repo by itself, but that can take days. | Day 1 | Taken from the repo. |
| **Claude Marketplaces** (claudemarketplaces.com) | Look for "Submit". I could not confirm the method. | Day 1 | Taken from the repo. |
| **ComposioHQ awesome-claude-plugins** (github.com/ComposioHQ/awesome-claude-plugins) | Read its README for how to add an entry. | Day 3–5 | `- [cc-paperum](https://github.com/paperum/cc-paperum) - Moving explainer panels beside the Claude Code chat: the product, the part being changed, and a plain-words session log.` |
| **awesome-claude-code** (github.com/hesreallyhim/awesome-claude-code) | Fill the web issue form yourself: `issues/new?template=recommend-resource.yml`. No PR, no `gh` CLI. A human must submit. The repo must be 14+ days old with ongoing commits, or have 100+ stars. | **From 17 Dec 2026**, if you keep committing | One line, no emoji, no pitch: `A Claude Code mod that draws small moving panels beside the chat: the product as its user would see it, the inside of the part being changed, and a plain-words session log. Uses terminal text cells only.` |

### 8. Claude Code community chats

- **Where:** the Anthropic / Claude Discord server (find the invite on claude.com or in the Claude Code docs), and Discussions on `github.com/anthropics/claude-code` if enabled. I could not confirm specific channels.
- **Rules:** use a showcase or share channel only, never support channels.
- **When:** Day 3–5.
- **Image:** `paperum-explained.gif`.

> Made a small Claude Code mod: moving panels beside the chat that show what the task is doing (the product, the part being changed, a plain-words log). Text cells only, works in Apple Terminal. Early prototype, would love feedback: https://github.com/paperum/cc-paperum

### 9. Article (dev.to or Hashnode)

- **Title:** "A picture Bible for code: watching a coding agent instead of reading it"
- **Outline:**
  1. The problem: agents write faster than we read.
  2. The idea: the Biblia pauperum.
  3. The three panels, one GIF each (`what.gif`, `zoom.gif`, `now.gif`).
  4. How a terminal draws animation with text cells, and why only the moving part is redrawn.
  5. What it costs (the table from the README).
  6. What is next: plugin API for custom panels.
- **Why:** one long, searchable link you can reuse in every other place.
- **When:** Week 2.

### Not a fit now

- **Terminal Trove:** it wants tools that are in package repositories (brew, npm, etc.) and work across platforms. Come back when the mod is in the official directory or on npm.
- **Product Hunt:** better for products with a website and many users. Wait for the plugin API.
- **r/programming:** reported to ban AI-coding posts. Skip.

## Plan

| Day | Do |
|---|---|
| Before | "Before you post" steps 1–6. Submit to the official directory (place 1). |
| 0 (Tue) | r/ClaudeAI + X, same hour. LinkedIn. Reply to every comment. |
| 1 | ClaudePluginHub, Claude Marketplaces. Fix the README from feedback. |
| 3 (Thu) | Show HN. Stay online for 3 hours. |
| 3–5 | Console.dev email, ComposioHQ list, Discord. |
| 14+ (17 Dec) | awesome-claude-code form. |
| Week 2 | Article, then share the article link on LinkedIn and X. |

Measure: GitHub > Insights > Traffic shows where visitors came from. Check it on Day 1, 4 and 14.
