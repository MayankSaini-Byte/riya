import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import gsap, { ScrollTrigger } from '../../lib/gsap'
import { urlFor } from '../../lib/sanity'
import { ArrowLink, SplitTitle, env } from '../../motion'

const formatDate = (iso) => (iso
  ? new Date(iso).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })
  : 'Draft')

// Reference P13: a list of large uppercase titles; hovering dims the others
// and a preview follows the pointer's Y (lerp eases from 1 to .1 on first move),
// revealed with a left→right clip wipe while its image scales 1.1 → .9.
function PreviewList({ minds }) {
  const listRef = useRef(null)
  const previewRef = useRef(null)
  const [hovered, setHovered] = useState(null)
  const state = useRef({ y: 0, target: 0, lerp: 1, raf: null })

  useEffect(() => {
    const list = listRef.current
    const preview = previewRef.current
    if (!list || !preview || env.touch) return undefined
    const s = state.current
    let lerpTween = null
    const onMove = (e) => {
      const r = list.getBoundingClientRect()
      s.target = Math.min(Math.max(e.clientY - r.top, 0), r.height)
    }
    const onEnter = (e) => {
      onMove(e)
      s.y = s.target
      s.lerp = 1
      lerpTween?.kill()
      lerpTween = gsap.to(s, { lerp: 0.1, duration: 0.6, ease: 'power2.out' })
    }
    const tick = () => {
      s.y += (s.target - s.y) * s.lerp
      preview.style.setProperty('--mouse-y', `${s.y.toFixed(1)}px`)
    }
    list.addEventListener('pointermove', onMove)
    list.addEventListener('pointerenter', onEnter)
    gsap.ticker.add(tick)
    return () => {
      list.removeEventListener('pointermove', onMove)
      list.removeEventListener('pointerenter', onEnter)
      gsap.ticker.remove(tick)
      lerpTween?.kill()
    }
  }, [minds.length])

  return (
    <div className="preview-list" onPointerLeave={() => setHovered(null)}>
      <ul ref={listRef} className={`preview-list__items${hovered !== null ? ' is-hovering' : ''}`}>
        {minds.map((mind, i) => {
          const slug = mind.slug?.current
          const cat = mind.categories?.[0]
          const thumb = mind.mainImage ? urlFor(mind.mainImage).width(240).height(160).url() : null
          return (
            <li key={mind._id} className={`preview-list__item${hovered === i ? ' is-active' : ''}`}>
              <Link
                to={slug ? `/minds/${slug}` : '/minds'}
                className="preview-list__link"
                onPointerEnter={() => setHovered(i)}
                onFocus={() => setHovered(i)}
                onBlur={() => setHovered(null)}
              >
                <span className="preview-list__meta t-label">
                  <span>{String(i + 1).padStart(2, '0')}</span>
                  <span>{formatDate(mind.publishedAt)}</span>
                  {mind.authorName && <span>{mind.authorName.trim()}</span>}
                  {cat && <span>{cat}</span>}
                </span>
                <span className="preview-list__title t-h4">{mind.title}</span>
                {thumb && <img className="preview-list__thumb" src={thumb} alt="" loading="lazy" />}
              </Link>
            </li>
          )
        })}
      </ul>
      <div ref={previewRef} className={`preview-list__preview${hovered !== null ? ' is-visible' : ''}`} aria-hidden="true">
        {minds.map((mind, i) => (
          <div key={mind._id} className={`preview-list__frame${hovered === i ? ' is-active' : ''}`}>
            {mind.mainImage
              ? <img src={urlFor(mind.mainImage).width(560).height(700).url()} alt="" loading="lazy" />
              : <span className="preview-list__fallback t-h3">{(mind.title || 'BM').slice(0, 2)}</span>}
          </div>
        ))}
      </div>
    </div>
  )
}

export default function MindsChapter({ minds, loading, error }) {
  useEffect(() => { if (!loading) ScrollTrigger.refresh() }, [loading])

  return (
    <section className="minds-chapter" data-theme="dark" aria-labelledby="minds-chapter-title">
      <div className="container">
        <div className="minds-chapter__head">
          <div>
            <p className="t-label minds-chapter__label">Minds — written by members</p>
            <SplitTitle as="h2" id="minds-chapter-title" className="t-h2" spacing="0.3em" duration={1.4}>
              Latest <em>Minds</em>
            </SplitTitle>
          </div>
          <ArrowLink to="/minds">All Minds</ArrowLink>
        </div>
        {loading && <p className="minds-chapter__state t-caps">Fetching the latest minds…</p>}
        {!loading && error && <p className="minds-chapter__state t-caps">The archive is resting. Try again shortly.</p>}
        {!loading && !error && minds.length === 0 && <p className="minds-chapter__state t-caps">The first editions are being written.</p>}
        {!loading && minds.length > 0 && <PreviewList minds={minds} />}
      </div>
    </section>
  )
}
