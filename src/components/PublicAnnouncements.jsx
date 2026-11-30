import { useEffect, useState } from 'react'
import { Reveal } from '../motion'

export default function PublicAnnouncements() {
  const [announcements, setAnnouncements] = useState([])
  const [dismissed, setDismissed] = useState(() => new Set())

  useEffect(() => {
    let active = true
    fetch('/api/public/content?type=siteAnnouncement')
      .then(response => response.ok ? response.json() : null)
      .then(result => {
        if (!active) return
        const now = Date.now()
        setAnnouncements((result?.documents || []).filter(item => {
          const starts = item.startsAt ? new Date(item.startsAt).getTime() : 0
          const ends = item.endsAt ? new Date(item.endsAt).getTime() : Infinity
          return starts <= now && ends >= now
        }))
      })
      .catch(() => {})
    return () => { active = false }
  }, [])

  const visible = announcements.filter(item => !dismissed.has(item._id))
  if (!visible.length) return null
  return (
    <aside aria-label="Announcements" className="public-announcements">
      {visible.map((item, i) => (
        <Reveal key={item._id} className="public-announcement" index={i} delay={1.2} trigger="mount">
          <span className="t-label">Notice</span>
          <strong>{item.title}</strong>
          {item.body && <span>{item.body}</span>}
          <button
            type="button"
            className="public-announcement__close"
            aria-label="Dismiss announcement"
            onClick={() => setDismissed(prev => new Set(prev).add(item._id))}
          >
            ×
          </button>
        </Reveal>
      ))}
    </aside>
  )
}
