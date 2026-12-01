import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import PageTransition from '../components/PageTransition'
import { eventsData } from '../lib/events'
import eventSpecificData from '../lib/eventSpecificData.json'
import IdeathonSubmissionModal from '../components/IdeathonSubmissionModal'
import DeadlineMeter from '../components/DeadlineMeter'
import ResultsSection from '../components/ResultsSection'
import { ArrowLink, Reveal, SplitTitle, scrollToTarget } from '../motion'
import { normalizeEventLink, safeHref } from '../lib/eventFormat'
import { FormattedText, withHighlights } from '../lib/highlight'
import './Events.css'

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

function cleanLinkLabel(url) {
  return String(url || '').replace(/^https?:\/\/(www\.)?/i, '').replace(/\/$/, '')
}

function getCaseMaterialLabel(point) {
  if (point?.urlLabel && point.urlLabel.trim()) return point.urlLabel.trim()
  if (point?.url && typeof point.url === 'object' && point.url.name) return point.url.name
  return 'Case material'
}

export default function Events({ tab = 'details' }) {
  const { eventId } = useParams()
  const [events, setEvents] = useState(() => newestFirst(eventsData))
  const [resultEventIds, setResultEventIds] = useState(() => new Set(['ideathon']))
  const [loaded, setLoaded] = useState(false)
  const [isSubmissionModalOpen, setIsSubmissionModalOpen] = useState(false)

  useEffect(() => {
    let active = true
    Promise.allSettled([
      fetch('/api/public/content?type=siteEvent').then(r => (r.ok ? r.json() : null)),
      fetch('/api/public/content?type=siteResult').then(r => (r.ok ? r.json() : null)),
    ])
      .then(([eventRes, resultRes]) => {
        if (!active) return
        if (resultRes.status === 'fulfilled' && resultRes.value?.documents) {
          const ids = new Set(['ideathon', ...resultRes.value.documents.map(doc => doc.eventId).filter(Boolean)])
          setResultEventIds(ids)
        }
        const result = eventRes.status === 'fulfilled' ? eventRes.value : null
        if (!result?.managed) return
        const managed = (result.documents || []).map(event => ({
          ...event,
          id: event.id || event.slug?.current || event._id,
          image: typeof event.image === 'string' ? event.image : '',
          description: typeof event.description === 'string' ? event.description : '',
          contactEmail: typeof event.contactEmail === 'string' ? event.contactEmail.trim() : '',
          organizers: (Array.isArray(event.organizers) ? event.organizers : [])
            .map(org => ({
              name: String(org?.name || '').trim(),
              role: String(org?.role || '').trim(),
              email: String(org?.email || '').trim(),
              phone: String(org?.phone || '').trim(),
              link: String(org?.link || '').trim(),
            }))
            .filter(org => org.name || org.email || org.phone || org.link),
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
      .finally(() => { if (active) setLoaded(true) })
    return () => { active = false }
  }, [])

  useEffect(() => {
    scrollToTarget(0, { immediate: true })
  }, [eventId, tab])

  const selectedEvent = eventId
    ? events.find(event => event.id === eventId || event.slug?.current === eventId || event._id === eventId) || null
    : null

  const problemStatements = selectedEvent?.problemStatements || eventSpecificData[selectedEvent?.id] || []
  const status = selectedEvent ? getEventStatus(selectedEvent) : null
  const isOpen = Boolean(selectedEvent?.endDate && new Date() < new Date(selectedEvent.endDate))
  const hasProblems = problemStatements.length > 0
  const hasResults = Boolean(selectedEvent && resultEventIds.has(selectedEvent.id))
  const activeView = tab === 'results' ? 'results' : tab === 'problems' ? 'problems' : 'details'
  const routeId = selectedEvent ? encodeURIComponent(selectedEvent.id) : ''

  const organizers = Array.isArray(selectedEvent?.organizers) ? selectedEvent.organizers : []
  const contactEmail = selectedEvent?.contactEmail?.trim() || ''
  const contactHref = safeHref(contactEmail)
  const hasDescription = Boolean(selectedEvent?.description?.trim())
  const hasContactSection = organizers.length > 0 || Boolean(contactHref)
  const detailSections = Array.isArray(selectedEvent?.details) ? selectedEvent.details : []
  const sectionOffset = hasDescription ? 1 : 0

  const jumpLinks = selectedEvent ? [
    ...(hasDescription ? [{ id: 'sec-overview', label: 'Overview' }] : []),
    ...detailSections.map((detail, index) => ({
      id: `sec-detail-${index}`,
      label: detail.sectionTitle || detail.tag || `Section ${index + 1}`,
    })),
    ...(hasContactSection ? [{ id: 'sec-contact', label: 'Organisers & Contact' }] : []),
  ] : []

  const jumpToSection = (sectionId) => {
    const target = document.getElementById(sectionId)
    if (target) scrollToTarget(target, { offset: -96, duration: 0.7 })
  }

  return (
    <PageTransition className="page events-page" data-theme="dark">
      <div className="events-container container">
        {!eventId ? (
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
                    <Link to={`/events/${encodeURIComponent(event.id)}`} className="event-card">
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
                    </Link>
                  </Reveal>
                )
              })}
            </div>
          </div>
        ) : !selectedEvent ? (
          !loaded ? (
            <div key="loading" className="ev-state events-view" role="status">
              <span className="spinner" aria-hidden="true" />
              <p className="t-label">Loading event…</p>
            </div>
          ) : (
            <div key="not-found" className="ev-state events-view">
              <h1 className="t-h3">Event not found</h1>
              <p className="ev-state__sub">This event may have been moved or unpublished.</p>
              <ArrowLink reverse to="/events">All events</ArrowLink>
            </div>
          )
        ) : (
          <div key={`detail-${selectedEvent.id}`} className="ev events-view">
            <div className="ev-topbar">
              <ArrowLink reverse to="/events" className="back-btn">
                All events
              </ArrowLink>
            </div>

            {activeView === 'details' ? (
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
                    {hasResults && selectedEvent.id === 'ideathon' ? (
                      <ArrowLink variant="solid" to={`/events/${routeId}/results`}>View results</ArrowLink>
                    ) : isOpen ? (
                      <ArrowLink variant="solid" href={normalizeEventLink(selectedEvent.registrationLink) || '#'}>Register now</ArrowLink>
                    ) : (
                      <span className="ev-closed t-label">{withHighlights(selectedEvent.footerText)}</span>
                    )}
                    {hasProblems && (
                      <ArrowLink to={`/events/${routeId}/problems`}>Problem statements</ArrowLink>
                    )}
                    {selectedEvent.ruleBookLink && (
                      <ArrowLink href={normalizeEventLink(selectedEvent.ruleBookLink)}>Rule book</ArrowLink>
                    )}
                    {contactHref && (
                      <ArrowLink href={contactHref}>Email organisers</ArrowLink>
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
                      {contactHref && (
                        <div className="ev-facts__wide">
                          <dt className="t-label">Contact</dt>
                          <dd><a href={contactHref} className="ev-inline-link ev-inline-mail">{contactEmail}</a></dd>
                        </div>
                      )}
                    </dl>
                  </Reveal>
                </div>
              </header>
            ) : (
              <header className="ev-subhero">
                <div className="ev-subhero__info">
                  <p className="ev-kicker t-label">
                    <span className={`event-status is-${status.toLowerCase()}`}>{status}</span>
                    <span>{selectedEvent.type}</span>
                  </p>
                  <h1 className="ev-subhero__title">{selectedEvent.title}</h1>
                </div>
                <div className="ev-subhero__actions">
                  {isOpen && selectedEvent.registrationLink && (
                    <ArrowLink variant="solid" href={normalizeEventLink(selectedEvent.registrationLink)}>Register now</ArrowLink>
                  )}
                  {contactHref && (
                    <ArrowLink href={contactHref}>Email organisers</ArrowLink>
                  )}
                </div>
              </header>
            )}

            {(hasProblems || hasResults) && (
              <nav className="ev-tabs" aria-label="Event sections">
                <Link
                  to={`/events/${routeId}`}
                  className={`ev-tab t-label${activeView === 'details' ? ' is-active' : ''}`}
                  aria-current={activeView === 'details' ? 'page' : undefined}
                >
                  <span>Event details</span>
                </Link>
                {hasProblems && (
                  <Link
                    to={`/events/${routeId}/problems`}
                    className={`ev-tab t-label${activeView === 'problems' ? ' is-active' : ''}`}
                    aria-current={activeView === 'problems' ? 'page' : undefined}
                  >
                    <span>Problem statements</span>
                    <span className="ev-tab__count">{problemStatements.length}</span>
                  </Link>
                )}
                {hasResults && (
                  <Link
                    to={`/events/${routeId}/results`}
                    className={`ev-tab t-label${activeView === 'results' ? ' is-active' : ''}`}
                    aria-current={activeView === 'results' ? 'page' : undefined}
                  >
                    <span>Results</span>
                  </Link>
                )}
              </nav>
            )}

            {activeView === 'results' ? (
              <div key="results-view" className="events-view">
                <ResultsSection eventId={selectedEvent.id} />
                <div className="ev-view-foot">
                  <ArrowLink reverse to={`/events/${routeId}`}>Back to event details</ArrowLink>
                </div>
              </div>
            ) : activeView === 'problems' ? (
              <div key="problems-view" className="ev-problems events-view">
                <header className="ev-problems-head">
                  <h2 className="problems-title t-h3">Problem <em>statements</em></h2>
                  <p className="ev-problems-sub">
                    Review each prompt below and open its case material folder for data, files, and briefs.
                  </p>
                </header>
                {hasProblems ? (
                  <ol className="problems-list">
                    {problemStatements.map((point, index) => {
                      const splitIndex = point.text.indexOf(':')
                      const hasBoldPrefix = splitIndex !== -1
                      const rawUrl = typeof point.url === 'string' ? point.url.trim() : point.url?.link
                      const safePointUrl = normalizeEventLink(rawUrl)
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
                            {safePointUrl && (
                              <ArrowLink variant="solid" href={safePointUrl}>
                                {getCaseMaterialLabel(point)}
                              </ArrowLink>
                            )}
                          </div>
                        </Reveal>
                      )
                    })}
                  </ol>
                ) : (
                  <p className="ev-state__sub">No problem statements have been published for this event yet.</p>
                )}
                <div className="ev-view-foot">
                  <ArrowLink reverse to={`/events/${routeId}`}>Back to event details</ArrowLink>
                </div>
              </div>
            ) : (
              <div key="details-view" className="ev-body events-view">
                {jumpLinks.length > 1 && (
                  <nav className="ev-jumps" aria-label="Jump to section">
                    <span className="ev-jumps__label t-label">On this page</span>
                    <div className="ev-jumps__list">
                      {jumpLinks.map(item => (
                        <button
                          key={item.id}
                          type="button"
                          className="ev-jump t-label"
                          onClick={() => jumpToSection(item.id)}
                        >
                          {item.label}
                        </button>
                      ))}
                    </div>
                  </nav>
                )}

                <div className="ev-main">
                  {hasDescription && (
                    <Reveal as="section" id="sec-overview" className="ev-block">
                      <p className="ev-block-label t-label">01 — OVERVIEW</p>
                      <div className="ev-block-main">
                        <h2 className="ev-block-title t-h5">Event Description</h2>
                        <FormattedText text={selectedEvent.description} className="ev-description" />
                      </div>
                    </Reveal>
                  )}

                  {detailSections.map((detail, index) => {
                    // Only sections explicitly marked as the submission section get the form.
                    const isSubmission = Boolean(detail.isSubmissionSection)
                    const showProblems = detail.tag === 'CHALLENGES' && hasProblems
                    // Links an organiser adds to a section (e.g. a Google Form for a round).
                    const submissionLink = normalizeEventLink(detail.submissionLink)
                    const documentLink = normalizeEventLink(detail.documentLink)
                    const sectionRuleBook = normalizeEventLink(detail.ruleBookLink)
                    const hasLinks = Boolean(submissionLink || documentLink || sectionRuleBook)

                    return (
                      <Reveal as="section" id={`sec-detail-${index}`} key={index} className="ev-block">
                        <p className="ev-block-label t-label">
                          {String(index + 1 + sectionOffset).padStart(2, '0')} — {detail.tag}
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
                                  <ArrowLink variant="solid" href={submissionLink}>Submit</ArrowLink>
                                ) : (
                                  <ArrowLink disabled>Submissions closed</ArrowLink>
                                )
                              )}
                              {documentLink && (
                                <ArrowLink href={documentLink}>
                                  {detail.tag === 'CHALLENGES' ? 'Open case pack' : 'Open document'}
                                </ArrowLink>
                              )}
                              {sectionRuleBook && detail.ruleBookLink?.trim() !== selectedEvent.ruleBookLink?.trim() && (
                                <ArrowLink href={sectionRuleBook}>Rule book</ArrowLink>
                              )}
                              {isSubmission && !submissionLink && (
                                isOpen ? (
                                  <ArrowLink variant="solid" onClick={() => setIsSubmissionModalOpen(true)}>Submit idea</ArrowLink>
                                ) : (
                                  <ArrowLink disabled>Submissions closed</ArrowLink>
                                )
                              )}
                              {showProblems && (
                                <ArrowLink to={`/events/${routeId}/problems`}>View problem statements</ArrowLink>
                              )}
                            </div>
                          )}
                        </div>
                      </Reveal>
                    )
                  })}

                  {hasContactSection && (
                    <Reveal as="section" id="sec-contact" className="ev-block">
                      <p className="ev-block-label t-label">
                        {String(detailSections.length + sectionOffset + 1).padStart(2, '0')} — CONTACT
                      </p>
                      <div className="ev-block-main ev-contact-main">
                        <h2 className="ev-block-title t-h5">Organisers &amp; Contact</h2>

                        {contactHref && (
                          <div className="ev-contact-banner">
                            <span className="t-label ev-contact-banner__label">Event Inquiries</span>
                            <a href={contactHref} className="ev-inline-link ev-inline-mail">{contactEmail}</a>
                          </div>
                        )}

                        {organizers.length > 0 && (
                          <ul className="ev-organizers">
                            {organizers.map((org, idx) => {
                              const orgMail = safeHref(org.email)
                              const cleanPhone = org.phone.replace(/[^\d+]/g, '')
                              const orgTel = cleanPhone ? `tel:${cleanPhone}` : ''
                              const orgUrl = normalizeEventLink(org.link)
                              return (
                                <li key={`${org.name || org.email || idx}`} className="ev-organizer-card">
                                  <div className="ev-organizer-head">
                                    {org.role && <p className="t-label ev-organizer-role">{org.role}</p>}
                                    <h3 className="ev-organizer-name">{org.name || 'Organiser'}</h3>
                                  </div>
                                  {(orgMail || orgTel || orgUrl) && (
                                    <dl className="ev-organizer-meta">
                                      {orgMail && (
                                        <div>
                                          <dt className="t-label">Email</dt>
                                          <dd>
                                            <a href={orgMail} className="ev-inline-link ev-inline-mail">{org.email}</a>
                                          </dd>
                                        </div>
                                      )}
                                      {orgTel && (
                                        <div>
                                          <dt className="t-label">Contact</dt>
                                          <dd>
                                            <a href={orgTel} className="ev-inline-link">{org.phone}</a>
                                          </dd>
                                        </div>
                                      )}
                                      {orgUrl && (
                                        <div>
                                          <dt className="t-label">Link</dt>
                                          <dd>
                                            <a href={orgUrl} target="_blank" rel="noopener noreferrer" className="ev-inline-link">
                                              {cleanLinkLabel(orgUrl)}
                                            </a>
                                          </dd>
                                        </div>
                                      )}
                                    </dl>
                                  )}
                                </li>
                              )
                            })}
                          </ul>
                        )}
                      </div>
                    </Reveal>
                  )}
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
