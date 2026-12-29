// Saves the public GitHub numbers the cards need to out/github.json.
import { mkdir, readFile, writeFile } from "node:fs/promises";

const token = process.env.GITHUB_TOKEN;
if (!token) {
  console.error('GITHUB_TOKEN is not set. Run: GITHUB_TOKEN="$(gh auth token)" npm run fetch');
  process.exit(1);
}

const { username } = JSON.parse(await readFile(new URL("config.json", import.meta.url)));

// Only public repositories are read, so a local run with a personal token cannot leak private ones.
const query = `query ($login: String!) {
  user(login: $login) {
    contributionsCollection {
      totalCommitContributions
      totalPullRequestContributions
      totalIssueContributions
      totalRepositoryContributions
      contributionCalendar {
        totalContributions
        weeks { contributionDays { date weekday contributionCount contributionLevel } }
      }
    }
    repositories(first: 100, privacy: PUBLIC, ownerAffiliations: OWNER, isFork: false) {
      nodes { languages(first: 20) { edges { size node { name } } } }
    }
  }
}`;

const response = await fetch("https://api.github.com/graphql", {
  method: "POST",
  headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
  body: JSON.stringify({ query, variables: { login: username } }),
});
const { data, errors } = await response.json();
if (!response.ok || errors) throw new Error(`GitHub API: HTTP ${response.status} ${JSON.stringify(errors)}`);

const { contributionsCollection: c, repositories } = data.user;
const languages = {};
for (const repo of repositories.nodes) {
  for (const { size, node } of repo.languages.edges) languages[node.name] = (languages[node.name] ?? 0) + size;
}

const stats = {
  total: c.contributionCalendar.totalContributions,
  commits: c.totalCommitContributions,
  pullRequests: c.totalPullRequestContributions,
  issues: c.totalIssueContributions,
  repositories: c.totalRepositoryContributions,
};
const weeks = c.contributionCalendar.weeks.map((w) => w.contributionDays);

await mkdir(new URL("out/", import.meta.url), { recursive: true });
await writeFile(new URL("out/github.json", import.meta.url), JSON.stringify({ stats, languages, weeks }));
console.log(stats, languages);
