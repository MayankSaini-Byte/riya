import { Routes, Route, Navigate, useLocation } from 'react-router-dom'
import { Suspense, lazy, useEffect } from 'react'
import Navbar from './components/Navbar'
import Footer from './components/Footer'
import SmoothScroll from './components/SmoothScroll'
import PublicAnnouncements from './components/PublicAnnouncements'
import { DomReadyProvider, RouteTransition, UiThemeWatcher, installEnvClasses } from './motion'
import { SitePagesProvider, useSitePages } from './lib/siteSettings'

import Hero from './pages/Hero'
import Minds from './pages/Minds'
import Events from './pages/Events'
import BuildInPublic from './pages/BuildInPublic'
import BuildInPublicProject from './pages/BuildInPublicProject'
import NotFound from './pages/NotFound'

// The admin portal (editors, CodeMirror) never loads on public pages.
const AdminPortal = lazy(() => import('./pages/AdminPortal'))
// The reader pulls in CodeMirror; load it only when an article opens.
const MindDetail = lazy(() => import('./pages/MindDetail'))

installEnvClasses()

function SiteRoutes({ location }) {
  // Sections an admin has hidden answer with the not-found page.
  const pages = useSitePages()
  const gate = (shown, element) => (shown ? element : <NotFound />)
  return (
    <Routes location={location}>
      <Route path="/" element={<Hero />} />
      <Route path="/minds" element={gate(pages.showMinds, <Minds />)} />
      <Route path="/minds/:slug" element={gate(pages.showMinds, <MindDetail />)} />
      <Route path="/events" element={gate(pages.showEvents, <Events />)} />
      <Route path="/events/:eventId" element={gate(pages.showEvents, <Events />)} />
      <Route path="/events/:eventId/problems" element={gate(pages.showEvents, <Events tab="problems" />)} />
      <Route path="/events/:eventId/results" element={gate(pages.showEvents, <Events tab="results" />)} />
      <Route path="/build-in-public" element={gate(pages.showBuildInPublic, <BuildInPublic />)} />
      <Route path="/build-in-public/:projectId" element={gate(pages.showBuildInPublic, <BuildInPublicProject />)} />
      <Route path="/blitz" element={<Navigate to="/build-in-public" replace />} />
      <Route path="/blitz/:slug" element={<Navigate to="/build-in-public" replace />} />
      <Route path="*" element={<NotFound />} />
    </Routes>
  )
}

function PublicSite() {
  // The shell follows the displayed page (not the pending one), so the nav
  // and footer swap together with the page at the midpoint of the fade.
  return (
    <SmoothScroll>
      <SitePagesProvider>
      <DomReadyProvider>
        <UiThemeWatcher />
        <RouteTransition
          outside={(displayed) => (
            <>
              {!displayed.pathname.startsWith('/minds/') && <Navbar />}
              <PublicAnnouncements />
            </>
          )}
        >
          {(displayed) => (
            <>
              <Suspense fallback={<div className="page" style={{ minHeight: '100vh' }} />}>
                <SiteRoutes location={displayed} />
              </Suspense>
              {!displayed.pathname.startsWith('/minds/') && <Footer />}
            </>
          )}
        </RouteTransition>
      </DomReadyProvider>
      </SitePagesProvider>
    </SmoothScroll>
  )
}

function App() {
  const location = useLocation()
  const isAdmin = location.pathname.startsWith('/kazi_binary_admins')

  useEffect(() => {
    document.documentElement.classList.toggle('is-admin', isAdmin)
    // The admin portal keeps its own typeface (Inter); load it only there.
    if (isAdmin && !document.getElementById('admin-font')) {
      const link = document.createElement('link')
      link.id = 'admin-font'
      link.rel = 'stylesheet'
      link.href = 'https://fonts.googleapis.com/css2?family=Inter:wght@300..800&display=swap'
      document.head.appendChild(link)
    }
  }, [isAdmin])

  if (isAdmin) {
    return (
      <SmoothScroll disabled>
        <Suspense fallback={null}>
          <Routes>
            <Route path="/kazi_binary_admins/*" element={<AdminPortal />} />
          </Routes>
        </Suspense>
      </SmoothScroll>
    )
  }
  return <PublicSite />
}

export default App
