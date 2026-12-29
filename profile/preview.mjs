// Writes out/preview.html: the README as GitHub renders it, in dark and light, with the local cards.
import { readFile, writeFile } from "node:fs/promises";

const { username } = JSON.parse(await readFile(new URL("config.json", import.meta.url)));
const markdown = await readFile(new URL("../README.md", import.meta.url), "utf8");

// The page shows both themes at once, so every <picture> becomes the image GitHub would pick for that
// theme. It also has to happen before the call: unlike real READMEs, this API breaks linked pictures.
const themed = (mode) => markdown.replace(/<picture>([\s\S]*?)<\/picture>/g, (_, inner) => {
  const source = inner.match(new RegExp(`prefers-color-scheme: ${mode}\\)" srcset="([^"]+)"`))?.[1];
  const image = inner.match(/<img[^>]*>/)[0];
  return source ? image.replace(/ src="[^"]*"/, ` src="${source}"`) : image;
});

async function render(mode) {
  const response = await fetch("https://api.github.com/markdown", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ text: themed(mode), mode: "markdown", context: `${username}/${username}` }),
  });
  if (!response.ok) throw new Error(`GitHub markdown API: HTTP ${response.status}`);
  return (await response.text())
    .replaceAll(`https://raw.githubusercontent.com/${username}/${username}/output/cards/`, "cards/")
    .replaceAll('src="assets/', 'src="../../assets/');
}

const column = async (mode, colors) => `<section style="${colors}"><article>${await render(mode)}</article></section>`;
await writeFile(new URL("out/preview.html", import.meta.url), `<!DOCTYPE html>
<html lang="en"><meta charset="utf-8"><title>Profile README preview</title>
<style>
body{margin:0;display:flex}
section{flex:1;padding:24px;background:var(--bg);color:var(--fg)}
article{max-width:846px;margin:auto;font:16px/1.5 -apple-system,"Segoe UI",Helvetica,Arial,sans-serif}
a{color:var(--link)}img{max-width:100%}a img{vertical-align:middle}
h1,h2,h3,h4{margin:24px 0 16px;line-height:1.25}h2{padding-bottom:.3em;border-bottom:1px solid var(--line)}
p,ul,table,details{margin:0 0 16px}hr{height:4px;border:0;background:var(--line);margin:24px 0}
table{border-collapse:collapse}td,th{border:1px solid var(--line);padding:6px 13px}
code{background:var(--line);border-radius:6px;padding:.2em .4em;font-size:85%}
</style>
<body>
${await column("dark", "--bg:#0d1117;--fg:#f0f6fc;--link:#4493f8;--line:#3d444d")}
${await column("light", "--bg:#fff;--fg:#1f2328;--link:#0969da;--line:#d1d9e0")}
</body></html>
`);
console.log("Open out/preview.html");
