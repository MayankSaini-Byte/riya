import { useState, useEffect } from 'react'
import { useParams, Link } from 'react-router-dom'
import { motion } from 'framer-motion'
import ArticlePreview from '../components/ArticlePreview'
import MindViewer from '../components/MindViewer'
import PageTransition from '../components/PageTransition'
import { fetchMind as loadMind, fetchMinds } from '../lib/sanity'

// Up to two other minds for the end of the article, preferring ones that share
// a topic with this one, then the most recent.
function pickRelated(current, all) {
  const slug = current?.slug?.current
  const topics = new Set(Array.isArray(current?.categories) ? current.categories : [])
  return (all || [])
    .filter(other => other?.slug?.current && other.slug.current !== slug)
    .map((other, order) => ({
      other,
      order,
      shared: (other.categories || []).filter(topic => topics.has(topic)).length,
    }))
    .sort((a, b) => b.shared - a.shared || a.order - b.order)
    .slice(0, 2)
    .map(({ other }) => other)
}

export default function MindDetail() {
  const { slug } = useParams()
  const [mind, setMind] = useState(null)
  const [related, setRelated] = useState([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    // "Keep reading" moves between minds on this same route, so each change of
    // slug starts clean, and a slow earlier request can't overwrite a newer one.
    let active = true
    setLoading(true)
    setMind(null)
    setRelated([])
    Promise.all([loadMind(slug), fetchMinds().catch(() => [])])
      .then(([found, all]) => {
        if (!active) return
        setMind(found)
        setRelated(pickRelated(found, all))
      })
      .catch(err => console.error('Failed to fetch mind from Sanity:', err))
      .finally(() => { if (active) setLoading(false) })
    return () => { active = false }
  }, [slug])

  const hasBody = Array.isArray(mind?.body) && mind.body.length > 0

  return (
    <PageTransition className="page mind-detail-page" data-theme="light">
      <div className="mind-detail-container">
        <motion.nav
          className="article-topnav"
          aria-label="Minds"
          initial={{ opacity: 0, x: -12 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ duration: 0.4 }}
        >
          <Link to="/minds" className="article-topnav-link">
            <span aria-hidden="true">←</span> All minds
          </Link>
        </motion.nav>

        {loading ? (
          <div className="pdf-loading" role="status">
            <div className="spinner" />
            <p>Loading…</p>
          </div>
        ) : mind?.articleUrl && !hasBody ? (
          // A link-out card only when there is nothing written here to read.
          <ArticlePreview mind={mind} />
        ) : mind ? (
          <MindViewer mind={mind} related={related} fullWidth />
        ) : (
          <div className="mind-viewer empty-state">
            <h3>This mind isn't here</h3>
            <p>It may have been moved or unpublished.</p>
            <Link to="/minds" className="article-back-all">← All minds</Link>
          </div>
        )}
      </div>
    </PageTransition>
  )
}
