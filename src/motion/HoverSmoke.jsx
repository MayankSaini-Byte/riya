import { useEffect, useRef } from 'react'
import gsap from '../lib/gsap'
import { createSmoke, hexToRgb } from './smokeGL'
import { env } from './env'

/**
 * Reference P10: ink smoke that blooms inside a card on hover
 * (progress -> .9 in 1.6s power2.out; back to 0 in 1.6s power1.out).
 * Place inside a positioned parent; it listens to that parent's pointer
 * events. The WebGL context is created lazily on first hover.
 */
export default function HoverSmoke({ color = '#0d1b2a', opacity = 0.92, className = '' }) {
  const canvasRef = useRef(null)

  useEffect(() => {
    const canvas = canvasRef.current
    const host = canvas?.parentElement
    if (!canvas || !host || env.touch || env.reduced) return undefined

    let smoke = null
    let failed = false
    const st = { p: 0 }
    let tween = null
    let running = false

    const tick = (time) => {
      if (!smoke) return
      smoke.state.progress = st.p * 0.62
      smoke.render(time)
    }
    const startLoop = () => { if (!running) { running = true; gsap.ticker.add(tick) } }
    const stopLoop = () => { running = false; gsap.ticker.remove(tick) }

    const ensure = () => {
      if (smoke || failed) return smoke
      smoke = createSmoke(canvas, { transparent: true, maxSize: 900 })
      if (!smoke) { failed = true; return null }
      smoke.state.mode = 1
      smoke.state.to = hexToRgb(color)
      smoke.state.alpha = opacity
      return smoke
    }

    const origin = (e) => {
      const r = host.getBoundingClientRect()
      return [(e.clientX - r.left) / r.width, 1 - (e.clientY - r.top) / r.height]
    }

    const enter = (e) => {
      if (!ensure()) return
      smoke.resize()
      smoke.state.origin = origin(e)
      startLoop()
      tween?.kill()
      tween = gsap.to(st, { p: 0.9, duration: 1.6, ease: 'power2.out' })
    }
    const move = (e) => {
      if (!smoke || st.p > 0.25) return
      smoke.state.origin = origin(e)
    }
    const leave = () => {
      if (!smoke) return
      tween?.kill()
      tween = gsap.to(st, { p: 0, duration: 1.6, ease: 'power1.out', onComplete: stopLoop })
    }

    host.addEventListener('pointerenter', enter)
    host.addEventListener('pointermove', move)
    host.addEventListener('pointerleave', leave)
    return () => {
      host.removeEventListener('pointerenter', enter)
      host.removeEventListener('pointermove', move)
      host.removeEventListener('pointerleave', leave)
      tween?.kill()
      stopLoop()
      smoke?.destroy()
    }
  }, [color, opacity])

  return <canvas ref={canvasRef} className={`hover-smoke ${className}`} aria-hidden="true" />
}
