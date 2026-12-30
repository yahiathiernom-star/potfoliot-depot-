import { useEffect, useRef, useState } from 'react'
import * as THREE from 'three'
import { createScene, getQuality, getTheme, observeTheme, prefersReducedMotion } from './setup'

/** Discreet particle grid + wireframe data wave, scroll-reactive, low GPU cost. */
export default function AmbientField({ className = '' }: { className?: string }) {
  const wrapRef = useRef<HTMLDivElement>(null)
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const [ready, setReady] = useState(false)
  const [staticMode, setStaticMode] = useState(() => getQuality() === 'low' || prefersReducedMotion())

  useEffect(() => {
    if (staticMode || !canvasRef.current || !wrapRef.current) return
    const canvas = canvasRef.current
    const wrap = wrapRef.current
    let loop: ReturnType<typeof createScene> | null = null
    let stopThemeObserver: (() => void) | null = null
    let visible = false

    const quality = getQuality()
    const cols = quality === 'high' ? 48 : 28
    const rows = quality === 'high' ? 14 : 9
    const count = cols * rows
    const positions = new Float32Array(count * 3)
    const base = new Float32Array(count * 2)
    let idx = 0
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        const x = (c / (cols - 1) - 0.5) * 11
        const y = (r / (rows - 1) - 0.5) * 4
        base[idx * 2] = x
        base[idx * 2 + 1] = y
        positions[idx * 3] = x
        positions[idx * 3 + 1] = y
        positions[idx * 3 + 2] = 0
        idx++
      }
    }
    const geometry = new THREE.BufferGeometry()
    geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3))
    const material = new THREE.PointsMaterial({
      color: getTheme() === 'dark' ? 0x83b4e5 : 0x2e5e94,
      size: 0.035,
      transparent: true,
      opacity: getTheme() === 'dark' ? 0.55 : 0.32,
      sizeAttenuation: true,
      depthWrite: false,
    })
    const points = new THREE.Points(geometry, material)
    const group = new THREE.Group()
    group.add(points)

    const linePositions: number[] = []
    for (let r = 0; r < rows; r += 3) {
      for (let c = 0; c < cols - 1; c++) {
        const a = r * cols + c
        linePositions.push(base[a * 2], base[a * 2 + 1], 0, base[(a + 1) * 2], base[(a + 1) * 2 + 1], 0)
      }
    }
    const lineGeometry = new THREE.BufferGeometry()
    lineGeometry.setAttribute('position', new THREE.Float32BufferAttribute(linePositions, 3))
    const lineMaterial = new THREE.LineBasicMaterial({ color: material.color, transparent: true, opacity: 0.22 })
    group.add(new THREE.LineSegments(lineGeometry, lineMaterial))

    let scroll = 0
    const onScroll = () => {
      const max = Math.max(1, document.documentElement.scrollHeight - window.innerHeight)
      scroll = window.scrollY / max
    }
    onScroll()
    window.addEventListener('scroll', onScroll, { passive: true })

    loop = createScene(canvas, {
      quality,
      cameraZ: 8,
      onFrame: (elapsed) => {
        if (!visible) return
        const attr = geometry.getAttribute('position') as THREE.BufferAttribute
        for (let i = 0; i < count; i++) {
          const x = base[i * 2]
          const y = base[i * 2 + 1]
          const z = Math.sin(x * 0.8 + elapsed * 0.55 + scroll * 5) * Math.cos(y * 0.9 - elapsed * 0.3) * 0.45
          attr.setZ(i, z)
        }
        attr.needsUpdate = true
        group.rotation.x = -0.12 + scroll * 0.08
      },
    })
    if (!loop) { setStaticMode(true); window.removeEventListener('scroll', onScroll); return }
    loop.scene.add(group)
    setReady(true)

    const io = new IntersectionObserver(([entry]) => { visible = entry.isIntersecting }, { rootMargin: '120px' })
    io.observe(wrap)
    stopThemeObserver = observeTheme((theme) => {
      const isDark = theme === 'dark'
      material.color.setHex(isDark ? 0x83b4e5 : 0x2e5e94)
      lineMaterial.color.setHex(isDark ? 0x83b4e5 : 0x2e5e94)
      material.opacity = isDark ? 0.55 : 0.32
    })

    return () => {
      io.disconnect()
      window.removeEventListener('scroll', onScroll)
      stopThemeObserver?.()
      loop?.dispose()
    }
  }, [staticMode])

  return <div ref={wrapRef} className={`ambient-3d ${className}`} aria-hidden="true">
    {!staticMode && <canvas ref={canvasRef} className={`ambient-3d-canvas ${ready ? 'is-ready' : ''}`} />}
  </div>
}
