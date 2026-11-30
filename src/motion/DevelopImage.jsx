import { useRef } from 'react'
import { ScrollTrigger, useGSAP } from '../lib/gsap'
import { env } from './env'

/**
 * Reference P4, the signature "develop": as the image scrolls in, its inset
 * clip opens 20% -> 0, contrast falls from `contrast` -> 1 and a veil fades.
 * Everything is CSS driven by --p (0..1) which this component scrubs.
 *
 * Pass `src`/`alt` for a plain image, or children (any media) instead.
 * veil: 'dark' | 'light' | 'none'; ratio: CSS aspect-ratio (e.g. '4 / 5').
 */
export default function DevelopImage({
  src,
  alt = '',
  children,
  className = '',
  ratio,
  veil = 'dark',
  contrast = 4,
  start = 'top bottom',
  end = 'top 25%',
  loading = 'lazy',
  imgProps,
  style,
  ...rest
}) {
  const ref = useRef(null)

  useGSAP(() => {
    const el = ref.current
    if (!el) return
    if (env.reduced) { el.style.setProperty('--p', '1'); return }
    el.style.setProperty('--p', '0')
    ScrollTrigger.create({
      trigger: el,
      start,
      end,
      onUpdate: (self) => el.style.setProperty('--p', self.progress.toFixed(3)),
      onRefresh: (self) => el.style.setProperty('--p', self.progress.toFixed(3)),
    })
  }, { scope: ref })

  return (
    <div
      ref={ref}
      className={`develop develop--veil-${veil} ${className}`}
      style={{ '--develop-contrast': contrast, aspectRatio: ratio, ...style }}
      {...rest}
    >
      <div className="develop__media">
        {children || (src ? <img src={src} alt={alt} loading={loading} decoding="async" {...imgProps} /> : null)}
      </div>
      <span className="develop__veil" aria-hidden="true" />
    </div>
  )
}
