// One function per card. Each takes (theme, config, github) and returns { width, height, title, body }.
import { createHash } from "node:crypto";
import * as simpleIcons from "simple-icons";
import { contrast, ramp } from "./theme.mjs";
import { CHAR, animate, group, squares, text } from "./svg.mjs";

const FULL = 1280;
const HALF = 630;
const PAD = 36;

const range = (n) => Array.from({ length: n }, (_, i) => i);
const number = (n) => n.toLocaleString("en-US");
const hash = (s) => createHash("sha1").update(s).digest("hex");

// Repeatable pseudo-random numbers, so a card only changes when its data does.
function random(seed) {
  let state = parseInt(hash(seed).slice(0, 8), 16);
  return () => {
    state = (Math.imul(state, 1664525) + 1013904223) >>> 0;
    return state / 2 ** 32;
  };
}

function heading(theme, title, note) {
  return squares([[PAD, 34]], 14, theme.accent)
    + text(PAD + 24, 48, title, { size: 21, weight: 700, fill: theme.text })
    + text(PAD + 24 + (title.length + 1.2) * 21 * CHAR, 48, note, { size: 17, fill: theme.muted });
}

function wrap(content, columns) {
  const lines = [""];
  for (const word of content.split(" ")) {
    const last = lines.length - 1;
    if (`${lines[last]} ${word}`.trim().length <= columns) lines[last] = `${lines[last]} ${word}`.trim();
    else lines.push(word);
  }
  return lines;
}

// --- Icons -------------------------------------------------------------------------------------

// Line icons on a 24x24 grid, for brands that simple-icons lacks or carries only as a tiny wordmark.
const lineIcons = {
  linkedin: { color: "#2b7fd4", d: "M5 3h14a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2zM8 11v6M8 7.4v.2M12 17v-6M12 13.5a2.2 2.2 0 0 1 4.4 0V17" },
  credly: { color: "#ff6b00", d: "M12 2.8a6.2 6.2 0 1 0 0 12.4 6.2 6.2 0 0 0 0-12.4zM8.2 14l-1.4 7.2 5.2-2.8 5.2 2.8-1.4-7.2M9.6 9.2l1.7 1.7 3.2-3.4" },
  globe: { color: "#1098ad", d: "M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18zM3.4 9.5h17.2M3.4 14.5h17.2M12 3c-5 5-5 13 0 18M12 3c5 5 5 13 0 18" },
  playwright: { color: "#2ead33", d: "M3 4h18v16H3zM3 8.5h18M6 6.25h.1M8.5 6.25h.1M10 11.5l4.5 2.7-4.5 2.7z" },
};

function icon(theme, name, x, y, size) {
  const place = `transform="translate(${x} ${y}) scale(${size / 24})"`;
  const readable = (color) => (contrast(color, theme.tile) >= 2.2 ? color : theme.text);
  const line = lineIcons[name];
  if (line) return `<path ${place} fill="none" stroke="${readable(line.color)}" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" d="${line.d}"/>`;
  const brand = simpleIcons[`si${name[0].toUpperCase()}${name.slice(1)}`];
  if (!brand) throw new Error(`No icon named "${name}"`);
  return `<path ${place} fill="${readable(`#${brand.hex}`)}" d="${brand.path}"/>`;
}

// --- Header ------------------------------------------------------------------------------------

const LETTERS = {
  O: ["01110", "10001", "10001", "10001", "10001", "10001", "01110"],
  M: ["10001", "11011", "10101", "10101", "10001", "10001", "10001"],
  A: ["01110", "10001", "10001", "11111", "10001", "10001", "10001"],
  R: ["11110", "10001", "10001", "11110", "10100", "10010", "10001"],
  S: ["01111", "10000", "10000", "01110", "00001", "00001", "11110"],
  W: ["10001", "10001", "10001", "10101", "10101", "10101", "01010"],
  E: ["11111", "10000", "10000", "11110", "10000", "10000", "11111"],
  I: ["111", "010", "010", "010", "010", "010", "111"],
  T: ["11111", "00100", "00100", "00100", "00100", "00100", "00100"],
};

function portrait(theme, rows) {
  const pitch = 10;
  const next = random("portrait");
  const empty = [];
  const waves = range(24).map(() => ({}));
  rows.forEach((row, y) => [...row].forEach((level, x) => {
    const at = [PAD + x * pitch, 35 + y * pitch];
    empty.push(at);
    if (level === "0") return;
    // Squares arrive in 24 loose diagonal waves rather than one by one, which keeps the file light.
    const wave = Math.min(23, Math.floor(((x + y) / 78) * 18 + next() * 6));
    (waves[wave][level] ??= []).push(at);
  }));
  return squares(empty, 9, theme.squares[0]) + waves.map((levels, i) =>
    group("fade", i * 0.09, Object.entries(levels)
      .map(([level, points]) => squares(points, 9, ramp(theme.portrait, (level - 1) / 6))).join(""))).join("");
}

function nameGrid(theme, lines) {
  const [left, top, pitch, columns] = [480, 35, 20, 38];
  const rows = lines.length * 8 + 1;
  const lit = new Set();
  lines.forEach((line, n) => {
    let x = 1;
    for (const letter of line) {
      const glyph = LETTERS[letter];
      if (!glyph) throw new Error(`Add the letter "${letter}" to LETTERS in cards.mjs`);
      glyph.forEach((row, y) => [...row].forEach((on, dx) => on === "1" && lit.add(`${x + dx},${1 + n * 8 + y}`)));
      x += glyph[0].length + 1;
    }
    if (x > columns) throw new Error(`"${line}" is too long for the header`);
  });

  const next = random("name");
  const at = (x, y) => [left + x * pitch, top + y * pitch];
  const all = range(columns).flatMap((x) => range(rows).map((y) => at(x, y)));
  let body = squares(all, 18, theme.squares[0]);
  for (const x of range(columns)) {
    const noise = [[], [], [], []];
    for (const y of range(rows)) if (next() < 0.55) noise[Math.floor(next() * 4)].push(at(x, y));
    const name = range(rows).filter((y) => lit.has(`${x},${y}`)).map((y) => at(x, y));
    body += group("noise", x * 0.055, noise.map((p, level) => squares(p, 18, theme.squares[level + 1])).join(""));
    if (!name.length) continue;
    body += group("lit", x * 0.055, squares(name, 18, theme.accent));
    body += group("sweep", x * 0.055, squares(name, 18, theme.violet));
  }
  return body;
}

export function header(theme, config, github, rows) {
  const { name, role, location } = config;
  return {
    width: FULL,
    height: 470,
    title: `${name.join(" ")}. ${role}. ${location}.`,
    body: portrait(theme, rows) + nameGrid(theme, name)
      + group("slide", 1.6, text(480, 409, role, { size: 22, weight: 700, fill: theme.text }))
      + group("slide", 1.9, squares([[480, 425]], 13, theme.violet)
        + text(502, 438, location, { size: 19, fill: theme.muted })),
  };
}

// --- About -------------------------------------------------------------------------------------

export function about(theme, { about: commits }) {
  const [top, step, main, side, left] = [100, 44, PAD + 8, PAD + 36, PAD + 72];
  const rowY = (i) => top + i * step;
  const last = commits.length - 1;
  const branch = commits.findIndex((c) => c.branch);
  const line = (d, color) => `<path d="${d}" fill="none" stroke="${color}" stroke-width="3" stroke-linecap="round"/>`;

  let body = heading(theme, "about", "git log --graph --all");
  body += `<g${animate("grow", 0)}>${line(`M${main} ${rowY(0)}V${rowY(last)}`, theme.accent)}</g>`;
  // The side branch leaves main at the first commit and is still open at the top.
  body += `<g${animate("grow", 0.3)}>${line(`M${main} ${rowY(last)}C${main} ${rowY(last) - 26} ${side} ${rowY(branch) + 26} ${side} ${rowY(branch)}V${rowY(0) - 12}`, theme.violet)}</g>`;

  commits.forEach((commit, i) => {
    const y = rowY(i);
    const color = commit.branch ? theme.violet : theme.accent;
    const x = (commit.branch ? side : main) - 8;
    const head = i === 0 ? squares([[x + 3, y - 5]], 10, theme.card) : "";
    const tag = commit.tag ? `(${commit.tag}) ` : "";
    const messageX = left + 9 * 19 * CHAR;
    body += group("pop", 0.25 * i, squares([[x, y - 8]], 16, color) + head);
    body += group("slide", 0.25 * i + 0.1,
      text(left, y + 6, hash(commit.message).slice(0, 7), { size: 19, fill: theme.muted })
      + (tag ? text(messageX, y + 6, tag, { size: 19, weight: 700, fill: color }) : "")
      + text(messageX + tag.length * 19 * CHAR, y + 6, commit.message, { size: 19, fill: theme.text })
      + text(FULL - PAD, y + 6, commit.date, { size: 17, fill: theme.muted, anchor: "end" }));
  });
  return {
    width: FULL,
    height: rowY(last) + 42,
    title: `About, as a git log: ${commits.map((c) => `${c.date}: ${c.message}`).join("; ")}.`,
    body,
  };
}

// --- Stack -------------------------------------------------------------------------------------

export function stack(theme, { stack: tools }) {
  const [perRow, gap, height, top] = [8, 14, 128, 76];
  const width = (FULL - 2 * PAD - (perRow - 1) * gap) / perRow;
  const tiles = tools.map(({ name, icon: slug }, i) => {
    const x = PAD + (i % perRow) * (width + gap);
    const y = top + Math.floor(i / perRow) * (height + gap);
    return group("flip", 0.12 * i,
      `<rect x="${x}" y="${y}" width="${width}" height="${height}" rx="12" fill="${theme.tile}" stroke="${theme.border}" stroke-width="2"/>`
      + icon(theme, slug, x + width / 2 - 23, y + 24, 46)
      + text(x + width / 2, y + 104, name, { size: 17, weight: 700, fill: theme.text, anchor: "middle" }));
  });
  return {
    width: FULL,
    height: top + Math.ceil(tools.length / perRow) * (height + gap) - gap + PAD,
    title: `Core stack: ${tools.map((t) => t.name).join(", ")}.`,
    body: heading(theme, "stack", `ls ~/stack | head -${tools.length}`) + tiles.join(""),
  };
}

// --- Stats -------------------------------------------------------------------------------------

const asOf = (s) => new Date(s.privateAsOf).toLocaleDateString("en-US", { timeZone: "UTC", month: "short", day: "numeric", year: "numeric" });

export function stats(theme, config, { stats: s }) {
  const towers = [["Total", s.total], ["Commits", s.commits], ["PRs", s.pullRequests], ["Issues", s.issues], ["Repos", s.repositories]];
  const [levels, wide, pitch, base] = [9, 3, 20, 282];
  const slot = (HALF - 2 * PAD) / towers.length;
  // Log scale: a linear one would flatten everything next to the largest number.
  const tallest = Math.log1p(Math.max(...towers.map(([, value]) => value)));
  const count = (n) => Math.ceil((Math.log1p(n) / tallest) * levels * wide);

  const body = towers.map(([label, value], i) => {
    const center = PAD + slot * (i + 0.5);
    const rows = Math.ceil(count(value) / wide);
    const blocks = range(rows).map((row) => group("drop", i * 0.18 + row * 0.1,
      squares(range(Math.min(wide, count(value) - row * wide)).map((c) => [center - (wide / 2) * pitch + 1 + c * pitch, base - (row + 1) * pitch]), 18,
        ramp(theme.squares.slice(1), row / (levels - 1)))));
    return blocks.join("")
      + group("fade", i * 0.18 + rows * 0.1, text(center, base - rows * pitch - 12, number(value), { size: 23, weight: 700, fill: theme.text, anchor: "middle" }))
      + text(center, base + 28, label, { size: 18, fill: theme.muted, anchor: "middle" });
  }).join("");
  return {
    width: HALF,
    height: 380,
    title: `My past year on GitHub, private work included: ${number(s.total)} contributions in total. With the bots I set up: ${number(s.commits)} commits, ${number(s.pullRequests)} pull requests, ${number(s.issues)} issues and ${s.repositories} new repositories.`,
    body: heading(theme, "stats", "past year, private work included") + body
      + text(PAD, 340, "Commits, PRs and issues include bots I set up.", { size: 16, fill: theme.muted })
      + text(PAD, 362, `Private repos as of ${asOf(s)}. Log scale.`, { size: 16, fill: theme.muted }),
  };
}

// --- Languages ---------------------------------------------------------------------------------

// Whole percentages that add up to exactly 100 (largest remainder), biggest first.
function percentages(sizes) {
  const total = Object.values(sizes).reduce((a, b) => a + b, 0);
  const shares = Object.entries(sizes).map(([name, size]) => ({ name, exact: (size / total) * 100 }));
  shares.forEach((s) => (s.percent = Math.floor(s.exact)));
  const missing = 100 - shares.reduce((a, s) => a + s.percent, 0);
  [...shares].sort((a, b) => (b.exact % 1) - (a.exact % 1)).slice(0, missing).forEach((s) => s.percent++);
  // "Other" goes last whatever its size, because it is not one language.
  return shares.filter((s) => s.percent > 0).sort((a, b) => (a.name === "Other") - (b.name === "Other") || b.exact - a.exact);
}

export function languages(theme, config, { stats: s, languages: sizes }) {
  const shares = percentages(sizes);
  const [top, pitch] = [82, 25];
  let filled = 0;
  let grid = "";
  let legend = "";
  shares.forEach(({ name, percent }, i) => {
    const color = theme.languages[name] ?? theme.other;
    for (const n of range(percent)) {
      const cell = filled + n;
      grid += group("pop", cell * 0.025, squares([[PAD + (cell % 10) * pitch, top + Math.floor(cell / 10) * pitch]], 23, color));
    }
    const y = top + 19 + i * 31;
    legend += group("slide", filled * 0.025, squares([[330, y - 14]], 16, color)
      + text(358, y, name, { size: 19, fill: theme.text })
      + text(HALF - PAD, y, `${percent}%`, { size: 19, weight: 700, fill: theme.text, anchor: "end" }));
    filled += percent;
  });
  return {
    width: HALF,
    height: 380,
    title: `Languages in all my repositories, public and private: ${shares.map((s) => `${s.name} ${s.percent}%`).join(", ")}.`,
    body: heading(theme, "languages", "public + private repos") + grid + legend
      + text(PAD, 360, `1 square = 1% of the code. Private as of ${asOf(s)}.`, { size: 16, fill: theme.muted }),
  };
}

// --- Streak ------------------------------------------------------------------------------------

function streaks(days) {
  const runs = [];
  days.forEach((day, i) => {
    if (!day.contributionCount) return;
    const last = runs.at(-1);
    if (last && last.end === i - 1) last.end = i;
    else runs.push({ start: i, end: i });
  });
  const length = (r) => (r ? r.end - r.start + 1 : 0);
  const longest = runs.reduce((best, r) => (length(r) > length(best) ? r : best), undefined);
  // Today may still be empty, so a run that reached yesterday counts as current.
  const current = runs.at(-1)?.end >= days.length - 2 ? runs.at(-1) : undefined;
  return { longest, current, length };
}

export function streak(theme, config, { stats: s, weeks }) {
  const days = weeks.flat();
  const { longest, current, length } = streaks(days);
  const levelOf = { NONE: 0, FIRST_QUARTILE: 1, SECOND_QUARTILE: 2, THIRD_QUARTILE: 3, FOURTH_QUARTILE: 4 };
  const date = (day, options) => new Date(`${day.date}T00:00Z`).toLocaleDateString("en-US", { timeZone: "UTC", ...options });
  const [top, pitch] = [106, 22.8];

  let months = "";
  let graph = "";
  let run = "";
  let index = 0;
  let labelled = -3;
  weeks.forEach((week, w) => {
    const x = PAD + w * pitch;
    const first = week.find((d) => d.date.endsWith("-01"));
    if (first && w - labelled >= 3 && w < weeks.length - 1) {
      months += text(x, top - 12, date(first, { month: "short" }), { size: 16, fill: theme.muted });
      labelled = w;
    }
    const levels = [[], [], [], [], []];
    for (const day of week) {
      const at = [x, top + day.weekday * pitch];
      levels[levelOf[day.contributionLevel]].push(at);
      if (longest && index >= longest.start && index <= longest.end) {
        const delay = 1.4 + ((index - longest.start) / length(longest)) * 1.6;
        run += group("pop", delay, squares([at], 20, theme.violet));
      }
      index++;
    }
    graph += squares(levels.flat(), 20, theme.squares[0])
      + group("fade", w * 0.025, levels.slice(1).map((p, i) => squares(p, 20, theme.squares[i + 1])).join(""));
  });

  const span = (r) => {
    if (!r) return "no contributions yet";
    const [from, to] = [days[r.start], days[r.end]].map((d) => date(d, { month: "short", day: "numeric" }));
    return from === to ? from : `${from} - ${to}`;
  };
  const plural = (n) => `${n} day${n === 1 ? "" : "s"}`;
  const figures = [
    [number(s.total), "contributions", "past year", theme.accent],
    [plural(length(current)), "current streak", span(current), theme.accent],
    [plural(length(longest)), "longest streak", span(longest), theme.violet],
  ];
  const y = top + 7 * pitch + 58;
  const summary = figures.map(([value, label, note, color], i) => {
    const x = PAD + i * ((FULL - 2 * PAD) / 3);
    const labelX = x + 22 + value.length * 32 * CHAR + 16;
    return group("slide", 0.4 + i * 0.3, squares([[x, y - 21]], 14, color)
      + text(x + 22, y, value, { size: 32, weight: 700, fill: theme.text })
      + text(labelX, y - 12, label, { size: 17, fill: theme.text })
      + text(labelX, y + 9, note, { size: 16, fill: theme.muted }));
  }).join("");
  return {
    width: FULL,
    height: Math.round(y + 40),
    title: `${number(s.total)} contributions in the past year. Current streak: ${plural(length(current))}. Longest streak: ${plural(length(longest))}, ${span(longest)}.`,
    body: heading(theme, "streak", "my year in squares, longest run lit up") + months + graph + run + summary,
  };
}

// --- Projects ----------------------------------------------------------------------------------

// A mirrored 5x5 pattern made from the project's name, like GitHub's default avatars.
function identicon(theme, seed) {
  const bits = hash(seed);
  const on = range(5).flatMap((y) => range(5).filter((x) => parseInt(bits[y * 3 + Math.min(x, 4 - x)], 16) % 2 === 0).map((x) => [x, y]));
  const off = range(25).map((i) => [i % 5, Math.floor(i / 5)]);
  const at = ([x, y]) => [PAD + x * 20, 40 + y * 20];
  return squares(off.map(at), 18, theme.squares[0])
    + on.map((cell, i) => group("pop", i * 0.08, squares([at(cell)], 18, theme.accent))).join("");
}

export function project(theme, { title, description, language, tags }) {
  const left = 164;
  const lines = wrap(description, Math.floor((HALF - left - 28) / (17 * CHAR)));
  let x = left;
  const chips = [{ label: language, dot: theme.languages[language] ?? theme.other }, ...tags.map((label) => ({ label }))]
    .map(({ label, dot }, i) => {
      const textX = x + (dot ? 22 : 12);
      const width = textX - x + label.length * 15 * CHAR + 12;
      const chip = (dot ? squares([[x, 183]], 14, dot) : `<rect x="${x}" y="176" width="${width}" height="28" rx="8" fill="${theme.tile}" stroke="${theme.border}" stroke-width="2"/>`)
        + text(textX, 195, label, { size: 15, fill: dot ? theme.text : theme.muted });
      x += width + 8;
      return group("fade", 0.9 + i * 0.12, chip);
    });
  if (x > HALF - 8) throw new Error(`Too many or too long tags on "${title}"`);
  if (lines.length > 3) throw new Error(`The description of "${title}" needs more than 3 lines`);
  return {
    width: HALF,
    height: 232,
    title: `${title}: ${description} ${language}, ${tags.join(", ")}.`,
    body: identicon(theme, title)
      + text(left, 60, title, { size: 23, weight: 700, fill: theme.text })
      + lines.map((line, i) => group("slide", 0.3 + i * 0.15, text(left, 94 + i * 25, line, { size: 17, fill: theme.muted }))).join("")
      + chips.join(""),
  };
}

// --- Links and footer --------------------------------------------------------------------------

export function link(theme, { label, icon: slug }, index) {
  const [width, size] = [290, 23];
  const left = (width - (30 + 14 + label.length * size * CHAR)) / 2;
  return {
    width,
    height: 88,
    title: label,
    body: group("pop", index * 0.2, icon(theme, slug, left, 29, 30))
      + text(left + 44, 52, label, { size, weight: 700, fill: theme.text }),
  };
}

export function footer(theme) {
  const command = "git push origin main";
  const at = PAD + 2 * 21 * CHAR;
  const count = 53; // one square per week of the contribution graph
  const pitch = (FULL - 2 * PAD) / count;
  return {
    width: FULL,
    height: 172,
    title: "git push origin main. Everything up-to-date.",
    body: text(PAD, 54, "$", { size: 21, weight: 700, fill: theme.accent })
      + [...command].map((c, i) => (c === " " ? "" : `<g${animate("fade", i * 0.05)}>${text(at + i * 21 * CHAR, 54, c, { size: 21, fill: theme.text })}</g>`)).join("")
      + squares(range(count).map((i) => [PAD + i * pitch, 78]), 20, theme.squares[0])
      + range(count).map((i) => group("pop", 1.1 + i * 0.035, squares([[PAD + i * pitch, 78]], 20, ramp([theme.squares[2], theme.squares[3], theme.violet], i / (count - 1))))).join("")
      + group("slide", 3, text(PAD, 136, "Everything up-to-date", { size: 21, weight: 700, fill: theme.text })),
  };
}
