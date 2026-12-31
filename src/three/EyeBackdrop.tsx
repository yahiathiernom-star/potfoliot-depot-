import { useEffect, useRef, useState } from 'react'
import * as THREE from 'three'
import { createScene, getQuality, getTheme, observeTheme, prefersReducedMotion } from './setup'

const AVATAR_URL = '/images/eye-signature.avif'

/** Lightweight living eye watermark behind the whole site, sharing the hero's language. */
export default function EyeBackdrop() {
  const wrapRef = useRef<HTMLDivElement>(null)
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const [ready, setReady] = useState(false)
  const [staticMode, setStaticMode] = useState(() => getQuality() === 'low' || prefersReducedMotion())

  useEffect(() => {
    if (staticMode || !canvasRef.current || !wrapRef.current) return
    const canvas = canvasRef.current
    let active = true
    let loop: ReturnType<typeof createScene> | null = null
    let stopThemeObserver: (() => void) | null = null

    const pointer = { x: 0, y: 0, tx: 0, ty: 0 }
    const onPointerMove = (event: PointerEvent) => {
      pointer.tx = (event.clientX / window.innerWidth - 0.5) * 2
      pointer.ty = (event.clientY / window.innerHeight - 0.5) * 2
    }
    let blinkStart = -1
    let nextBlink = 4.5
    const onHeroBlink = () => { blinkStart = performance.now() / 1000 }
    const ease = (t: number) => t * t * (3 - 2 * t)

    const image = new Image()
    image.src = AVATAR_URL
    image.onload = () => {
      if (!active) return
      const size = 96
      const off = document.createElement('canvas')
      off.width = size
      off.height = size
      const ctx = off.getContext('2d', { willReadFrequently: true })
      if (!ctx) { setStaticMode(true); return }
      ctx.drawImage(image, 0, 0, size, size)
      const { data } = ctx.getImageData(0, 0, size, size)
      const candidates: Array<[number, number, number, number]> = []
      let total = 0
      for (let y = 0; y < size; y++) {
        const ny = y / size
        const fy = Math.sin(Math.PI * ny)
        for (let x = 0; x < size; x++) {
          const nx = x / size
          const i = (y * size + x) * 4
          const lum = (data[i] * 0.299 + data[i + 1] * 0.587 + data[i + 2] * 0.114) / 255
          const w = Math.pow(lum, 4) * fy * Math.max(0, 1 - Math.hypot((nx - 0.5) / 0.5, (ny - 0.52) / 0.4))
          if (w > 0.02) { total += w; candidates.push([nx - 0.5, 0.5 - ny, lum, w]) }
        }
      }
      const count = getQuality() === 'high' ? 2600 : 1300
      const cdf = new Float64Array(candidates.length)
      let acc = 0
      for (let i = 0; i < candidates.length; i++) { acc += candidates[i][3]; cdf[i] = acc }
      const positions = new Float32Array(count * 3)
      const colors = new Float32Array(count * 3)
      const phases = new Float32Array(count)
      for (let i = 0; i < count; i++) {
        const target = Math.random() * total
        let lo = 0
        let hi = cdf.length - 1
        while (lo < hi) { const mid = (lo + hi) >> 1; if (cdf[mid] < target) lo = mid + 1; else hi = mid }
        const c = candidates[lo] ?? [0, 0, 1, 1]
        positions[i * 3] = c[0] * 3.6
        positions[i * 3 + 1] = (c[1] + 0.02) * 3.6
        positions[i * 3 + 2] = (c[2] - 0.7) * 1.2
        phases[i] = Math.random() * Math.PI * 2
      }
      const geometry = new THREE.BufferGeometry()
      geometry.setAttribute('position', new THREE.BufferAttribute(positions.slice(), 3))
      geometry.setAttribute('color', new THREE.BufferAttribute(colors, 3))
      const colorAttr = geometry.getAttribute('color') as THREE.BufferAttribute
      const material = new THREE.PointsMaterial({
        size: 0.018,
        vertexColors: true,
        transparent: true,
        opacity: getTheme() === 'dark' ? 0.3 : 0.2,
        sizeAttenuation: true,
        depthWrite: false,
      })
      const applyPalette = (theme: 'dark' | 'light') => {
        const dark = theme === 'dark'
        for (let i = 0; i < colorAttr.count; i++) colorAttr.setXYZ(i, dark ? 0.55 : 0.12, dark ? 0.72 : 0.20, dark ? 0.92 : 0.30)
        colorAttr.needsUpdate = true
        material.opacity = dark ? 0.3 : 0.2
        material.blending = dark ? THREE.AdditiveBlending : THREE.NormalBlending
        material.needsUpdate = true
      }
      applyPalette(getTheme())
      const points = new THREE.Points(geometry, material)

      loop = createScene(canvas, {
        quality: 'medium',
        cameraZ: 5.6,
        onFrame: (elapsed, delta) => {
          pointer.x += (pointer.tx - pointer.x) * Math.min(1, delta * 2)
          pointer.y += (pointer.ty - pointer.y) * Math.min(1, delta * 2)
          points.rotation.y = -pointer.x * 0.1 + Math.sin(elapsed * 0.18) * 0.04
          points.rotation.x = pointer.y * 0.06

          if (blinkStart < 0 && elapsed >= nextBlink) blinkStart = elapsed
          let blink = 0
          if (blinkStart >= 0) {
            const p = (elapsed - blinkStart) / 0.36
            if (p >= 1) { blinkStart = -1; nextBlink = elapsed + 4 + Math.random() * 3 }
            else blink = p < 0.45 ? ease(p / 0.45) : 1 - ease((p - 0.45) / 0.55)
          }

          const attr = geometry.getAttribute('position') as THREE.BufferAttribute
          const breath = 1 + Math.sin(elapsed * 0.4) * 0.015
          for (let i = 0; i < count; i++) {
            const ix = i * 3
            attr.setXYZ(i,
              positions[ix] * breath * (1 - blink * 0.9) + pointer.x * 0.06,
              positions[ix + 1] * breath * (1 - blink * 0.94) - pointer.y * 0.05,
              positions[ix + 2] + Math.sin(elapsed * 0.6 + phases[i]) * 0.01)
          }
          attr.needsUpdate = true
        },
      })
      if (!loop) { setStaticMode(true); return }
      loop.scene.add(points)
      stopThemeObserver = observeTheme(applyPalette)
      setReady(true)
    }
    image.onerror = () => setStaticMode(true)

    window.addEventListener('pointermove', onPointerMove, { passive: true })
    window.addEventListener('eye:blink', onHeroBlink)
    return () => {
      active = false
      window.removeEventListener('pointermove', onPointerMove)
      window.removeEventListener('eye:blink', onHeroBlink)
      stopThemeObserver?.()
      loop?.dispose()
    }
  }, [staticMode])

  return <div ref={wrapRef} className="eye-backdrop" aria-hidden="true">
    <img className={`eye-backdrop-fallback ${ready ? 'is-hidden' : ''}`} src={AVATAR_URL} alt="" width="512" height="512" loading="eager" />
    {!staticMode && <canvas ref={canvasRef} className={`eye-backdrop-canvas ${ready ? 'is-ready' : ''}`} />}
  </div>
}
