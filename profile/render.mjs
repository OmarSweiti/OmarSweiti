// Draws every card in a dark and a light version into out/cards/. Run fetch.mjs first.
import { mkdir, readFile, rm, writeFile } from "node:fs/promises";
import * as cards from "./cards.mjs";
import { card } from "./svg.mjs";
import { themes } from "./theme.mjs";

const json = async (name) => JSON.parse(await readFile(new URL(name, import.meta.url)));
const [config, portrait, github] = await Promise.all(["config.json", "portrait.json", "out/github.json"].map(json));

const drawings = {
  header: (theme) => cards.header(theme, config, github, portrait),
  about: (theme) => cards.about(theme, config),
  stack: (theme) => cards.stack(theme, config),
  stats: (theme) => cards.stats(theme, config, github),
  languages: (theme) => cards.languages(theme, config, github),
  streak: (theme) => cards.streak(theme, config, github),
  footer: (theme) => cards.footer(theme),
};
for (const project of config.projects) drawings[`project-${project.id}`] = (theme) => cards.project(theme, project);
config.links.forEach((link, i) => (drawings[`link-${link.id}`] = (theme) => cards.link(theme, link, i)));

const out = new URL("out/cards/", import.meta.url);
await rm(out, { recursive: true, force: true });
await mkdir(out, { recursive: true });
for (const [name, draw] of Object.entries(drawings)) {
  for (const [mode, theme] of Object.entries(themes)) {
    const svg = await card(draw(theme), theme);
    await writeFile(new URL(`${name}-${mode}.svg`, out), svg);
    console.log(`${name}-${mode}.svg ${(svg.length / 1024).toFixed(0)} KB`);
  }
}
