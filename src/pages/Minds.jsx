import { useState, useEffect, useMemo } from 'react'
import MindCard from '../components/MindCard'
import PageTransition from '../components/PageTransition'
import { fetchMinds as loadMinds } from '../lib/sanity'
import { ArrowLink, Parallax, Reveal, SplitTitle } from '../motion'
import './Minds.css'

export default function Minds() {
  const [minds, setMinds] = useState([])
  const [loading, setLoading] = useState(true)
  const [search, setSearch] = useState('')

  useEffect(() => {
    let active = true
    loadMinds()
      .then(list => { if (active) setMinds(list) })
      .catch(err => {
        console.error('Failed to fetch minds:', err)
        if (active) setMinds([])
      })
      .finally(() => { if (active) setLoading(false) })
    return () => { active = false }
  }, [])

  const filtered = useMemo(() => {
    if (!search.trim()) return minds
    const q = search.toLowerCase()
    return minds.filter(m =>
      m.title?.toLowerCase().includes(q) ||
      m.authorName?.toLowerCase().includes(q) ||
      m.categories?.some(c => c?.toLowerCase().includes(q))
    )
  }, [minds, search])

  // Three editorial columns; the middle one drifts against the scroll.
  const columns = [[], [], []]
  filtered.forEach((mind, i) => columns[i % 3].push({ mind, i }))

  return (
    <PageTransition className="page minds-page" data-theme="dark">
      <header className="minds-head container">
        <SplitTitle as="h1" className="t-h1 minds-head__title" trigger="mount" delay={0.1} spacing="0.3em">
          Explore our <em>Minds</em>
        </SplitTitle>
        <Reveal as="p" className="minds-head__lead" trigger="mount" delay={0.5}>
          Tutorials, explainers and deep dives written by members of Binary Minds.
        </Reveal>

        <Reveal className="minds-search" trigger="mount" delay={0.7}>
          <label className="t-label minds-search__label" htmlFor="minds-search">Search the archive</label>
          <div className="minds-search__row">
            <input
              id="minds-search"
              type="search"
              className="minds-search__input"
              placeholder="Title, author or category…"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              autoComplete="off"
            />
            {search && (
              <button className="minds-search__clear t-label" onClick={() => setSearch('')} aria-label="Clear search">
                Clear ×
              </button>
            )}
          </div>
          {!loading && (
            <p className="t-label minds-search__count" aria-live="polite">
              {filtered.length} {filtered.length === 1 ? 'article' : 'articles'}
              {search && ` matching “${search}”`}
            </p>
          )}
        </Reveal>
      </header>

      <section className="minds-list container" aria-label="Minds">
        {loading ? (
          <div className="minds-grid">
            {[0, 1, 2].map(col => (
              <div key={col} className="minds-grid__col">
                {[0, 1].map(i => <div key={i} className="mind-card-skeleton" />)}
              </div>
            ))}
          </div>
        ) : filtered.length > 0 ? (
          <div className="minds-grid">
            {columns.map((col, c) => {
              const Col = c === 1 ? Parallax : 'div'
              const props = c === 1 ? { from: 80, to: -80 } : {}
              return (
                <Col key={c} className="minds-grid__col" {...props}>
                  {col.map(({ mind, i }) => (
                    <Reveal key={mind._id || mind.slug?.current || i} index={i % 3}>
                      <MindCard mind={mind} />
                    </Reveal>
                  ))}
                </Col>
              )
            })}
          </div>
        ) : (
          <div className="minds-empty">
            <p className="t-h3">No articles found</p>
            <p className="t-caps minds-empty__hint">
              {search ? `Nothing matches “${search}”. Try a different search term.` : 'Check back later for new editions.'}
            </p>
            {search && <ArrowLink onClick={() => setSearch('')}>Clear search</ArrowLink>}
          </div>
        )}
      </section>
    </PageTransition>
  )
}
