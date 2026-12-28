import { mkdir, readFile, writeFile } from 'node:fs/promises'
import { dirname, join } from 'node:path'

const dist = join(process.cwd(), 'dist')
const routes = [
  ['', 'Yahia Thierno Maiga — Data journalism, web development & visual storytelling', 'Yahia Thierno Maiga is a Data & AI student at Hetic and web developer apprentice at AFP, building data tools, interactive maps and web products.'],
  ['about', 'About', 'Yahia Thierno Maiga is a Data & AI student at Hetic and a web developer apprentice in AFP’s Data Visualization team in Paris.'],
  ['projects', 'Projects', 'Selected work by Yahia Thierno Maiga: interactive data journalism at AFP, open-source Python tooling, public data analysis and web products.'],
  ['experience', 'Experience', 'Yahia Thierno Maiga is an apprentice in the Data Visualization team at Agence France-Presse in Paris.'],
  ['skills', 'Skills', 'A growing toolkit across data analytics, visualization, journalism, web and backend development, AI and automation.'],
  ['freelance', 'Freelance', 'Collaborate with Yahia Thierno Maiga on data analysis, visualization, web development, backend systems and automation.'],
  ['contact', 'Contact', 'Get in touch with Yahia Thierno Maiga about a project, collaboration or professional opportunity.'],
  ['projects/nbclean', 'nbclean', 'A Python package published on PyPI as notebook-autoclean that automatically cleans Jupyter notebooks when they are saved.'],
  ['projects/pfas-india', 'PFAS in India — AFP', 'An interactive map and dataset exploring PFAS contamination in India, built with AFP’s Data Visualization team.'],
  ['projects/persona', 'Persona', 'Persona is a SaaS project in development for creating personalized AI assistants.'],
  ['projects/skillbridge', 'SkillBridge', 'A collaborative peer-to-peer learning platform, with a case study of its verified backend architecture and capabilities.'],
  ['projects/dpe-insight', 'DPE-Insight', 'An exploratory analysis of 419,164 recorded ADEME energy performance certificates across 39 municipalities in Seine-Saint-Denis.'],
  ['projects/ma-voie-pro', 'Ma Voie-PRO', 'A French career guidance questionnaire project described through its stated Tally, n8n and OpenAI workflow.'],
  ['projects/snake-game', 'Snake Game', 'Snake Game was Yahia Thierno Maiga’s first computing project and the beginning of his journey in programming.'],
]
const template = await readFile(join(dist, 'index.html'), 'utf8')
for (const [route, page, description] of routes) {
  const title = route === '' ? page : `${page} — Yahia Thierno Maiga`
  const html = template
    .replace(/<title>.*?<\/title>/, `<title>${title}</title>`)
    .replace(/<meta name="description" content=".*?"\s*\/>/, `<meta name="description" content="${description}" />`)
    .replace(/<meta property="og:title" content=".*?"\s*\/>/, `<meta property="og:title" content="${title}" />`)
    .replace(/<meta property="og:description" content=".*?"\s*\/>/, `<meta property="og:description" content="${description}" />`)
    .replace(/<meta property="og:url" content=".*?"\s*\/>/, `<meta property="og:url" content="https://yahia-thierno-maiga.pages.dev/${route ? `${route}/` : ''}" />`)
    .replace(/<link rel="canonical" href=".*?"\s*\/>/, `<link rel="canonical" href="https://yahia-thierno-maiga.pages.dev/${route ? `${route}/` : ''}" />`)
  const output = join(dist, route, 'index.html')
  await mkdir(dirname(output), { recursive: true })
  await writeFile(output, html)
}
