# Yahia Thierno Maiga — Portfolio

A responsive, English-language portfolio for work across data analysis, visualization, interactive maps and web development.

## Stack

- React + TypeScript
- Vite
- Custom responsive CSS (dark and light themes)

## Development

```bash
pnpm install
pnpm dev
```

## Production build

```bash
pnpm build
pnpm preview
```

`pnpm build` runs `tsc -b`, `vite build` and `scripts/prerender.mjs`, which generates route-specific HTML metadata and route shells in `dist/`.

## Deployment

The site is deployed on Cloudflare Pages at **https://yahia-thierno-maiga.pages.dev/** (production branch: `feat/portfolio-site`).

```bash
pnpm build
npx wrangler pages deploy dist \
  --project-name yahia-thierno-maiga \
  --branch feat/portfolio-site \
  --commit-dirty=true \
  --force
```

Hosting must serve the matching route directory (e.g. `/projects/pfas-india/index.html`) or provide an `index.html` fallback for nested paths.

## Pages

The application serves `/`, `/about`, `/projects`, `/experience`, `/skills`, `/freelance`, `/contact`, and the case studies under `/projects/`:

- `/projects/pfas-india` — PFAS in India — AFP (interactive map and dataset)
- `/projects/nbclean` — nbclean (Python package on PyPI as `notebook-autoclean`)
- `/projects/dpe-insight` — DPE-Insight (ADEME open data analysis in Seine-Saint-Denis)
- `/projects/skillbridge` — SkillBridge (collaborative learning platform, backend architecture)
- `/projects/persona` — Persona (AI assistant platform, in development)
- `/projects/ma-voie-pro` — Ma Voie-PRO (Tally, n8n and OpenAI workflow)
- `/projects/snake-game` — Snake Game (first computing project)

## Contact

The contact page provides direct links only: email (`mailto:`), LinkedIn, GitHub and X. There is no server-side form or frontend secret.

## Visual identity

`public/images/eye-signature.avif` and `public/og-image.jpg` are derived from the eye artwork supplied for the portfolio and GitHub identity. `public/favicon.svg` remains as a fallback icon.
