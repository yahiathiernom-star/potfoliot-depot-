import * as THREE from 'three'

export type Quality = 'low' | 'medium' | 'high'
export type Bounds = { minLon: number; maxLon: number; minLat: number; maxLat: number }

export function getQuality(): Quality {
  if (typeof window === 'undefined') return 'low'
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return 'low'
  if (window.matchMedia('(max-width: 640px)').matches) return 'low'
  if (window.matchMedia('(max-width: 1100px)').matches) return 'medium'
  return 'high'
}

export function prefersReducedMotion(): boolean {
  return typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches
}

export function getTheme(): 'dark' | 'light' {
  if (typeof document === 'undefined') return 'dark'
  return document.documentElement.dataset.theme === 'light' ? 'light' : 'dark'
}

export function observeTheme(onChange: (theme: 'dark' | 'light') => void): () => void {
  if (typeof document === 'undefined') return () => {}
  const observer = new MutationObserver(() => onChange(getTheme()))
  observer.observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] })
  return () => observer.disconnect()
}

export function createRenderer(canvas: HTMLCanvasElement, quality: Quality): THREE.WebGLRenderer {
  const renderer = new THREE.WebGLRenderer({
    canvas,
    antialias: quality !== 'low',
    alpha: true,
    powerPreference: 'high-performance',
  })
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, quality === 'high' ? 1.75 : 1.35))
  renderer.setClearColor(0x000000, 0)
  return renderer
}

export type SceneLoop = {
  renderer: THREE.WebGLRenderer
  camera: THREE.PerspectiveCamera
  scene: THREE.Scene
  dispose: () => void
}

export function createScene(
  canvas: HTMLCanvasElement,
  options: {
    quality: Quality
    cameraZ?: number
    onFrame: (elapsed: number, delta: number, width: number, height: number) => void
    onResize?: (width: number, height: number) => void
  },
): SceneLoop | null {
  let renderer: THREE.WebGLRenderer
  try {
    renderer = createRenderer(canvas, options.quality)
  } catch {
    return null
  }
  const scene = new THREE.Scene()
  const camera = new THREE.PerspectiveCamera(45, 1, 0.1, 100)
  camera.position.z = options.cameraZ ?? 6

  let width = 1
  let height = 1
  const resize = () => {
    const rect = canvas.getBoundingClientRect()
    width = Math.max(1, rect.width)
    height = Math.max(1, rect.height)
    renderer.setSize(width, height, false)
    camera.aspect = width / height
    camera.updateProjectionMatrix()
    options.onResize?.(width, height)
  }
  resize()
  const observer = new ResizeObserver(resize)
  observer.observe(canvas)

  const clock = new THREE.Clock()
  let frame = 0
  let running = true
  const tick = () => {
    if (!running) return
    frame = requestAnimationFrame(tick)
    if (document.hidden || !canvas.isConnected) return
    const delta = Math.min(clock.getDelta(), 0.05)
    options.onFrame(clock.elapsedTime, delta, width, height)
    renderer.render(scene, camera)
  }
  document.addEventListener('visibilitychange', tick)
  tick()

  return {
    renderer,
    camera,
    scene,
    dispose: () => {
      running = false
      cancelAnimationFrame(frame)
      observer.disconnect()
      document.removeEventListener('visibilitychange', tick)
      scene.traverse((object) => {
        if (object instanceof THREE.Mesh || object instanceof THREE.Points || object instanceof THREE.Line) {
          object.geometry?.dispose()
          const material = object.material
          if (Array.isArray(material)) material.forEach((m) => m.dispose())
          else material?.dispose()
        }
      })
      renderer.dispose()
    },
  }
}

/** Equirectangular projection of real lon/lat coordinates into a centered plane. */
export function project(lon: number, lat: number, bounds: Bounds, width: number, height: number): [number, number] {
  const x = ((lon - bounds.minLon) / (bounds.maxLon - bounds.minLon) - 0.5) * width
  const y = ((lat - bounds.minLat) / (bounds.maxLat - bounds.minLat) - 0.5) * height
  return [x, y]
}

export type GeoFeature = {
  properties: Record<string, string | number | null>
  geometry: { type: string; coordinates: unknown }
}

/** Build flat THREE.Shape geometry from real GeoJSON MultiPolygon rings. */
export function shapesFromGeoJSON(
  features: GeoFeature[],
  bounds: Bounds,
  width: number,
  height: number,
): Array<{ shape: THREE.Shape; properties: Record<string, string | number | null> }> {
  const result: Array<{ shape: THREE.Shape; properties: Record<string, string | number | null> }> = []
  for (const feature of features) {
    const polys = feature.geometry.type === 'MultiPolygon'
      ? (feature.geometry.coordinates as number[][][][])
      : [feature.geometry.coordinates as number[][][]]
    for (const poly of polys) {
      const outer = poly[0]
      if (!outer || outer.length < 3) continue
      const shape = new THREE.Shape()
      outer.forEach(([lon, lat], index) => {
        const [x, y] = project(lon, lat, bounds, width, height)
        if (index === 0) shape.moveTo(x, y)
        else shape.lineTo(x, y)
      })
      shape.closePath()
      result.push({ shape, properties: feature.properties })
    }
  }
  return result
}
