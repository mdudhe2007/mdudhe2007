# Profile README — setup, verification and design notes

Everything in this folder belongs in a **public repository named exactly `mdudhe2007`** under the account `mdudhe2007`. GitHub shows that repo's `README.md` on your profile page.

```
mdudhe2007/                       ← repo root (default branch: main)
├── README.md                     the profile itself
├── SETUP.md                      this file (not shown on the profile)
├── assets/                       static SVGs, committed as-is
│   ├── banner.svg                animated hero
│   ├── divider.svg               section divider (reused)
│   ├── tech-stack.svg            toolbox panel
│   ├── project-*.svg             4 project cards
│   ├── link-*.svg                social link pills
│   └── footer.svg
├── scripts/
│   ├── theme.mjs                 shared colours, fonts, iso helper
│   └── generate-stats.mjs        live stats card (runs in Actions, no deps)
├── tools/                        only needed to rebuild assets/
│   ├── build-assets.mjs
│   └── package.json              devDependency: simple-icons (CC0)
└── .github/workflows/
    └── profile-stats.yml         daily: stats.svg + snake → `output` branch
```

---

## 1. Put it online (about 5 minutes)

1. On GitHub: **New repository** → name it `mdudhe2007` → **Public** → create it (an empty repo is fine; GitHub will say "you found a secret!").
2. Push this folder to the `main` branch:
   ```bash
   cd mdudhe2007
   git init -b main
   git add .
   git commit -m "Profile README"
   git remote add origin https://github.com/mdudhe2007/mdudhe2007.git
   git push -u origin main
   ```
3. Open **Settings → Actions → General** in that repo and make sure:
   - *Actions permissions* allows actions (default "Allow all actions" is fine; if you restrict it, allow `actions/checkout` and `Platane/snk`).
   - *Workflow permissions* — the workflow asks for `contents: write` itself, so the default "Read repository contents" setting is fine.
4. The push in step 2 triggers **Actions → Profile stats & snake** automatically. Wait for the green tick (≈1 min). It creates the `output` branch with `stats.svg`, `snake-dark.svg` and `snake-light.svg`.
   *Until that first run finishes, the "GitHub in numbers" images on your profile are blank — this is expected.*
5. Visit `https://github.com/mdudhe2007` and check it against the checklist below.

**No secrets or personal tokens are needed.** The workflow uses the built-in `GITHUB_TOKEN`, which can read your public profile data and push to this one repo. Never paste a token into the README, an SVG or a URL.

## 2. How the live parts work

| Image | Source | Refresh |
|---|---|---|
| `output/stats.svg` | `scripts/generate-stats.mjs` → GitHub GraphQL API | daily 21:17 UTC (02:47 IST), on push to `scripts/**`, or **Run workflow** |
| `output/snake-*.svg` | [`Platane/snk`](https://github.com/Platane/snk) from your contribution calendar | same run |

What the stats card shows, and how each number is calculated:

- **Current / longest streak, total contributions** — every day of your contribution calendar since your first active year. A day with zero contributions *today* doesn't break the current streak (the day isn't over). Dates are UTC, the same as GitHub's API.
- **Stars earned** — sum of stars on your own, non-fork public repos.
- **Public repos** — all public repos you own; the sub-line counts originals (non-forks).
- **Commits** — commit contributions in the last 12 months (GitHub's own figure).
- **Pull requests / merged, Issues opened, Followers / following** — all-time public counts.
- **Top languages** — bytes per language (GitHub Linguist) summed across your *original* public repos; top 6 plus "Other". It measures code volume, not skill — a single large HTML file can outweigh a lot of careful C++.

Not shown on purpose: GitHub already draws your contribution calendar right below the README, so the card doesn't repeat it. Private-repo activity only appears if you enable *Settings → Public profile → Include private contributions*, and then only as anonymous counts.

GitHub caches README images; after a run it can take a few minutes for new numbers to appear.

## 3. Replace the placeholders

Search the README for `TODO(verify)`. Each one is inside an HTML comment, so nothing unverified is visible until you uncomment it.

| Placeholder | What to do |
|---|---|
| LinkedIn / Email pills | Put in your real URL/address and remove the `<!-- -->` around the line. |
| Communities (WLUG, WCE ACM, CodeChef WCE, WCE SAIT, GSSoC) | Keep only what's true, add your role and a link. |
| Hackathons | Real entries only: name, year, project link, actual result. |
| Competitive programming | Only accounts that exist. |
| N-Queens game | Add a card once the repo is public (below). |
| Profile-view counter | Optional; it counts page loads, not people. |

**Adding a project card:** in `tools/build-assets.mjs`, copy one of the `card('project-….svg', {...})` blocks and change the kicker, title, hook and chips (keep the hook under ~55 characters). Rebuild (section 5), then add the `<a><img></a>` + description lines to the README, following the existing pattern.

## 4. Test the rendering

- **Before pushing:** open any file in `assets/` in Chrome or Firefox — that's exactly how GitHub displays them (as `<img>`; no scripts, no external fonts).
- **After pushing:** check the profile in dark and light theme (*Settings → Appearance*), on a phone (GitHub mobile app and mobile browser), and with *Reduce motion* turned on in your OS — animations stop and every image still reads correctly.
- **Stats preview without a token:** `STATS_FIXTURE=fake.json node scripts/generate-stats.mjs /tmp/out` renders from a JSON file shaped like the object `collect()` returns. Use it only to check layout; never commit a fixture-generated card.

## 5. Updating later

- **Words** — edit `README.md` directly.
- **Banner text, colours, tech stack, project cards** — edit `scripts/theme.mjs` or `tools/build-assets.mjs`, then:
  ```bash
  cd tools && npm install && npm run build && cd ..
  git add assets && git commit -m "Refresh profile art" && git push
  ```
- **Moving a technology** between *shipping / learning / exploring* — edit the `bands` list in `techStack()` and rebuild. Only list something under "shipping with" once a public repo uses it.
- **Action updates** — the two actions are pinned to commit SHAs (the tag is in the comment). To upgrade, look up the new release's commit SHA on its GitHub releases page and replace both the SHA and the comment.

## 6. Troubleshooting

| Symptom | Fix |
|---|---|
| Stats/snake images are broken | The workflow hasn't succeeded yet. Actions tab → open the run → read the failing step. Then **Run workflow** again. |
| `GraphQL 401/403` | Workflow permissions or org policy blocked the token; re-check step 3 of section 1. |
| `git push` rejected in the last step | Branch protection on `output`? Remove it — the branch is regenerated each run. |
| Numbers look stale | GitHub image cache; wait a few minutes or hard-refresh. Scheduled runs can also start late under load. |
| Scheduled runs stopped | GitHub pauses schedules in repos with no activity for 60 days. Actions tab → enable the workflow, or push any commit. |
| Snake is empty | It mirrors your contribution calendar; with no contributions in the last year there's nothing to eat. |

---

## Verification checklist

Done while building this (in a sandbox, without access to your account's API):

- [x] Username `mdudhe2007` exists; public profile read (20 public repos, Walchand College of Engineering, Sangli, 4 achievements shown).
- [x] Pinned repos cloned and read: `dudu-playground`, `Sign-In-Sign-Up`, `TO-DO-LIST`, `Weather-App` — descriptions, features and tech in the README come from their code and READMEs.
- [x] `WCE-ACM-Pit-Stop-Challenge` cloned and read (MERN, features as described).
- [x] No live demo links: the only deploy URLs in these repos are examples in a deployment guide, so none are claimed.
- [x] Instagram link taken from your own `dudu-playground` site.
- [x] All 12 SVGs parse as valid XML; rendered as `<img>` in Chromium and visually checked, including the typing animation mid-cycle.
- [x] Stats generator: streak/language maths unit-tested; card rendered from **dummy** data to check layout (not shipped).
- [x] Workflow YAML validated against the Actions schema; the publish step simulated against a local bare repo (orphan `output` branch with exactly the 3 SVGs).
- [x] Action pins resolved from the upstream repos: `actions/checkout` v7.0.1 → `3d3c42e5…`, `Platane/snk` v3.5.0 → `d8f67150…`.
- [x] No token, email address or private data anywhere in the files.

Still to check on GitHub (needs your account):

- [ ] Repo is named exactly `mdudhe2007`, public, default branch `main`.
- [ ] First workflow run is green and `https://raw.githubusercontent.com/mdudhe2007/mdudhe2007/output/stats.svg` opens.
- [ ] The numbers on the stats card match your profile (followers, repo count, the contribution graph's yearly total).
- [ ] `duduboiii123/WCE-ACM-Pit-Stop-Challenge` is your project (it lives under a different account) — if a teammate owns it, say "team project" in its description and credit them.
- [ ] Your merged-PRs search link shows your PRs (GitHub may ask visitors to sign in for search).
- [ ] Every `TODO(verify)` is either filled with something true or left commented out.
- [ ] Dark theme, light theme, phone, reduced motion all look right.

---

## Design notes

**Concept — "the stack, in layers."** The hero's isometric slabs labelled *ui / api / data* are the full-stack idea drawn literally, floating over a perspective grid for depth. That one motif — 2:1 isometric plinths with a cyan-edged top face — repeats on every project card and the footer, so the page feels designed as one piece rather than assembled from widgets.

**Palette.** Charcoal `#0A0D14` → navy `#0F1422` backgrounds, slate panels `#131A2A`, one blue-violet family (`#6B78FF` → `#A47BFF`) and a single restrained cyan `#5FD3E4` for highlights and "live" signals. Text is `#E9EDF7` with `#8C96AD` for secondary. Every SVG pulls from `scripts/theme.mjs`, including the generated stats card, whose language bars use a palette ramp instead of GitHub's rainbow linguist colours.

**Hierarchy.** Hero (who + what) → link pills → About with a code-style summary of current focus → Toolbox → Selected work (the most space, because real work is the most credible thing here) → Open source → Numbers → footer. Sections carry `01`–`05` labels to echo the mono kickers inside the art. All important text — descriptions, links, highlights — is real Markdown, so it's selectable, searchable and readable on a phone even where an image scales down.

**Typography.** System font stacks only (Inter / Segoe UI / Helvetica for sans, JetBrains Mono / SF Mono / Menlo / Consolas for mono). GitHub serves SVGs as images, which can't load web fonts, so the art is designed to look right with whichever of these the visitor has.

**Animation.** Three purposeful movers, nothing else: the hero terminal types four lines about what you're doing; the hero layers drift slightly with two dots orbiting; the snake eats your real contribution graph. Dividers get one faint light sweep. All CSS animation is switched off under `prefers-reduced-motion`, and every animated SVG's resting state is a complete, readable frame (first terminal line fully typed), so nothing breaks if animation is unsupported.

**Statistics.** One self-generated card instead of four third-party widgets: one image request, no dependency on free hosted services that rate-limit or go offline, numbers computed from the official API with documented methods, and a visible "updated" date. If the workflow ever fails, the previous card stays up because the `output` branch is only replaced on success.

**Known limitations.**
- On narrow phones the SVG panels scale down with the screen, so their small labels get tiny; that's why every description and link is also in Markdown.
- The typing effect assumes a monospace glyph ≈ 0.6 em wide; on fonts that are slightly narrower the cursor stops a few pixels past the text.
- GitHub image caching means numbers can lag a run by a few minutes.
- Contribution data follows GitHub's rules: private work only counts if you enable private contributions; streaks use UTC days.
- I couldn't list all 20 of your repos from here (only the pinned four and the Pit Stop repo), so a strong repo I didn't see may deserve a card.

## Optional enhancements

- A card for the N-Queens game once it's public.
- A short demo GIF (or link to the ones already in each repo's `snapshots/`) under each project.
- A light-theme variant of the panels via `<picture>` — doable with the same generator, but the dark panels already read well on GitHub's light theme.
- GitHub Pages deploys for the frontend projects, then "Live demo →" links next to each repository link.
- A "latest work" line generated by the same workflow from your most recently pushed repo.
