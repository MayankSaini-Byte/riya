import { useCallback, useEffect, useState } from 'react'
import { Switch } from './fields'
import { SETTINGS_ID, TOGGLEABLE_PAGES, normalizePages } from '../../lib/siteSettings'

// Super Admin panel: switch whole sections of the public site on or off.
// Hidden pages disappear from the menu, footer and home page, and their
// URLs show the not-found page. Stored as one Sanity document.
export default function SitePages({ request, say }) {
  const [saved, setSaved] = useState(null)   // last stored values
  const [draft, setDraft] = useState(null)
  const [exists, setExists] = useState(false)
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)

  const load = useCallback(async () => {
    setLoading(true)
    try {
      const result = await request('/api/admin/content?type=siteSettings')
      const doc = (result.documents || []).find(item => item._id === SETTINGS_ID)
      const pages = normalizePages(doc)
      setExists(Boolean(doc))
      setSaved(pages)
      setDraft(pages)
    } catch (reason) {
      say(reason.message, 'stop')
    } finally {
      setLoading(false)
    }
  }, [request, say])

  useEffect(() => { load() }, [load])

  const dirty = Boolean(draft && saved) && TOGGLEABLE_PAGES.some(p => draft[p.key] !== saved[p.key])

  const save = async () => {
    setSaving(true)
    try {
      const body = { _type: 'siteSettings', ...draft }
      if (exists) {
        await request(`/api/admin/content?type=siteSettings&id=${SETTINGS_ID}`, { method: 'PUT', body: JSON.stringify(body) })
      } else {
        await request('/api/admin/content?type=siteSettings', { method: 'POST', body: JSON.stringify({ _id: SETTINGS_ID, ...body }) })
        setExists(true)
      }
      setSaved(draft)
      const hidden = TOGGLEABLE_PAGES.filter(p => !draft[p.key]).map(p => p.label)
      say(hidden.length ? `Saved. Hidden on the site: ${hidden.join(', ')}.` : 'Saved. Every page is visible on the site.')
    } catch (reason) {
      say(reason.message, 'stop')
    } finally {
      setSaving(false)
    }
  }

  return (
    <>
      <div className="ks-head">
        <h1 className="ks-title">Site pages</h1>
        <div className="ks-head-actions">
          <button type="button" className="ks-btn ks-btn-ghost" disabled={!dirty || saving} onClick={() => setDraft(saved)}>Discard</button>
          <button type="button" className="ks-btn ks-btn-primary" disabled={!dirty || saving} onClick={save}>
            {saving ? 'Saving…' : 'Save changes'}
          </button>
        </div>
      </div>

      <p className="admin-muted site-pages-lede">
        Turn a section off to hide it from the public site. It disappears from the menu, the footer and the
        home page, and its links show the not-found page. Nothing is deleted: turn it back on at any time.
        Changes reach visitors within a minute.
      </p>

      {loading || !draft ? (
        <p className="admin-quiet">Loading page settings…</p>
      ) : (
        <ul className="site-pages-list">
          {TOGGLEABLE_PAGES.map(page => (
            <li key={page.key} className="site-pages-row">
              <div className="site-pages-text">
                <strong>{page.label}</strong>
                <span className="admin-muted">{page.note}</span>
                <code>{page.path}</code>
              </div>
              <Switch
                id={`page-${page.key}`}
                checked={draft[page.key]}
                label={draft[page.key] ? 'Shown' : 'Hidden'}
                onChange={value => setDraft(current => ({ ...current, [page.key]: value }))}
              />
            </li>
          ))}
        </ul>
      )}
    </>
  )
}
