import { useEffect, useRef } from 'react'
import gsap, { SplitText, useGSAP } from '../lib/gsap'
import { useDomReady } from './DomReady'
import { env } from './env'

const rand = (min, max) => min + Math.random() * (max - min)

/**
 * Reference P2, caption reveals.
 * mode 'words'  : words fade in over 2s, random order, stagger .1 (default)
 * mode 'lines'  : each line fades with a random duration (0.8–3.6s), so a
 *                 sentence "materialises" unevenly (tri-text)
 * mode 'rise'   : classic masked line rise, y 110% -> 0, 1s, stagger .08
 * active        : controlled mode like SplitTitle
 */
export default function SplitLines({
  as: Tag = 'p',
  children,
  className = '',
  mode = 'words',
  delay = 0,
  start = 'top 90%',
  trigger = 'inview',
  active,
  ...rest
}) {
  const ref = useRef(null)
  const api = useRef({ tl: null })
  const { ready } = useDomReady()
  const controlled = active !== undefined
  const activeRef = useRef(active)
  activeRef.current = active

  useGSAP(() => {
    const el = ref.current
    if (!el) return
    if (env.reduced) { gsap.set(el, { autoAlpha: 1 }); return }
    if (!ready) return

    const type = mode === 'words' ? 'words' : 'lines'
    const split = SplitText.create(el, {
      type,
      linesClass: 'sl-line',
      wordsClass: 'sl-word',
      mask: mode === 'rise' ? 'lines' : undefined,
      autoSplit: type === 'lines',
      onSplit(self) {
        gsap.set(el, { autoAlpha: 1 })
        const tl = gsap.timeline({ paused: true })
        if (mode === 'words') {
          tl.fromTo(self.words, { opacity: 0 }, { opacity: 1, duration: 2, ease: 'power2.out', stagger: { each: 0.1, from: 'random' } })
        } else if (mode === 'lines') {
          self.lines.forEach(line => {
            tl.fromTo(line, { opacity: 0 }, { opacity: 1, duration: rand(0.8, 3.6), ease: 'power2.out' }, rand(0, 0.3))
          })
        } else {
          tl.fromTo(self.lines, { yPercent: 110 }, { yPercent: 0, duration: 1, ease: 'power2.out', stagger: 0.08 })
        }
        api.current = { tl, targets: mode === 'words' ? self.words : self.lines }
        if (controlled) {
          if (activeRef.current) tl.play()
        } else if (trigger === 'mount') {
          tl.delay(delay).play()
        } else {
          gsap.timeline({ scrollTrigger: { trigger: el, start, once: true, onEnter: () => gsap.delayedCall(delay, () => tl.play()) } })
        }
        return tl
      },
    })
    return () => split.revert()
  }, { dependencies: [ready], scope: ref, revertOnUpdate: true })

  useEffect(() => {
    if (!controlled || env.reduced) return
    const { tl, targets } = api.current
    if (!tl) return
    if (active) {
      gsap.killTweensOf(targets)
      gsap.set(targets, { y: 0 })
      tl.restart(true)
    } else if (tl.progress() > 0) {
      tl.pause()
      gsap.to(targets, { opacity: 0, duration: 0.8, ease: 'power2.in' })
      gsap.to(targets, { y: '-60%', duration: 1.2, ease: 'power2.in' })
    }
  }, [active, controlled])

  return (
    <Tag ref={ref} className={`split-lines ${className}`} {...rest}>
      {children}
    </Tag>
  )
}
