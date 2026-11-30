import { Link, useLocation } from 'react-router-dom'
import { useEffect, useRef, useState } from 'react'
import gsap from '../lib/gsap'
import { SITE } from '../lib/site'
import { env, useDomReady } from '../motion'
import Menu from './Menu'

// Desktop: the reference's fixed 80px glass rail (logo / rotated MENU / burger).
// Below 1024px: a top bar. Both open the full-screen <Menu>.
export default function Navbar() {
  const location = useLocation()
  const [open, setOpen] = useState(false)
  const [logoOk, setLogoOk] = useState(true)
  const navRef = useRef(null)
  const buttonRef = useRef(null)
  const { ready, firstLoad } = useDomReady()
  const introDone = useRef(false)

  // Intro: last thing to arrive. On the home page's first load it waits for
  // the hero title (3.4s), elsewhere it slides in right after DomReady.
  useEffect(() => {
    const el = navRef.current
    if (!el || introDone.current || !ready) return
    introDone.current = true
    if (env.reduced) { gsap.set(el, { autoAlpha: 1 }); return }
    const desktop = window.innerWidth >= 1024
    const cinematic = firstLoad && location.pathname === '/'
    gsap.fromTo(el,
      desktop ? { x: -104, autoAlpha: 1 } : { y: -80, autoAlpha: 1 },
      { x: 0, y: 0, duration: 1, ease: 'power2.inOut', delay: cinematic ? 3.0 : 0.2, clearProps: 'transform' },
    )
  }, [ready, firstLoad, location.pathname])

  return (
    <>
      <header ref={navRef} className={`nav${open ? ' is-open' : ''}`}>
        <Link to="/" className="nav__logo" aria-label={`${SITE.name}, home`}>
          {logoOk ? (
            <img src={SITE.logoPath} alt="" onError={() => setLogoOk(false)} />
          ) : (
            <span className="nav__logo-fallback" aria-hidden="true">BM</span>
          )}
          <span className="nav__wordmark t-label">{SITE.name}</span>
        </Link>

        <button
          ref={buttonRef}
          type="button"
          className="nav__toggle"
          aria-expanded={open}
          aria-controls="site-menu"
          onClick={() => setOpen(v => !v)}
        >
          <span className="nav__toggle-label t-label">{open ? 'Close' : 'Menu'}</span>
          <span className="nav__burger" aria-hidden="true"><span /></span>
        </button>
      </header>

      <Menu open={open} onClose={() => setOpen(false)} returnFocusRef={buttonRef} />
    </>
  )
}
