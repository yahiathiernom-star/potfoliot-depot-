import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { resolve } from 'node:path'
import { pathToFileURL } from 'node:url'

const { applyThemePreference, readThemePreference, resolveThemePreference, THEME_STORAGE_KEY } = await import(pathToFileURL(resolve('src/theme.ts')))
assert.equal(resolveThemePreference(null), 'dark')
assert.equal(resolveThemePreference('light'), 'light')
assert.equal(resolveThemePreference('dark'), 'dark')
assert.equal(resolveThemePreference('system'), 'dark')

const values = new Map()
const meta = { content: '', setAttribute(name, value) { if (name === 'content') this.content = value } }
globalThis.document = {
  documentElement: { dataset: {} },
  querySelector: (selector) => selector === 'meta[name="theme-color"]' ? meta : null,
}
globalThis.window = { localStorage: {
  getItem: (key) => values.get(key) ?? null,
  setItem: (key, value) => values.set(key, value),
} }
assert.equal(readThemePreference(), 'dark')
applyThemePreference('light')
assert.equal(document.documentElement.dataset.theme, 'light')
assert.equal(values.get(THEME_STORAGE_KEY), 'light')
assert.equal(meta.content, '#F7F8FA')
document.documentElement.dataset = {}
assert.equal(readThemePreference(), 'light')
applyThemePreference('dark')
assert.equal(values.get(THEME_STORAGE_KEY), 'dark')
assert.equal(meta.content, '#151D28')
document.documentElement.dataset = {}
assert.equal(readThemePreference(), 'dark')

const routes = {
  '': 'Yahia Thierno Maiga — Data journalism, web development & visual storytelling',
  'about': 'About',
  'projects': 'Projects',
  'atlas': '3D Atlas',
  'experience': 'Experience',
  'skills': 'Skills',
  'freelance': 'Freelance',
  'contact': 'Contact',
  'projects/pfas-india': 'PFAS in India — AFP',
  'projects/nbclean': 'nbclean',
  'projects/persona': 'Persona',
  'projects/skillbridge': 'SkillBridge',
  'projects/dpe-insight': 'DPE-Insight',
  'projects/snake-game': 'Snake Game',
}
for (const [route, title] of Object.entries(routes)) {
  const htmlPath = resolve('dist', route, 'index.html')
  const html = await readFile(htmlPath, 'utf8')
  assert.ok(html.includes(`<title>${route === '' ? title : `${title} — Yahia Thierno Maiga`}</title>`), `missing page title: ${route || '/'}`)
  assert.ok(html.includes("localStorage.getItem('portfolio-theme')"), `missing early theme init: ${route || '/'}`)
  assert.ok(html.includes('theme-color'), `missing theme color metadata: ${route || '/'}`)
}
const app = await readFile('src/App.tsx', 'utf8')
const css = await readFile('src/styles.css', 'utf8')
assert.match(app, /theme === 'dark' \? <MoonIcon\/> : <SunIcon\/>/)
assert.match(app, /aria-pressed=\{theme === 'dark'\}/)
assert.match(css, /@media\(max-width:720px\)\{\.theme-toggle\{/)
assert.doesNotMatch(css, /prefers-color-scheme/)
console.log('Theme preference, toggle wiring, mobile selector and 14 routes verified.')
