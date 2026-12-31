import { useEffect, useRef, useState } from 'react'
import * as THREE from 'three'
import { createScene, getQuality, getTheme, observeTheme, prefersReducedMotion } from './setup'

const AVATAR_URL = '/images/eye-signature.avif'

type EyeData = {
  geometry: THREE.BufferGeometry
  base: Float32Array
  offsets: Float32Array
  phases: Float32Array
  pupil: [number, number]
}

/** Sample a volumetric point cloud and detect the pupil from the real avatar's luminance. */
function buildEye(image: HTMLImageElement, count: number): EyeData {
  const size = 180
  const canvas = document.createElement('canvas')
  canvas.width = size
  canvas.height = size
  const ctx = canvas.getContext('2d', { willReadFrequently: true })
  const geometry = new THREE.BufferGeometry()
  const base = new Float32Array(count * 3)
  const offsets = new Float32Array(count * 3)
  const phases = new Float32Array(count)
  if (!ctx) return { geometry, base, offsets, phases, pupil: [0, 0] }

  ctx.drawImage(image, 0, 0, size, size)
  const { data } = ctx.getImageData(0, 0, size, size)
  const candidates: Array<[number, number, number, number]> = []
  let totalWeight = 0
  let darkX = 0
  let darkY = 0
  let darkCount = 0
  const yMin = 0.18
  const yMax = 0.84

  for (let y = Math.floor(size * yMin); y < Math.floor(size * yMax); y++) {
    const ny = y / size
    for (let x = 0; x < size; x++) {
      const nx = x / size
      const i = (y * size + x) * 4
      const lum = (data[i] * 0.299 + data[i + 1] * 0.587 + data[i + 2] * 0.114) / 255
      // Darkest central blob is the pupil: use it as the tracking anchor.
      if (nx > 0.38 && nx < 0.64 && ny > 0.34 && ny < 0.66 && lum < 0.14) {
        darkX += nx; darkY += ny; darkCount++
      }
      const feather = Math.sin(Math.PI * (ny - yMin) / (yMax - yMin)) *
        Math.max(0, 1 - Math.hypot((nx - 0.5) / 0.5, (ny - 0.52) / 0.36))
      const weight = Math.pow(lum, 4) * feather
      if (weight > 0.02) {
        totalWeight += weight
        candidates.push([x / size - 0.5, 0.5 - ny, lum, weight])
      }
    }
  }
  const pupil: [number, number] = darkCount
    ? [(darkX / darkCount - 0.5) * 3.6, (0.5 - darkY / darkCount + 0.02) * 3.6]
    : [0, -0.07]

  const cdf = new Float64Array(candidates.length)
  let acc = 0
  for (let i = 0; i < candidates.length; i++) { acc += candidates[i][3]; cdf[i] = acc }
  const pick = (): [number, number, number] => {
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
    const sample = pick()
    const x = sample[0] * 3.6 + (Math.random() - 0.5) * 0.008
    const y = (sample[1] + 0.02) * 3.6 + (Math.random() - 0.5) * 0.008
    const radius = Math.hypot(x, y)
    const z = (sample[2] - 0.7) * 1.6 - Math.exp(-radius * radius * 3.2) * 0.55
    base[i * 3] = x
    base[i * 3 + 1] = y
    base[i * 3 + 2] = z
    phases[i] = Math.random() * Math.PI * 2
  }
  geometry.setAttribute('position', new THREE.BufferAttribute(base.slice(), 3))
  geometry.setAttribute('color', new THREE.BufferAttribute(new Float32Array(count * 3), 3))
  return { geometry, base, offsets, phases, pupil }
}

function buildPupil(center: [number, number]): THREE.BufferGeometry {
  const count = 420
  const positions = new Float32Array(count * 3)
  for (let i = 0; i < count; i++) {
    const angle = Math.random() * Math.PI * 2
    const radius = 0.16 + Math.random() * 0.14
    positions[i * 3] = Math.cos(angle) * radius
    positions[i * 3 + 1] = Math.sin(angle) * radius
    positions[i * 3 + 2] = (Math.random() - 0.5) * 0.2
  }
  const geometry = new THREE.BufferGeometry()
  geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3))
  geometry.translate(center[0], center[1], 0.05)
  return geometry
}

const easeInOut = (t: number) => t * t * (3 - 2 * t)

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

    const mouse = { x: 0, y: 0, tx: 0, ty: 0, lastMove: 0, near: false }
    const onPointerMove = (event: PointerEvent) => {
      const rect = wrap.getBoundingClientRect()
      mouse.tx = ((event.clientX - rect.left) / rect.width - 0.5) * 2
      mouse.ty = ((event.clientY - rect.top) / rect.height - 0.5) * 2
      mouse.lastMove = performance.now()
      mouse.near = mouse.tx > -1.2 && mouse.tx < 1.2 && mouse.ty > -1.2 && mouse.ty < 1.2
    }
    const onPointerLeave = () => { mouse.tx = 0; mouse.ty = 0; mouse.near = false }

    let disperseStart = -1
    const onDisperse = () => { if (disperseStart < 0) disperseStart = performance.now() }

    const image = new Image()
    image.src = AVATAR_URL
    image.onload = () => {
      if (!active) return
      const quality = getQuality()
      const count = quality === 'high' ? 14000 : 7000
      const eye = buildEye(image, count)
      const material = new THREE.PointsMaterial({
        size: quality === 'high' ? 0.028 : 0.034,
        transparent: true,
        opacity: 0.98,
        sizeAttenuation: true,
        depthWrite: false,
        vertexColors: true,
      })
      const points = new THREE.Points(eye.geometry, material)
      const pupilMaterial = new THREE.PointsMaterial({
        color: 0x83b4e5,
        size: 0.032,
        transparent: true,
        opacity: 0.85,
        sizeAttenuation: true,
        depthWrite: false,
      })
      const pupil = new THREE.Points(buildPupil(eye.pupil), pupilMaterial)
      const group = new THREE.Group()
      group.add(points, pupil)

      const colorAttr = eye.geometry.getAttribute('color') as THREE.BufferAttribute
      const applyPalette = (theme: 'dark' | 'light') => {
        const dark = theme === 'dark'
        for (let i = 0; i < colorAttr.count; i++) colorAttr.setXYZ(i, dark ? 0.76 : 0.12, dark ? 0.88 : 0.20, dark ? 1.0 : 0.30)
        colorAttr.needsUpdate = true
        material.opacity = dark ? 0.98 : 0.92
        material.blending = dark ? THREE.AdditiveBlending : THREE.NormalBlending
        pupilMaterial.color.setHex(dark ? 0x83b4e5 : 0x2e5e94)
        material.needsUpdate = true
      }
      applyPalette(getTheme())

      const posAttr = eye.geometry.getAttribute('position') as THREE.BufferAttribute
      let nextBlink = 4.5
      let blinkStart = -1
      let blinkDuration = 0.34
      const stride = quality === 'high' ? 1 : 2

      loop = createScene(canvas, {
        quality,
        cameraZ: 5.4,
        onFrame: (elapsed, delta, width, height) => {
          mouse.x += (mouse.tx - mouse.x) * Math.min(1, delta * 3.2)
          mouse.y += (mouse.ty - mouse.y) * Math.min(1, delta * 3.2)
          group.rotation.y = mouse.x * 0.26 + Math.sin(elapsed * 0.3) * 0.04
          group.rotation.x = -mouse.y * 0.18 + Math.cos(elapsed * 0.25) * 0.03

          // Slow, natural blink every 4–7 seconds (~300 ms close, then reopen).
          if (blinkStart < 0 && elapsed >= nextBlink) window.dispatchEvent(new CustomEvent('eye:blink'))
          if (blinkStart < 0 && elapsed >= nextBlink) {
            blinkStart = elapsed
            blinkDuration = 0.32 + Math.random() * 0.06
          }
          let blink = 0
          if (blinkStart >= 0) {
            const p = (elapsed - blinkStart) / blinkDuration
            if (p >= 1) {
              blinkStart = -1
              nextBlink = elapsed + 4 + Math.random() * 3
            } else {
              blink = p < 0.45 ? easeInOut(p / 0.45) : 1 - easeInOut((p - 0.45) / 0.55)
            }
          }

          // Pupil follows cursor with lerp; autonomous slow drift when idle or touch-only.
          const idle = performance.now() - mouse.lastMove > 2200 || !mouse.near
          const ptx = idle ? Math.sin(elapsed * 0.38) * 0.1 : mouse.x * 0.17
          const pty = idle ? Math.cos(elapsed * 0.29) * 0.08 : -mouse.y * 0.13
          pupil.position.x += (ptx - pupil.position.x) * Math.min(1, delta * 4)
          pupil.position.y += (pty - pupil.position.y) * Math.min(1, delta * 4)
          pupil.scale.y = Math.max(0.06, 1 - blink * 0.94)
          pupilMaterial.opacity = (getTheme() === 'dark' ? 0.85 : 0.72) * (1 - blink * 0.8)

          // Hover repulsion in world space + soft spring return.
          const wx = mouse.x * (width / Math.max(1, height)) * 2.2
          const wy = -mouse.y * 2.2
          const repel = mouse.near && !idle
          const breath = 1 + Math.sin(elapsed * 0.55) * 0.018
          const disp = disperseStart >= 0 ? Math.min(1, (performance.now() - disperseStart) / 700) : 0
          const dispEase = easeInOut(disp)
          for (let i = 0; i < count; i += stride) {
            const ix = i * 3
            const bx = eye.base[ix]
            const by = eye.base[ix + 1]
            const bz = eye.base[ix + 2]
            let ox = eye.offsets[ix]
            let oy = eye.offsets[ix + 1]
            let oz = eye.offsets[ix + 2]
            if (repel) {
              const dx = bx - wx
              const dy = by - wy
              const d = Math.hypot(dx, dy)
              if (d < 0.65 && d > 0.001) {
                const force = (1 - d / 0.65) * 0.22
                ox += ((dx / d) * force - ox) * Math.min(1, delta * 9)
                oy += ((dy / d) * force - oy) * Math.min(1, delta * 9)
              } else {
                const decay = Math.exp(-delta * 6)
                ox *= decay; oy *= decay
              }
            } else {
              const decay = Math.exp(-delta * 6)
              ox *= decay; oy *= decay; oz *= decay
            }
            eye.offsets[ix] = ox; eye.offsets[ix + 1] = oy; eye.offsets[ix + 2] = oz
            const scatter = dispEase * 3.2
            const dir = Math.hypot(bx, by) || 1
            posAttr.setXYZ(i,
              bx * breath * (1 - blink * 0.92) + ox + (bx / dir) * scatter,
              by * breath * (1 - blink * 0.94) + oy + (by / dir) * scatter,
              bz - blink * 0.12 + oz + Math.sin(elapsed * 0.8 + eye.phases[i]) * 0.006 + dispEase * 0.8)
          }
          posAttr.needsUpdate = true
          material.opacity = (getTheme() === 'dark' ? 0.98 : 0.92) * (1 - disp)
          pupilMaterial.opacity *= (1 - disp)
        },
      })
      if (!loop) { setStaticMode(true); return }
      loop.scene.add(group)
      stopThemeObserver = observeTheme(applyPalette)
      setReady(true)
    }
    image.onerror = () => setStaticMode(true)

    window.addEventListener('pointermove', onPointerMove, { passive: true })
    window.addEventListener('eye:disperse', onDisperse)
    wrap.addEventListener('pointerleave', onPointerLeave)
    return () => {
      active = false
      window.removeEventListener('pointermove', onPointerMove)
      window.removeEventListener('eye:disperse', onDisperse)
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
