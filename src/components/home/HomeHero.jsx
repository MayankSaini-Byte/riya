import { useRef } from 'react'
import gsap, { useGSAP } from '../../lib/gsap'
import { JOIN_URL } from '../../lib/site'
import { ArrowLink, Reveal, SplitTitle, env, useDomReady } from '../../motion'
import SignalField from './SignalField'
import { useSitePages } from '../../lib/siteSettings'

// Reference §2 choreography, re-timed from DomReady (+0.4s after mount):
// label .7s → field 2.0s (3s, contrast 10→1) → title 2.8s / 3.2s → nav 3.4s → UI 3.6s.
// Later visits (after a route transition) run a compressed version.
const FIRST = { label: 0.3, field: 1.6, line1: 2.4, line2: 2.8, ui: 3.2 }
const AGAIN = { label: 0, field: 0, line1: 0.2, line2: 0.45, ui: 0.9 }

export default function HomeHero() {
  const sectionRef = useRef(null)
  const { ready, firstLoad } = useDomReady()
  const { showMinds } = useSitePages()
  const t = firstLoad ? FIRST : AGAIN

  useGSAP(() => {
    const section = sectionRef.current
    if (!section || !ready) return
    const field = section.querySelector('.home-hero__field')
    const veil = section.querySelector('.home-hero__veil')

    if (env.reduced) {
      gsap.set(field, { opacity: 1 })
    } else {
      gsap.fromTo(field,
        { opacity: 0, filter: 'contrast(10)' },
        { opacity: 1, filter: 'contrast(1)', duration: firstLoad ? 3 : 1.6, ease: 'power3.inOut', delay: t.field, clearProps: 'filter' })
    }

    // Scroll-out: the stage darkens and the object drifts up as it leaves.
    gsap.timeline({
      scrollTrigger: { trigger: section, start: 'top top', end: 'bottom top', scrub: true },
    })
      .fromTo(veil, { opacity: 0 }, { opacity: 0.7, ease: 'none' }, 0)
      .fromTo(field, { yPercent: 0 }, { yPercent: -20, ease: 'none', immediateRender: false }, 0)
  }, { dependencies: [ready], scope: sectionRef })

  return (
    <section ref={sectionRef} className="home-hero" data-theme="dark" aria-labelledby="home-title">
      <div className="home-hero__stage">
        <div className="home-hero__field">
          <SignalField />
        </div>
        <div className="home-hero__veil" aria-hidden="true" />

        <div className="home-hero__center container">
          <SplitTitle
            as="p"
            className="t-label home-hero__eyebrow"
            trigger="mount"
            delay={t.label}
            duration={1}
            spacing="0.7em"
          >
            A Kaziranga House community
          </SplitTitle>
          <h1 id="home-title" className="home-hero__title t-hero">
            <SplitTitle
              as="span"
              className="home-hero__line home-hero__line--1"
              trigger="mount"
              delay={t.line1}
              spacing="0.1em"
              scrub={{ trigger: sectionRef, start: 'top top', end: 'bottom 30%' }}
            >
              Binary
            </SplitTitle>
            <SplitTitle
              as="span"
              className="home-hero__line home-hero__line--2"
              trigger="mount"
              delay={t.line2}
              spacing="0.1em"
              scrub={{ trigger: sectionRef, start: 'top top', end: 'bottom 30%' }}
            >
              Minds
            </SplitTitle>
          </h1>
        </div>

        <div className="home-hero__foot container">
          <Reveal className="home-hero__tagline t-caps" trigger="mount" delay={t.ui}>
            Code. Create. Innovate.
          </Reveal>
          <Reveal className="home-hero__scroll t-label" trigger="mount" delay={t.ui + 0.2} simple>
            <span>Scroll</span>
            <span className="home-hero__scroll-line" aria-hidden="true" />
          </Reveal>
          <Reveal className="home-hero__ctas" trigger="mount" delay={t.ui + 0.1}>
            {showMinds && <ArrowLink to="/minds">Read the Minds</ArrowLink>}
            <ArrowLink href={JOIN_URL}>Join the community</ArrowLink>
          </Reveal>
        </div>
      </div>
    </section>
  )
}
