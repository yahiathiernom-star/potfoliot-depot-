import { useEffect, useRef, useState, type ReactNode } from 'react'

/** Mounts GPU-heavy children only when their container approaches the viewport. */
export default function Deferred3D({ children, rootMargin = '240px', className = '' }: {
  children: ReactNode
  rootMargin?: string
  className?: string
}) {
  const ref = useRef<HTMLDivElement>(null)
  const [visible, setVisible] = useState(false)

  useEffect(() => {
    const node = ref.current
    if (!node || visible) return
    const io = new IntersectionObserver(([entry]) => {
      if (entry.isIntersecting) { setVisible(true); io.disconnect() }
    }, { rootMargin })
    io.observe(node)
    return () => io.disconnect()
  }, [rootMargin, visible])

  return <div ref={ref} className={className}>{visible ? children : null}</div>
}
