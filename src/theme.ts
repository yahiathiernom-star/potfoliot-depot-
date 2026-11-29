export type Theme = 'dark' | 'light'
export const THEME_STORAGE_KEY = 'portfolio-theme'

export function resolveThemePreference(value: string | null | undefined): Theme {
  return value === 'light' ? 'light' : 'dark'
}

export function readThemePreference(): Theme {
  const activeTheme = document.documentElement.dataset.theme
  if (activeTheme === 'dark' || activeTheme === 'light') return activeTheme
  try {
    return resolveThemePreference(window.localStorage.getItem(THEME_STORAGE_KEY))
  } catch {
    return 'dark'
  }
}

export function applyThemePreference(theme: Theme): void {
  document.documentElement.dataset.theme = theme
  document.querySelector<HTMLMetaElement>('meta[name="theme-color"]')?.setAttribute(
    'content', theme === 'dark' ? '#151D28' : '#F7F8FA',
  )
  try {
    window.localStorage.setItem(THEME_STORAGE_KEY, theme)
  } catch {
    // The active theme still changes for this visit when storage is unavailable.
  }
}
