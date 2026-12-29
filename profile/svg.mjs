// Building blocks for the cards: squares, text, looped animation and the card frame.
import { readFile } from "node:fs/promises";
import { createRequire } from "node:module";
import subsetFont from "subset-font";

const require = createRequire(import.meta.url);
const fontFile = (weight) =>
  readFile(require.resolve(`@fontsource/jetbrains-mono/files/jetbrains-mono-latin-${weight}-normal.woff2`));
const fonts = { 400: await fontFile(400), 700: await fontFile(700) };

export const CHAR = 0.6; // JetBrains Mono advance width, in em
export const LOOP = 12; // seconds: build, hold, clear, build again

export const escape = (s) => s.replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);
const round = (n) => Math.round(n * 100) / 100;

// One path holding many squares. The matching round-joined stroke (see .sq) rounds the corners.
export function squares(points, size, fill, extra = "") {
  if (!points.length) return "";
  const s = round(size - 2);
  const d = points.map(([x, y]) => `M${round(x + 1)} ${round(y + 1)}h${s}v${s}h-${s}z`).join("");
  return `<path class="sq" fill="${fill}" stroke="${fill}" d="${d}"${extra}/>`;
}

export function text(x, y, content, { size = 20, fill, weight = 400, anchor, extra = "" }) {
  const attrs = [
    `x="${round(x)}" y="${round(y)}" font-size="${size}" fill="${fill}"`,
    weight === 700 ? 'font-weight="700"' : "",
    anchor ? `text-anchor="${anchor}"` : "",
    extra,
  ];
  return `<text ${attrs.filter(Boolean).join(" ")}>${escape(content)}</text>`;
}

// Plays one of the looped animations below, starting after the given number of seconds.
export const animate = (name, delay) => ` class="a ${name}" style="animation-delay:${round(delay)}s"`;
export const group = (name, delay, content) => `<g${animate(name, delay)}>${content}</g>`;

// Every loop ends and starts hidden, and without animation the finished card is what shows.
const css = `
text{font-family:"JetBrains Mono",ui-monospace,Consolas,monospace;font-variant-ligatures:none;white-space:pre}
.sq{stroke-width:2;stroke-linejoin:round}
.a{animation:${LOOP}s linear infinite backwards;transform-box:fill-box;transform-origin:center}
.fade{animation-name:fade}.pop{animation-name:pop}.flip{animation-name:flip}.drop{animation-name:drop}
.grow{animation-name:grow;transform-origin:bottom}.slide{animation-name:slide}
.noise{animation-name:noise;opacity:0}.lit{animation-name:lit}.sweep{animation-name:sweep;opacity:0}
@keyframes fade{0%{opacity:0}4%,92%{opacity:1}96%,100%{opacity:0}}
@keyframes pop{0%{opacity:0;transform:scale(.2)}3%{opacity:1;transform:scale(1.12)}4.5%,92%{opacity:1;transform:none}96%,100%{opacity:0;transform:scale(.2)}}
@keyframes flip{0%{opacity:0;transform:scaleX(0)}4%,92%{opacity:1;transform:none}96%,100%{opacity:0;transform:scaleX(0)}}
@keyframes drop{0%{opacity:0;transform:translateY(-46px)}3%{opacity:1;transform:translateY(2px)}4%,92%{opacity:1;transform:none}96%,100%{opacity:0;transform:none}}
@keyframes grow{0%{transform:scaleY(0)}18%,92%{transform:none}96%,100%{transform:scaleY(0)}}
@keyframes slide{0%{opacity:0;transform:translateX(-14px)}4%,92%{opacity:1;transform:none}96%,100%{opacity:0;transform:none}}
@keyframes noise{0%{opacity:0}3%,10%{opacity:1}13%,100%{opacity:0}}
@keyframes lit{0%,10%{opacity:0}13%,92%{opacity:1}96%,100%{opacity:0}}
@keyframes sweep{0%,24%{opacity:0}27%{opacity:.75}32%,100%{opacity:0}}
@media (prefers-reduced-motion:reduce){.a{animation:none}}
`.trim().replace(/\n/g, "");

// Wraps a card body in its frame and embeds only the letters it uses, so it needs no outside files.
export async function card({ width, height, title, body }, theme) {
  const used = { 400: "", 700: "" };
  for (const [, attrs, content] of body.matchAll(/<text ([^>]*)>([^<]*)<\/text>/g)) {
    const plain = content.replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&quot;/g, '"').replace(/&amp;/g, "&");
    used[attrs.includes('font-weight="700"') ? 700 : 400] += plain;
  }
  let faces = "";
  for (const weight of [400, 700]) {
    if (!used[weight]) continue;
    const letters = [...new Set(used[weight])].sort().join("");
    const font = await subsetFont(fonts[weight], letters, { targetFormat: "woff2", keepFeatures: [], noHinting: true });
    faces += `@font-face{font-family:"JetBrains Mono";font-weight:${weight};src:url(data:font/woff2;base64,${font.toString("base64")}) format("woff2")}`;
  }
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${width} ${height}" width="${width}" height="${height}" role="img" aria-label="${escape(title)}">
<style>${faces}${css}</style>
<rect x="1" y="1" width="${width - 2}" height="${height - 2}" rx="18" fill="${theme.card}" stroke="${theme.border}" stroke-width="2"/>
${body}
</svg>
`;
}
