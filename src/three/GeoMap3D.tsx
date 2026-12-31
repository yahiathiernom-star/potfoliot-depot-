import { useEffect, useMemo, useRef, useState } from 'react'
import * as THREE from 'three'
import {
  createScene,
  getQuality,
  getTheme,
  observeTheme,
  prefersReducedMotion,
  project,
  shapesFromGeoJSON,
  type Bounds,
  type GeoFeature,
} from './setup'

export type AtlasMode = 'pfas' | 'dpe'

type PfasPoint = {
  id: string; lat: string; lon: string; state: string; district: string; city: string
  matrix: string; mean: string; unit: string; title: string; date: string
}
type PfasData = { source: string; url: string; count: number; points: PfasPoint[] }
type GeoData = { type: string; features: GeoFeature[] }
type QuickItem = { key: string; index: number; label: string; detail: string; payload: Record<string, string>; rate?: number }

const easeOut = (t: number) => 1 - Math.pow(1 - t, 3)
const BOUNDS: Record<AtlasMode, Bounds> = {
  pfas: { minLon: 68, maxLon: 97.5, minLat: 6, maxLat: 36 },
  dpe: { minLon: 2.20, maxLon: 2.63, minLat: 48.86, maxLat: 49.04 },
}
const PLANE: Record<AtlasMode, [number, number]> = { pfas: [6.4, 5.4], dpe: [5.4, 4.8] }
const FALLBACK_IMAGE: Record<AtlasMode, string> = {
  pfas: '/images/projects/pfas-india/pfas-map.avif',
  dpe: '/images/projects/dpe-insight/dpe-overview.webp',
}
// Real DPE A–G inspired palette, applied to documented F/G share per commune.
const FG_STOPS = [
  { max: 6, color: '#2E8B57', label: '< 6%' },
  { max: 8, color: '#62A852', label: '6–8%' },
  { max: 10, color: '#F2B632', label: '8–10%' },
  { max: 12, color: '#F28C28', label: '10–12%' },
  { max: 14, color: '#E85A24', label: '12–14%' },
  { max: Infinity, color: '#C82328', label: '≥ 14%' },
]
const fgColor = (rate: number) => (FG_STOPS.find((s) => rate < s.max) ?? FG_STOPS[FG_STOPS.length - 1]).color

export default function GeoMap3D({ mode }: { mode: AtlasMode }) {
  const wrapRef = useRef<HTMLDivElement>(null)
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const highlightRef = useRef<((index: number) => void) | null>(null)
  const resetRef = useRef<(() => void) | null>(null)
  const [ready, setReady] = useState(false)
  const [staticMode, setStaticMode] = useState(() => getQuality() === 'low' || prefersReducedMotion())
  const [data, setData] = useState<{ geo: GeoData; pfas?: PfasData } | null>(null)
  const [selection, setSelection] = useState<Record<string, string> | null>(null)
  const [selectedIndex, setSelectedIndex] = useState<number | null>(null)

  useEffect(() => {
    let active = true
    setData(null)
    setSelection(null)
    setSelectedIndex(null)
    Promise.all([
      fetch(mode === 'pfas' ? '/data/india-states.geojson' : '/data/communes-93.geojson').then((r) => r.json()),
      mode === 'pfas' ? fetch('/data/pfas-india.json').then((r) => r.json()) : Promise.resolve(undefined),
    ]).then(([geo, pfas]) => { if (active) setData({ geo, pfas }) }).catch(() => { if (active) setStaticMode(true) })
    return () => { active = false }
  }, [mode])

  const quickList = useMemo<QuickItem[]>(() => {
    if (!data) return []
    if (mode === 'pfas' && data.pfas) {
      return data.pfas.points
        .map((point) => ({ point, numeric: Number(String(point.mean).replace(',', '.')) }))
        .filter((entry) => Number.isFinite(entry.numeric) && entry.numeric > 0)
        .sort((a, b) => b.numeric - a.numeric)
        .slice(0, 8)
        .map((entry) => ({
          key: entry.point.id,
          index: data.pfas!.points.indexOf(entry.point),
          label: [entry.point.city, entry.point.district, entry.point.state].filter(Boolean).join(' · ').slice(0, 62),
          detail: `${entry.point.mean} ${entry.point.unit} (${entry.point.matrix})`,
          payload: {
            'Sampling site': [entry.point.city, entry.point.district, entry.point.state].filter(Boolean).join(', '),
            'Matrix': entry.point.matrix,
            'Sum of PFAS mean': `${entry.point.mean} ${entry.point.unit}`,
            'Sampling date': entry.point.date,
            'Source': 'AFP · pfas.afp.com',
          },
        }))
    }
    // Alphabetical order for communes, with real documented F/G shares from the cleaned dataset.
    return data.geo.features
      .map((feature, index) => ({ feature, index }))
      .sort((a, b) => String(a.feature.properties.nom_officiel ?? '').localeCompare(String(b.feature.properties.nom_officiel ?? ''), 'fr'))
      .map(({ feature, index }) => ({
        key: String(feature.properties.code_insee ?? index),
        index,
        label: String(feature.properties.nom_officiel ?? ''),
        detail: `${feature.properties.fg_rate ?? '—'}% F/G · INSEE ${feature.properties.code_insee ?? ''}`,
        rate: Number(feature.properties.fg_rate ?? 0),
        payload: {
          'Commune': String(feature.properties.nom_officiel ?? ''),
          'INSEE code': String(feature.properties.code_insee ?? ''),
          'F/G records': String(feature.properties.fg_count ?? '—'),
          'Usable DPE records': String(feature.properties.dpe_total ?? '—'),
          'F/G share': `${feature.properties.fg_rate ?? '—'}%`,
          'Scope': 'Recorded diagnostics · houses & apartments',
        },
      }))
  }, [data, mode])

  useEffect(() => {
    if (staticMode || !data || !canvasRef.current || !wrapRef.current) return
    const canvas = canvasRef.current
    const wrap = wrapRef.current
    let loop: ReturnType<typeof createScene> | null = null
    let stopThemeObserver: (() => void) | null = null
    let meshes: THREE.Mesh[] = []
    let pointsGeometry: THREE.BufferGeometry | null = null
    let lineMaterial: THREE.LineBasicMaterial | null = null
    let fillMaterial: THREE.MeshBasicMaterial | null = null
    let outlineMeshes: THREE.LineLoop[] = []
    let introPoints: THREE.Points | null = null
    let introBase: Float32Array | null = null
    const introStart = performance.now()

    const quality = getQuality()
    const [w, h] = PLANE[mode]
    const bounds = BOUNDS[mode]
    const isDark = () => getTheme() === 'dark'

    fillMaterial = new THREE.MeshBasicMaterial({ color: isDark() ? 0x355775 : 0x9ec3e4, transparent: true, opacity: 0.9, side: THREE.DoubleSide })
    lineMaterial = new THREE.LineBasicMaterial({ color: isDark() ? 0x83b4e5 : 0x2e5e94, transparent: true, opacity: 0.85 })
    const mapGroup = new THREE.Group()
    const entries = shapesFromGeoJSON(data.geo.features, bounds, w, h)
    entries.forEach(({ shape, properties }, index) => {
      const geometry = new THREE.ShapeGeometry(shape)
      const rate = Number(properties.fg_rate ?? 0)
      const material = mode === 'dpe'
        ? new THREE.MeshBasicMaterial({ color: fgColor(rate), transparent: true, opacity: isDark() ? 0.92 : 0.85, side: THREE.DoubleSide })
        : fillMaterial!.clone()
      const mesh = new THREE.Mesh(geometry, material)
      mesh.userData = { properties, index, baseColor: material.color.clone(), points: shape.getPoints() }
      const outline = new THREE.LineLoop(new THREE.BufferGeometry().setFromPoints(shape.getPoints()), lineMaterial!)
      outline.position.z = 0.02
      outlineMeshes.push(outline)
      mapGroup.add(mesh, outline)
      meshes.push(mesh)
      if (mode === 'dpe') {
        const pts = shape.getPoints()
        const cx = pts.reduce((sum, p) => sum + p.x, 0) / Math.max(1, pts.length)
        const cy = pts.reduce((sum, p) => sum + p.y, 0) / Math.max(1, pts.length)
        const dot = new THREE.BufferGeometry()
        dot.setAttribute('position', new THREE.Float32BufferAttribute([cx, cy, 0.12], 3))
        const dotMat = new THREE.PointsMaterial({ color: isDark() ? 0xdceeff : 0x1e2a3a, size: 0.045, transparent: true, opacity: 0.85, sizeAttenuation: true, depthWrite: false })
        const centroid = new THREE.Points(dot, dotMat)
        centroid.userData = { communeIndex: index }
        mapGroup.add(centroid)
      }
    })

    if (mode === 'pfas' && data.pfas) {
      const count = data.pfas.points.length
      const positions = new Float32Array(count * 3)
      data.pfas.points.forEach((point, i) => {
        const [x, y] = project(Number(point.lon), Number(point.lat), bounds, w, h)
        positions[i * 3] = x
        positions[i * 3 + 1] = y
        positions[i * 3 + 2] = 0.1
      })
      pointsGeometry = new THREE.BufferGeometry()
      pointsGeometry.setAttribute('position', new THREE.BufferAttribute(positions, 3))
      const pointsMaterial = new THREE.PointsMaterial({
        color: isDark() ? 0xdceeff : 0x1e2a3a,
        size: quality === 'high' ? 0.055 : 0.07,
        sizeAttenuation: true,
        transparent: true,
        opacity: 0.95,
        depthWrite: false,
      })
      introPoints = new THREE.Points(pointsGeometry, pointsMaterial)
      introBase = positions.slice()
      mapGroup.add(introPoints)
    }

    const pointer = { x: 0, y: 0, tx: 0, ty: 0, down: false, dragX: 0 }
    const raycaster = new THREE.Raycaster()
    raycaster.params.Points.threshold = 0.12
    const ndc = new THREE.Vector2()
    let currentSelection: number | null = null

    const onPointerMove = (event: PointerEvent) => {
      const rect = wrap.getBoundingClientRect()
      pointer.tx = ((event.clientX - rect.left) / rect.width - 0.5) * 2
      pointer.ty = ((event.clientY - rect.top) / rect.height - 0.5) * 2
      if (pointer.down) pointer.dragX += (event.movementX || 0) * 0.003
    }
    const onPointerDown = () => { pointer.down = true }
    const onPointerUp = () => { pointer.down = false }

    loop = createScene(canvas, {
      quality,
      cameraZ: mode === 'dpe' ? 6.2 : 7.6,
      onFrame: (elapsed, delta) => {
        pointer.x += (pointer.tx - pointer.x) * Math.min(1, delta * 3)
        pointer.y += (pointer.ty - pointer.y) * Math.min(1, delta * 3)
        mapGroup.rotation.y = pointer.dragX + pointer.x * 0.12
        mapGroup.rotation.x = -pointer.y * 0.08
        mapGroup.position.y = Math.sin(elapsed * 0.45) * 0.02
        // 600 ms settle from a soft scatter into exact documented coordinates.
        const intro = Math.min(1, (performance.now() - introStart) / 600)
        const settle = 1 - easeOut(intro)
        if (introPoints && introBase) {
          const attr = introPoints.geometry.getAttribute('position') as THREE.BufferAttribute
          for (let i = 0; i < attr.count; i++) {
            const ix = i * 3
            const phase = i * 0.37
            attr.setXYZ(i,
              introBase[ix] + Math.cos(phase) * settle * 0.35,
              introBase[ix + 1] + Math.sin(phase) * settle * 0.35,
              introBase[ix + 2] + Math.sin(elapsed * 0.8 + phase) * 0.012)
          }
          attr.needsUpdate = true
        }
        mapGroup.children.forEach((child) => {
          if (child instanceof THREE.Points && child !== introPoints) {
            const attr = child.geometry.getAttribute('position') as THREE.BufferAttribute
            for (let i = 0; i < attr.count; i++) attr.setZ(i, 0.12 + Math.sin(elapsed * 0.8 + i * 0.4) * 0.012)
            attr.needsUpdate = true
          }
        })
      },
    })
    if (!loop) { setStaticMode(true); return }
    loop.scene.add(mapGroup)
    setReady(true)

    stopThemeObserver = observeTheme(() => {
      const dark = isDark()
      lineMaterial?.color.setHex(dark ? 0x83b4e5 : 0x2e5e94)
      meshes.forEach((m) => {
        if (mode !== 'dpe') (m.material as THREE.MeshBasicMaterial).color.setHex(dark ? 0x355775 : 0x9ec3e4)
        if (m.userData.index !== currentSelection) (m.material as THREE.MeshBasicMaterial).color.copy(m.userData.baseColor)
      })
    })

    const clearHighlight = () => {
      if (mode === 'pfas' && pointsGeometry) {
        const base = new THREE.Color(isDark() ? 0xdceeff : 0x1e2a3a)
        const colors = new Float32Array(pointsGeometry.getAttribute('position').count * 3)
        for (let i = 0; i < colors.length; i += 3) { colors[i] = base.r; colors[i + 1] = base.g; colors[i + 2] = base.b }
        pointsGeometry.setAttribute('color', new THREE.BufferAttribute(colors, 3))
        const pt = mapGroup.children.find((c) => c instanceof THREE.Points) as THREE.Points | undefined
        const mat = pt?.material as THREE.PointsMaterial | undefined
        if (mat) { mat.vertexColors = false; mat.needsUpdate = true }
      }
      meshes.forEach((m, meshIdx) => {
        const mat = m.material as THREE.MeshBasicMaterial
        mat.color.copy(m.userData.baseColor)
        mat.opacity = isDark() ? 0.92 : 0.85
        m.position.z = 0
        outlineMeshes[meshIdx]?.scale.set(1, 1, 1)
      })
    }

    const select = (index: number) => {
      currentSelection = index
      setSelectedIndex(index)
      clearHighlight()
      if (mode === 'pfas' && data.pfas) {
        const point = data.pfas.points[index]
        if (!point) return
        setSelection({
          'Sampling site': [point.city, point.district, point.state].filter(Boolean).join(', '),
          'Matrix': point.matrix,
          'Sum of PFAS mean': `${point.mean} ${point.unit}`,
          'Sampling date': point.date,
          'Source': 'AFP · pfas.afp.com',
        })
        if (pointsGeometry) {
          const pos = pointsGeometry.getAttribute('position') as THREE.BufferAttribute
          const colors = new Float32Array(pos.count * 3)
          const base = new THREE.Color(isDark() ? 0xdceeff : 0x1e2a3a)
          const active = new THREE.Color(0x83b4e5)
          for (let i = 0; i < pos.count; i++) {
            const c = i === index ? active : base
            colors[i * 3] = c.r; colors[i * 3 + 1] = c.g; colors[i * 3 + 2] = c.b
          }
          pointsGeometry.setAttribute('color', new THREE.BufferAttribute(colors, 3))
          const pt = mapGroup.children.find((c) => c instanceof THREE.Points) as THREE.Points | undefined
          const mat = pt?.material as THREE.PointsMaterial | undefined
          if (mat) { mat.vertexColors = true; mat.needsUpdate = true }
        }
      } else {
        const feature = data.geo.features[index]
        if (!feature) return
        setSelection({
          'Commune': String(feature.properties.nom_officiel ?? ''),
          'INSEE code': String(feature.properties.code_insee ?? ''),
          'F/G records': String(feature.properties.fg_count ?? '—'),
          'Usable DPE records': String(feature.properties.dpe_total ?? '—'),
          'F/G share': `${feature.properties.fg_rate ?? '—'}%`,
          'Scope': 'Recorded diagnostics · houses & apartments',
        })
        const mesh = meshes[index]
        if (mesh) {
          const mat = mesh.material as THREE.MeshBasicMaterial
          mat.color.setHex(0xffffff)
          mat.opacity = 1
          mesh.position.z = 0.08
          outlineMeshes[index]?.scale.set(1.03, 1.03, 1)
        }
      }
    }
    highlightRef.current = select
    resetRef.current = () => {
      pointer.dragX = 0
      pointer.x = 0
      pointer.y = 0
      pointer.tx = 0
      pointer.ty = 0
      currentSelection = null
      setSelectedIndex(null)
      setSelection(null)
      clearHighlight()
    }

    const onClick = (event: MouseEvent) => {
      const rect = canvas.getBoundingClientRect()
      ndc.set(((event.clientX - rect.left) / rect.width) * 2 - 1, -((event.clientY - rect.top) / rect.height) * 2 + 1)
      raycaster.setFromCamera(ndc, loop!.camera)
      if (mode === 'pfas' && pointsGeometry) {
        const pt = mapGroup.children.find((c) => c instanceof THREE.Points) as THREE.Points | undefined
        if (pt) {
          const hit = raycaster.intersectObject(pt)[0]
          if (hit && typeof hit.index === 'number') { select(hit.index); return }
        }
      }
      const hitMesh = raycaster.intersectObjects(meshes)[0]
      if (hitMesh) select(hitMesh.object.userData.index as number)
    }

    wrap.addEventListener('pointermove', onPointerMove, { passive: true })
    wrap.addEventListener('pointerdown', onPointerDown)
    window.addEventListener('pointerup', onPointerUp)
    canvas.addEventListener('click', onClick)
    return () => {
      highlightRef.current = null
      resetRef.current = null
      wrap.removeEventListener('pointermove', onPointerMove)
      wrap.removeEventListener('pointerdown', onPointerDown)
      window.removeEventListener('pointerup', onPointerUp)
      canvas.removeEventListener('click', onClick)
      stopThemeObserver?.()
      loop?.dispose()
      meshes = []
      outlineMeshes = []
      introPoints = null
      introBase = null
    }
  }, [data, mode, staticMode])

  return (
    <div ref={wrapRef} className={`geo-3d ${mode === 'pfas' ? 'geo-3d-pfas' : 'geo-3d-dpe'}`}>
      <div className="geo-3d-stage" aria-hidden={!staticMode}>
        <img className={`geo-3d-fallback ${ready && !staticMode ? 'is-hidden' : ''}`} src={FALLBACK_IMAGE[mode]} alt="" loading="lazy" />
        {!staticMode && <canvas ref={canvasRef} className={`geo-3d-canvas ${ready ? 'is-ready' : ''}`} aria-hidden="true" />}
      </div>
      <div className="geo-3d-panel">
        <span className="mono-label">{mode === 'pfas' ? 'AFP DATASET · 560 DOCUMENTED POINTS' : 'ADEME / IGN GEOJSON · 39 COMMUNES'}</span>
        <div className="geo-3d-readout" role="status" aria-live="polite">
          {selection ? Object.entries(selection).map(([k, v]) => <p key={k}><b>{k}</b> {v}</p>)
            : <p>{mode === 'pfas'
              ? 'Select a sampling point on the map or in the list to see its documented values.'
              : 'Select a commune on the map or in the list to see its recorded F/G share.'}</p>}
        </div>
        {mode === 'dpe' && <div className="geo-3d-legend" aria-label="F/G share colour scale">
          <span className="mono-label">F/G SHARE OF RECORDED DPEs</span>
          <div className="geo-3d-legend-bar">{FG_STOPS.map((s) => <i key={s.label} style={{ background: s.color }} title={s.label} />)}</div>
          <div className="geo-3d-legend-labels"><span>&lt; 6%</span><span>8–10%</span><span>≥ 14%</span></div>
        </div>}
        <div className="geo-3d-list-head">{mode === 'pfas' ? '8 highest documented concentrations' : '39 communes · A–Z'}</div>
        {quickList.length > 0 && <div className="geo-3d-list" aria-label="Explore documented locations with keyboard">
          {quickList.map((item) => <button key={item.key} type="button" aria-pressed={selectedIndex === item.index} className={selectedIndex === item.index ? 'is-selected' : ''} onClick={() => highlightRef.current?.(item.index)}>
            <span>{item.label}</span><small>{item.detail}</small>
          </button>)}
        </div>}
        <div className="case-links">
          <button className="button button-secondary" type="button" onClick={() => resetRef.current?.()}>Reset view</button>
          {mode === 'pfas'
            ? <a className="button" href="https://pfas.afp.com" target="_blank" rel="noreferrer">View the project <span aria-hidden="true">↗</span></a>
            : <a className="button" href="/projects/dpe-insight/">DPE-Insight case study <span aria-hidden="true">→</span></a>}
        </div>
        {mode === 'pfas' && <p className="muted-note">Source: Agence France-Presse, <a href="https://pfas.afp.com" target="_blank" rel="noreferrer">pfas.afp.com</a>. Coordinates and values reproduced from the published AFP dataset.</p>}
        {mode === 'dpe' && <p className="muted-note">F/G shares computed from the project's cleaned ADEME dataset: 408,923 usable records (houses &amp; apartments), 38,215 F/G (9.35%). Recorded diagnostics, not an exhaustive housing census.</p>}
      </div>
    </div>
  )
}
