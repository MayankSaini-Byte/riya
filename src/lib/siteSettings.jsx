import { createContext, useContext, useEffect, useState } from 'react'

// Pages an admin can switch off. `key` is the field stored on the single
// Sanity document (_id "siteSettings"); a missing field means "shown", so the
// site stays fully visible until someone deliberately hides a page.
export const TOGGLEABLE_PAGES = [
  { key: 'showMinds', path: '/minds', label: 'Minds', note: 'The article archive, every article page, and the Minds section on the home page.' },
  { key: 'showEvents', path: '/events', label: 'Events', note: 'The events list, event pages, results and the Events door on the home page.' },
  { key: 'showBuildInPublic', path: '/build-in-public', label: 'Build in Public', note: 'The projects page, project pages and the Build in Public door on the home page.' },
]

export const SETTINGS_ID = 'siteSettings'

export function normalizePages(doc) {
  return Object.fromEntries(TOGGLEABLE_PAGES.map(page => [page.key, doc?.[page.key] !== false]))
}

const ALL_SHOWN = normalizePages(null)
const CACHE_KEY = 'bm-site-pages'

function readCache() {
  try {
    const cached = JSON.parse(localStorage.getItem(CACHE_KEY) || 'null')
    return cached ? normalizePages(cached) : ALL_SHOWN
  } catch {
    return ALL_SHOWN
  }
}

const SitePagesContext = createContext(ALL_SHOWN)

// Fetched once per visit. The last known answer is cached so a hidden page
// does not flash in the nav while the request is in flight; if the request
// fails the cached (or all-visible) state is kept.
export function SitePagesProvider({ children }) {
  const [pages, setPages] = useState(readCache)

  useEffect(() => {
    let active = true
    fetch('/api/public/content?type=siteSettings')
      .then(response => (response.ok ? response.json() : null))
      .then(result => {
        if (!active || !result) return
        const next = normalizePages(result.documents?.[0])
        setPages(next)
        try { localStorage.setItem(CACHE_KEY, JSON.stringify(next)) } catch { /* ignore */ }
      })
      .catch(() => {})
    return () => { active = false }
  }, [])

  return <SitePagesContext.Provider value={pages}>{children}</SitePagesContext.Provider>
}

/** { showMinds, showEvents, showBuildInPublic } — all true unless hidden. */
export function useSitePages() {
  return useContext(SitePagesContext)
}

/** Whether a site path (e.g. "/events" or "/minds/x") is currently shown. */
export function isPathShown(pages, path) {
  const page = TOGGLEABLE_PAGES.find(p => path === p.path || path.startsWith(`${p.path}/`))
  return page ? pages[page.key] : true
}
