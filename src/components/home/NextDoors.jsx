import { Link } from 'react-router-dom'
import { DevelopImage, HoverSmoke, Reveal } from '../../motion'
import { useSitePages } from '../../lib/siteSettings'

// Reference "next" cards: two full-bleed doors, each with a frosted card
// inset, filling with ink smoke on hover.
export default function NextDoors() {
  const pages = useSitePages()
  const doors = [
    {
      to: '/events',
      page: 'showEvents',
      eyebrow: 'Next — Gatherings',
      title: <>Events <em>&amp;</em> ideathons</>,
      line: 'Talks, ideathons and build nights — briefs, rules and results.',
      image: '/images/events-talk.jpg',
    },
    {
      to: '/build-in-public',
      page: 'showBuildInPublic',
      eyebrow: 'Next — Open projects',
      title: <>Build <em>in</em> public</>,
      line: 'Member projects open for contributors. Pick one and join in.',
      image: '/images/build-together.jpg',
    },
  ].filter(door => pages[door.page])

  if (!doors.length) return null
  return (
    <section className={'next-doors' + (doors.length === 1 ? ' next-doors--single' : '')} data-theme="dark" aria-label="Where to next">
      {doors.map((door, i) => (
        <Link key={door.to} to={door.to} className="next-door">
          <DevelopImage src={door.image} alt="" className="next-door__media" veil="dark" start="top bottom" end="top 30%" />
          <Reveal className="next-door__card" index={i}>
            <HoverSmoke color="#08111a" opacity={0.78} />
            <span className="next-door__eyebrow t-label">{door.eyebrow}</span>
            <span className="next-door__bottom">
              <span className="next-door__title t-h3">{door.title}</span>
              <span className="next-door__line t-label">{door.line}</span>
            </span>
          </Reveal>
        </Link>
      ))}
    </section>
  )
}
