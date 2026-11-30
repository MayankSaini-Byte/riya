import { useEffect, useRef } from 'react'
import { Link, useLocation } from 'react-router-dom'
import gsap from '../lib/gsap'
import { JOIN_URL, KAZIRANGA_URL, SOCIALS } from '../lib/site'
import { useSitePages } from '../lib/siteSettings'
import { ArrowLink, FlickerText, HoverSmoke, env, lockScroll, useFlicker } from '../motion'

const CARDS = [
  { to: '/minds', page: 'showMinds', index: '01', eyebrow: 'The archive', title: 'Minds & essays', note: 'Tutorials, deep dives and research written by the community.' },
  { to: '/events', page: 'showEvents', index: '02', eyebrow: 'Gatherings', title: 'Events & ideathons', note: 'Hackathons, ideathons and build nights, with briefs and results.' },
  { to: '/build-in-public', page: 'showBuildInPublic', index: '03', eyebrow: 'Open projects', title: 'Build in public', note: 'Pick a project, send a request, ship with the team.' },
]

function MenuCard({ card, active }) {
  const flicker = useFlicker()
  return (
    <Link
      to={card.to}
      className={`menu-card${active ? ' is-active' : ''}`}
      aria-current={active ? 'page' : undefined}
      {...flicker}
    >
      <HoverSmoke color="#08111a" opacity={0.7} />
      <span className="menu-card__top t-label">
        <span>{card.index} — {card.eyebrow}</span>
        {active && <span className="menu-card__here">You are here</span>}
      </span>
      <span className="menu-card__bottom">
        <span className="menu-card__note t-label">{card.note}</span>
        <FlickerText text={card.title} className="menu-card__title t-h5" />
      </span>
    </Link>
  )
}

// Full-screen menu (reference §6): blurred plate scales 1.1 -> 1 over 1.4s,
// columns arrive at .2/.4/.6/.8s. Esc closes; focus is trapped while open.
export default function Menu({ open, onClose, returnFocusRef }) {
  const location = useLocation()
  const pages = useSitePages()
  const cards = CARDS.filter(card => pages[card.page])
  const rootRef = useRef(null)
  const tlRef = useRef(null)
  const firstRender = useRef(true)

  // close on navigation
  const path = location.pathname
  useEffect(() => { onClose() }, [path]) // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    const root = rootRef.current
    if (!root) return undefined
    const bg = root.querySelector('.menu__plate')
    const cols = root.querySelectorAll('.menu__col')
    tlRef.current?.kill()
    if (firstRender.current) {
      firstRender.current = false
      gsap.set(root, { autoAlpha: 0 })
      return undefined
    }
    const quick = env.reduced
    const mobile = window.innerWidth < 1024
    if (open) {
      lockScroll(true)
      const tl = gsap.timeline()
      tl.set(root, { autoAlpha: 1 })
        .fromTo(bg, { opacity: 0, scale: 1.1 }, { opacity: 1, scale: 1, duration: quick ? 0 : 1.4, ease: 'power2.out' }, quick ? 0 : 0.1)
      cols.forEach((col, i) => {
        tl.fromTo(col, { opacity: 0 }, { opacity: 1, duration: quick ? 0 : 1, ease: 'power2.out' }, quick ? 0 : (mobile ? 0.1 : 0.2) * (i + 1))
      })
      tlRef.current = tl
      const first = root.querySelector('a, button')
      setTimeout(() => first?.focus({ preventScroll: true }), 50)
    } else {
      lockScroll(false)
      tlRef.current = gsap.timeline()
        .to(cols, { opacity: 0, duration: quick ? 0 : 0.3, ease: 'power2.in' }, 0)
        .to(root, { autoAlpha: 0, duration: quick ? 0 : 0.5, ease: 'power2.inOut' }, quick ? 0 : 0.1)
      if (root.contains(document.activeElement)) returnFocusRef?.current?.focus({ preventScroll: true })
    }
    return undefined
  }, [open, returnFocusRef])

  useEffect(() => () => lockScroll(false), [])

  // Esc + focus trap
  useEffect(() => {
    if (!open) return undefined
    const onKey = (e) => {
      if (e.key === 'Escape') { onClose(); return }
      if (e.key !== 'Tab') return
      const root = rootRef.current
      const toggle = returnFocusRef?.current
      const items = [toggle, ...root.querySelectorAll('a[href], button:not([disabled])')].filter(Boolean)
      const idx = items.indexOf(document.activeElement)
      if (e.shiftKey && idx <= 0) { e.preventDefault(); items[items.length - 1].focus() }
      else if (!e.shiftKey && idx === items.length - 1) { e.preventDefault(); items[0].focus() }
    }
    document.addEventListener('keydown', onKey)
    return () => document.removeEventListener('keydown', onKey)
  }, [open, onClose, returnFocusRef])

  return (
    <div
      ref={rootRef}
      id="site-menu"
      className={`menu${open ? ' is-open' : ''}`}
      role="dialog"
      aria-modal="true"
      aria-label="Site menu"
      aria-hidden={!open}
      data-lenis-prevent
    >
      <div className="menu__plate" aria-hidden="true">
        <img src="/images/audience-blue.jpg" alt="" />
      </div>
      <div className="menu__inner container" style={{ "--menu-cols": cards.length + 1 }}>
        <div className="menu__col menu__col--intro">
          <p className="t-caps menu__blurb">
            The tech community of Kaziranga House, IIT Madras BS. We talk tech, write, and meet up.
          </p>
          <ArrowLink href={JOIN_URL} tabIndex={open ? 0 : -1}>Join the community</ArrowLink>
          <ul className="menu__secondary dim-group">
            <li><Link to="/" className="dim-item t-label" tabIndex={open ? 0 : -1}>Home</Link></li>
            <li><a href={KAZIRANGA_URL} target="_blank" rel="noopener noreferrer" className="dim-item t-label" tabIndex={open ? 0 : -1}>Kaziranga House ↗</a></li>
            {SOCIALS.map(s => (
              <li key={s.url}>
                <a href={s.url} target="_blank" rel="noopener noreferrer" className="dim-item t-label" tabIndex={open ? 0 : -1}>{s.label} ↗</a>
              </li>
            ))}
          </ul>
        </div>
        <div className="menu__cards">
          {cards.map((card, i) => (
            <div key={card.to} className="menu__col">
              <MenuCard card={{ ...card, index: String(i + 1).padStart(2, '0') }} active={path.startsWith(card.to)} />
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}
