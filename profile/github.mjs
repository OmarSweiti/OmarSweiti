// Shared by fetch.mjs (public repositories, daily) and private.mjs (private repositories, by hand).
import { readFile } from "node:fs/promises";
import { themes } from "./theme.mjs";

export const { username } = JSON.parse(await readFile(new URL("config.json", import.meta.url)));

export async function graphql(query, variables) {
  const token = process.env.GITHUB_TOKEN;
  if (!token) {
    console.error('GITHUB_TOKEN is not set. Put GITHUB_TOKEN="$(gh auth token)" before the command.');
    process.exit(1);
  }
  const response = await fetch("https://api.github.com/graphql", {
    method: "POST",
    headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
    body: JSON.stringify({ query, variables }),
  });
  const { data, errors } = await response.json();
  if (!response.ok || errors) throw new Error(`GitHub API: HTTP ${response.status} ${JSON.stringify(errors)}`);
  return data;
}

// Work since the given time in the repositories I own, forks left out. It counts every author, because
// the only others are the bots I set up. Languages without a colour in theme.mjs are added up as "Other".
export async function countWork(privacy, since) {
  const search = (kind) => `user:${username} is:${kind} is:${privacy.toLowerCase()} created:>=${since}`;
  const data = await graphql(`query ($login: String!, $privacy: RepositoryPrivacy!, $since: GitTimestamp!, $prs: String!, $issues: String!) {
    prs: search(query: $prs, type: ISSUE) { issueCount }
    issues: search(query: $issues, type: ISSUE) { issueCount }
    user(login: $login) {
      repositories(first: 100, privacy: $privacy, ownerAffiliations: OWNER, isFork: false) {
        nodes {
          name
          createdAt
          defaultBranchRef { target { ... on Commit { history(since: $since) { totalCount } } } }
          languages(first: 100) { edges { size node { name } } }
        }
      }
    }
  }`, { login: username, privacy, since, prs: search("pr"), issues: search("issue") });

  const repos = data.user.repositories.nodes;
  const languages = {};
  for (const repo of repos) {
    if (repo.name === username) continue; // these scripts are not part of the work being measured
    for (const { size, node } of repo.languages.edges) {
      const name = themes.dark.languages[node.name] ? node.name : "Other";
      languages[name] = (languages[name] ?? 0) + size;
    }
  }
  return {
    commits: repos.reduce((sum, r) => sum + (r.defaultBranchRef?.target.history.totalCount ?? 0), 0),
    pullRequests: data.prs.issueCount,
    issues: data.issues.issueCount,
    repositories: repos.filter((r) => r.createdAt >= since).length,
    languages,
  };
}

export const aYearAgo = () => {
  const day = new Date();
  day.setUTCFullYear(day.getUTCFullYear() - 1);
  return `${day.toISOString().slice(0, 10)}T00:00:00Z`;
};
