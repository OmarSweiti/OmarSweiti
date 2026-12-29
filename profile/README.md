# Profile cards

Scripts that draw the animated SVG cards in the profile README. The
[workflow](../.github/workflows/3d-contribution-graph.yml) runs them daily and publishes the result to
the `output` branch, so nothing generated is committed here.

- **Change the text, tools, projects or links:** edit `config.json` and push. If a project or link changes,
  update its `href` and `alt` in the main README too.
- **Change the colours:** edit `theme.mjs`.
- **Change the portrait:** update the GitHub avatar, adjust `portraitCrop` in `config.json`, then run
  `npm run portrait` and commit `portrait.json`.

Preview locally (Node.js 24 or newer), then open `out/preview.html`:

```bash
npm ci
GITHUB_TOKEN="$(gh auth token)" npm run fetch
npm run render
npm run preview
```
