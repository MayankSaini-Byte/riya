import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { useLocation } from 'react-router-dom'
import gsap, { ScrollTrigger } from '../lib/gsap'
import { useDomReady } from './DomReady'
import { env } from './env'
import { scrollToTarget } from './lenis'

// Reference §7: a plain 300 ms fade to the deep ink ground, swap, fade back in;
// the drama comes from the new page replaying its staged entrance.
// Search/hash-only changes (e.g. ?join=1) swap in place without a transition.
// `outside(displayed)` renders persistent UI (nav) that must not fade.
export default function RouteTransition({ children, outside }) {
  const location = useLocation()
  const [displayed, setDisplayed] = useState(location)
  const viewRef = useRef(null)
  const tweenRef = useRef(null)
  const { startCycle } = useDomReady()

  useEffect(() => {
    if (location.pathname === displayed.pathname) {
      if (location.key !== displayed.key) setDisplayed(location)
      return
    }
    const root = document.documentElement
    root.classList.add('is-changing')
    tweenRef.current?.kill()
    if (env.reduced || !viewRef.current) {
      setDisplayed(location)
      return
    }
    tweenRef.current = gsap.to(viewRef.current, {
      opacity: 0,
      duration: 0.3,
      ease: 'power1.inOut',
      onComplete: () => setDisplayed(location),
    })
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [location])

  // After the new page is in the DOM: jump to top, replay readiness, fade in.
  const lastPath = useRef(displayed.pathname)
  useLayoutEffect(() => {
    if (lastPath.current === displayed.pathname) return
    lastPath.current = displayed.pathname
    scrollToTarget(0, { immediate: true })
    window.scrollTo(0, 0)
    startCycle(false)
    const root = document.documentElement
    tweenRef.current?.kill()
    if (viewRef.current) {
      tweenRef.current = gsap.to(viewRef.current, {
        opacity: 1,
        duration: env.reduced ? 0 : 0.3,
        ease: 'power1.inOut',
        onComplete: () => root.classList.remove('is-changing'),
      })
    } else {
      root.classList.remove('is-changing')
    }
    requestAnimationFrame(() => ScrollTrigger.refresh())
  }, [displayed, startCycle])

  // Async content changes page height: keep ScrollTrigger positions honest.
  useEffect(() => {
    const el = viewRef.current
    if (!el || typeof ResizeObserver === 'undefined') return undefined
    let timer
    let lastH = el.offsetHeight
    const ro = new ResizeObserver(() => {
      const h = el.offsetHeight
      if (Math.abs(h - lastH) < 2) return
      lastH = h
      clearTimeout(timer)
      timer = setTimeout(() => ScrollTrigger.refresh(), 160)
    })
    ro.observe(el)
    document.fonts?.ready?.then(() => ScrollTrigger.refresh())
    return () => { ro.disconnect(); clearTimeout(timer) }
  }, [])

  return (
    <>
      {outside?.(displayed)}
      <div ref={viewRef} className="route-view">
        {children(displayed)}
      </div>
    </>
  )
}
