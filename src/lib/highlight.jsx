// Organisers mark important words in event text with ==double equals==.
// This turns those spans into <mark> elements; everything else stays plain
// text (no HTML is ever interpreted, so typed content stays safe).
const PATTERN = /==([^=\n]+?)==/g

export function withHighlights(text) {
  if (typeof text !== 'string' || !text.includes('==')) return text
  const out = []
  let last = 0
  let match
  PATTERN.lastIndex = 0
  while ((match = PATTERN.exec(text)) !== null) {
    if (match.index > last) out.push(text.slice(last, match.index))
    out.push(<mark key={match.index} className="hl">{match[1]}</mark>)
    last = match.index + match[0].length
  }
  if (last < text.length) out.push(text.slice(last))
  return out
}

/** The same text with the markers removed (for summaries, titles, alt text). */
export function stripHighlights(text) {
  return typeof text === 'string' ? text.replace(PATTERN, '$1') : text
}
