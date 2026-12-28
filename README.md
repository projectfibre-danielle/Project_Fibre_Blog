# Project Fibre (`Project_Fibre_Blog`)

A fibre arts blog dedicated to all things fibre and equipping fibre artists with good resources and apps to make all things fibre easier and more enjoyable.

## Publishing New Posts (Owner-Only via GitHub)
Posts are stored in `src/data/posts.json` and pushed from the separate publisher repository to `main` in `Project_Fibre_Blog`.
To embed the interactive weaving draft inside any Markdown post, place `[[interactive-draft]]` (or `<interactive-draft />`) on its own line.

## Shared Theme & Markdown CSS Tokens
All `Project Fibre: Weave` Day/Night HSL variables, glossy liquid surface utilities, and scoped `.prose-fibre` Markdown styles are centralized in `src/index.css` under clearly labeled sections for easy reuse in the separate publisher repository.

## Deployment
1. Push changes to the `main` branch on GitHub (`Project_Fibre_Blog`).
2. Under **Settings → Pages**, set **Source** to **GitHub Actions**.
3. The workflow at `.github/workflows/deploy.yml` builds `dist/` with Vite `base: '/Project_Fibre_Blog/'` and deploys automatically to GitHub Pages.

## License
Copyright © 2026 Project Fibre. All rights reserved. See [LICENSE](./LICENSE) for details.
