// Saves the numbers the cards need to out/github.json: public work counted now, plus private.json.
import { mkdir, readFile, writeFile } from "node:fs/promises";
import { aYearAgo, countWork, graphql, username } from "./github.mjs";

const hidden = JSON.parse(await readFile(new URL("private.json", import.meta.url)));
const [visible, { user }] = await Promise.all([
  countWork("PUBLIC", aYearAgo()),
  graphql(`query ($login: String!) {
    user(login: $login) {
      contributionsCollection {
        contributionCalendar {
          totalContributions
          weeks { contributionDays { date weekday contributionCount contributionLevel } }
        }
      }
    }
  }`, { login: username }),
]);
const calendar = user.contributionsCollection.contributionCalendar;

const stats = { total: calendar.totalContributions, privateAsOf: hidden.asOf };
for (const key of ["commits", "pullRequests", "issues", "repositories"]) stats[key] = visible[key] + hidden[key];

const languages = { ...hidden.languages };
for (const [name, size] of Object.entries(visible.languages)) languages[name] = (languages[name] ?? 0) + size;

const weeks = calendar.weeks.map((w) => w.contributionDays);
await mkdir(new URL("out/", import.meta.url), { recursive: true });
await writeFile(new URL("out/github.json", import.meta.url), JSON.stringify({ stats, languages, weeks }));
console.log(stats, languages);
