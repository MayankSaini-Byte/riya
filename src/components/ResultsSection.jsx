import { useEffect, useState } from 'react'
import { Reveal, SplitTitle } from '../motion'
import './ResultsSection.css'

// Editorial ranking: the top three as large numbered rows (first place
// widest), honourable mentions as a hairline list. Same data shape as before.
export default function ResultsSection({ eventId = 'ideathon' }) {
  const [eventResults, setEventResults] = useState(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    let active = true
    fetch('/api/public/content?type=siteResult')
      .then(response => response.ok ? response.json() : null)
      .then(result => {
        if (!active) return
        const record = result?.documents?.find(item => item.eventId === eventId)
        setEventResults(record || null)
      })
      .catch(() => setEventResults(null))
      .finally(() => { if (active) setLoading(false) })
    return () => { active = false }
  }, [eventId])

  if (loading) {
    return (
      <section id="results" className="results results--state">
        <span className="spinner" aria-hidden="true" />
        <p className="t-label">Loading verified results…</p>
      </section>
    )
  }
  if (!eventResults) {
    return (
      <section id="results" className="results results--state">
        <p className="t-h4">Results are not published yet</p>
        <p className="results__muted">Check back when the event organizers publish verified results.</p>
      </section>
    )
  }

  const {
    eyebrow = 'Ideathon 2026',
    title = 'Winners & Results',
    subtitle,
    top3 = [],
    honorableMentions = [],
  } = eventResults
  const ranked = [...top3].filter(Boolean).sort((a, b) => (a.rank || 9) - (b.rank || 9))

  return (
    <section id="results" className="results">
      <header className="results__head">
        <p className="t-label results__eyebrow">{eyebrow}</p>
        <SplitTitle as="h2" className="t-h2" spacing="0.3em">{title}</SplitTitle>
        {subtitle && <p className="results__muted">{subtitle}</p>}
      </header>

      <ol className="results__podium">
        {ranked.map((entry, i) => (
          <Reveal as="li" key={`${entry.teamName}-${i}`} index={i} className={`result-row result-row--${entry.rank || i + 1}`}>
            <span className="result-row__rank" aria-hidden="true">{String(entry.rank || i + 1).padStart(2, '0')}</span>
            <div className="result-row__body">
              <p className="t-label result-row__title">
                {entry.badgeIcon && <span aria-hidden="true">{entry.badgeIcon}</span>}
                {entry.rankTitle || `${entry.rank || i + 1} place`}
                {entry.score !== undefined && entry.score !== null && entry.score !== '' && (
                  <span className="result-row__score">Score {entry.score}</span>
                )}
              </p>
              <h3 className="t-h4 result-row__team">{entry.teamName}</h3>
              {entry.projectTitle && <p className="t-caps result-row__project">{entry.projectTitle}</p>}
              {entry.description && <p className="result-row__desc">{entry.description}</p>}
              {Array.isArray(entry.members) && entry.members.length > 0 && (
                <p className="t-label result-row__members">{entry.members.join(' · ')}</p>
              )}
            </div>
          </Reveal>
        ))}
      </ol>

      {honorableMentions.length > 0 && (
        <div className="results__mentions">
          <p className="t-label results__eyebrow">Honorable mentions</p>
          <ul>
            {honorableMentions.map((hm, i) => (
              <Reveal as="li" key={hm.id || i} index={i % 4} className="mention-row">
                <span className="t-label mention-row__num">{String(hm.rankNumber || i + 4).padStart(2, '0')}</span>
                <span className="mention-row__team">{hm.teamName}</span>
                <span className="mention-row__project">
                  {hm.projectTitle}
                  {hm.description && <small>{hm.description}</small>}
                </span>
                <span className="t-label mention-row__tag">{hm.tag || 'Honorable'}</span>
              </Reveal>
            ))}
          </ul>
        </div>
      )}
    </section>
  )
}
