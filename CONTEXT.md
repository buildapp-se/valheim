# Valheim Food Planner

Static web app at `buildapp.se/valheim/` for picking Valheim food. Listed last on the buildapp.se front page (since 2026-09-15). English only. Desktop first, works at phone width.

## What it does

- **Biome gate.** First visit asks for the highest biome reached. Everything from later biomes is hidden: foods, meads, resources, combos. Header has "Next biome" (one step) and "Show all".
- **Best food.** Top 5 three-food combos per build, from dishes whose whole ingredient tree is ticked in Resources. Feasts behind a toggle, default off.
- **Overview.** Every food with a stacked bar (red health, yellow stamina, blue eitr) and a thin green hp/tick bar. Column headers sort: first click biggest first (Food A to Z), second click flips. Station sorts by the level number in the station name, none counts as 0. "Per biome" (default on) sorts inside biome groups, highest biome first; off gives one flat list with a biome tag. "Combos" switches to the top 30 three-food sums for the clicked column; Food and Station order the top 30 by total.
- **Best-food cards** show health, stamina, eitr, total, hp/tick and duration per combo. Under them, and on every row in Combos mode, a line adds the player's own base: "You: 25 + 225 = 250 health · 50 + 73 = 123 stamina". Build scores do not count the base.
- **Gather list.** Dishes and meads counted in portions, one per thing you eat. Steppers move in whole crafts: a dish that makes 3 per craft steps by 3, a feast by 10 (one placed feast serves 10, wiki Feast page). The big buttons are five crafts, the in-game shift-click. Dishes that do not step by 1 carry an i tooltip explaining why. Meads show their effect in small text on the name line and "Mead ketill + Fermenter: ingredients" on the second line. A search field above the list filters dishes and meads on name, station, ingredients and mead effect. Under 900 px the result sits below every dish row (about 8 900 px down at Plains), so once something is picked the head carries a "What to gather" link to it; wider, the result is beside the list and the link is hidden. Output: raw resources grouped by biome with source, plus crafting order, feasts shown as feasts = portions. Every row under Raw resources and Crafting order has a "have" field: what you already hold is taken off that row and off everything under it (flour in the chest lowers the barley). A covered row stays at 0. Clear empties the picks, not what you have. A pick whose row is hidden (feasts off, a resource unticked, a lower biome) stays saved but counts nowhere, not in the totals and not in the nav badge; the head says how many are hidden, and they come back when the row does.
- **Resources.** Checklist of raw resources up to your biome, all ticked by default, each with a one-line source. An unticked resource hides every dish and mead that needs it, anywhere in its recipe tree, from every section.
- **Combo stepper.** Each combo shows `− N +`: plus adds one craft of each of its three foods to the gather list, N is how many full rounds the list holds.

## Build scores

Three foods, summed. Decided in the grill 2026-09-14.

| Build | Score |
|---|---|
| Max health / stamina / eitr | that stat |
| Warrior | H + S − abs(H − S) |
| Mage | 2E + H + S − abs(H − S) |
| Max total | H + S + E |

Ties break on summed hp/tick, then on the shortest duration.

## Look

Redesigned 2026-09-14 from a Claude Design handoff: **carved dark wood, cold iron, one ember**.
Flat plank surfaces with a hairline top light and a 2px radius; firelight only on the active
section, the chosen biome and the primary action. Dark theme only.

- Tokens live at the top of `style.css` as custom properties. Surfaces `--bg/--plank/--plank-2`,
  ink `--ink/--ink-2/--ink-3`, accent `--ember/--ember-hi`. Old names (`--gold`, `--text`,
  `--panel`) are kept as aliases so `privacy.html` keeps resolving.
- Type: Grenze (display), IBM Plex Sans (UI), IBM Plex Mono (every number, so columns align).
  Self-hosted since 2026-11-25: latin woff2 subsets in `fonts/` (OFL, see `fonts/README.md`), no
  request to Google. Grenze and Plex Sans are variable fonts, one file each; Plex Mono has three
  static weights. `og.source.html` still loads them from Google, it is only rendered by hand.
- Text, controls, icons and breakpoints are in rem and em, so they follow the browser's default text size
  (since 2026-12-23); gaps, padding and borders are px. Pixel sizes and widths in this file mean at the
  16px default. `test-dom.mjs` fails on a `font-size` or breakpoint in px.
- Stat colours keep their meaning, shades lifted for AA on the new ground:
  health `#ef6b5e`, stamina `#e8c24a`, eitr `#6ea8ff`, regen `#63c48b`.
- Content max width is 1280 (was 1600): six build cards over 1600 made comparing combos a
  head-turn. Build cards are two columns, never three, because that is what the longest
  three-food pill line needs.
- Icons are one original set on a 24px grid, 1.75px stroke, `currentColor`, shipped as a hidden
  `<symbol>` sprite at the top of `index.html` and used via `<svg class="ic"><use href="#id">`.
  Names are kebab-case: `icon-*` stats, `biome-*`, `station-*`, `ui-*`, plus `app-icon` (the
  rune-cut V, also the favicon as an inline data URI). PNG copies of the mark live in `icons/`
  (favicon 16 and 32, apple-touch-icon 180, icon 192 and 512), screenshotted once in headless
  Chrome from the two SVG marks: redo them by hand if the mark changes. The head links the PNGs
  first and the SVG last, so browsers that take SVG favicons still get the sharp one.
- The share preview `icons/og.png` (1200x630) is rendered from `og.source.html` in the repo root:
  the hero's ridge, glow and type on the page ground. Not deployed. Rerender with headless Chromium at
  1200x630 after the fonts have loaded, and keep `og:image:alt` in `index.html` in step with it.
- Four sections stay **one scrolling page**, not tabs: choosing a combo, checking the numbers and
  gathering is one workflow, and tabs would hide the gather list exactly while it is being filled.
  The nav is sticky with scroll-spy and carries a live gather count. It is hidden on the first
  visit until a biome is chosen, because the sections it links to are hidden too.

## Architecture

- Vanilla TypeScript, `strict`, compiled by `tsc` to `dist/`. No framework, no bundler, no backend.
- `src/model.ts`: types, recipe expansion (`gather`), scoring (`BUILDS`, `bestCombos`), the player's base stats (`BASE`). No DOM, so `test.mjs` runs it in node.
- `src/ui.ts`: presentation helpers only — icon refs, the station/biome icon maps, the `h()` DOM
  builder and the single popover used by the info and warning marks.
- `src/data.ts`: every item. One `Item` is a raw resource (`source`), a crafted intermediate (`recipe`), a food (`food`, optionally with `recipe`) or a mead (`mead` + `recipe`). Material names must match an item name exactly.
- `src/app.ts`: all rendering. State in `localStorage` key `valheim-food-planner:v1`.
  Three pieces of view-only state are deliberately **not** persisted: the first-visit tile
  selection (you pick a tile, then confirm with Continue), which overview rows are
  expanded on phone, and the gather search text.
- `render()` redraws every section, except when only the picks (a + or −) or the "have" numbers changed: then
  `renderPicks()` swaps the steppers, the picked-row highlight and the gather head and result, and
  leaves every other node. A full redraw at Deep North is over 9 000 nodes.
- Every redraw keeps the control in use at its place on screen (`holdPlace()`), because a change can
  shorten the sections above it. The scroll position is kept in the history entry for reload and Back:
  WebKit restores it while the page is still the empty shell.
- `app.js` sets `ready` on `<html>` after the first render. Until then `style.css` keeps the nav
  invisible (visibility, so nothing moves), and a notice in `main` says the planner did not load if
  `ready` has not come after 3 s.
- Both pages carry a Content-Security-Policy meta tag, because the zone's header has no `script-src`. Scripts run only from
  buildapp.se and Cloudflare's analytics host: an inline script or `on...=` attribute is blocked. `test-dom.mjs` keeps the two
  tags equal and the pages free of inline script.
- Station strings are compound (`Cauldron (7) + Stone oven`, `Mead ketill + Fermenter`), so
  `stationIcon()` matches the **primary** station at the start of the string.
- Deploy: GitHub Actions builds, runs `npm test`, publishes `index.html`, `privacy.html`, `style.css`, `dist/*.js`, `icons/*.png` and `fonts/*.woff2` to Pages. A failing check blocks the deploy.
- `wiki-check.mjs` (`npm run wiki`) compares `src/data.ts` with the wiki's Food and Mead tables: which rows exist, biome, stats, duration, items per craft, feast or not, ingredients, mead batch size and cooldown. Not stations, not mead effect wording. It changes nothing. `.github/workflows/wiki-check.yml` runs it on the 2nd of every month and opens an issue on a difference, or comments on the one already open. If the wiki cannot be read or its tables change shape the run fails and no issue is opened.

```mermaid
graph LR
  USER[Browser]
  WIKI[valheim.weirdgloop.org wiki tables]

  subgraph SRC["src/ compiled by tsc"]
    DATA[data.ts items]
    MODEL[model.ts gather and scoring]
    UI[ui.ts helpers]
    APP[app.ts rendering]
  end

  LS[(localStorage)]
  GHA[GitHub Actions test and deploy]
  PAGES[GitHub Pages buildapp.se/valheim]

  WIKI --> DATA
  DATA --> MODEL
  MODEL --> APP
  UI --> APP
  APP --> LS
  GHA --> PAGES
  USER --> PAGES
  PAGES --> APP
```

## Stack

- Frontend: vanilla TypeScript and DOM, no framework, no bundler
- Code: TypeScript strict, compiled by `tsc` to `dist/`
- Data: `src/data.ts`, taken from the weirdgloop wiki, state in localStorage, no backend
- Tests: `npm test` (`tsc`, `node test.mjs` for data and model, `node test-dom.mjs` for the page: the compiled app run against `index.html` in linkedom and driven by clicks, `node wiki-check.mjs --self` for the wiki parser, no network)
- CI: GitHub Actions runs the tests and publishes to Pages; a failing check blocks the deploy
- Hosting: GitHub Pages, buildapp.se/valheim

## Data

Source: the Food and Mead tables on `valheim.weirdgloop.org` (CC BY-NC-SA), read 2026-09-14, Valheim 1.0.12. That wiki is the only one with Deep North rows; Fandom stops at Ashlands, wiki.gg blocks scripted reads. Resource sources come from each item's wiki page. Credit is in the footer.

Rechecked 2026-10-06 against both tables as revised on the wiki 2026-10-05 (Food) and 2026-09-27 (Mead), after the wiki filled the Deep North pages from datamined game values. Three rows changed: Oven Pancake is an eitr food (37/18/105, 30 min, 2 Poteitr), Kale Chips are 12 Kale for 4 at a level 6 Cauldron then the Stone oven, Berserkir mead makes 3 per batch. Seven mead cooldowns corrected (stored, not shown). Love Potion is on the wiki's mead table but is bought for coins, so it stays out.

`biome` means the progression tier the wiki table gives, not where the item grows. Egg is Plains because Haldor sells it after Yagluth.

Compared by script 2026-12-03 against the Food table as revised 2026-11-21 and the Mead table (unchanged since 2026-09-27): the meads match, the foods differ in seven places, none corrected yet (BACKLOG.md, Godkända förslag 2026-12-03, and issue #4). Until then the wiki has 96 foods and `src/data.ts` 95.

Items flagged `unverified` show a warning mark opening a popover with the reason. Current flags: Oatmeal stats, Pulled Bear healing, the Kale Chips recipe, and the Oat flour windmill ratio. All four now match datamined wiki pages (read 2026-10-06); the flags stay until someone has seen the values in game.

## Audits
Read by the cockpit Audits tab. One `- Label: YYYY-MM-DD, result` per check; conventions in elwyn-dash `docs/security.md`.
- Headers: 2026-12-23, pass, 6 of 6 on buildapp.se/valheim, Observatory B+ on buildapp.se; the zone CSP header still lacks script-src, both pages carry their own in a meta tag
- TLS: 2026-12-23, pass, SSL Labs A+ on all four buildapp.se endpoints, TLS 1.2 and 1.3 only, HSTS present
- Lighthouse: 2026-11-24, pass, live mobile first visit: performance 89, a11y 100, best practices 100, SEO 100, CLS 0,031 (was 0,49), LCP 3,0 s, TBT 0 ms
- Markup: 2026-11-24, pass, W3C Nu on the live page: 0 errors (the `blocking="render"` attribute is accepted), 5 warnings, all "section lacks heading" on the sections app.js fills; broken links last checked 2026-09-16 (0)
- UX: 2026-11-24, pass, 7 of 7 script checks pass on first visit (local, --interact), 6 of 7 with a biome chosen: the Fitts warn is the 18 px checkboxes, each inside a label of at least 44 px, so the script measured the input and not the target; review finding fixed: the empty gather list now says what to do (was 2026-09-16, pass, 5 of 6)
- npm audit: 2026-12-23, pass, 0 in production, 3 high in the dev chain (linkedom, waits upstream)
- Secrets: 2026-12-23, pass, gitleaks 0 findings in 112 commits
- Actions: 2026-12-23, pass, zizmor 0 high, 0 medium, 0 low
- WCAG 2.2 AA: 2026-12-23, fail, axe 4.14.0 live at 393 and 1280 px, index in four states and privacy.html: 0 violations except an unticked resource (contrast 3,78:1 and lower, BACKLOG P3, needs a taste decision); the three hero texts axe cannot judge were measured 2026-10-06 (lowest 5,35:1); keyboard-only pass done 2026-12-09
- Headers (automated): 2026-12-23, pass, 6 of 6 on buildapp.se/valheim, Observatory B+ on buildapp.se
- npm audit (automated): 2026-10-06, pass, 1 targets; 0 failed, 0 blocked; evidence C:/dev/aifabriken/.runs/audits/2026-10-06-batch-a/valheim.json
- Secrets (automated): 2026-10-06, pass, 2 targets; 0 failed, 0 blocked; evidence C:/dev/aifabriken/.runs/audits/2026-10-06-batch-a/valheim.json
- Actions (automated): 2026-10-06, pass, zizmor 0 high, 0 medium, 0 low; evidence C:/dev/aifabriken/.runs/audits/2026-10-06-batch-a/valheim.json
- Markup (automated): 2026-12-23, pass, html-validate 0 findings and 0 broken links on the live index with the CSP tag; W3C Nu not rerun, validator.w3.org answered 429 with a bot challenge
- WCAG 2.2 AA (automated): 2026-10-06, blocked, 1 targets; 0 failed, 1 blocked; evidence C:/dev/aifabriken/.runs/audits/2026-10-06-batch-a2/valheim.json
- OG image: 2026-11-24, pass, 1200x630 PNG, https://buildapp.se/valheim/icons/og.png; live file is byte-identical (sha256) to the card rendered from og.source.html, og tags live
- Database: 2026-10-25, none, localStorage
- OWASP Top 10: 2026-12-23, pass, 0 high, 0 medium: all source, both pages and both workflows read. Injection: all text goes in as text nodes or attributes, the one `innerHTML` takes a constant, script-src CSP on both pages (confirmed live the same day). Saved state is checked field by field before use. No accounts, server or secrets in the code. Components: 3 high in the test-only `linkedom` chain, not shipped. Low, open: GitHub Actions are pinned to tags, not commit SHAs
- ZAP baseline: 2026-10-27, n/a, static site on GitHub Pages with no server, cookies or forms; headers, TLS and markup are covered by their own columns, so a passive ZAP scan would repeat them
- Dependabot: 2026-12-23, warn, 3 open alerts: 0 runtime, 1 high 2 medium dev (domutils, via linkedom)
- Mutation: 2026-11-24, pass, Stryker 9 (command runner, test.mjs and test-dom.mjs): src/app.ts 98,9 % (94,18 on the first run today, never run before), src/ui.ts 100 % (never run), src/model.ts 89,35 % from 2026-11-04 not rerun; app.ts 16 surviving, all equivalent (fallbacks never reached, cache key, optional chaining on items that always have the field); tests by Claude
- internet.nl: 2026-12-23, warn, web 73 % on buildapp.se (https://internet.nl/site/buildapp.se/4523044/): no DNSSEC, HSTS under one year, cipher suites and key exchange hash; all zone settings, none in this repo
- Git history: 2026-12-23, warn, all 114 commits on all branches searched by script (added lines, messages, authors): no secrets, phone numbers or other people's names; the owner's private Gmail is the author address of 28 commits in this public repo
