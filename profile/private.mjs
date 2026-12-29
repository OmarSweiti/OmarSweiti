// Saves totals for my private repositories to private.json: numbers only, no repository names.
// The daily workflow cannot see those repositories, so run this by hand to refresh them.
import { writeFile } from "node:fs/promises";
import { aYearAgo, countWork } from "./github.mjs";

const work = await countWork("PRIVATE", aYearAgo());
if (!work.commits) throw new Error("This token cannot see any private repositories");

const asOf = new Date().toISOString().slice(0, 10);
await writeFile(new URL("private.json", import.meta.url), JSON.stringify({ asOf, ...work }, null, 2) + "\n");
console.log({ asOf, ...work });
