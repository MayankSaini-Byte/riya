import { useEffect, useRef } from 'react'
import gsap, { SplitText, useGSAP } from '../lib/gsap'
import { useDomReady } from './DomReady'
import { env } from './env'

/**
 * Reference P1, the "condense" reveal: characters fade in in random order
 * while the title's letter-spacing collapses to 0 (and optionally the line
 * slides in by `translate` %).
 *
 * trigger: 'inview' (default, ScrollTrigger start) | 'mount' (after DomReady + delay)
 * active:  controlled mode; true plays the entrance, false plays the hide
 *          (letters fade and drift up -150%).
 * scrub:   { trigger, start, end } scroll-tied hide after the entrance (hero).
 */
export default function SplitTitle({
  as: Tag = 'h2',
  children,
  className = '',
  delay = 0,
  duration = 1.5,
  spacing = '0.1em',
  translate = 0,
  trigger = 'inview',
  start = 'top 88%',
  active,
  scrub,
  ...rest
}) {
  const ref = useRef(null)
  const api = useRef({ tl: null, chars: null })
  const { ready } = useDomReady()
  const controlled = active !== undefined
  const activeRef = useRef(active)
  activeRef.current = active

  useGSAP(() => {
    const el = ref.current
    if (!el) return
    if (env.reduced) {
      gsap.set(el, { autoAlpha: 1 })
      return
    }
    if (!ready) return

    if (env.touch) {
      const tl = gsap.timeline({ paused: true })
      tl.fromTo(el, { autoAlpha: 0 }, { autoAlpha: 1, duration: 0.6, ease: 'power2.out' })
      api.current = { tl, chars: null, el }
      if (controlled) { if (activeRef.current) tl.play() }
      else if (trigger === 'mount') tl.delay(delay).play()
      else gsap.timeline({ scrollTrigger: { trigger: el, start, once: true, onEnter: () => tl.play() } })
      return
    }

    const split = SplitText.create(el, { type: 'words,chars', wordsClass: 'st-word', charsClass: 'st-char' })
    gsap.set(el, { autoAlpha: 1 })
    gsap.set(split.chars, { opacity: 0 })
    const tl = gsap.timeline({ paused: true })
    tl.fromTo(split.chars, { opacity: 0, yPercent: 0 }, {
      opacity: 1,
      duration,
      ease: 'power2.out',
      stagger: { each: 0.075, from: 'random' },
    }, 0)
    tl.fromTo(el, { letterSpacing: spacing, xPercent: translate }, {
      letterSpacing: '0em',
      xPercent: 0,
      duration,
      ease: 'power2.out',
      clearProps: 'letterSpacing',
    }, 0)
    api.current = { tl, chars: split.chars, el }

    if (scrub) {
      tl.eventCallback('onComplete', () => {
        gsap.timeline({
          scrollTrigger: {
            trigger: scrub.trigger?.current || scrub.trigger || el,
            start: scrub.start || 'top top',
            end: scrub.end || 'bottom center',
            scrub: true,
          },
        }).to(split.chars, { opacity: 0, yPercent: -150, ease: 'none', stagger: { each: 0.02, from: 'random' } })
      })
    }

    if (controlled) {
      if (activeRef.current) tl.play()
    } else if (trigger === 'mount') {
      tl.delay(delay).play()
    } else {
      gsap.timeline({
        scrollTrigger: {
          trigger: el,
          start,
          once: true,
          onEnter: () => gsap.delayedCall(delay, () => tl.play()),
        },
      })
    }

    return () => split.revert()
  }, { dependencies: [ready], scope: ref, revertOnUpdate: true })

  // Controlled play / hide
  useEffect(() => {
    if (!controlled || env.reduced) return
    const { tl, chars, el } = api.current
    if (!tl) return
    if (active) {
      gsap.killTweensOf(chars || el)
      if (chars) gsap.set(chars, { yPercent: 0 })
      tl.restart(true)
    } else if (tl.progress() > 0) {
      tl.pause()
      if (chars) {
        gsap.to(chars, { opacity: 0, duration: 0.8, ease: 'power2.in', stagger: { each: 0.01, from: 'random' } })
        gsap.to(chars, { yPercent: -150, duration: 1.2, ease: 'power2.in' })
      } else {
        gsap.to(el, { autoAlpha: 0, duration: 0.6, ease: 'power2.in' })
      }
    }
  }, [active, controlled])

  return (
    <Tag ref={ref} className={`split-title ${className}`} {...rest}>
      {children}
    </Tag>
  )
}
