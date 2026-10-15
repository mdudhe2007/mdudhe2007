// Generates dist/stats.svg — a dark "bento" dashboard of live GitHub numbers.
//
// Runs inside GitHub Actions with the built-in GITHUB_TOKEN (no personal token):
//   GITHUB_TOKEN=... GH_LOGIN=mdudhe2007 node scripts/generate-stats.mjs dist
//
// Zero dependencies (Node 20+ global fetch). Every number comes from the
// GitHub GraphQL API at run time — nothing is hard-coded.
//
// Local preview without a token:
//   STATS_FIXTURE=path/to/data.json node scripts/generate-stats.mjs /tmp/out
// (the fixture must match the shape returned by collect(); see SETUP.md)

import { mkdirSync, writeFileSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { T, RAMP, esc } from './theme.mjs';

const LOGIN = process.env.GH_LOGIN || process.env.GITHUB_REPOSITORY_OWNER;
const TOKEN = process.env.GITHUB_TOKEN;
const OUT = process.argv[2] || 'dist';

// ------------------------------------------------------------------ API
async function gql(query, variables = {}) {
  for (let attempt = 1; ; attempt++) {
    const res = await fetch('https://api.github.com/graphql', {
      method: 'POST',
      headers: { Authorization: `bearer ${TOKEN}`, 'Content-Type': 'application/json', 'User-Agent': 'profile-stats' },
      body: JSON.stringify({ query, variables }),
    });
    if (res.status >= 500 && attempt < 3) { await new Promise((r) => setTimeout(r, 2000 * attempt)); continue; }
    const body = await res.json().catch(() => ({}));
    if (!res.ok || body.errors) {
      throw new Error(`GraphQL ${res.status}: ${JSON.stringify(body.errors || body).slice(0, 500)}`);
    }
    return body.data;
  }
}

const PROFILE = `query($login:String!){ user(login:$login){
  login createdAt
  followers{totalCount} following{totalCount}
  pullRequests{totalCount} merged: pullRequests(states:MERGED){totalCount}
  issues{totalCount}
  publicRepos: repositories(ownerAffiliations:OWNER, privacy:PUBLIC){totalCount}
  contributionsCollection{ totalCommitContributions contributionYears }
}}`;

const REPOS = `query($login:String!,$after:String){ user(login:$login){
  repositories(first:100, after:$after, ownerAffiliations:OWNER, privacy:PUBLIC, isFork:false){
    pageInfo{hasNextPage endCursor}
    nodes{ name stargazerCount
      languages(first:20, orderBy:{field:SIZE,direction:DESC}){ edges{ size node{ name } } } }
  }}}`;

export async function collect(login) {
  const { user } = await gql(PROFILE, { login });
  if (!user) throw new Error(`GitHub user "${login}" not found`);

  // Original (non-fork) public repos: stars + language bytes
  const repos = [];
  let after = null;
  do {
    const d = await gql(REPOS, { login, after });
    const page = d.user.repositories;
    repos.push(...page.nodes);
    after = page.pageInfo.hasNextPage ? page.pageInfo.endCursor : null;
  } while (after);

  const bytes = {};
  for (const r of repos) for (const e of r.languages.edges) bytes[e.node.name] = (bytes[e.node.name] || 0) + e.size;

  // Contribution calendar for every year the account has been active
  // (one aliased query), so streaks and totals are all-time, not just 12 months.
  const now = new Date();
  const years = [...user.contributionsCollection.contributionYears].sort();
  const parts = years.map((y) => {
    const to = y === now.getUTCFullYear() ? now.toISOString() : `${y}-12-31T23:59:59Z`;
    return `y${y}: contributionsCollection(from:"${y}-01-01T00:00:00Z", to:"${to}"){ contributionCalendar{ weeks{ contributionDays{ date contributionCount } } } }`;
  });
  const days = [];
  if (parts.length) {
    const cal = await gql(`query($login:String!){ user(login:$login){ ${parts.join(' ')} } }`, { login });
    for (const y of years) for (const w of cal.user[`y${y}`].contributionCalendar.weeks) days.push(...w.contributionDays);
  }

  return {
    login: user.login,
    createdAt: user.createdAt,
    followers: user.followers.totalCount,
    following: user.following.totalCount,
    prs: user.pullRequests.totalCount,
    prsMerged: user.merged.totalCount,
    issues: user.issues.totalCount,
    publicRepos: user.publicRepos.totalCount,
    originalRepos: repos.length,
    stars: repos.reduce((s, r) => s + r.stargazerCount, 0),
    commitsYear: user.contributionsCollection.totalCommitContributions,
    languages: bytes,
    days,
    generatedAt: now.toISOString(),
  };
}

// ------------------------------------------------------------------ maths
export function streaks(rawDays, todayISO) {
  const today = todayISO.slice(0, 10);
  const map = new Map();
  for (const d of rawDays) if (d.date <= today) map.set(d.date, d.contributionCount);
  const days = [...map.entries()].sort(([a], [b]) => (a < b ? -1 : 1));
  const total = days.reduce((s, [, c]) => s + c, 0);

  let longest = { len: 0, start: null, end: null }, run = { len: 0, start: null };
  for (const [date, c] of days) {
    if (c > 0) {
      run = run.len ? { len: run.len + 1, start: run.start } : { len: 1, start: date };
      if (run.len > longest.len) longest = { len: run.len, start: run.start, end: date };
    } else run = { len: 0, start: null };
  }

  // Current streak: a quiet *today* doesn't break it — the day isn't over yet.
  let i = days.length - 1;
  if (i >= 0 && days[i][0] === today && days[i][1] === 0) i--;
  const end = i >= 0 && days[i][1] > 0 ? days[i][0] : null;
  let len = 0;
  while (i >= 0 && days[i][1] > 0) { len++; i--; }
  const current = { len, start: len ? days[i + 1][0] : null, end };

  return { total, longest, current, firstDate: days.length ? days[0][0] : null };
}

export function topLanguages(bytes, n = 6) {
  const sum = Object.values(bytes).reduce((a, b) => a + b, 0);
  if (!sum) return [];
  const sorted = Object.entries(bytes).sort((a, b) => b[1] - a[1]);
  const top = sorted.slice(0, n).map(([name, b]) => ({ name, share: b / sum }));
  const rest = sorted.slice(n).reduce((s, [, b]) => s + b, 0);
  if (rest > 0) top.push({ name: 'Other', share: rest / sum });
  return top;
}

// ------------------------------------------------------------------ render
const fmt = (n) => (n >= 10000 ? (n / 1000).toFixed(n >= 100000 ? 0 : 1).replace(/\.0$/, '') + 'k' : n.toLocaleString('en-US'));
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const short = (iso) => { const [y, m, d] = iso.split('-'); return `${MONTHS[+m - 1]} ${+d}, ${y}`; };
const range = (s) => (s.len ? (s.start === s.end ? short(s.start) : `${short(s.start)} – ${short(s.end)}`) : 'no active streak');
const pct = (x) => (x >= 0.1 ? (x * 100).toFixed(0) : (x * 100).toFixed(1)) + '%';

export function render(d) {
  const W = 1000, H = 508;
  const st = streaks(d.days, d.generatedAt);
  const langs = topLanguages(d.languages);
  const sinceYear = (st.firstDate || d.createdAt).slice(0, 4);

  const box = (x, y, w, h) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="16" fill="${T.surface}" fill-opacity=".72" stroke="${T.border}"/>`;
  const kicker = (x, y, s) => `<text x="${x}" y="${y}" font-family="${T.mono}" font-size="12" letter-spacing="2" fill="${T.cyan}">${esc(s)}</text>`;

  // --- streak panel
  const ratio = st.longest.len ? Math.min(1, st.current.len / st.longest.len) : 0;
  const R = 46, C = 2 * Math.PI * R;
  const streak = `
  ${box(32, 72, 440, 252)}
  ${kicker(60, 106, 'CONTRIBUTION STREAK')}
  <text x="58" y="184" font-family="${T.sans}" font-size="76" font-weight="800" letter-spacing="-2" fill="url(#num)">${fmt(st.current.len)}</text>
  <text x="60" y="212" font-family="${T.sans}" font-size="16" fill="${T.text}">day current streak</text>
  <text x="60" y="234" font-family="${T.mono}" font-size="12" fill="${T.faint}">${esc(range(st.current))}</text>
  <g transform="translate(386 166)">
    <circle r="${R}" fill="none" stroke="${T.border}" stroke-width="9"/>
    <circle r="${R}" fill="none" stroke="url(#ring)" stroke-width="9" stroke-linecap="round" stroke-dasharray="${(C * ratio).toFixed(1)} ${C.toFixed(1)}" transform="rotate(-90)"${ratio ? '' : ' opacity="0"'}/>
    <text y="-2" text-anchor="middle" font-family="${T.sans}" font-size="18" font-weight="700" fill="${T.text}">${Math.round(ratio * 100)}%</text>
    <text y="16" text-anchor="middle" font-family="${T.sans}" font-size="11" fill="${T.muted}">of best</text>
  </g>
  <line x1="60" x2="444" y1="254" y2="254" stroke="${T.border}"/>
  <text x="60" y="286" font-family="${T.sans}" font-size="24" font-weight="700" fill="${T.text}">${fmt(st.longest.len)}<tspan font-size="14" font-weight="400" fill="${T.muted}"> days · longest</tspan></text>
  <text x="60" y="306" font-family="${T.mono}" font-size="11" fill="${T.faint}">${esc(range(st.longest))}</text>
  <text x="270" y="286" font-family="${T.sans}" font-size="24" font-weight="700" fill="${T.text}">${fmt(st.total)}<tspan font-size="14" font-weight="400" fill="${T.muted}"> contributions</tspan></text>
  <text x="270" y="306" font-family="${T.mono}" font-size="11" fill="${T.faint}">since ${esc(sinceYear)}</text>`;

  // --- overview tiles
  const tiles = [
    ['Stars earned', d.stars, 'on original repos'],
    ['Public repos', d.publicRepos, `${d.originalRepos} original`],
    ['Commits', d.commitsYear, 'last 12 months'],
    ['Pull requests', d.prs, `${fmt(d.prsMerged)} merged`],
    ['Issues opened', d.issues, 'all time'],
    ['Followers', d.followers, `${fmt(d.following)} following`],
  ];
  const tw = 152, th = 118, tx0 = 488, ty0 = 72;
  const overview = tiles.map(([label, value, sub], i) => {
    const x = tx0 + (i % 3) * (tw + 8), y = ty0 + Math.floor(i / 3) * (th + 16);
    return `${box(x, y, tw, th)}
  <text x="${x + 18}" y="${y + 30}" font-family="${T.sans}" font-size="13" fill="${T.muted}">${esc(label)}</text>
  <text x="${x + 17}" y="${y + 72}" font-family="${T.sans}" font-size="34" font-weight="800" letter-spacing="-1" fill="${T.text}">${fmt(value)}</text>
  <text x="${x + 18}" y="${y + 96}" font-family="${T.mono}" font-size="11" fill="${T.faint}">${esc(sub)}</text>`;
  }).join('');

  // --- languages
  const lx = 60, lw = 880, ly = 382;
  let bar = '', legend = '', acc = 0;
  langs.forEach((l, i) => {
    const w = Math.max(l.share * lw, 2), color = l.name === 'Other' ? T.faint : RAMP[i % RAMP.length];
    bar += `<rect x="${(lx + acc).toFixed(1)}" y="${ly}" width="${w.toFixed(1)}" height="12" fill="${color}"/>`;
    acc += l.share * lw;
    const col = lw / Math.max(langs.length, 4), gx = lx + i * col;
    legend += `<circle cx="${gx + 5}" cy="${ly + 46}" r="5" fill="${color}"/>
  <text x="${gx + 18}" y="${ly + 51}" font-family="${T.sans}" font-size="14" fill="${T.text}">${esc(l.name)} <tspan font-family="${T.mono}" font-size="12" fill="${T.muted}">${pct(l.share)}</tspan></text>`;
  });
  const languages = `
  ${box(32, 340, 936, 128)}
  ${kicker(60, 368, 'TOP LANGUAGES · SHARE OF BYTES IN ORIGINAL PUBLIC REPOS')}
  ${langs.length ? `<clipPath id="barclip"><rect x="${lx}" y="${ly}" width="${lw}" height="12" rx="6"/></clipPath>
  <rect x="${lx}" y="${ly}" width="${lw}" height="12" rx="6" fill="${T.border}"/>
  <g clip-path="url(#barclip)">${bar}</g>${legend}`
    : `<text x="${lx}" y="${ly + 20}" font-family="${T.sans}" font-size="14" fill="${T.muted}">No language data in public repositories yet.</text>`}`;

  const stamp = d.generatedAt.slice(0, 10);
  const alt = `GitHub stats for @${d.login}: ${st.current.len}-day current streak, longest ${st.longest.len} days, ${st.total} contributions since ${sinceYear}; ${d.stars} stars, ${d.publicRepos} public repos, ${d.commitsYear} commits in the last 12 months, ${d.prs} pull requests (${d.prsMerged} merged), ${d.issues} issues, ${d.followers} followers. Top languages: ${langs.map((l) => `${l.name} ${pct(l.share)}`).join(', ') || 'none'}. Updated ${stamp}.`;

  return `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" role="img" aria-labelledby="t d">
<title id="t">GitHub stats — @${esc(d.login)}</title>
<desc id="d">${esc(alt)}</desc>
<defs>
  <linearGradient id="bg" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${T.bg1}"/><stop offset="1" stop-color="${T.bg0}"/></linearGradient>
  <linearGradient id="edge" x1="0" x2="1"><stop offset="0" stop-color="${T.indigo}" stop-opacity=".55"/><stop offset=".5" stop-color="${T.border}"/><stop offset="1" stop-color="${T.cyan}" stop-opacity=".35"/></linearGradient>
  <linearGradient id="num" gradientUnits="userSpaceOnUse" x1="58" x2="300"><stop offset="0" stop-color="#FFFFFF"/><stop offset="1" stop-color="#B7BEFF"/></linearGradient>
  <linearGradient id="ring" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${T.cyan}"/><stop offset="1" stop-color="${T.indigo}"/></linearGradient>
  <radialGradient id="glow" cx="250" cy="120" r="380" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="${T.indigo}" stop-opacity=".18"/><stop offset="1" stop-color="${T.indigo}" stop-opacity="0"/></radialGradient>
  <clipPath id="clip"><rect width="${W}" height="${H}" rx="22"/></clipPath>
</defs>
<g clip-path="url(#clip)">
  <rect width="${W}" height="${H}" fill="url(#bg)"/><rect width="${W}" height="${H}" fill="url(#glow)"/>
  <text x="34" y="44" font-family="${T.mono}" font-size="13" letter-spacing="2.5" fill="${T.text}" fill-opacity=".9">GITHUB IN NUMBERS</text>
  <text x="966" y="44" text-anchor="end" font-family="${T.mono}" font-size="13" fill="${T.muted}">@${esc(d.login)}</text>
  ${streak}
  ${overview}
  ${languages}
  <text x="34" y="492" font-family="${T.mono}" font-size="11" fill="${T.faint}">public data via GitHub GraphQL API · updated ${stamp} UTC · language share reflects code volume, not skill</text>
</g>
<rect x=".75" y=".75" width="${W - 1.5}" height="${H - 1.5}" rx="21.5" fill="none" stroke="url(#edge)" stroke-width="1.5"/>
</svg>
`;
}

// ------------------------------------------------------------------ main
if (import.meta.url === `file://${process.argv[1]}`) {
  let data;
  if (process.env.STATS_FIXTURE) {
    data = JSON.parse(readFileSync(process.env.STATS_FIXTURE, 'utf8'));
    console.warn('Using fixture data — preview only, do not publish.');
  } else {
    if (!TOKEN) throw new Error('GITHUB_TOKEN is not set');
    if (!LOGIN) throw new Error('GH_LOGIN is not set');
    data = await collect(LOGIN);
  }
  mkdirSync(OUT, { recursive: true });
  writeFileSync(join(OUT, 'stats.svg'), render(data));
  const s = streaks(data.days, data.generatedAt);
  console.log(`stats.svg written for @${data.login}: ${data.publicRepos} repos, ${data.stars} stars, streak ${s.current.len}/${s.longest.len}, ${s.total} contributions`);
}
