import { useEffect } from 'react'
import Lenis from 'lenis'
import gsap, { ScrollTrigger } from '../lib/gsap'
import { env } from '../motion/env'
import { setLenis } from '../motion/lenis'

// Lenis settings measured on the reference: a fairly tight follow (lerp .3)
// with the wheel distance halved, so scrolling reads long and deliberate.
// `disabled` keeps native scrolling in the admin portal.
export default function SmoothScroll({ children, disabled = false }) {
  useEffect(() => {
    if (disabled || env.reduced) return undefined

    const lenis = new Lenis({
      lerp: env.touch ? 0.6 : 0.3,
      wheelMultiplier: 0.5,
      touchMultiplier: 1.4,
      smoothWheel: true,
      syncTouch: false,
    })
    setLenis(lenis)

    lenis.on('scroll', ScrollTrigger.update)
    const tick = (time) => lenis.raf(time * 1000)
    gsap.ticker.add(tick)
    gsap.ticker.lagSmoothing(0)

    return () => {
      gsap.ticker.remove(tick)
      lenis.destroy()
      setLenis(null)
    }
  }, [disabled])

  return children
}
