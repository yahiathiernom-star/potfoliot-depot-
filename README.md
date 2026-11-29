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

## Contact form

The contact form is intentionally marked as not configured and does not claim to send messages. The email, LinkedIn and X links work directly. Connect a secure server-side mail provider and configure server-only credentials before enabling form submission. No secret keys belong in the frontend.

## Project evidence

SkillBridge architecture is based on the local backend repository and its architecture documentation. DPE Insight descriptions follow the local repository; its README says the analysis and dashboard are still under construction. No screenshots are represented as product UI.
