import { Link } from 'react-router-dom'
import { JOIN_URL, KAZIRANGA_URL, SITE, SOCIALS } from '../lib/site'
import { ArrowLink, Reveal, SplitTitle, scrollToTarget } from '../motion'
import { useSitePages } from '../lib/siteSettings'

function SocialIcon({ icon }) {
  switch (icon) {
    case 'yt':
      return (
        <svg viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
          <path d="M23.498 6.186a3.016 3.016 0 0 0-2.122-2.136C19.505 3.545 12 3.545 12 3.545s-7.505 0-9.377.505A3.017 3.017 0 0 0 .502 6.186C0 8.07 0 12 0 12s0 3.93.502 5.814a3.016 3.016 0 0 0 2.122 2.136c1.871.505 9.376.505 9.376.505s7.505 0 9.377-.505a3.015 3.015 0 0 0 2.122-2.136C24 15.93 24 12 24 12s0-3.93-.502-5.814zM9.545 15.568V8.432L15.818 12l-6.273 3.568z" />
        </svg>
      )
    case 'ig':
      return (
        <svg viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
          <path d="M12 2.163c3.204 0 3.584.012 4.85.07 3.252.148 4.771 1.691 4.919 4.919.058 1.265.069 1.645.069 4.849 0 3.205-.012 3.584-.069 4.849-.149 3.225-1.664 4.771-4.919 4.919-1.266.058-1.644.07-4.85.07-3.204 0-3.584-.012-4.849-.07-3.26-.149-4.771-1.699-4.919-4.92-.058-1.265-.07-1.644-.07-4.849 0-3.204.013-3.583.07-4.849.149-3.227 1.664-4.771 4.919-4.919 1.266-.057 1.645-.069 4.849-.069zM12 0C8.741 0 8.333.014 7.053.072 2.695.272.273 2.69.073 7.052.014 8.333 0 8.741 0 12c0 3.259.014 3.668.072 4.948.2 4.358 2.618 6.78 6.98 6.98C8.333 23.986 8.741 24 12 24c3.259 0 3.668-.014 4.948-.072 4.354-.2 6.782-2.618 6.979-6.98.059-1.28.073-1.689.073-4.948 0-3.259-.014-3.667-.072-4.947-.196-4.354-2.617-6.78-6.979-6.98C15.668.014 15.259 0 12 0zm0 5.838a6.162 6.162 0 1 0 0 12.324 6.162 6.162 0 0 0 0-12.324zM12 16a4 4 0 1 1 0-8 4 4 0 0 1 0 8zm6.406-11.845a1.44 1.44 0 1 0 0 2.881 1.44 1.44 0 0 0 0-2.881z" />
        </svg>
      )
    case 'li':
      return (
        <svg viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
          <path d="M20.447 20.452h-3.554v-5.569c0-1.328-.027-3.037-1.852-3.037-1.853 0-2.136 1.445-2.136 2.939v5.667H9.351V9h3.414v1.561h.046c.477-.9 1.637-1.85 3.37-1.85 3.601 0 4.267 2.37 4.267 5.455v6.286zM5.337 7.433a2.062 2.062 0 0 1-2.063-2.065 2.064 2.064 0 1 1 2.063 2.065zm1.782 13.019H3.555V9h3.564v11.452zM22.225 0H1.771C.792 0 0 .774 0 1.729v20.542C0 23.227.792 24 1.771 24h20.451C23.2 24 24 23.227 24 22.271V1.729C24 .774 23.2 0 22.222 0h.003z" />
        </svg>
      )
    default:
      return null
  }
}

const EXPLORE = [
  { to: '/', label: 'Home' },
  { to: '/minds', label: 'Our Minds', page: 'showMinds' },
  { to: '/build-in-public', label: 'Build in Public', page: 'showBuildInPublic' },
  { to: '/events', label: 'Events', page: 'showEvents' },
]

// Closing chapter: one large serif line condensing in view, then the index.
export default function Footer() {
  const pages = useSitePages()
  const explore = EXPLORE.filter(item => !item.page || pages[item.page])
  return (
    <footer className="footer" data-theme="dark">
      <div className="container footer__inner">
        <div className="footer__statement">
          <p className="t-label footer__eyebrow">{SITE.name} — {SITE.house}</p>
          <SplitTitle as="p" className="t-h1 footer__line" spacing="0.3em" duration={1.5}>
            Where curiosity meets <em>code.</em>
          </SplitTitle>
          <Reveal className="footer__cta" index={2}>
            <ArrowLink href={JOIN_URL}>Join the community</ArrowLink>
          </Reveal>
        </div>

        <div className="footer__grid u-grid">
          <Reveal className="footer__brand">
            <img src={SITE.logoPath} alt="" className="footer__logo" />
            <div>
              <p className="t-h6">{SITE.name}</p>
              <a href={KAZIRANGA_URL} target="_blank" rel="noopener noreferrer" className="t-label footer__house">{SITE.house} ↗</a>
            </div>
          </Reveal>
          <Reveal className="footer__col" index={1}>
            <p className="t-label footer__heading">Explore</p>
            <ul className="dim-group">
              {explore.map(item => (
                <li key={item.to}><Link to={item.to} className="dim-item footer__link">{item.label}</Link></li>
              ))}
            </ul>
          </Reveal>
          <Reveal className="footer__col" index={2}>
            <p className="t-label footer__heading">Connect</p>
            <ul className="dim-group">
              {SOCIALS.map(s => (
                <li key={s.url}>
                  <a href={s.url} target="_blank" rel="noopener noreferrer" className="dim-item footer__link footer__social">
                    <span className="footer__icon" aria-hidden="true"><SocialIcon icon={s.icon} /></span>
                    {s.label}
                  </a>
                </li>
              ))}
            </ul>
          </Reveal>
          <Reveal className="footer__col footer__about" index={3}>
            <p className="t-label footer__heading">About</p>
            <p className="footer__tagline">
              Deep dives into tech, AI, and everything in between — curated by our community.
            </p>
          </Reveal>
        </div>

        <div className="footer__base">
          <p className="t-label">© {new Date().getFullYear()} {SITE.name}. All rights reserved.</p>
          <ArrowLink onClick={() => scrollToTarget(0, { duration: 1.2 })} className="footer__top">Back to top</ArrowLink>
        </div>
      </div>
    </footer>
  )
}
