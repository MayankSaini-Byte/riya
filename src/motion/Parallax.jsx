import { useRef } from 'react'
import gsap, { useGSAP } from '../lib/gsap'
import { env } from './env'

/**
 * Reference P12: scroll-scrubbed y travel, desktop pointer only.
 * from/to accept numbers (px) or strings ('100%').
 */
export default function Parallax({
  as: Tag = 'div',
  children,
  className = '',
  from = 0,
  to = 0,
  start = 'top bottom',
  end = 'bottom top',
  trigger,
  ...rest
}) {
  const ref = useRef(null)

  useGSAP(() => {
    const el = ref.current
    if (!el || env.touch || env.reduced) return
    const mm = gsap.matchMedia()
    mm.add('(min-width: 1024px)', () => {
      gsap.fromTo(el, { y: from }, {
        y: to,
        ease: 'none',
        scrollTrigger: { trigger: trigger?.current || el.parentElement || el, start, end, scrub: true },
      })
    })
    return () => mm.revert()
  }, { scope: ref })

  return (
    <Tag ref={ref} className={`parallax ${className}`} {...rest}>
      {children}
    </Tag>
  )
}
