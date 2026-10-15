// Builds every static SVG in /assets from one set of design tokens.
//
//   cd tools && npm install && npm run build
//
// Icons come from Simple Icons (CC0) and are inlined at build time, so the
// README never depends on an icon CDN being up.

import { writeFileSync, mkdirSync } from 'node:fs';
import * as si from 'simple-icons';
import { T, esc, REDUCED_MOTION, slab } from '../scripts/theme.mjs';

const OUT = new URL('../assets/', import.meta.url);
mkdirSync(OUT, { recursive: true });
const save = (name, svg) => {
  writeFileSync(new URL(name, OUT), svg.replace(/\n\s*\n/g, '\n').trim() + '\n');
  console.log('wrote assets/' + name, `(${(svg.length / 1024).toFixed(1)} KB)`);
};

const head = (w, h, title, desc) =>
  `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}" role="img" aria-labelledby="t d">
<title id="t">${esc(title)}</title>
<desc id="d">${esc(desc)}</desc>`;

// Shared panel background: rounded, layered gradient, hairline border.
const panelDefs = (id, w, h) => `
  <linearGradient id="${id}-bg" x1="0" y1="0" x2="1" y2="1">
    <stop offset="0" stop-color="${T.bg1}"/><stop offset="1" stop-color="${T.bg0}"/>
  </linearGradient>
  <linearGradient id="${id}-edge" x1="0" y1="0" x2="1" y2="0">
    <stop offset="0" stop-color="${T.indigo}" stop-opacity=".55"/>
    <stop offset=".5" stop-color="${T.border}"/>
    <stop offset="1" stop-color="${T.cyan}" stop-opacity=".35"/>
  </linearGradient>
  <clipPath id="${id}-clip"><rect width="${w}" height="${h}" rx="22"/></clipPath>`;
const panel = (id, w, h) =>
  `<rect width="${w}" height="${h}" rx="22" fill="url(#${id}-bg)"/>`;
const panelEdge = (id, w, h) =>
  `<rect x=".75" y=".75" width="${w - 1.5}" height="${h - 1.5}" rx="21.5" fill="none" stroke="url(#${id}-edge)" stroke-width="1.5"/>`;

// ---------------------------------------------------------------- banner
function banner() {
  const W = 1200, H = 420;
  const lines = [
    'building interactive web apps',
    'learning DSA in C++ and Java',
    'exploring Linux and DevOps',
    'shipping hackathon projects',
  ];
  const CW = 10.8;                      // ≈ 0.6em for an 18px monospace face
  const textX = 196, chipX = 72, chipY = 280, chipW = 528, chipH = 54;
  const cycle = 16, slot = cycle / lines.length, typePct = (1.3 / cycle) * 100;

  const css = [
    `.ln{opacity:0;animation:ln ${cycle}s linear infinite}.l0{opacity:1}`,
    `@keyframes ln{0%,23%{opacity:1}24.5%,100%{opacity:0}}`,
    `.cur{animation:blink 1s steps(2,start) infinite}@keyframes blink{to{opacity:0}}`,
    `.bob{animation:bob 6s ease-in-out infinite}@keyframes bob{0%,100%{transform:translateY(0)}50%{transform:translateY(-7px)}}`,
    `.pulse{animation:pulse 2.4s ease-in-out infinite}@keyframes pulse{0%,100%{opacity:.35}50%{opacity:1}}`,
  ];
  let typed = '';
  lines.forEach((txt, i) => {
    const w = Math.ceil(txt.length * CW) + 4;
    const delay = i === 0 ? 0 : -(cycle - i * slot);
    css.push(
      `.l${i}{animation-delay:${delay}s}`,
      `.c${i}{transform:translateX(${w}px);animation:c${i} ${cycle}s infinite;animation-delay:${delay}s}`,
      `@keyframes c${i}{0%{transform:translateX(0);animation-timing-function:steps(${txt.length},end)}${typePct.toFixed(2)}%,100%{transform:translateX(${w}px)}}`,
    );
    typed += `
    <g class="ln l${i}">
      <text x="${textX}" y="${chipY + 34}" font-family="${T.mono}" font-size="18" fill="${T.text}">${esc(txt)}</text>
      <g class="c${i}">
        <rect x="${textX - 2}" y="${chipY + 8}" width="${chipW}" height="${chipH - 16}" fill="${T.surface}"/>
        <rect class="cur" x="${textX - 1}" y="${chipY + 16}" width="2.5" height="22" fill="${T.cyan}"/>
      </g>
    </g>`;
  });

  // perspective floor
  const vpX = 920, vpY = 230, fy0 = 300, fy1 = H;
  let floor = '';
  for (let i = -15; i <= 15; i++) {
    const at = (y) => vpX + i * 78 * ((y - vpY) / (fy1 - vpY));
    floor += `<line x1="${at(fy0).toFixed(1)}" y1="${fy0}" x2="${at(fy1).toFixed(1)}" y2="${fy1}"/>`;
  }
  for (let k = 1; k <= 9; k++) {
    const y = fy0 + (fy1 - fy0) * Math.pow(k / 9, 1.8);
    floor += `<line x1="380" y1="${y.toFixed(1)}" x2="${W}" y2="${y.toFixed(1)}"/>`;
  }

  // isometric "full stack" — three floating layers
  const cx = 920, w = 118, t = 14;
  const layers = [
    { cy: 262, label: 'data', delay: 0 },
    { cy: 198, label: 'api', delay: -1.1 },
    { cy: 134, label: 'ui', delay: -2.2 },
  ];
  const stack = layers.map(({ cy, label, delay }, i) => {
    const s = slab(cx, cy, w, t);
    const inner = slab(cx, cy, w * 0.62, 0).top;
    const top = i === 2;
    return `
    <g class="bob" style="animation-delay:${delay}s">
      <polygon points="${s.left}" fill="#1B2342" stroke="${T.indigo}" stroke-opacity=".55" stroke-width="1.1"/>
      <polygon points="${s.right}" fill="#121830" stroke="${T.indigo}" stroke-opacity=".55" stroke-width="1.1"/>
      <polygon points="${s.top}" fill="url(#slabTop${top ? 'Hi' : ''})" stroke="${top ? T.cyan : T.indigo}" stroke-opacity="${top ? '.9' : '.7'}" stroke-width="1.2"/>
      <polygon points="${inner}" fill="none" stroke="${T.text}" stroke-opacity=".14"/>
      ${top ? `<text transform="matrix(1,.5,-1,.5,${cx},${cy})" x="0" y="0" text-anchor="middle" dominant-baseline="central" font-family="${T.mono}" font-size="30" font-weight="700" fill="${T.text}" fill-opacity=".9">&lt;/&gt;</text>` : ''}
      <line x1="${cx - w - 8}" y1="${cy + t / 2}" x2="${cx - w - 56}" y2="${cy + t / 2}" stroke="${T.faint}" stroke-dasharray="2 4"/>
      <text x="${cx - w - 64}" y="${cy + t / 2 + 4}" text-anchor="end" font-family="${T.mono}" font-size="12" letter-spacing="1.5" fill="${T.muted}">${label}</text>
    </g>`;
  }).join('');

  const nodes = [[1046, 58], [1102, 94], [1156, 50], [1128, 146], [1176, 116]];
  const edges = [[0, 1], [1, 2], [1, 3], [3, 4], [2, 4]];
  const orbit = `M${cx - 222},214 a222,64 0 1,0 444,0 a222,64 0 1,0 -444,0`;

  return `${head(W, H, 'Maharudra Dudhe — @mdudhe2007', 'Banner: name, tagline "Turning curiosity into things you can click", and an isometric three-layer stack (ui, api, data) floating above a perspective grid.')}
<defs>${panelDefs('b', W, H)}
  <linearGradient id="name" gradientUnits="userSpaceOnUse" x1="72" y1="0" x2="660" y2="0">
    <stop offset="0" stop-color="#FFFFFF"/><stop offset="1" stop-color="#B7BEFF"/>
  </linearGradient>
  <linearGradient id="slabTop" x1="0" y1="0" x2="1" y2="1">
    <stop offset="0" stop-color="${T.indigo}" stop-opacity=".42"/><stop offset="1" stop-color="${T.violet}" stop-opacity=".18"/>
  </linearGradient>
  <linearGradient id="slabTopHi" x1="0" y1="0" x2="1" y2="1">
    <stop offset="0" stop-color="${T.cyan}" stop-opacity=".38"/><stop offset=".55" stop-color="${T.indigo}" stop-opacity=".42"/><stop offset="1" stop-color="${T.violet}" stop-opacity=".3"/>
  </linearGradient>
  <radialGradient id="glow" cx="920" cy="210" r="300" gradientUnits="userSpaceOnUse">
    <stop offset="0" stop-color="${T.indigo}" stop-opacity=".32"/><stop offset="1" stop-color="${T.indigo}" stop-opacity="0"/>
  </radialGradient>
  <radialGradient id="glow2" cx="140" cy="0" r="420" gradientUnits="userSpaceOnUse">
    <stop offset="0" stop-color="${T.violet}" stop-opacity=".14"/><stop offset="1" stop-color="${T.violet}" stop-opacity="0"/>
  </radialGradient>
  <radialGradient id="shadow" cx="920" cy="352" r="160" gradientTransform="matrix(1 0 0 .2 0 281.6)" gradientUnits="userSpaceOnUse">
    <stop offset="0" stop-color="#000" stop-opacity=".6"/><stop offset="1" stop-color="#000" stop-opacity="0"/>
  </radialGradient>
  <radialGradient id="floorFade" cx="900" cy="${H}" r="560" gradientUnits="userSpaceOnUse">
    <stop offset="0" stop-color="#fff"/><stop offset="1" stop-color="#000"/>
  </radialGradient>
  <mask id="floorMask"><rect width="${W}" height="${H}" fill="url(#floorFade)"/></mask>
  <clipPath id="chip"><rect x="${chipX + 1}" y="${chipY + 1}" width="${chipW - 2}" height="${chipH - 2}" rx="11"/></clipPath>
</defs>
<style>${css.join('')}${REDUCED_MOTION}</style>
<g clip-path="url(#b-clip)">
  ${panel('b', W, H)}
  <rect width="${W}" height="${H}" fill="url(#glow2)"/>
  <rect width="${W}" height="${H}" fill="url(#glow)"/>
  <g mask="url(#floorMask)" stroke="${T.indigo}" stroke-opacity=".28" stroke-width="1">${floor}</g>
  <g stroke="${T.indigo}" stroke-opacity=".25">${edges.map(([a, b]) => `<line x1="${nodes[a][0]}" y1="${nodes[a][1]}" x2="${nodes[b][0]}" y2="${nodes[b][1]}"/>`).join('')}</g>
  ${nodes.map(([x, y], i) => `<circle cx="${x}" cy="${y}" r="${i % 2 ? 2.4 : 3}" fill="${T.cyan}" ${i % 2 ? 'opacity=".55"' : `class="pulse" style="animation-delay:${-i * 0.7}s"`}/>`).join('')}
  <ellipse cx="920" cy="352" rx="160" ry="32" fill="url(#shadow)"/>
  <path d="${orbit}" fill="none" stroke="${T.indigo}" stroke-opacity=".3" stroke-dasharray="2 7"/>
  ${stack}
  <circle r="4" fill="${T.cyan}"><animateMotion dur="14s" repeatCount="indefinite" path="${orbit}"/></circle>
  <circle r="3" fill="${T.violet}"><animateMotion dur="14s" begin="-7s" repeatCount="indefinite" path="${orbit}"/></circle>

  <text x="72" y="118" font-family="${T.mono}" font-size="14" letter-spacing="3" fill="${T.cyan}" fill-opacity=".9">AI &amp; ML UNDERGRAD  ·  WALCHAND COLLEGE OF ENGINEERING</text>
  <text x="68" y="196" font-family="${T.sans}" font-size="68" font-weight="800" letter-spacing="-1.5" fill="url(#name)">Maharudra Dudhe</text>
  <text x="72" y="244" font-family="${T.sans}" font-size="24" fill="${T.muted}">Turning curiosity into things you can click.</text>

  <rect x="${chipX}" y="${chipY}" width="${chipW}" height="${chipH}" rx="12" fill="${T.surface}" stroke="${T.border}"/>
  <text x="${chipX + 22}" y="${chipY + 34}" font-family="${T.mono}" font-size="18" fill="${T.cyan}">~/dudu $</text>
  <g clip-path="url(#chip)">${typed}
  </g>

  <rect x="72" y="356" width="396" height="34" rx="17" fill="${T.surface2}" stroke="${T.border}"/>
  <circle class="pulse" cx="92" cy="373" r="4.5" fill="${T.cyan}"/>
  <text x="106" y="378" font-family="${T.sans}" font-size="15" fill="${T.text}" fill-opacity=".85">open to hackathon teams &amp; open-source collabs</text>
</g>
${panelEdge('b', W, H)}
</svg>`;
}

// ---------------------------------------------------------------- divider
function divider() {
  const W = 1000, H = 28, y = 14;
  return `${head(W, H, 'Section divider', 'A thin gradient line with a small isometric node in the centre.')}
<defs>
  <linearGradient id="ln" x1="0" x2="1">
    <stop offset="0" stop-color="${T.indigo}" stop-opacity="0"/><stop offset=".3" stop-color="${T.indigo}" stop-opacity=".55"/>
    <stop offset=".5" stop-color="${T.violet}" stop-opacity=".8"/><stop offset=".7" stop-color="${T.indigo}" stop-opacity=".55"/>
    <stop offset="1" stop-color="${T.indigo}" stop-opacity="0"/>
  </linearGradient>
  <linearGradient id="sh" x1="0" x2="1">
    <stop offset="0" stop-color="${T.cyan}" stop-opacity="0"/><stop offset=".5" stop-color="${T.cyan}"/><stop offset="1" stop-color="${T.cyan}" stop-opacity="0"/>
  </linearGradient>
  <clipPath id="strip"><rect x="0" y="${y - 1}" width="${W}" height="2"/></clipPath>
</defs>
<style>.sweep{animation:sweep 7s ease-in-out infinite}@keyframes sweep{0%{transform:translateX(-160px)}60%,100%{transform:translateX(${W}px)}}${REDUCED_MOTION}</style>
<rect x="0" y="${y - 0.75}" width="${W}" height="1.5" fill="url(#ln)"/>
<g clip-path="url(#strip)"><rect class="sweep" x="0" y="${y - 1}" width="160" height="2" fill="url(#sh)" opacity=".8" transform="translate(-160 0)"/></g>
<polygon points="${slab(W / 2, y, 11, 0).top}" fill="${T.bg0}" stroke="${T.cyan}" stroke-width="1.5"/>
<circle cx="${W / 2 - 34}" cy="${y}" r="2" fill="${T.violet}"/><circle cx="${W / 2 + 34}" cy="${y}" r="2" fill="${T.violet}"/>
</svg>`;
}

// ---------------------------------------------------------------- footer
function footer() {
  const W = 1000, H = 150;
  const mini = [96, 74, 52].map((cy, i) => {
    const s = slab(W / 2, cy - 20, 26, 5);
    return `<polygon points="${s.left}" fill="#1B2342"/><polygon points="${s.right}" fill="#121830"/><polygon points="${s.top}" fill="${i === 2 ? T.cyan : T.indigo}" fill-opacity="${i === 2 ? '.55' : '.4'}" stroke="${T.indigo}" stroke-opacity=".7"/>`;
  }).join('');
  return `${head(W, H, 'Footer', 'Thanks for stopping by — Maharudra Dudhe, @mdudhe2007.')}
<defs>${panelDefs('f', W, H)}
  <radialGradient id="fg" cx="500" cy="40" r="300" gradientUnits="userSpaceOnUse">
    <stop offset="0" stop-color="${T.indigo}" stop-opacity=".22"/><stop offset="1" stop-color="${T.indigo}" stop-opacity="0"/>
  </radialGradient>
</defs>
<g clip-path="url(#f-clip)">${panel('f', W, H)}<rect width="${W}" height="${H}" fill="url(#fg)"/>
${mini}
<text x="${W / 2}" y="112" text-anchor="middle" font-family="${T.mono}" font-size="17" fill="${T.text}"><tspan fill="${T.cyan}">$</tspan> git commit -m "thanks for stopping by"</text>
<text x="${W / 2}" y="134" text-anchor="middle" font-family="${T.sans}" font-size="13" letter-spacing="1" fill="${T.faint}">MAHARUDRA DUDHE  ·  @mdudhe2007</text>
</g>${panelEdge('f', W, H)}
</svg>`;
}

// ---------------------------------------------------------------- icons
const luminance = (hex) => {
  const c = hex.match(/\w\w/g).map((v) => parseInt(v, 16) / 255)
    .map((v) => (v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4));
  return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2];
};
const mixWhite = (hex, k) => '#' + hex.match(/\w\w/g)
  .map((v) => Math.round(parseInt(v, 16) + (255 - parseInt(v, 16)) * k).toString(16).padStart(2, '0')).join('');
// brand colour, lifted when it would vanish on the dark tiles
const tone = (hex) => (luminance(hex) < 0.02 ? T.text : luminance(hex) < 0.12 ? mixWhite(hex, 0.45) : '#' + hex);

const icon = (slug, x, y, size, fill) => {
  const ic = si[slug];
  if (!ic) throw new Error('missing simple-icon ' + slug);
  return `<path transform="translate(${x} ${y}) scale(${size / 24})" d="${ic.path}" fill="${fill ?? tone(ic.hex)}"/>`;
};

// ---------------------------------------------------------------- link pills
function pill(name, label, slug, customPath) {
  const W = 190, H = 46;
  const glyph = slug
    ? icon(slug, 20, 13, 20, T.text)
    : `<g transform="translate(20 13)" fill="none" stroke="${T.text}" stroke-width="1.8" stroke-linejoin="round">${customPath}</g>`;
  save(`link-${name}.svg`, `${head(W, H, label, label + ' link')}
<rect x=".75" y=".75" width="${W - 1.5}" height="${H - 1.5}" rx="22.25" fill="${T.surface}" stroke="${T.border}" stroke-width="1.5"/>
${glyph}
<text x="52" y="29" font-family="${T.sans}" font-size="15" font-weight="600" fill="${T.text}">${esc(label)}</text>
<text x="${W - 22}" y="29" text-anchor="end" font-family="${T.sans}" font-size="15" fill="${T.cyan}">↗</text>
</svg>`);
}

// ---------------------------------------------------------------- tech stack
function techStack() {
  const W = 1000;
  const dsa = (x, y, s) => { // tiny binary tree glyph
    const k = s / 24, c = T.cyan;
    const n = [[12, 4], [6, 13], [18, 13], [3, 21], [9, 21]].map(([a, b]) => [x + a * k, y + b * k]);
    return `<g stroke="${c}" stroke-width="1.6">${[[0, 1], [0, 2], [1, 3], [1, 4]].map(([a, b]) => `<line x1="${n[a][0]}" y1="${n[a][1]}" x2="${n[b][0]}" y2="${n[b][1]}"/>`).join('')}</g>${n.map(([a, b]) => `<circle cx="${a}" cy="${b}" r="${2.6 * k}" fill="${T.surface2}" stroke="${c}" stroke-width="1.6"/>`).join('')}`;
  };
  const bands = [
    { k: '01 / SHIPPING WITH', sub: 'used in my projects', items: [
      ['siHtml5', 'HTML5'], ['siCss', 'CSS'], ['siJavascript', 'JavaScript'], ['siReact', 'React'],
      ['siNodedotjs', 'Node.js'], ['siExpress', 'Express'], ['siMongodb', 'MongoDB'], ['siGit', 'Git'], ['siGithub', 'GitHub']] },
    { k: '02 / LEARNING', sub: 'coursework & practice', items: [
      ['siCplusplus', 'C++'], ['siOpenjdk', 'Java'], ['siPython', 'Python'], ['dsa', 'DSA'], ['siLinux', 'Linux']] },
    { k: '03 / EXPLORING NEXT', sub: 'on the roadmap', items: [
      ['siDocker', 'Docker'], ['siGithubactions', 'Actions'], ['siGnubash', 'Bash']] },
  ];
  const bandH = 112, top = 30, H = top * 2 + bandH * bands.length;
  const tile = 60, step = 76, x0 = 262;
  let body = '';
  bands.forEach((b, bi) => {
    const y = top + bi * bandH;
    if (bi) body += `<line x1="40" x2="${W - 40}" y1="${y - 8}" y2="${y - 8}" stroke="${T.border}" stroke-dasharray="2 5"/>`;
    body += `<text x="40" y="${y + 30}" font-family="${T.mono}" font-size="12.5" letter-spacing="2" fill="${T.cyan}">${esc(b.k)}</text>
<text x="40" y="${y + 52}" font-family="${T.sans}" font-size="14" fill="${T.muted}">${esc(b.sub)}</text>`;
    b.items.forEach(([slug, label], i) => {
      const tx = x0 + i * step, ty = y + 4;
      body += `<rect x="${tx}" y="${ty}" width="${tile}" height="${tile}" rx="15" fill="${T.surface2}" stroke="${T.border}"/>
<rect x="${tx + 1}" y="${ty + 1}" width="${tile - 2}" height="${(tile - 2) / 2}" rx="14" fill="#fff" fill-opacity=".025"/>
${slug === 'dsa' ? dsa(tx + 16, ty + 16, 28) : icon(slug, tx + 16, ty + 16, 28)}
<text x="${tx + tile / 2}" y="${ty + tile + 22}" text-anchor="middle" font-family="${T.sans}" font-size="12.5" fill="${T.muted}">${esc(label)}</text>`;
    });
  });
  const all = bands.map((b) => `${b.k.split('/ ')[1].toLowerCase()}: ${b.items.map((i) => i[1]).join(', ')}`).join('; ');
  save('tech-stack.svg', `${head(W, H, 'Tech stack', 'Tech stack — ' + all)}
<defs>${panelDefs('s', W, H)}</defs>
<g clip-path="url(#s-clip)">${panel('s', W, H)}${body}</g>${panelEdge('s', W, H)}
</svg>`);
}

// ---------------------------------------------------------------- project cards
function card(file, { kicker, title, hook, chips, glyph, plinth }) {
  const W = 1000, H = 250, gx = 832, gy = 98;
  let cx = 48, chipSvg = '';
  for (const c of chips) {
    const w = Math.round(c.length * 7.9 + 28);
    chipSvg += `<rect x="${cx}" y="188" width="${w}" height="30" rx="15" fill="${T.surface2}" stroke="${T.border}"/>
<text x="${cx + w / 2}" y="208" text-anchor="middle" font-family="${T.mono}" font-size="13" fill="${T.text}" fill-opacity=".85">${esc(c)}</text>`;
    cx += w + 10;
  }
  const s = slab(gx, 176, 96, 16);
  save(file, `${head(W, H, title, `${title} — ${hook}. Built with ${chips.join(', ')}.`)}
<defs>${panelDefs('p', W, H)}
  <radialGradient id="pg" cx="${gx}" cy="120" r="230" gradientUnits="userSpaceOnUse">
    <stop offset="0" stop-color="${T.indigo}" stop-opacity=".3"/><stop offset="1" stop-color="${T.indigo}" stop-opacity="0"/>
  </radialGradient>
  <linearGradient id="pt" x1="0" y1="0" x2="1" y2="1">
    <stop offset="0" stop-color="${T.indigo}" stop-opacity=".45"/><stop offset="1" stop-color="${T.violet}" stop-opacity=".2"/>
  </linearGradient>
  <pattern id="dots" width="18" height="18" patternUnits="userSpaceOnUse"><circle cx="2" cy="2" r="1" fill="${T.text}" fill-opacity=".08"/></pattern>
  <linearGradient id="dfade" x1="0" x2="1"><stop offset=".45" stop-color="#000"/><stop offset=".8" stop-color="#fff"/></linearGradient>
  <mask id="dmask"><rect width="${W}" height="${H}" fill="url(#dfade)"/></mask>
</defs>
<g clip-path="url(#p-clip)">${panel('p', W, H)}
  <rect width="${W}" height="${H}" fill="url(#dots)" mask="url(#dmask)"/>
  <rect width="${W}" height="${H}" fill="url(#pg)"/>
  <ellipse cx="${gx}" cy="232" rx="120" ry="16" fill="#000" fill-opacity=".35"/>
  <polygon points="${s.left}" fill="#1B2342" stroke="${T.indigo}" stroke-opacity=".6"/>
  <polygon points="${s.right}" fill="#121830" stroke="${T.indigo}" stroke-opacity=".6"/>
  <polygon points="${s.top}" fill="url(#pt)" stroke="${T.cyan}" stroke-opacity=".7"/>
  ${plinth ? plinth(gx, 176, 96) : ''}
  <g transform="translate(${gx} ${gy})">${glyph}</g>
  <text x="48" y="66" font-family="${T.mono}" font-size="13" letter-spacing="2.5" fill="${T.cyan}">${esc(kicker)}</text>
  <text x="46" y="124" font-family="${T.sans}" font-size="46" font-weight="800" letter-spacing="-1" fill="${T.text}">${esc(title)}</text>
  <text x="48" y="160" font-family="${T.sans}" font-size="19" fill="${T.muted}">${esc(hook)}</text>
  ${chipSvg}
</g>${panelEdge('p', W, H)}
</svg>`);
}

const STROKE = `fill="none" stroke-linecap="round" stroke-linejoin="round"`;
const checker = (cx, cy, w) => { // 4×4 racing checker on the plinth's top face
  const h = w / 2, n = 4, top = [cx, cy - h], R = [w, h], L = [-w, h];
  const pt = (u, v) => [top[0] + u * R[0] + v * L[0], top[1] + u * R[1] + v * L[1]];
  let out = '';
  for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) {
    if ((i + j) % 2) continue;
    const q = [pt(i / n, j / n), pt((i + 1) / n, j / n), pt((i + 1) / n, (j + 1) / n), pt(i / n, (j + 1) / n)];
    out += `<polygon points="${q.map((p) => p.map((v) => v.toFixed(1)).join(',')).join(' ')}" fill="${T.text}" fill-opacity=".55"/>`;
  }
  return out;
};

function projects() {
  card('project-pit-stop.svg', {
    kicker: 'FEATURED · FULL-STACK · BUILT FOR WCE ACM',
    title: 'Pit Stop Challenge',
    hook: 'A timed pit-crew game with a live leaderboard',
    chips: ['React', 'Node.js', 'Express', 'MongoDB'],
    plinth: checker,
    glyph: `<g ${STROKE}>
      <circle r="38" fill="${T.bg0}" fill-opacity=".85" stroke="${T.border}" stroke-width="2"/>
      <circle r="38" stroke="${T.cyan}" stroke-width="5" stroke-dasharray="179 60" transform="rotate(-90)"/>
      <rect x="-8" y="-52" width="16" height="8" rx="2" fill="${T.indigo}" stroke="none"/>
      <line x1="0" y1="0" x2="16" y2="-20" stroke="${T.text}" stroke-width="4"/>
      <circle r="4" fill="${T.text}" stroke="none"/></g>`,
  });
  card('project-dudu-playground.svg', {
    kicker: 'INTERACTIVE · WEB',
    title: 'Dudu Playground',
    hook: 'Play browser games instantly, or embed your own',
    chips: ['HTML', 'CSS', 'JavaScript'],
    glyph: `<g ${STROKE}>
      <rect x="-56" y="-44" width="112" height="72" rx="10" fill="${T.bg0}" fill-opacity=".9" stroke="${T.indigo}" stroke-width="3"/>
      <path d="M-10,-24 L16,-8 L-10,8 Z" fill="${T.cyan}" stroke="${T.cyan}" stroke-width="3"/>
      <line x1="-18" y1="42" x2="18" y2="42" stroke="${T.indigo}" stroke-width="4"/></g>`,
  });
  card('project-sign-in-ui.svg', {
    kicker: 'UI DESIGN · FRONTEND',
    title: 'Sign-In · Sign-Up UI',
    hook: 'Glassmorphic auth screens that switch without a reload',
    chips: ['HTML', 'CSS', 'JavaScript'],
    glyph: `<g ${STROKE}>
      <path d="M-20,-14 v-14 a20,20 0 0 1 40,0 v14" stroke="${T.indigo}" stroke-width="7"/>
      <rect x="-36" y="-16" width="72" height="56" rx="12" fill="${T.bg0}" fill-opacity=".9" stroke="${T.cyan}" stroke-width="3"/>
      <circle cy="6" r="7" fill="${T.cyan}" stroke="none"/><line x1="0" y1="10" x2="0" y2="24" stroke="${T.cyan}" stroke-width="5"/></g>`,
  });
  card('project-weather-app.svg', {
    kicker: 'API INTEGRATION',
    title: 'Weather App',
    hook: 'Pick a city, get live conditions from OpenWeather',
    chips: ['HTML', 'CSS', 'JavaScript', 'OpenWeather API'],
    glyph: `<g ${STROKE}>
      <circle cx="16" cy="-20" r="20" fill="${T.cyan}" fill-opacity=".85" stroke="none"/>
      <path d="M-40,22 a18,18 0 0 1 4,-35 a26,26 0 0 1 48,-2 a17,17 0 0 1 26,15 a16,16 0 0 1 -10,22 z" fill="${T.bg0}" fill-opacity=".92" stroke="${T.text}" stroke-width="3"/>
      <line x1="-22" y1="34" x2="-26" y2="44" stroke="${T.indigo}" stroke-width="3"/><line x1="-2" y1="34" x2="-6" y2="44" stroke="${T.indigo}" stroke-width="3"/><line x1="18" y1="34" x2="14" y2="44" stroke="${T.indigo}" stroke-width="3"/></g>`,
  });
}

save('banner.svg', banner());
save('divider.svg', divider());
save('footer.svg', footer());
techStack();
projects();
pill('github', 'GitHub', 'siGithub');
pill('instagram', 'Instagram', 'siInstagram');
pill('linkedin', 'LinkedIn', null, `<rect x="1" y="1" width="18" height="18" rx="3"/><line x1="5.5" y1="8.5" x2="5.5" y2="15"/><circle cx="5.5" cy="5.2" r=".6"/><path d="M9.5,15 v-6.5 M9.5,11 a2.8,2.8 0 0 1 5.5,0 v4"/>`);
pill('email', 'Email', null, `<rect x="1" y="3" width="18" height="14" rx="2.5"/><path d="M1.8,4.5 L10,11 L18.2,4.5"/>`);
