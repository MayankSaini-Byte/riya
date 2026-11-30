import { useRef } from 'react'
import { ScrollTrigger, useGSAP } from '../lib/gsap'
import { useDomReady } from './DomReady'
import { env } from './env'

/**
 * Reference P5: a triggered (not scrubbed) clip reveal. The media starts
 * transparent, over-contrasted and inset-clipped (or a 30% circle) and
 * resolves over 0.6s power2.inOut once in view. CSS does the motion.
 */
export default function ClipReveal({
  src,
  alt = '',
  children,
  className = '',
  shape = 'inset',
  ratio,
  start = 'top 90%',
  delay = 0,
  style,
  ...rest
}) {
  const ref = useRef(null)
  const { ready } = useDomReady()

  useGSAP(() => {
    const el = ref.current
    if (!el) return
    if (env.reduced) { el.classList.add('is-inview'); return }
    if (!ready) return
    ScrollTrigger.create({
      trigger: el,
      start,
      once: true,
      onEnter: () => setTimeout(() => el.classList.add('is-inview'), delay * 1000),
    })
  }, { dependencies: [ready], scope: ref })

  return (
    <div
      ref={ref}
      className={`clip-reveal clip-reveal--${shape} ${className}`}
      style={{ aspectRatio: ratio, ...style }}
      {...rest}
    >
      {children || (src ? <img src={src} alt={alt} loading="lazy" decoding="async" /> : null)}
    </div>
  )
}
