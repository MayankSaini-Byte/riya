import { Fragment } from 'react'
import { parseDescriptionBlocks, parseInlineRuns, stripFormatting } from './eventFormat'

function renderRuns(runs, keyPrefix = 'r') {
  return runs.map((run, index) => {
    const key = `${keyPrefix}-${index}`
    if (run.type === 'text') return <Fragment key={key}>{run.text}</Fragment>
    if (run.type === 'mark') return <mark key={key} className="hl">{renderRuns(run.children, key)}</mark>
    if (run.type === 'strong') return <strong key={key}>{renderRuns(run.children, key)}</strong>
    if (run.type === 'em') return <em key={key}>{renderRuns(run.children, key)}</em>
    if (run.type === 'code') return <code key={key} className="ev-inline-code">{run.text}</code>
    if (run.type === 'link') {
      return (
        <a
          key={key}
          href={run.href}
          className={`ev-inline-link${run.isMail ? ' ev-inline-mail' : ''}`}
          {...(run.external ? { target: '_blank', rel: 'noopener noreferrer' } : {})}
        >
          {renderRuns(run.children, key)}
        </a>
      )
    }
    return null
  })
}

// Organisers customize event text with ==highlights==, **bold**, *italic*, `code`,
// [links](https://...) and [mail links](mailto:...). Everything stays React nodes
// (no HTML is ever interpreted, so typed content stays safe).
export function withHighlights(text) {
  if (typeof text !== 'string' || !text) return text
  const runs = parseInlineRuns(text)
  if (runs.length === 1 && runs[0].type === 'text') return text
  return renderRuns(runs)
}

/** Structured multi-paragraph description renderer for event overviews. */
export function FormattedText({ text, className = '' }) {
  const blocks = parseDescriptionBlocks(text)
  if (!blocks.length) return null

  return (
    <div className={`ev-formatted ${className}`.trim()}>
      {blocks.map((block, index) => {
        if (block.type === 'heading') {
          return <h3 key={index} className="ev-formatted__heading">{withHighlights(block.text)}</h3>
        }
        if (block.type === 'list') {
          return (
            <ul key={index} className="ev-formatted__list">
              {block.items.map((item, itemIndex) => (
                <li key={itemIndex}>{withHighlights(item)}</li>
              ))}
            </ul>
          )
        }
        return (
          <p key={index} className="ev-formatted__p">
            {block.lines.map((line, lineIndex) => (
              <Fragment key={lineIndex}>
                {lineIndex > 0 && <br />}
                {withHighlights(line)}
              </Fragment>
            ))}
          </p>
        )
      })}
    </div>
  )
}

/** The same text with the markers removed (for summaries, titles, alt text). */
export function stripHighlights(text) {
  return stripFormatting(text)
}
