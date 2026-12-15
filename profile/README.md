# Profile cards

The profile uses self-contained SVGs with light and dark variants. Each animation starts on the readable frame and loops every 12 seconds. Reduced motion shows the finished design. The short hashes in the introduction are decorative hashes of the descriptions.

## Local preview

Use Node.js 22 or later. Edit `profile/config.json` for the English profile, project links, public contact route, avatar crop and tools. The Uzbek version in `README.uz.md` has separate long-form text. The avatar is the public GitHub emblem, sampled on a 40 by 40 grid.

```sh
npm ci --ignore-scripts
npm test
npm run fetch
npm run render
```

Open `profile/data/preview.html` in a browser. Switch the browser's color scheme to compare themes. This is a snapshot. To update the cards, fetch public data and render locally before reviewing the changes. No scheduled workflow is enabled.

The fetch step reads `GITHUB_TOKEN` from the environment. Without it, the local data stays unchanged. A clean checkout without data renders labeled sample charts for preview only. Do not commit those. GitHub data and local previews are ignored.

## Counting

The contribution calendar, commits, PRs and issues cover the last year. Repositories and stars are current totals across public, owned, non-fork repositories. Language percentages use GitHub language byte counts with largest-remainder rounding to 100 tiles. Streaks count adjacent active dates in the displayed calendar. An unfinished day is allowed until it ends.

Design based on the [contribution squares guide](https://striped-carriage-b4a.notion.site/Github-Readme-437a8b9a2ac6804d831cdb22b9b22556). JetBrains Mono subsets are embedded under the [SIL Open Font License](OFL.txt). Technology marks come from [Simple Icons](https://simpleicons.org/).
