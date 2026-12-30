import { useEffect, useRef, useState } from 'react'
import * as THREE from 'three'
import { createScene, getQuality, getTheme, observeTheme, prefersReducedMotion } from './setup'

const AVATAR_URL = '/images/eye-signature.avif'

/** Build a volumetric point cloud from the real eye avatar's luminance. */
function buildEyeGeometry(image: HTMLImageElement, count: number): THREE.BufferGeometry {
  const size = 180
  const canvas = document.createElement('canvas')
  canvas.width = size
  canvas.height = size
  const ctx = canvas.getContext('2d', { willReadFrequently: true })
  if (!ctx) return new THREE.BufferGeometry()
  ctx.drawImage(image, 0, 0, size, size)
  const { data } = ctx.getImageData(0, 0, size, size)

  const positions = new Float32Array(count * 3)
  const colors = new Float32Array(count * 3)
  const phases = new Float32Array(count)
  // Weighted sampling: bright sclera is dense, skin fades out smoothly, pupil stays empty.
  const candidates: Array<[number, number, number, number]> = []
  let totalWeight = 0
  const yMin = 0.18
  const yMax = 0.84
  for (let y = Math.floor(size * yMin); y < Math.floor(size * yMax); y++) {
    const ny = y / size
    for (let x = 0; x < size; x++) {
      const nx = x / size
      // Feather both vertically and elliptically so no rectangular border appears.
      const feather = Math.sin(Math.PI * (ny - yMin) / (yMax - yMin)) *
        Math.max(0, 1 - Math.hypot((nx - 0.5) / 0.5, (ny - 0.52) / 0.36))
      const i = (y * size + x) * 4
      const lum = (data[i] * 0.299 + data[i + 1] * 0.587 + data[i + 2] * 0.114) / 255
      const weight = Math.pow(lum, 4) * feather
      if (weight > 0.02) {
        totalWeight += weight
        candidates.push([x / size - 0.5, 0.5 - ny, lum, weight])
      }
    }
  }

  const cdf = new Float64Array(candidates.length)
  let acc = 0
  for (let i = 0; i < candidates.length; i++) { acc += candidates[i][3]; cdf[i] = acc }

  const pickSample = (): [number, number, number] => {
    if (!candidates.length || !totalWeight) return [0, 0, 1]
    const target = Math.random() * totalWeight
    let lo = 0
    let hi = cdf.length - 1
    while (lo < hi) {
      const mid = (lo + hi) >> 1
      if (cdf[mid] < target) lo = mid + 1
      else hi = mid
    }
    const c = candidates[lo]
    return [c[0], c[1], c[2]]
  }

  for (let i = 0; i < count; i++) {
    const sample = pickSample()
    const jitter = 0.008
    const x = sample[0] * 3.6 + (Math.random() - 0.5) * jitter
    const y = (sample[1] + 0.02) * 3.6 + (Math.random() - 0.5) * jitter
    const radius = Math.hypot(x, y)
    // Sclera sits forward, iris recessed: depth comes from luminance + radial profile.
    const z = (sample[2] - 0.7) * 1.6 - Math.exp(-radius * radius * 3.2) * 0.55
    positions[i * 3] = x
    positions[i * 3 + 1] = y
    positions[i * 3 + 2] = z

    const tint = 0.7 + sample[2] * 0.3
    colors[i * 3] = 0.62 * tint
    colors[i * 3 + 1] = 0.78 * tint
    colors[i * 3 + 2] = 0.94 * tint
    phases[i] = Math.random() * Math.PI * 2
  }

  const geometry = new THREE.BufferGeometry()
  geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3))
  geometry.setAttribute('color', new THREE.BufferAttribute(colors, 3))
  geometry.setAttribute('aPhase', new THREE.BufferAttribute(phases, 1))
  return geometry
}

export default function EyeParticles({ className = '' }: { className?: string }) {
  const wrapRef = useRef<HTMLDivElement>(null)
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const [ready, setReady] = useState(false)
  const [staticMode, setStaticMode] = useState(() => getQuality() === 'low' || prefersReducedMotion())

  useEffect(() => {
    if (staticMode || !canvasRef.current || !wrapRef.current) return
    const canvas = canvasRef.current
    const wrap = wrapRef.current
    let active = true
    let loop: ReturnType<typeof createScene> | null = null
    let stopThemeObserver: (() => void) | null = null

    const mouse = { x: 0, y: 0, tx: 0, ty: 0 }
    const onPointerMove = (event: PointerEvent) => {
      const rect = wrap.getBoundingClientRect()
      mouse.tx = ((event.clientX - rect.left) / rect.width - 0.5) * 2
      mouse.ty = ((event.clientY - rect.top) / rect.height - 0.5) * 2
    }
    const onPointerLeave = () => { mouse.tx = 0; mouse.ty = 0 }

    const image = new Image()
    image.src = AVATAR_URL
    image.onload = () => {
      if (!active) return
      const quality = getQuality()
      const count = quality === 'high' ? 14000 : 6000
      const geometry = buildEyeGeometry(image, count)
      const material = new THREE.PointsMaterial({
        size: quality === 'high' ? 0.028 : 0.034,
        vertexColors: true,
        transparent: true,
        opacity: getTheme() === 'dark' ? 0.9 : 0.62,
        sizeAttenuation: true,
        depthWrite: false,
        blending: getTheme() === 'dark' ? THREE.AdditiveBlending : THREE.NormalBlending,
      })
      const colorAttr = geometry.getAttribute('color') as THREE.BufferAttribute
      const applyPalette = (theme: 'dark' | 'light') => {
        for (let i = 0; i < colorAttr.count; i++) {
          if (theme === 'dark') {
            colorAttr.setXYZ(i, 0.76, 0.88, 1.0)
          } else {
            colorAttr.setXYZ(i, 0.12, 0.20, 0.30)
          }
        }
        colorAttr.needsUpdate = true
        material.opacity = theme === 'dark' ? 0.98 : 0.92
        material.blending = theme === 'dark' ? THREE.AdditiveBlending : THREE.NormalBlending
        material.needsUpdate = true
      }
      applyPalette(getTheme())
      const points = new THREE.Points(geometry, material)
      const group = new THREE.Group()
      group.add(points)

      loop = createScene(canvas, {
        quality,
        cameraZ: 5.4,
        onFrame: (elapsed, delta) => {
          mouse.x += (mouse.tx - mouse.x) * Math.min(1, delta * 3.2)
          mouse.y += (mouse.ty - mouse.y) * Math.min(1, delta * 3.2)
          group.rotation.y = mouse.x * 0.32 + Math.sin(elapsed * 0.35) * 0.05
          group.rotation.x = -mouse.y * 0.22 + Math.cos(elapsed * 0.28) * 0.035
          group.position.x = mouse.x * 0.16
          group.position.y = -mouse.y * 0.12 + Math.sin(elapsed * 0.6) * 0.03
          const position = geometry.getAttribute('position') as THREE.BufferAttribute
          const phase = geometry.getAttribute('aPhase') as THREE.BufferAttribute
          for (let i = 0; i < position.count; i += 2) {
            const z = position.getZ(i)
            position.setZ(i, z + Math.sin(elapsed * 1.1 + phase.getX(i)) * 0.006)
          }
          position.needsUpdate = true
        },
      })
      if (!loop) { setStaticMode(true); return }
      loop.scene.add(group)
      stopThemeObserver = observeTheme(applyPalette)
      setReady(true)
    }
    image.onerror = () => setStaticMode(true)

    window.addEventListener('pointermove', onPointerMove, { passive: true })
    wrap.addEventListener('pointerleave', onPointerLeave)
    return () => {
      active = false
      window.removeEventListener('pointermove', onPointerMove)
      wrap.removeEventListener('pointerleave', onPointerLeave)
      stopThemeObserver?.()
      loop?.dispose()
    }
  }, [staticMode])

  return (
    <div ref={wrapRef} className={`eye-3d ${className}`} aria-hidden="true">
      <img className={`eye-3d-fallback ${ready ? 'is-hidden' : ''}`} src={AVATAR_URL} alt="" width="512" height="512" loading="eager" />
      {!staticMode && <canvas ref={canvasRef} className={`eye-3d-canvas ${ready ? 'is-ready' : ''}`} />}
    </div>
  )
}
