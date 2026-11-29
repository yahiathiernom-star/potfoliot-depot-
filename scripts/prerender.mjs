import { mkdir, readFile, writeFile } from 'node:fs/promises'
import { dirname, join } from 'node:path'

const dist = join(process.cwd(), 'dist')
const routes = [
  ['', 'Data, stories & technology', 'I turn data into stories, ideas into digital tools, and complex information into clear visual experiences.'],
  ['about', 'About', 'Meet Yahia Thierno Maiga, a Data & AI student at HETIC interested in data, technology and journalism.'],
  ['projects', 'Projects', 'Four selected projects across peer learning, public data analysis, career guidance and creative coding.'],
  ['experience', 'Experience', 'Yahia Thierno Maiga is an apprentice in the Data Visualization team at Agence France-Presse in Paris.'],
  ['skills', 'Skills', 'A growing toolkit across data analytics, visualization, journalism, web and backend development, AI and automation.'],
  ['freelance', 'Freelance', 'Collaborate with Yahia Thierno Maiga on data analysis, visualization, web development, backend systems and automation.'],
  ['contact', 'Contact', 'Get in touch with Yahia Thierno Maiga about a project, collaboration or professional opportunity.'],
  ['projects/skillbridge', 'SkillBridge', 'A collaborative peer-to-peer learning platform, with a case study of its verified backend architecture and capabilities.'],
  ['projects/dpe-insight', 'DPE Insight', 'An exploratory analysis workflow for recorded ADEME energy performance certificates in Seine-Saint-Denis.'],
  ['projects/ma-voie-pro', 'Ma Voie-PRO', 'A French career guidance questionnaire project described through its stated Tally, n8n and OpenAI workflow.'],
  ['projects/snake-game', 'Snake Game', 'A classic Snake game recreation built with Scratch and visual programming.'],
]
const template = await readFile(join(dist, 'index.html'), 'utf8')
for (const [route, page, description] of routes) {
  const title = `${page} — Yahia Thierno Maiga`
  const html = template
    .replace(/<title>.*?<\/title>/, `<title>${title}</title>`)
    .replace(/<meta name="description" content=".*?"\s*\/>/, `<meta name="description" content="${description}" />`)
    .replace(/<meta property="og:title" content=".*?"\s*\/>/, `<meta property="og:title" content="${title}" />`)
    .replace(/<meta property="og:description" content=".*?"\s*\/>/, `<meta property="og:description" content="${description}" />`)
  const output = join(dist, route, 'index.html')
  await mkdir(dirname(output), { recursive: true })
  await writeFile(output, html)
}
