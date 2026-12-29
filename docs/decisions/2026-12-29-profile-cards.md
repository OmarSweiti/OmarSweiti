# Self-generated SVG cards for the profile README

- **Date:** 2026-12-29
- **Status:** accepted
- **Need:** animated cards (portrait, git-log bio, stack, stats, languages, streak, projects, links) that
  match the README's palette. **Constraints:** no JavaScript or outside files inside an SVG, $0 to run,
  runs on Windows and in GitHub Actions, never exposes private repositories.

## Candidates

| | Node.js scripts | Python scripts | Hosted cards (github-readme-stats) |
|---|---|---|---|
| Libraries, latest stable | simple-icons 16.42.0 (2026-12-27), subset-font 2.10.0 (2026-12-01), @fontsource/jetbrains-mono 6.0.1 (2026-12-27), sharp 0.35.6 (2026-11-28, local only) | fontTools 4.69.1 (2026-11-25), Pillow 13.0.0 (2026-10-16) | no releases |
| Support window | Node.js 26 LTS until 2029-04-30 | not compared | none stated |
| Activity, last 90 days | simple-icons: 22 people; sharp: 10; subset-font: 2 | fontTools: 32+; Pillow: 37+ | 1 person |
| OpenSSF Scorecard | simple-icons 6.9, sharp 6.7, subset-font 4.0 | fontTools 5.8 | 6.1 (Maintained: 2) |
| Advisories on latest | none | Pillow: GHSA-rr9w-vmjp-9cg9 | not applicable |
| Licences | CC0-1.0, BSD-3-Clause, OFL-1.1, Apache-2.0 | MIT, MIT-CMU | MIT |

## Choice

Node.js 26 LTS with the exact versions above, because it has every piece (logos, font subsetting, image
decoding) with no open advisories, and the cards stay under our control. Runner-up: Python, which would win
if the logos came from somewhere other than npm. Hosted cards cannot draw this design and go down with
their host.

- sharp is a dev dependency. The portrait is drawn locally and committed as `profile/portrait.json`, so the
  workflow installs no native code.
- The cards join the existing workflow and `output` branch: a second workflow force-pushing that branch
  would erase the 3D graph.
- The workflow counts public repositories live. Private ones come from `profile/private.json`, totals saved by
  hand, so no token that can read private code is stored in this public repository. The cost is that the
  private part is only as fresh as its date, which the cards print.
- Commits, pull requests and issues count every author in my own repositories, forks left out. A check on
  2026-12-29 found only my account and bots I set up, and the stats card says the bots are included.

## Consequences

Dependabot proposes npm updates monthly, and its pull requests draw the cards before they merge. Node.js 26
reaches end of life on 2029-04-30. subset-font is the least active dependency; its fallback is embedding the
whole font, at roughly 20 KB more per weight and card.

## Sources (read 2026-12-29)

- https://striped-carriage-b4a.notion.site/Github-Readme-437a8b9a2ac6804d831cdb22b9b22556: the card design
- https://endoflife.date/nodejs: LTS lines and end-of-life dates
- https://github.com/simple-icons/simple-icons, https://github.com/papandreou/subset-font,
  https://github.com/lovell/sharp, https://github.com/fontsource/font-files: usage, releases, licences
- https://deps.dev and https://scorecard.dev: advisories and scores
