# Yahia Thierno Maiga — Portfolio

A responsive, English-language portfolio for work across data journalism, analysis, visualization and web development.

## Stack

- React + TypeScript
- Vite
- Custom responsive CSS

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

## Pages

The application serves `/`, `/about`, `/projects`, `/experience`, `/skills`, `/freelance`, `/contact`, and the four project case studies under `/projects/`. The production build pre-renders route-specific HTML metadata and route shells. Hosting must serve the matching route directory or provide an `index.html` fallback for nested paths.

## Deployment

Run `pnpm build` and publish the generated `dist/` directory. The build creates route-specific HTML for all portfolio pages; configure the host to serve matching route directories, with an `index.html` fallback for nested paths. No JAT Worker provider-specific configuration is included yet because its platform and deployment workflow are not documented in the available project folders.

## Contact form

The contact form is intentionally marked as not configured and does not claim to send messages. The email, LinkedIn and X links work directly. Connect a secure server-side mail provider and configure server-only credentials before enabling form submission. No secret keys belong in the frontend.

## Project evidence

SkillBridge architecture is based on the local backend repository and its architecture documentation. DPE Insight descriptions follow the local repository; its README says the analysis and dashboard are still under construction. No screenshots are represented as product UI.
