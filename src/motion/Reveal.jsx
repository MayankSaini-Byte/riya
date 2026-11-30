import { useRef } from 'react'
import gsap, { useGSAP } from '../lib/gsap'
import { useDomReady } from './DomReady'
import { env } from './env'

/**
 * Reference P11 (.u-anim): opacity 0 + 32px rise -> rest, 1s power2.out.
 * `index` adds 0.1s steps; `simple` fades opacity only.
 */
export default function Reveal({
  as: Tag = 'div',
  children,
  className = '',
  index = 0,
  delay = 0,
  simple = false,
  start = 'top 92%',
  trigger = 'inview',
  ...rest
}) {
  const ref = useRef(null)
  const { ready } = useDomReady()

  useGSAP(() => {
    const el = ref.current
    if (!el) return
    if (env.reduced) { gsap.set(el, { autoAlpha: 1 }); return }
    if (!ready) return
    const from = simple ? { autoAlpha: 0 } : { autoAlpha: 0, y: 32 }
    const to = {
      autoAlpha: 1,
      y: 0,
      duration: 1,
      ease: 'power2.out',
      delay: delay + index * 0.1,
      clearProps: 'transform',
    }
    if (trigger === 'inview') to.scrollTrigger = { trigger: el, start, once: true }
    gsap.fromTo(el, from, to)
  }, { dependencies: [ready], scope: ref })

  return (
    <Tag ref={ref} className={`reveal ${className}`} {...rest}>
      {children}
    </Tag>
  )
}
