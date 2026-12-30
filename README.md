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

The site is deployed on Cloudflare Pages at **https://yahia-thierno-maiga.pages.dev/** (production branch: `main`).

```bash
pnpm build
npx wrangler pages deploy dist \
  --project-name yahia-thierno-maiga \
  --branch main \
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
- `/projects/snake-game` — Snake Game (first computing project)

## 3D experiences

- **Particle eye** (`src/three/EyeParticles.tsx`): volumetric point cloud sampled from `public/images/eye-signature.avif` in the hero, with mouse parallax and depth.
- **3D Atlas** (`/atlas`, `src/three/GeoMap3D.tsx`): interactive Three.js maps of real geographic data:
  - 560 documented PFAS sampling points reproduced from AFP's published CSV (`https://pfas.afp.com/data.csv`), over simplified state boundaries (Natural Earth / world.geo.json, public domain). Credit: Agence France-Presse, `https://pfas.afp.com`.
  - 39 communes of Seine-Saint-Denis from `DPE-Insight/data/geo/communes_93.geojson`.
- **Ambient field** (`src/three/AmbientField.tsx`): discreet scroll-reactive particle grid in the collaboration callout.

All 3D modules are lazy-loaded and mounted only near the viewport (`src/three/Deferred3D.tsx`). Reduced motion, low-power/mobile devices and WebGL failures fall back to static images with the same accessible HTML content.

## Contact

The contact page provides direct links only: email (`mailto:`), LinkedIn, GitHub and X. There is no server-side form or frontend secret.

## Visual identity

`public/images/eye-signature.avif` and `public/og-image.jpg` are derived from the eye artwork supplied for the portfolio and GitHub identity. `public/favicon.svg` remains as a fallback icon.
