// Pure formatting parser for event descriptions, detail lines and footer notes.
// Kept free of JSX so both the React renderer and Node's test runner can use it.
//
// Supported inline syntax:
//   ==highlight==          -> highlighted span
//   **bold**               -> strong
//   *italic*               -> emphasis
//   `code`                 -> inline code (literal contents)
//   [label](url_or_mailto) -> explicit web or mailto link
//   https://..., mailto:..., or bare email@domain -> automatic clickable link

const HIGHLIGHT_RE = /^==([^=\n]+?)==/
const BOLD_RE = /^\*\*([^\n]+?)\*\*/
const ITALIC_RE = /^\*([^*\n]+?)\*/
const CODE_RE = /^`([^`\n]+?)`/
const MD_LINK_RE = /^\[([^\]]+)\]\(([^)\s]+)\)/
const AUTO_LINK_RE = /^(?:https?:\/\/[^\s<>()]+|mailto:[^\s<>()]+|[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,})/

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

/** Validates an external, mailto, tel, or site-relative href. */
export function safeHref(raw) {
  if (typeof raw !== 'string') return ''
  const value = raw.trim()
  if (!value) return ''
  if (/^(javascript|data|vbscript):/i.test(value)) return ''
  if (/^(https?:\/\/|mailto:|tel:)/i.test(value)) return value
  if (EMAIL_RE.test(value)) return `mailto:${value}`
  if (value.startsWith('/') && !value.startsWith('//')) return value
  return ''
}

/** Normalizes any organiser-supplied link (URL, mailto:, tel:, or bare email). */
export function normalizeEventLink(raw) {
  if (typeof raw !== 'string') return ''
  const value = raw.trim()
  if (!value) return ''
  if (/^(javascript|data|vbscript):/i.test(value)) return ''
  if (/^(https?:\/\/|mailto:|tel:)/i.test(value)) return value
  if (EMAIL_RE.test(value)) return `mailto:${value}`
  if (value.startsWith('/') && !value.startsWith('//')) return value
  return `https://${value}`
}

function trimTrailingPunctuation(url) {
  // Don't swallow sentence punctuation at the end of a bare URL or email.
  let clean = url
  while (/[.,;:!?)]$/.test(clean)) {
    if (clean.endsWith(')') && (clean.match(/\(/g) || []).length >= (clean.match(/\)/g) || []).length) break
    clean = clean.slice(0, -1)
  }
  return clean
}

/** Parses one line of text into a tree of plain-JS inline runs. */
export function parseInlineRuns(text) {
  if (typeof text !== 'string' || !text) return []
  const runs = []
  let buffer = ''
  let index = 0

  const flush = () => {
    if (buffer) {
      runs.push({ type: 'text', text: buffer })
      buffer = ''
    }
  }

  while (index < text.length) {
    const rest = text.slice(index)

    const linkMatch = MD_LINK_RE.exec(rest)
    if (linkMatch) {
      const href = safeHref(linkMatch[2])
      if (href) {
        flush()
        runs.push({
          type: 'link',
          href,
          isMail: href.toLowerCase().startsWith('mailto:') || href.toLowerCase().startsWith('tel:'),
          external: /^https?:/i.test(href),
          children: parseInlineRuns(linkMatch[1]),
        })
        index += linkMatch[0].length
        continue
      }
    }

    const highlightMatch = HIGHLIGHT_RE.exec(rest)
    if (highlightMatch) {
      flush()
      runs.push({ type: 'mark', children: parseInlineRuns(highlightMatch[1]) })
      index += highlightMatch[0].length
      continue
    }

    const boldMatch = BOLD_RE.exec(rest)
    if (boldMatch) {
      flush()
      runs.push({ type: 'strong', children: parseInlineRuns(boldMatch[1]) })
      index += boldMatch[0].length
      continue
    }

    const italicMatch = ITALIC_RE.exec(rest)
    if (italicMatch) {
      flush()
      runs.push({ type: 'em', children: parseInlineRuns(italicMatch[1]) })
      index += italicMatch[0].length
      continue
    }

    const codeMatch = CODE_RE.exec(rest)
    if (codeMatch) {
      flush()
      runs.push({ type: 'code', text: codeMatch[1] })
      index += codeMatch[0].length
      continue
    }

    const prevChar = index > 0 ? text[index - 1] : ''
    if (!prevChar || /[\s([{"'—–:;-]/.test(prevChar)) {
      const autoMatch = AUTO_LINK_RE.exec(rest)
      if (autoMatch) {
        const rawToken = trimTrailingPunctuation(autoMatch[0])
        const href = safeHref(rawToken)
        if (href) {
          flush()
          const label = rawToken.toLowerCase().startsWith('mailto:') ? rawToken.slice(7) : rawToken
          runs.push({
            type: 'link',
            href,
            isMail: href.toLowerCase().startsWith('mailto:'),
            external: /^https?:/i.test(href),
            children: [{ type: 'text', text: label }],
          })
          index += rawToken.length
          continue
        }
      }
    }

    buffer += text[index]
    index += 1
  }

  flush()
  return runs
}

/** Splits a multi-line description into paragraphs, headings and bullet lists. */
export function parseDescriptionBlocks(text) {
  if (typeof text !== 'string' || !text.trim()) return []
  const chunks = text.trim().split(/\r?\n\s*\r?\n/)
  const blocks = []

  for (const chunk of chunks) {
    const lines = chunk.split(/\r?\n/).map(line => line.trimEnd()).filter(Boolean)
    if (!lines.length) continue

    if (lines.length === 1 && /^#{2,3}\s+/.test(lines[0])) {
      blocks.push({ type: 'heading', text: lines[0].replace(/^#{2,3}\s+/, '') })
      continue
    }

    if (lines.every(line => /^[-*]\s+/.test(line.trim()))) {
      blocks.push({
        type: 'list',
        items: lines.map(line => line.trim().replace(/^[-*]\s+/, '')),
      })
      continue
    }

    blocks.push({ type: 'paragraph', lines })
  }

  return blocks
}

/** Strips formatting markers to produce plain text (for titles, aria labels). */
export function stripFormatting(text) {
  if (typeof text !== 'string') return text
  return text
    .replace(/\[([^\]]+)\]\(([^)\s]+)\)/g, '$1')
    .replace(/==([^=\n]+?)==/g, '$1')
    .replace(/\*\*([^\n]+?)\*\*/g, '$1')
    .replace(/\*([^*\n]+?)\*/g, '$1')
    .replace(/`([^`\n]+?)`/g, '$1')
}
