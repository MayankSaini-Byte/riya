import { useEffect, useRef, useState } from 'react'
import gsap, { ScrollTrigger } from '../lib/gsap'
import { createSmoke, hexToRgb } from './smokeGL'
import { env } from './env'

/**
 * Reference P7: a sticky 100vh stage inside a tall scroll track, where an
 * organic ink/smoke front rolls top -> bottom repainting `from` into `to`.
 * Children render above the canvas (they receive the current colour theme
 * via data-theme once the wipe passes half way).
 *
 * from/to: hex colours (use palette values); track: scroll length in vh.
 */
export default function ShaderWipe({
  from = '#e0e1dd',
  to = '#0d1b2a',
  fromTheme = 'light',
  toTheme = 'dark',
  track = 250,
  steps = 0,
  className = '',
  children,
}) {
  const wrapRef = useRef(null)
  const canvasRef = useRef(null)
  const [theme, setTheme] = useState(fromTheme)
  const [fallback, setFallback] = useState(false)

  useEffect(() => {
    const wrap = wrapRef.current
    const canvas = canvasRef.current
    if (!wrap || !canvas) return undefined

    const smoke = env.reduced ? null : createSmoke(canvas)
    if (!smoke) setFallback(true)

    let progress = 0
    let visible = false
    const mouse = { x: 0, y: 0, tx: 0, ty: 0 }
    if (smoke) {
      smoke.state.from = hexToRgb(from)
      smoke.state.to = hexToRgb(to)
      smoke.state.steps = steps
    }

    const st = ScrollTrigger.create({
      trigger: wrap,
      start: 'top top',
      end: 'bottom bottom',
      onUpdate: (self) => {
        progress = self.progress
        setTheme(progress > 0.5 ? toTheme : fromTheme)
        wrap.style.setProperty('--wipe', progress.toFixed(3))
      },
      onRefresh: (self) => {
        progress = self.progress
        setTheme(progress > 0.5 ? toTheme : fromTheme)
      },
    })
    const vis = ScrollTrigger.create({
      trigger: wrap,
      start: 'top bottom',
      end: 'bottom top',
      onToggle: (self) => { visible = self.isActive },
    })
    visible = vis.isActive

    const onMove = (e) => {
      mouse.tx = (e.clientX / window.innerWidth) * 2 - 1
      mouse.ty = (e.clientY / window.innerHeight) * 2 - 1
    }
    if (!env.touch) window.addEventListener('pointermove', onMove, { passive: true })

    const tick = (time) => {
      if (!smoke || !visible) return
      mouse.x += (mouse.tx - mouse.x) * 0.05
      mouse.y += (mouse.ty - mouse.y) * 0.05
      smoke.state.progress = progress
      smoke.state.mouse = [mouse.x, mouse.y]
      smoke.render(time)
    }
    gsap.ticker.add(tick)

    const ro = new ResizeObserver(() => smoke?.resize())
    ro.observe(canvas)

    return () => {
      gsap.ticker.remove(tick)
      window.removeEventListener('pointermove', onMove)
      ro.disconnect()
      st.kill()
      vis.kill()
      smoke?.destroy()
    }
  }, [from, to, steps, track, fromTheme, toTheme])

  return (
    <section
      ref={wrapRef}
      className={`shader-wipe ${className}`}
      style={{ height: `${track}vh`, '--wipe-from': from, '--wipe-to': to }}
      data-theme={theme}
    >
      <div className="shader-wipe__stage">
        <canvas ref={canvasRef} className={`shader-wipe__canvas${fallback ? ' is-hidden' : ''}`} aria-hidden="true" />
        {fallback && <div className="shader-wipe__fallback" aria-hidden="true" />}
        {children && <div className="shader-wipe__content">{children}</div>}
      </div>
    </section>
  )
}
