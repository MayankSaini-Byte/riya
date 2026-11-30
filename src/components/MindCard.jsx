import { Link } from 'react-router-dom'
import { urlFor } from '../lib/sanity'
import { FlickerText, useFlicker } from '../motion'

export default function MindCard({ mind }) {
  const { title, slug, publishedAt, mainImage, authorName, categories, articleUrl, siteName, hasBody } = mind
  // Written here wins over a link elsewhere.
  const readsElsewhere = Boolean(articleUrl) && !hasBody
  const date = publishedAt
    ? new Date(publishedAt).toLocaleDateString('en-US', { year: 'numeric', month: 'short', day: 'numeric' })
    : 'Draft'
  const flicker = useFlicker()

  return (
    <Link to={`/minds/${slug?.current}`} className="mind-card" {...flicker}>
      <div className="mind-card__image media-frame" style={{ aspectRatio: '4 / 3' }}>
        {mainImage ? (
          <img src={urlFor(mainImage).auto('format').width(800).url()} alt={title} loading="lazy" />
        ) : (
          <div className="mind-card__fallback" aria-hidden="true">
            <span>{(title || 'BM').split(/\s+/).slice(0, 2).map(w => w[0]).join('')}</span>
          </div>
        )}
      </div>
      <div className="mind-card__body">
        <p className="mind-card__meta t-label">
          <span>{date}</span>
          {authorName && <span>{authorName.trim()}</span>}
        </p>
        <h3 className="mind-card__title t-h6"><FlickerText text={title} /></h3>
        {categories?.length > 0 && (
          <p className="mind-card__tags t-label">{categories.slice(0, 3).join(' / ')}</p>
        )}
        <span className="mind-card__read t-label">
          {readsElsewhere ? `Read on ${siteName || 'the web'}` : 'Read Mind'}
          <svg viewBox="0 0 20 8" width="20" height="8" fill="none" aria-hidden="true">
            <path d="M0 4h18.5M15 .5 18.5 4 15 7.5" stroke="currentColor" />
          </svg>
        </span>
      </div>
    </Link>
  )
}
