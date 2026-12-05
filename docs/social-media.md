# Social media kit for cc-paperum

Ready-to-paste posts for each network, with the file to attach. For directories, awesome lists, Hacker News and newsletters, see [promotion.md](promotion.md).

Repo: https://github.com/paperum/cc-paperum

## Media (all in `docs/media/`)

All media come from real screen recordings or from the project's own icons. Nothing is mocked up.

| File | Format | Use on |
|---|---|---|
| `vertical-9x16.mp4` | 1080x1920, 34 s, 1.0 MB | YouTube Shorts, TikTok, Instagram Reels, Threads, LinkedIn mobile |
| `square-1x1.mp4` | 1080x1080, 45 s, 0.9 MB | Instagram feed, Mastodon, Bluesky, Facebook |
| `square-1x1.png` | 1080x1080 | Same as above when a still image is better |
| `paperum-explained.mp4` | 1920x1066, 45 s, 1.9 MB | X, LinkedIn desktop, YouTube |
| `paperum-explained.gif` | 900x500 | Reddit, Discord |
| `social-preview.png` | 1280x640 | Link card (set it on GitHub, then every link shows it) |
| `icon-picpage.png` | 1024x1024 | Profile picture for a project account |

More clips and stills are in `docs/media/set/` (open `set/index.html` to preview). Best first clip: `set/hook-split.mp4` / `.gif` ("What Claude Code writes" vs "What I see").

Sources: `vertical-9x16.mp4` is the pane-only recording from 3 Dec 15:30, cut before the macOS toolbar shows at the end. The others are from the 3 Dec 18:19 recording.

**Alt text** (paste it on every network that asks; Mastodon users expect it):

> Screen recording of a terminal. On the left, a Claude Code chat. On the right, three panels: WHAT shows the product being built, ZOOM shows a moving diagram of the part being changed, NOW shows a short log in plain words.

**Project profile** (if you make a project account; else post from your own):

- Name: `cc-paperum`
- Bio (under 160 characters): `Moving pictures beside the Claude Code chat. Watch your agent, don't read it. Open source, MIT. Not affiliated with Anthropic.`
- Link: `https://github.com/paperum/cc-paperum`
- Picture: `icon-picpage.png`

## Overview

| # | Network | Post here | Attach | Limit | When |
|---|---|---|---|---|---|
| 1 | X (Twitter) | [x.com/compose/post](https://x.com/compose/post) | `paperum-explained.mp4` | 280 per post | Day 0 |
| 2 | LinkedIn (English) | [linkedin.com/feed](https://www.linkedin.com/feed/) → Start a post | `paperum-explained.mp4` | 3000 | Day 0 |
| 3 | LinkedIn / Facebook (Hebrew) | [linkedin.com/feed](https://www.linkedin.com/feed/), [facebook.com/groups](https://www.facebook.com/groups/feed/) | `vertical-9x16.mp4` | 3000 | Day 1 |
| 4 | Reddit r/ClaudeAI | [submit](https://www.reddit.com/r/ClaudeAI/submit) · [rules](https://www.reddit.com/r/ClaudeAI/about/rules) | `paperum-explained.gif` | – | Day 0 |
| 5 | Reddit r/ClaudeCode | [submit](https://www.reddit.com/r/ClaudeCode/submit) · [rules](https://www.reddit.com/r/ClaudeCode/about/rules) | `paperum-explained.gif` | – | Day 2 |
| 6 | Reddit r/commandline | [submit](https://www.reddit.com/r/commandline/submit) · [rules](https://www.reddit.com/r/commandline/about/rules) | `square-1x1.mp4` | – | Day 4 |
| 7 | Reddit r/vibecoding | [submit](https://www.reddit.com/r/vibecoding/submit) · [rules](https://www.reddit.com/r/vibecoding/about/rules) | `paperum-explained.gif` | – | Day 5 |
| 8 | Bluesky | [bsky.app](https://bsky.app) | `square-1x1.mp4` | 300 | Day 0 |
| 9 | Mastodon | [fosstodon.org](https://fosstodon.org) | `square-1x1.mp4` | 500 | Day 0 |
| 10 | Threads | [threads.com](https://www.threads.com) | `vertical-9x16.mp4` | 500 | Day 1 |
| 11 | YouTube Shorts | [youtube.com/upload](https://www.youtube.com/upload) | `vertical-9x16.mp4` | title 100 | Day 1 |
| 12 | TikTok | [tiktok.com/upload](https://www.tiktok.com/upload) | `vertical-9x16.mp4` | – | Day 1 |
| 13 | Instagram Reels | [instagram.com](https://www.instagram.com) → Create | `vertical-9x16.mp4` | 2200 | Day 1 |
| 14 | Discord servers | [r/ClaudeCode server](https://discord.com/servers/r-claudecode-1530578814713856011) · [Anthropic server](https://www.anthropic.com/discord) | `paperum-explained.gif` | 2000 | Day 3 |

Links to the repo and the files: [repo](https://github.com/paperum/cc-paperum) · [media folder](https://github.com/paperum/cc-paperum/tree/main/docs/media) · [README](https://github.com/paperum/cc-paperum#readme). The media links work only after you commit and push `docs/media/`.

Post on Reddit **one subreddit at a time**, a few days apart, with new words each time. Reddit treats the same post in many subreddits as spam.

---

## 1. X (Twitter)

**Post here:** [x.com/compose/post](https://x.com/compose/post)

Attach `paperum-explained.mp4` to post 1, `zoom.gif` to post 2, `what.gif` to post 3.

> 1/ Claude Code writes code faster than I can read it.
>
> So I made it draw me what it's doing, beside the chat.
>
> github.com/paperum/cc-paperum

> 2/ ZOOM shows the inside of the part being changed, as a moving picture. Here: the win check of a tic tac toe game.
>
> Text cells only. Works in plain Apple Terminal.

> 3/ WHAT shows the product as its user sees it. NOW logs the session in plain words.
>
> Early prototype. MIT. Not affiliated with Anthropic.
>
> What should it show next?

## 2. LinkedIn (English)

**Post here:** [linkedin.com/feed](https://www.linkedin.com/feed/) → Start a post

Tracked in NJJ-85. Upload `paperum-explained.mp4` as a video. Repo link first.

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

## 3. LinkedIn or Facebook (Hebrew)

**Post here:** [linkedin.com/feed](https://www.linkedin.com/feed/) · [your Facebook groups](https://www.facebook.com/groups/feed/)

For your Hebrew network, and for Israeli developer groups you are already a member of. Upload `vertical-9x16.mp4`. Read each group's rules first.

> https://github.com/paperum/cc-paperum
>
> סוכני AI מבינים אותנו. גם אנחנו צריכים להבין אותם.
>
> כש-Claude Code עובד, רץ מולי זרם מהיר של קוד ולוגים. אני לא מספיק לקרוא.
>
> אז בניתי את cc-paperum, תוסף קוד פתוח. הוא מצייר תמונות קטנות שזזות, ליד הצ'אט:
>
> ← WHAT: המוצר, כמו שהמשתמש רואה אותו
> ← ZOOM: מה קורה בתוך החלק שמשתנה עכשיו
> ← NOW: מה נעשה, במילים פשוטות
>
> לא צריך לקרוא את הקוד כדי לעקוב אחרי הסוכן. מסתכלים על תמונה של הבעיה.
>
> השם בא מ-Biblia pauperum, "התנ"ך של העניים": ספר תמונות למי שלא ידע לקרוא. אותו רעיון, 600 שנה אחרי, בשביל קוד.
>
> אב-טיפוס ראשון. רישיון MIT. לא קשור ל-Anthropic.
> מה הייתם רוצים לראות בזמן שסוכן עובד בשבילכם?
>
> #ClaudeCode #AI #קוד_פתוח

## 4. Reddit: r/ClaudeAI

**Post here:** [submit](https://www.reddit.com/r/ClaudeAI/submit) · [rules](https://www.reddit.com/r/ClaudeAI/about/rules)

The biggest Claude forum. Use the project / "built with Claude" flair if there is one. Say you made it. Attach `paperum-explained.gif`.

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

## 5. Reddit: r/ClaudeCode

**Post here:** [submit](https://www.reddit.com/r/ClaudeCode/submit) · [rules](https://www.reddit.com/r/ClaudeCode/about/rules)

Smaller and more technical than r/ClaudeAI. People there dislike launch-style posts, so write it as a "how I built it" story and ask for feedback. Attach `paperum-explained.gif`.

Title:

> How I made Claude Code draw animated diagrams of its own work, using only terminal text cells

Body:

> I wanted to follow what Claude Code is doing without reading every diff. So I built a mod that draws three panels beside the chat. Some notes on how it works, in case it helps others building mods:
>
> - **Drawing:** only text cells and half-block characters, 256 colors. No images, no Sixel, so it works in Apple Terminal.
> - **Smooth motion:** the moving picture (ZOOM) runs on its own frame clock, so only that picture is redrawn, not the whole pane.
> - **Pictures:** a small model call turns the current step into a short scene. Haiku for ZOOM and the log, Opus for WHAT. A short session cost me $0.0065 at list price.
> - **Per-session colors:** each session gets its own accent color, so you can tell tabs apart.
>
> It's an early prototype (MIT): https://github.com/paperum/cc-paperum
>
> What would you change? And has anyone found a good way to test a mod's UI without a real session?

## 6. Reddit: r/commandline

**Post here:** [submit](https://www.reddit.com/r/commandline/submit) · [rules](https://www.reddit.com/r/commandline/about/rules)

Terminal lovers. Lead with how it draws, not with AI. Read the subreddit rules first. Attach `square-1x1.mp4`.

Title:

> Animated diagrams with nothing but text cells and half-blocks (a side pane for Claude Code)

Body:

> This pane draws small animated diagrams in a plain terminal: 12x12-pixel icons as half-block characters, boxes, arrows and a dot that walks along them. No Sixel or Kitty images, so it runs in Apple Terminal.
>
> It sits next to Claude Code and shows what the agent is working on, but the drawing part is plain terminal art.
>
> Source (MIT): https://github.com/paperum/cc-paperum
>
> Happy to talk about the redraw loop. Only the moving picture is redrawn each frame.

## 7. Reddit: r/vibecoding

**Post here:** [submit](https://www.reddit.com/r/vibecoding/submit) · [rules](https://www.reddit.com/r/vibecoding/about/rules)

People who build with AI and don't always read the code. This is the audience the project is for. Read the rules first. Attach `paperum-explained.gif`.

Title:

> For vibe coders: see what your agent is building without reading the code

Body:

> If you build with Claude Code and don't read every line, this is for you.
>
> cc-paperum adds three small moving panels beside the chat:
>
> - **WHAT**: the app you are building, as a user would see it
> - **ZOOM**: a picture of the part the agent is changing right now
> - **NOW**: what happened, in plain words
>
> Free and open source (MIT). It needs Claude Code and a wide terminal. Early prototype, so feedback is very welcome.
>
> https://github.com/paperum/cc-paperum

## 8. Bluesky

**Post here:** [bsky.app](https://bsky.app)

Attach `square-1x1.mp4` and add the alt text.

> Claude Code writes code faster than I can read it. So I made it draw what it's doing, beside the chat: the product, the part being changed, and a plain-words log.
>
> Terminal text only. Open source.
>
> github.com/paperum/cc-paperum

## 9. Mastodon

**Post here:** [fosstodon.org](https://fosstodon.org) (sign up there, or post from your own instance)

Good instance for this: fosstodon.org (open-source people). Attach `square-1x1.mp4` and **add the alt text** (people there skip posts without it).

> Claude Code writes code faster than I can read it, so I made it draw what it's doing.
>
> cc-paperum is a mod that adds three moving panels beside the chat: WHAT (the product), ZOOM (the part being changed), NOW (a plain-words log). Only terminal text cells, so it works in Apple Terminal.
>
> Early prototype, MIT, not affiliated with Anthropic.
>
> https://github.com/paperum/cc-paperum
>
> #ClaudeCode #OpenSource #Terminal #TUI #AI

## 10. Threads

**Post here:** [threads.com](https://www.threads.com)

Attach `vertical-9x16.mp4`.

> My coding agent works faster than I can read. So I made it draw me pictures.
>
> cc-paperum puts three small moving panels beside the Claude Code chat: what the app looks like, what the code is doing inside, and what happened, in plain words.
>
> Open source: github.com/paperum/cc-paperum

## 11. YouTube Shorts

**Post here:** [youtube.com/upload](https://www.youtube.com/upload)

Upload `vertical-9x16.mp4`. Shorts has no clickable link in the video, so put the link first in the description and in a pinned comment.

Title:

> My coding agent draws what it's doing, so I don't read the code #shorts

Description:

> https://github.com/paperum/cc-paperum
>
> cc-paperum is an open-source mod for Claude Code. It draws three small moving panels beside the chat: WHAT (the app, as a user sees it), ZOOM (inside the part being changed), NOW (a plain-words log). Here, Claude Code builds a tic tac toe game.
>
> Not affiliated with Anthropic.
>
> #ClaudeCode #AI #coding #opensource

## 12. TikTok

**Post here:** [tiktok.com/upload](https://www.tiktok.com/upload)

Upload `vertical-9x16.mp4`. Links in captions are not clickable. Put the link in your bio and say "link in bio".

> My AI agent codes faster than I can read 😅 so I made it draw me pictures instead. Left: the game it builds. Middle: what the code does inside. Bottom: what happened, in plain words. Free and open source, link in bio. #coding #ai #claudecode #programming #opensource

## 13. Instagram Reels

**Post here:** [instagram.com](https://www.instagram.com) → Create → Reel (or the phone app)

Upload `vertical-9x16.mp4`. Same link problem: link in bio.

> My AI coding agent works faster than I can read. So I made it draw what it's doing. 🖼️
>
> WHAT: the app, as a user sees it
> ZOOM: inside the part being changed
> NOW: what happened, in plain words
>
> Free and open source. Link in bio.
>
> #coding #ai #claudecode #programming #developer #opensource

## 14. Discord servers

**Post here:** [r/ClaudeCode server](https://discord.com/servers/r-claudecode-1530578814713856011) · [Anthropic server](https://www.anthropic.com/discord)

Two servers to try: the r/ClaudeCode Discord, and the official Anthropic / Claude server (invite on claude.com). Post only in a showcase or "share your project" channel. Attach `paperum-explained.gif`.

> Made a small Claude Code mod: moving panels beside the chat that show what the task is doing (the product, the part being changed, a plain-words log). Text cells only, works in Apple Terminal. Early prototype, would love feedback: https://github.com/paperum/cc-paperum

---

## Checklist before Day 0

- [ ] GitHub social preview set to `social-preview.png` (so links on every network show the panels).
- [ ] GitHub topics added (see promotion.md).
- [ ] Watch `vertical-9x16.mp4` and `square-1x1.mp4` once to the end, for private text.
- [ ] Decide: post from your own accounts or make project accounts (bio and picture above).
- [ ] For TikTok, Instagram and YouTube: the repo link is in your bio.
- [ ] Ready answers for comments: see promotion.md, "Ready answers for comments".
