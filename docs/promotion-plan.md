# Promotion plan for cc-paperum (v2)

Written 4 Dec 2026. It replaces the day plan in [promotion.md](promotion.md). The post texts are still in [promotion.md](promotion.md) and [social-media.md](social-media.md).

## What we learned so far

- The first posts on X, LinkedIn and a WhatsApp group got **0 replies**.
- GitHub: **1 visitor (from X), 1 star**. People who see it can like it. Very few see it.
- The message is not clear in 3 seconds. The posts say what the tool *is*, not what the user *gets*.
- Install needs a clone and a flag on **every start** (`--plugin-dir`). Many people will stop there.
- We know nobody who uses Claude Code yet. We must find the first users.

## The idea of this plan

1. **Fix the message and the install first.** Without this, every post wastes a one-time chance.
2. **Find 5 real users, one at a time**, and learn from them. Ask for help, not attention.
3. **Launch fully only after that.** Show HN and Reddit give one chance each.

**The message for every post:** *See what your AI agent is doing, without reading the code.*

---

## Phase 0: Fix the basics (Fri 4 Dec – Mon 7 Dec)

No posting in this phase.

| # | Task | Who | Done when |
|---|---|---|---|
| 0.1 | New first line in the README: "See what your AI agent is doing, without reading the code." | Claude | The line is at the top |
| 0.2 | Short clip, 8–10 s, with two captions: "What Claude Code writes" and "What I see". Put it at the top of the README. | Claude | `docs/media/short-captioned.mp4` and a GIF exist |
| 0.3 | One-command install: add `.claude-plugin/marketplace.json`, test `/plugin marketplace add paperum/cc-paperum` and `/plugin install cc-paperum` | Claude + you | Install works in a clean session |
| 0.4 | Paste the new `plugin.json` (author, homepage, keywords). The JSON is in promotion.md. | You | `claude plugin validate ./mod` has no warning |
| 0.5 | README: say clearly that the terminal needs ~110 columns | Claude | Line added |
| 0.6 | GitHub: add topics, upload `social-preview.png` | You | Link cards show the panels |
| 0.7 | X bio: "Making AI agents draw what they do. github.com/paperum/cc-paperum" | You | Bio updated |
| 0.8 | Join communities (only join, no posting): [Squid Club form](https://www.squid-club.com/join) (waiting list), [Claude Code Community WhatsApp](https://www.claudecodecommunity.org/), [Claude Israel User Group](https://www.meetup.com/claude-israel-user-group/), the Hebrew "Claude Code" Facebook group, the r/ClaudeCode Discord | You | Joined or on the list |
| 0.9 | Commit and push all of this | Claude, after you say yes | On GitHub |

## Phase 1: Find the first 5 users (Tue 8 Dec – Sun 20 Dec)

**Goal:** 5 people install it, and 3 give written feedback.

| Day | Action | Text |
|---|---|---|
| Tue 8 Dec, 15:00–17:00 IL | **r/ClaudeAI tester request.** Attach the captioned clip. Stay online 2 hours and reply to all. | "Looking for 3 people to try a small Claude Code mod" (below) |
| Wed 9 Dec | **r/ClaudeCode Discord**, feedback channel | Same request, shorter |
| Thu 10 Dec | **Hebrew Facebook group "Claude Code"** (read the rules first) | Hebrew request (below) |
| When admitted | **Squid Club WhatsApp**: read a few days, help others, then post the request once | Hebrew request |
| Every day, 15 min | **X:** search "Claude Code" (Latest tab), reply where people can't follow the agent. Attach the short clip. Link only in a second reply. | Pain line + fix line |
| Twice a week | Comment on posts by Claude Code plugin builders (list in social-media.md) | Useful comments, not ads |
| After each tester | Ask them 3 questions (below). Write the answers in a GitHub issue. | |
| Sat 19 – Sun 20 Dec | **Fix the top 3 problems** testers found | |

**Tester request (English):**

> **Title:** Looking for 3 people to try a small Claude Code mod and tell me what's confusing
>
> I built a mod that draws what Claude Code is doing, beside the chat: the product, the part being changed, and a plain-words log (clip below).
>
> I don't know anyone else who uses Claude Code, so I can't tell if it makes sense to others. Would 3 people try it for 5 minutes and tell me honestly what's confusing?
>
> https://github.com/paperum/cc-paperum (MIT, early prototype)

**Tester request (Hebrew):**

> היי, בניתי תוסף קטן ל-Claude Code שמצייר ליד הצ'אט מה הסוכן עושה: את המוצר, את החלק שמשתנה, ויומן במילים פשוטות (סרטון מצורף).
>
> מחפש 3 אנשים שינסו אותו 5 דקות ויגידו לי בכנות מה לא ברור. קוד פתוח, אב-טיפוס ראשון:
> https://github.com/paperum/cc-paperum

**3 questions for each tester:**

1. After 5 seconds of the clip, before trying: what do you think it does?
2. Where did install or first use get stuck?
3. Would you keep it on? Why or why not?

**Rule:** if 2 of 3 testers can't say what it does after the clip, fix the clip and the first line before Phase 3.

## Phase 2: Show it live and prepare the launch (Mon 21 Dec – Sun 3 Jan)

| Date | Action |
|---|---|
| Thu 17 Dec or later | **awesome-claude-code:** the repo is now 14 days old. Submit via the web form only (text in promotion.md). |
| Mon 21 Dec, 18:00–20:00 | **Tel Aviv Claude Meetup** ([details](https://allai.events/event/tel-aviv--claude-meetup)). Ask the organizers for a 2-minute "show what you built" slot. Bring a laptop with a wide terminal and a QR code to the repo. Collect 3 contacts who want to try it. |
| After the fixes | **Official plugin directory:** submit (claude.ai/directory/manage → Submit new → Plugin bundle, path `mod`). Review takes time, so submit before the launch. |
| After the fixes | **Indexes:** ClaudePluginHub, Claude Marketplaces, ComposioHQ awesome-claude-plugins (see promotion.md). These bring slow, steady visitors. |
| 24 Dec – 3 Jan | **Holidays: little traffic.** No big posts. Polish the README, write the dev.to article, prepare the launch posts with tester quotes. |

**2-minute demo script for the meetup:**

1. (15 s) "Claude Code writes faster than I can read. Who else feels this?"
2. (60 s) Run a small task live, like "make tic tac toe". Point at WHAT, then ZOOM, then NOW.
3. (30 s) "It's open source. One command to install." Show the QR code.
4. (15 s) "I'm looking for 3 people to try it this week. Talk to me after."

## Phase 3: Full launch (Tue 5 Jan – Fri 22 Jan 2027)

Only if Phase 1 worked: testers understood it and install works. Use the improved posts, with real tester quotes.

| Date | Place | Notes |
|---|---|---|
| Tue 5 Jan | **r/ClaudeAI** full post | Not the same text as the tester post. Lead with the new message and clip. |
| Tue 5 Jan | **LinkedIn** (English) | **Link in the first comment**, not in the post. Ask 3–5 people to comment in the first hour. |
| Thu 7 Jan | **X thread** | Short clip in post 1, link in a reply |
| Tue 12 Jan, 16:00–17:00 IL | **Show HN** | Text in promotion.md. Stay online 3 hours and answer every comment. |
| Thu 14 Jan | **r/ClaudeCode** | The "how I built it" text (social-media.md) |
| Mon 18 Jan | **r/commandline** | Lead with the terminal art, not AI. Read the rules first. |
| Wed 20 Jan | **r/vibecoding** | Read the rules first |
| Thu 21 Jan | **Console.dev** email | Text in promotion.md |
| Fri 22 Jan | **dev.to article** | "How I made Claude Code draw what it's doing" |
| Optional | Bluesky, Mastodon, Threads, Shorts, TikTok, Reels | Low value without followers. Post once with hashtags if you have time. |

Reddit: one subreddit at a time, new words each time, never two on the same day.

## Phase 4: Keep it alive (from late January)

- **Every week:** one "build in public" post on X and LinkedIn: a new picture it drew, a fix, a tester quote.
- **Every release:** a GitHub release with a short clip. Post it.
- **Every issue or comment:** answer within a day.
- **Every month:** check the numbers (below) and drop channels that bring nothing.

## Numbers to check

Check every Sunday. GitHub keeps traffic for 14 days only, so write the numbers down.

Command: `gh api repos/paperum/cc-paperum/traffic/popular/referrers` and `.../traffic/views`, or the repo's Insights → Traffic page.

| Week | Visitors (unique) | Top source | Stars | Testers | Feedback |
|---|---|---|---|---|---|
| 4 Dec | 1 | X | 1 | 0 | 0 |
| 13 Dec | | | | | |
| 20 Dec | | | | | |
| 27 Dec | | | | | |
| 10 Jan | | | | | |
| 24 Jan | | | | | |

**Targets** (modest, for an early prototype):

- By 20 Dec: 5 testers, 3 written feedbacks.
- By 24 Jan: 50 stars, 10 people using it, listed in the official directory.

## Risks

| Risk | What to do |
|---|---|
| Reddit hides posts from new or low-karma accounts | Comment helpfully in r/ClaudeAI for a few days before posting. Check the post shows when logged out. |
| The directory rejects or delays the mod | Submit early. Make the README say what the mod sends (only Claude Code's own model calls). |
| A recording shows private text | Watch every new clip to the end before posting. |
| Testers can't install it | Fix install before Phase 3. Do not launch with a broken install. |
| Still no reactions after Phase 1 | The idea may need a different audience. Try r/vibecoding and non-programmers who use agents, before the full launch. |

## Links

- Post texts: [promotion.md](promotion.md), [social-media.md](social-media.md)
- Israeli groups: [Squid Club](https://www.squid-club.com/join), [Claude Israel User Group](https://www.meetup.com/claude-israel-user-group/), [Tel Aviv meetup 21 Dec](https://allai.events/event/tel-aviv--claude-meetup)
- International: [Claude Code Community WhatsApp](https://www.claudecodecommunity.org/), [r/ClaudeCode Discord](https://discord.com/servers/r-claudecode-1530578814713856011)
- Tracking: Linear NJJ-100
