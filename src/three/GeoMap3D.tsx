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

const BOUNDS: Record<AtlasMode, Bounds> = {
  pfas: { minLon: 68, maxLon: 97.5, minLat: 6, maxLat: 36 },
  dpe: { minLon: 2.20, maxLon: 2.63, minLat: 48.86, maxLat: 49.04 },
}
const PLANE: Record<AtlasMode, [number, number]> = { pfas: [6.4, 5.4], dpe: [5.4, 4.8] }
const FALLBACK_IMAGE: Record<AtlasMode, string> = {
  pfas: '/images/projects/pfas-india/pfas-map.avif',
  dpe: '/images/projects/dpe-insight/dpe-overview.webp',
}

export default function GeoMap3D({ mode }: { mode: AtlasMode }) {
  const wrapRef = useRef<HTMLDivElement>(null)
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const highlightRef = useRef<((index: number) => void) | null>(null)
  const [ready, setReady] = useState(false)
  const [staticMode, setStaticMode] = useState(() => getQuality() === 'low' || prefersReducedMotion())
  const [data, setData] = useState<{ geo: GeoData; pfas?: PfasData } | null>(null)
  const [selection, setSelection] = useState<Record<string, string> | null>(null)

  useEffect(() => {
    let active = true
    setData(null)
    setSelection(null)
    Promise.all([
      fetch(mode === 'pfas' ? '/data/india-states.geojson' : '/data/communes-93.geojson').then((r) => r.json()),
      mode === 'pfas' ? fetch('/data/pfas-india.json').then((r) => r.json()) : Promise.resolve(undefined),
    ]).then(([geo, pfas]) => { if (active) setData({ geo, pfas }) }).catch(() => { if (active) setStaticMode(true) })
    return () => { active = false }
  }, [mode])

  const quickList = useMemo(() => {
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
          } as Record<string, string>,
        }))
    }
    return data.geo.features.slice(0, 10).map((feature, index) => ({
      key: String(feature.properties.code_insee ?? index),
      index,
      label: String(feature.properties.nom_officiel ?? ''),
      detail: `Commune · INSEE ${feature.properties.code_insee ?? ''}`,
      payload: {
        'Commune': String(feature.properties.nom_officiel ?? ''),
        'INSEE code': String(feature.properties.code_insee ?? ''),
        'Dataset': 'DPE-Insight · 39 communes of Seine-Saint-Denis',
      } as Record<string, string>,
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

    const quality = getQuality()
    const [w, h] = PLANE[mode]
    const bounds = BOUNDS[mode]
    const dark = getTheme() === 'dark'

    fillMaterial = new THREE.MeshBasicMaterial({ color: dark ? 0x233b52 : 0x9ec3e4, transparent: true, opacity: dark ? 0.68 : 0.8, side: THREE.DoubleSide })
    lineMaterial = new THREE.LineBasicMaterial({ color: dark ? 0x83b4e5 : 0x2e5e94, transparent: true, opacity: 0.75 })
    const mapGroup = new THREE.Group()
    const entries = shapesFromGeoJSON(data.geo.features, bounds, w, h)
    entries.forEach(({ shape, properties }, index) => {
      const geometry = new THREE.ShapeGeometry(shape)
      const mesh = new THREE.Mesh(geometry, fillMaterial!)
      mesh.userData = { properties, index }
      const outline = new THREE.LineLoop(new THREE.BufferGeometry().setFromPoints(shape.getPoints()), lineMaterial!)
      outline.position.z = 0.01
      mapGroup.add(mesh, outline)
      meshes.push(mesh)
    })

    if (mode === 'pfas' && data.pfas) {
      const count = data.pfas.points.length
      const positions = new Float32Array(count * 3)
      data.pfas.points.forEach((point, i) => {
        const [x, y] = project(Number(point.lon), Number(point.lat), bounds, w, h)
        positions[i * 3] = x
        positions[i * 3 + 1] = y
        positions[i * 3 + 2] = 0.08
      })
      pointsGeometry = new THREE.BufferGeometry()
      pointsGeometry.setAttribute('position', new THREE.BufferAttribute(positions, 3))
      const pointsMaterial = new THREE.PointsMaterial({
        color: dark ? 0xe8a87c : 0xc82328,
        size: quality === 'high' ? 0.055 : 0.075,
        sizeAttenuation: true,
        transparent: true,
        opacity: 0.95,
        depthWrite: false,
      })
      mapGroup.add(new THREE.Points(pointsGeometry, pointsMaterial))
    }

    const pointer = { x: 0, y: 0, tx: 0, ty: 0, down: false, dragX: 0 }
    const raycaster = new THREE.Raycaster()
    raycaster.params.Points.threshold = 0.12
    const ndc = new THREE.Vector2()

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
      cameraZ: 8.6,
      onFrame: (elapsed, delta) => {
        pointer.x += (pointer.tx - pointer.x) * Math.min(1, delta * 3)
        pointer.y += (pointer.ty - pointer.y) * Math.min(1, delta * 3)
        mapGroup.rotation.y = pointer.dragX + pointer.x * 0.12
        mapGroup.rotation.x = -pointer.y * 0.08
        mapGroup.position.y = Math.sin(elapsed * 0.45) * 0.02
      },
    })
    if (!loop) { setStaticMode(true); return }
    loop.scene.add(mapGroup)
    setReady(true)

    stopThemeObserver = observeTheme((theme) => {
      const isDark = theme === 'dark'
      fillMaterial?.color.setHex(isDark ? 0x233b52 : 0x9ec3e4)
      lineMaterial?.color.setHex(isDark ? 0x83b4e5 : 0x2e5e94)
    })

    const select = (index: number) => {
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
          const color = new THREE.Color(0x80d9ce)
          const base = new THREE.Color(getTheme() === 'dark' ? 0xe8a87c : 0xc82328)
          const colors = new Float32Array(pos.count * 3)
          for (let i = 0; i < pos.count; i++) {
            const c = i === index ? color : base
            colors[i * 3] = c.r; colors[i * 3 + 1] = c.g; colors[i * 3 + 2] = c.b
          }
          pointsGeometry.setAttribute('color', new THREE.BufferAttribute(colors, 3))
          const mat = (mapGroup.children.find((c) => c instanceof THREE.Points) as THREE.Points | undefined)?.material as THREE.PointsMaterial | undefined
          if (mat) { mat.vertexColors = true; mat.needsUpdate = true }
        }
      } else {
        const feature = data.geo.features[index]
        if (!feature) return
        setSelection({
          'Commune': String(feature.properties.nom_officiel ?? ''),
          'INSEE code': String(feature.properties.code_insee ?? ''),
          'Dataset': 'DPE-Insight · 39 communes of Seine-Saint-Denis',
        })
        meshes.forEach((m) => {
          const mat = m.material as THREE.MeshBasicMaterial
          mat.color.setHex(m.userData.index === index ? 0x83b4e5 : (getTheme() === 'dark' ? 0x233b52 : 0x9ec3e4))
        })
      }
    }
    highlightRef.current = select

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
      wrap.removeEventListener('pointermove', onPointerMove)
      wrap.removeEventListener('pointerdown', onPointerDown)
      window.removeEventListener('pointerup', onPointerUp)
      canvas.removeEventListener('click', onClick)
      stopThemeObserver?.()
      loop?.dispose()
      meshes = []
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
              : 'Select a commune on the map or in the list to see its INSEE code.'}</p>}
        </div>
        {quickList.length > 0 && <div className="geo-3d-list" aria-label="Explore documented locations with keyboard">
          {quickList.map((item) => <button key={item.key} type="button" onClick={() => highlightRef.current?.(item.index)}>
            <span>{item.label}</span><small>{item.detail}</small>
          </button>)}
        </div>}
        <div className="case-links">
          {mode === 'pfas'
            ? <a className="button" href="https://pfas.afp.com" target="_blank" rel="noreferrer">View the project <span aria-hidden="true">↗</span></a>
            : <a className="button" href="/projects/dpe-insight/">DPE-Insight case study <span aria-hidden="true">→</span></a>}
        </div>
        {mode === 'pfas' && <p className="muted-note">Source: Agence France-Presse, <a href="https://pfas.afp.com" target="_blank" rel="noreferrer">pfas.afp.com</a>. Coordinates and values reproduced from the published AFP dataset.</p>}
      </div>
    </div>
  )
}
