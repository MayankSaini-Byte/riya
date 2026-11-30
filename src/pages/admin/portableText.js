// Portable Text <-> plain editable text.
//
// A mind's body is Sanity Portable Text: blocks of spans, each span carrying
// marks like `strong` or a link. Editing that as raw JSON is miserable, and
// editing it as plain text would throw the formatting away, so spans are shown
// with a small Markdown-ish syntax and parsed straight back into spans.
//
//   **bold**        -> mark "strong"
//   *italic*        -> mark "em"
//   `code`          -> mark "code"
//   [label](href)   -> a link markDef
//
// Anything the editor does not understand (an image in the body, say) is kept
// exactly as it was rather than rewritten, so opening an article in the portal
// can never quietly lose part of it.

export const TEXT_STYLES = [
  { value: 'normal', label: 'Paragraph' },
  { value: 'h1', label: 'Large heading' },
  { value: 'h2', label: 'Heading' },
  { value: 'h3', label: 'Subheading' },
  { value: 'blockquote', label: 'Quote' },
]

export const CODE_LANGUAGES = ['python', 'javascript', 'bash', 'json', 'text']

export function randomKey() {
  return Math.random().toString(36).slice(2, 14)
}

const MARK_WRAP = { strong: '**', em: '*', code: '`' }

/** True for a block this editor knows how to show as text. */
export function isTextBlock(block) {
  return block?._type === 'block' && Array.isArray(block.children)
}

export function isCodeBlock(block) {
  return block?._type === 'code'
}

/**
 * A quick check between sections: one question, its options, and why the
 * answer is the answer. `kind` is "single" (pick one) or "multiple" (pick all
 * that apply). It is not a coding problem — it asks whether the idea landed.
 */
export function isQuizBlock(block) {
  return block?._type === 'quiz'
}

export function blankQuizBlock(kind = 'single') {
  return {
    _key: randomKey(),
    _type: 'quiz',
    kind,
    question: '',
    options: [
      { _key: randomKey(), text: '', correct: true },
      { _key: randomKey(), text: '', correct: false },
      { _key: randomKey(), text: '', correct: false },
    ],
    explanation: '',
  }
}

/** Spans -> one editable string. */
export function blockToText(block) {
  if (!isTextBlock(block)) return ''
  const links = new Map(
    (block.markDefs || [])
      .filter(def => def?._type === 'link' && def._key)
      .map(def => [def._key, def.href || '']),
  )

  return (block.children || [])
    .map(span => {
      const text = span?.text ?? ''
      if (!text) return ''
      const marks = Array.isArray(span.marks) ? span.marks : []
      let out = text
      // Code wraps innermost: its content is literal, so a `**` inside a code
      // span would be read back as text rather than as bold. Then the other
      // decorators, then the link around all of it.
      const ordered = [...marks].sort((a, b) => (a === 'code' ? -1 : b === 'code' ? 1 : 0))
      for (const mark of ordered) {
        const wrap = MARK_WRAP[mark]
        if (wrap) out = `${wrap}${out}${wrap}`
      }
      const linkKey = marks.find(mark => links.has(mark))
      if (linkKey) out = `[${out}](${links.get(linkKey)})`
      return out
    })
    .join('')
}

/** One editable string -> spans plus the markDefs they reference. */
function parseSpans(text) {
  const children = []
  const markDefs = []
  let buffer = ''
  let index = 0

  const push = (value, marks) => {
    if (!value) return
    children.push({ _key: randomKey(), _type: 'span', marks, text: value })
  }
  const flush = () => { push(buffer, []); buffer = '' }

  while (index < text.length) {
    const rest = text.slice(index)

    // [label](href)
    const link = /^\[([^\]]+)\]\(([^)\s]+)\)/.exec(rest)
    if (link) {
      flush()
      const key = randomKey()
      markDefs.push({ _key: key, _type: 'link', href: link[2] })
      const inner = parseSpans(link[1])
      for (const span of inner.children) {
        children.push({ ...span, marks: [...span.marks, key] })
      }
      markDefs.push(...inner.markDefs)
      index += link[0].length
      continue
    }

    // **bold** before *italic*, so the longer token wins.
    const decorator = /^(\*\*|\*|`)([\s\S]+?)\1/.exec(rest)
    if (decorator) {
      const mark = decorator[1] === '**' ? 'strong' : decorator[1] === '*' ? 'em' : 'code'
      flush()
      if (mark === 'code') {
        push(decorator[2], ['code'])
      } else {
        const inner = parseSpans(decorator[2])
        for (const span of inner.children) {
          children.push({ ...span, marks: [...new Set([...span.marks, mark])] })
        }
        markDefs.push(...inner.markDefs)
      }
      index += decorator[0].length
      continue
    }

    buffer += text[index]
    index += 1
  }
  flush()
  return { children, markDefs }
}

/**
 * Rebuild a block from edited text. Every field this editor does not manage —
 * `listItem` and `level` on a bullet, say — is carried over from the previous
 * block untouched, so editing a list item's words cannot quietly turn it into
 * a paragraph. The key is kept too, so Sanity sees an edit, not a replacement.
 */
export function textToBlock(text, style, previous) {
  const { children, markDefs } = parseSpans(text ?? '')
  return {
    ...(previous || {}),
    _key: previous?._key || randomKey(),
    _type: 'block',
    style: style || 'normal',
    children: children.length ? children : [{ _key: randomKey(), _type: 'span', marks: [], text: '' }],
    markDefs,
  }
}

/** Put a text block into a list ("bullet" or "number"), or take it out (null). */
export function withList(block, listItem) {
  const { listItem: _drop, level: _dropLevel, ...rest } = block
  return listItem ? { ...rest, listItem, level: block.level || 1 } : rest
}

/**
 * A callout: a short aside set off from the prose — a tip, a warning, or a
 * "you've got it" moment. `intent` is "info", "warning" or "success".
 */
export function isCalloutBlock(block) {
  return block?._type === 'callout'
}

export function blankCalloutBlock(intent = 'info') {
  return { _key: randomKey(), _type: 'callout', intent, text: '' }
}

export const CALLOUT_INTENTS = [
  { value: 'info', label: 'Tip' },
  { value: 'warning', label: 'Watch out' },
  { value: 'success', label: 'Key point' },
]

export function blankTextBlock(style = 'normal') {
  return textToBlock('', style)
}

export function blankCodeBlock(language = 'python') {
  return { _key: randomKey(), _type: 'code', language, code: '' }
}

/** A one-line description for a collapsed row in the editor. */
export function summarize(block) {
  if (isQuizBlock(block)) {
    const question = String(block.question || '').trim()
    return question ? question.slice(0, 80) : 'Untitled question'
  }
  if (isCalloutBlock(block)) {
    const text = String(block.text || '').trim()
    return text ? text.slice(0, 80) : 'Empty'
  }
  if (isCodeBlock(block)) {
    const firstLine = String(block.code || '').split('\n').find(line => line.trim()) || 'Empty'
    return `${block.language || 'code'} — ${firstLine.slice(0, 60)}`
  }
  if (isTextBlock(block)) {
    const text = blockToText(block).trim()
    return text ? text.slice(0, 80) : 'Empty'
  }
  return `${block?._type || 'Unknown'} block (kept as-is)`
}
