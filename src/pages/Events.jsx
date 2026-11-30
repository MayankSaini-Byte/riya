import { useEffect, useState } from 'react'
import PageTransition from '../components/PageTransition'
import { eventsData } from '../lib/events'
import eventSpecificData from '../lib/eventSpecificData.json'
import IdeathonSubmissionModal from '../components/IdeathonSubmissionModal'
import DeadlineMeter from '../components/DeadlineMeter'
import ResultsSection from '../components/ResultsSection'
import { ArrowLink, Reveal, SplitTitle, scrollToTarget } from '../motion'
import { withHighlights } from '../lib/highlight'
import './Events.css'

const getExternalLink = (url) => {
  if (!url) return '#'
  if (url.startsWith('http://') || url.startsWith('https://')) return url
  return `https://${url}`
}

const getEventStatus = (event) => {
  if (event.endDate && new Date(event.endDate).getTime() < Date.now()) return 'Completed'
  return event.status || 'Upcoming'
}

// Default order everywhere: newest event first (by start date, then end date).
const eventTime = (event) => new Date(event.startDate || event.endDate || 0).getTime() || 0
function newestFirst(list) {
  return [...list].sort((a, b) => eventTime(b) - eventTime(a))
}

function formatDate(value) {
  if (!value) return null
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return null
  return date.toLocaleDateString(undefined, { day: 'numeric', month: 'short', year: 'numeric' })
}

function formatDateTime(value) {
  if (!value) return null
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return null
  return date.toLocaleString(undefined, {
    day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit',
  })
}

const Arrow = () => (
  <svg viewBox="0 0 20 8" width="20" height="8" fill="none" aria-hidden="true">
    <path d="M0 4h18.5M15 .5 18.5 4 15 7.5" stroke="currentColor" />
  </svg>
)

export default function Events() {
  const [events, setEvents] = useState(() => newestFirst(eventsData))
  const [selectedEvent, setSelectedEvent] = useState(null)
  const [activeView, setActiveView] = useState('details') // 'details' | 'problems' | 'results'
  const [isSubmissionModalOpen, setIsSubmissionModalOpen] = useState(false)

  useEffect(() => {
    let active = true
    fetch('/api/public/content?type=siteEvent')
      .then(response => (response.ok ? response.json() : null))
      .then(result => {
        if (!active || !result?.managed) return
        const managed = (result.documents || []).map(event => ({
          ...event,
          id: event.id || event.slug?.current || event._id,
          image: typeof event.image === 'string' ? event.image : '',
          // Blank rows saved from the admin form are skipped, so a half-filled
          // event never shows empty sections or an empty problem list.
          details: (Array.isArray(event.details) ? event.details : [])
            .map(detail => ({ ...detail, content: (detail.content || []).filter(line => line?.trim()) }))
            .filter(detail => detail.sectionTitle?.trim() || detail.content.length),
          problemStatements: (Array.isArray(event.problemStatements) ? event.problemStatements : [])
            .filter(point => point?.text?.trim()),
        }))
        // Events published from the admin portal are added to the built-in
        // archive (e.g. IRIDESCENT) instead of replacing it. A Sanity event
        // with the same id takes over its built-in twin.
        const ids = new Set(managed.map(event => event.id))
        setEvents(newestFirst([...managed, ...eventsData.filter(event => !ids.has(event.id))]))
      })
      .catch(() => {})
    return () => { active = false }
  }, [])

  const problemStatements = selectedEvent?.problemStatements || eventSpecificData[selectedEvent?.id] || []
  const status = selectedEvent ? getEventStatus(selectedEvent) : null
  const isOpen = Boolean(selectedEvent?.endDate && new Date() < new Date(selectedEvent.endDate))
  const hasProblems = problemStatements.length > 0

  const openEvent = (event) => {
    setSelectedEvent(event)
    setActiveView('details')
    scrollToTarget(0, { immediate: true })
  }
  const showView = (view) => {
    setActiveView(view)
    scrollToTarget(0, { duration: 0.8 })
  }
  const goBack = () => {
    if (activeView !== 'details') {
      showView('details')
    } else {
      setSelectedEvent(null)
      scrollToTarget(0, { immediate: true })
    }
  }

  return (
    <PageTransition className="page events-page" data-theme="dark">
      <div className="events-container container">
        {!selectedEvent ? (
          <div key="list" className="events-view">
            <header className="events-head">
              <SplitTitle as="h1" className="t-hero events-title" trigger="mount" delay={0.1} spacing="0.3em">
                Events
              </SplitTitle>
              <Reveal as="p" className="events-sub" trigger="mount" delay={0.5}>
                Talks, ideathons and build nights run by the community. Pick one to read its
                brief, rules and deadlines.
              </Reveal>
            </header>

            <div className="events-cards">
              {events.map((event, i) => {
                const cardStatus = getEventStatus(event)
                return (
                  <Reveal key={event.id} index={i} className="event-card-wrap">
                    <button type="button" className="event-card" onClick={() => openEvent(event)}>
                      <div className={`event-card__media${event.image ? '' : ' is-blank'}`}>
                        {event.image
                          ? <img src={event.image} alt="" loading="lazy" />
                          : <span className="event-img-blank" aria-hidden="true" />}
                      </div>
                      <span className="event-card__panel">
                        <span className="event-card__top t-label">
                          <span>{event.type}</span>
                          <span className={`event-status is-${cardStatus.toLowerCase()}`}>{cardStatus}</span>
                        </span>
                        <span className="event-card__title t-h4">{event.title}</span>
                        <span className="event-card__cue t-label">Read the brief <Arrow /></span>
                      </span>
                    </button>
                  </Reveal>
                )
              })}
            </div>
          </div>
        ) : (
          <div key={`detail-${selectedEvent.id}`} className="ev events-view">
            <ArrowLink reverse onClick={goBack} className="back-btn">
              {activeView !== 'details' ? 'Back to details' : 'All events'}
            </ArrowLink>

            <header className="ev-hero">
              <div className={`ev-hero-media${selectedEvent.image ? '' : ' is-blank'}`}>
                {selectedEvent.image
                  ? <img src={selectedEvent.image} alt="" />
                  : <span className="event-img-blank" aria-hidden="true" />}
              </div>

              <div className="ev-hero-text">
                <Reveal as="p" className="ev-kicker t-label" trigger="mount" simple>
                  <span className={`event-status is-${status.toLowerCase()}`}>{status}</span>
                  <span>{selectedEvent.type}</span>
                </Reveal>

                <SplitTitle as="h1" className="ev-title t-h1" trigger="mount" delay={0.15} spacing="0.3em">
                  {selectedEvent.title}
                </SplitTitle>

                {(selectedEvent.startDate || selectedEvent.endDate) && (
                  <Reveal as="p" className="ev-when t-caps" trigger="mount" delay={0.5}>
                    {[formatDate(selectedEvent.startDate), formatDate(selectedEvent.endDate)]
                      .filter(Boolean)
                      .join(' — ')}
                  </Reveal>
                )}

                <Reveal className="ev-actions" trigger="mount" delay={0.65}>
                  {selectedEvent.id === 'ideathon' ? (
                    <ArrowLink variant="solid" onClick={() => showView('results')}>View results</ArrowLink>
                  ) : isOpen ? (
                    <ArrowLink variant="solid" href={getExternalLink(selectedEvent.registrationLink)}>Register now</ArrowLink>
                  ) : (
                    <span className="ev-closed t-label">{withHighlights(selectedEvent.footerText)}</span>
                  )}
                  {selectedEvent.ruleBookLink && (
                    <ArrowLink href={getExternalLink(selectedEvent.ruleBookLink)}>Rule book</ArrowLink>
                  )}
                </Reveal>

                {/* Deadline and key facts sit beside the poster, in the hero row. */}
                <Reveal as="aside" className="ev-card" trigger="mount" delay={0.8} aria-label="Event details">
                  {selectedEvent.endDate && (
                    <div className="ev-card-meter">
                      <DeadlineMeter endDate={selectedEvent.endDate} startDate={selectedEvent.startDate} />
                    </div>
                  )}

                  <dl className="ev-facts">
                    <div><dt className="t-label">Format</dt><dd>{selectedEvent.type || 'Event'}</dd></div>
                    <div><dt className="t-label">Status</dt><dd>{status}</dd></div>
                    {formatDateTime(selectedEvent.startDate) && (
                      <div><dt className="t-label">Starts</dt><dd>{formatDateTime(selectedEvent.startDate)}</dd></div>
                    )}
                    {formatDateTime(selectedEvent.endDate) && (
                      <div><dt className="t-label">Ends</dt><dd>{formatDateTime(selectedEvent.endDate)}</dd></div>
                    )}
                  </dl>

                  {hasProblems && activeView !== 'problems' && (
                    <ArrowLink onClick={() => showView('problems')}>Problem statements</ArrowLink>
                  )}
                </Reveal>
              </div>
            </header>

            {activeView === 'results' ? (
              <div key="results-view" className="events-view">
                <ResultsSection eventId={selectedEvent.id} />
              </div>
            ) : activeView === 'problems' ? (
              <div key="problems-view" className="ev-problems events-view">
                <h2 className="problems-title t-h3">Problem <em>statements</em></h2>
                <ol className="problems-list">
                  {problemStatements.map((point, index) => {
                    const splitIndex = point.text.indexOf(':')
                    const hasBoldPrefix = splitIndex !== -1
                    return (
                      <Reveal as="li" className="problem-statement-card" key={index} index={index % 4}>
                        <span className="problem-num t-label">{String(index + 1).padStart(2, '0')}</span>
                        <div>
                          <p>
                            {hasBoldPrefix ? (
                              <>
                                <strong>{withHighlights(point.text.substring(0, splitIndex + 1))}</strong>
                                {withHighlights(point.text.substring(splitIndex + 1))}
                              </>
                            ) : withHighlights(point.text)}
                          </p>
                          {/* Admin-saved links are plain URLs; built-in ones are { name, link }. */}
                          {(typeof point.url === 'string' ? point.url.trim() : point.url?.link) && (
                            <ArrowLink href={getExternalLink(typeof point.url === 'string' ? point.url.trim() : point.url.link)}>
                              {typeof point.url === 'string' ? 'Reference link' : point.url.name || 'Reference link'}
                            </ArrowLink>
                          )}
                        </div>
                      </Reveal>
                    )
                  })}
                </ol>
              </div>
            ) : (
              <div key="details-view" className="ev-body events-view">
                <div className="ev-main">
                  {selectedEvent.details.map((detail, index) => {
                    // Only sections explicitly marked as the submission section get the form.
                    const isSubmission = Boolean(detail.isSubmissionSection)
                    const showProblems = detail.tag === 'CHALLENGES' && hasProblems
                    // Links an organiser adds to a section (e.g. a Google Form for a round).
                    const submissionLink = detail.submissionLink?.trim()
                    const documentLink = detail.documentLink?.trim()
                    const sectionRuleBook = detail.ruleBookLink?.trim()
                    const hasLinks = Boolean(submissionLink || documentLink || sectionRuleBook)

                    return (
                      <Reveal as="section" key={index} className="ev-block">
                        <p className="ev-block-label t-label">
                          {String(index + 1).padStart(2, '0')} — {detail.tag}
                        </p>
                        <div className="ev-block-main">
                          <h2 className="ev-block-title t-h5">{detail.sectionTitle}</h2>
                          <ul className="ev-list">
                            {detail.content.map((item, i) => {
                              const splitIndex = item.indexOf(':')
                              const hasBoldPrefix = detail.tag === 'CHALLENGES' && splitIndex !== -1
                              return (
                                <li key={i}>
                                  {hasBoldPrefix ? (
                                    <>
                                      <strong>{withHighlights(item.substring(0, splitIndex + 1))}</strong>
                                      {withHighlights(item.substring(splitIndex + 1))}
                                    </>
                                  ) : withHighlights(item)}
                                </li>
                              )
                            })}
                          </ul>

                          {(isSubmission || showProblems || hasLinks) && (
                            <div className="ev-block-actions">
                              {submissionLink && (
                                isOpen ? (
                                  <ArrowLink variant="solid" href={getExternalLink(submissionLink)}>Submit</ArrowLink>
                                ) : (
                                  <ArrowLink disabled>Submissions closed</ArrowLink>
                                )
                              )}
                              {documentLink && (
                                <ArrowLink href={getExternalLink(documentLink)}>Open document</ArrowLink>
                              )}
                              {sectionRuleBook && sectionRuleBook !== selectedEvent.ruleBookLink && (
                                <ArrowLink href={getExternalLink(sectionRuleBook)}>Rule book</ArrowLink>
                              )}
                              {isSubmission && !submissionLink && (
                                isOpen ? (
                                  <ArrowLink variant="solid" onClick={() => setIsSubmissionModalOpen(true)}>Submit idea</ArrowLink>
                                ) : (
                                  <ArrowLink disabled>Submissions closed</ArrowLink>
                                )
                              )}
                              {showProblems && (
                                <ArrowLink onClick={() => showView('problems')}>View problem statements</ArrowLink>
                              )}
                            </div>
                          )}
                        </div>
                      </Reveal>
                    )
                  })}
                </div>
              </div>
            )}
          </div>
        )}
      </div>

      <IdeathonSubmissionModal
        isOpen={isSubmissionModalOpen}
        onClose={() => setIsSubmissionModalOpen(false)}
        isDeadlinePassed={!isOpen}
      />
    </PageTransition>
  )
}
