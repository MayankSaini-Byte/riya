import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { Confirm } from './fields'
import {
  CALLOUT_INTENTS,
  CODE_LANGUAGES,
  TEXT_STYLES,
  blankCalloutBlock,
  blankCodeBlock,
  blankQuizBlock,
  blankTextBlock,
  blockToText,
  isCalloutBlock,
  isCodeBlock,
  isQuizBlock,
  isTextBlock,
  randomKey,
  summarize,
  textToBlock,
  withList,
} from './portableText'

// The article body, in two views.
//
// Write — the default. Blocks flow down the page in reading typography, the
// way the article will look. Enter starts a new paragraph, Backspace on an
// empty one removes it, and "## ", "### ", "> " and "```" turn a paragraph
// into a heading, subheading, quote or code block as you type.
//
// Outline — every block as one line, with a search box, for finding your way
// round a long article and reordering it.
//
// In both, a block is only rewritten when it is actually edited, so an article
// that is merely opened is saved back exactly as it was.

const STYLE_LABEL = Object.fromEntries(TEXT_STYLES.map(style => [style.value, style.label]))
const SHORTCUTS = [
  { prefix: '### ', style: 'h3' },
  { prefix: '## ', style: 'h2' },
  { prefix: '# ', style: 'h1' },
  { prefix: '> ', style: 'blockquote' },
]

function kindOf(block) {
  if (isQuizBlock(block)) return { tone: 'quiz', label: block.kind === 'multiple' ? 'Quiz · multi' : 'Quiz' }
  if (isCalloutBlock(block)) {
    return { tone: 'callout', label: CALLOUT_INTENTS.find(i => i.value === block.intent)?.label || 'Callout' }
  }
  if (isTextBlock(block) && block.listItem) {
    return { tone: 'list', label: block.listItem === 'number' ? 'Numbered' : 'Bullet' }
  }
  if (isCodeBlock(block)) return { tone: 'code', label: block.language || 'Code' }
  if (isTextBlock(block)) {
    const style = block.style || 'normal'
    // An unfamiliar style is named as it is, never passed off as a paragraph.
    return { tone: style, label: STYLE_LABEL[style] || style }
  }
  return { tone: 'other', label: block?._type || 'Block' }
}

/** A textarea that grows to fit its text, so a paragraph reads as a paragraph. */
function AutoText({ inputRef, value, ...props }) {
  const own = useRef(null)
  const setRef = (el) => {
    own.current = el
    if (typeof inputRef === 'function') inputRef(el)
  }
  useLayoutEffect(() => {
    const el = own.current
    if (!el) return
    el.style.height = '0px'
    el.style.height = `${el.scrollHeight}px`
  }, [value])
  return <textarea ref={setRef} rows={1} value={value} {...props} />
}

/* ── Shared block editors ──────────────────────────────────────────────── */

function CodeFields({ block, readOnly, onReplace, inputRef }) {
  const known = CODE_LANGUAGES.includes(block.language)
  return (
    <div className="awrite-code">
      <div className="awrite-code-head">
        {CODE_LANGUAGES.map(language => (
          <button
            key={language}
            type="button"
            className={`awrite-chip${block.language === language ? ' is-on' : ''}`}
            disabled={readOnly}
            onClick={() => onReplace({ ...block, language })}
          >
            {language}
          </button>
        ))}
        {!known && block.language && <span className="awrite-chip is-on">{block.language}</span>}
      </div>
      <AutoText
        inputRef={inputRef}
        className="awrite-code-text"
        value={block.code || ''}
        disabled={readOnly}
        spellCheck={false}
        placeholder="# Paste or write the code sample — it is shown, never run"
        onChange={event => onReplace({ ...block, code: event.target.value })}
        onKeyDown={event => {
          // Tab indents inside a code block instead of leaving the field.
          if (event.key !== 'Tab' || readOnly) return
          event.preventDefault()
          const el = event.currentTarget
          const { selectionStart: start, selectionEnd: end, value } = el
          onReplace({ ...block, code: `${value.slice(0, start)}    ${value.slice(end)}` })
          requestAnimationFrame(() => { el.selectionStart = el.selectionEnd = start + 4 })
        }}
      />
    </div>
  )
}

function QuizFields({ block, readOnly, onReplace }) {
  const options = Array.isArray(block.options) ? block.options : []
  const multiple = block.kind === 'multiple'
  const correct = options.filter(option => option.correct).length

  const setOptions = (next) => onReplace({ ...block, options: next })
  const setOption = (index, patch) => setOptions(options.map((option, i) => (i === index ? { ...option, ...patch } : option)))
  const markCorrect = (index) => {
    if (multiple) setOption(index, { correct: !options[index].correct })
    else setOptions(options.map((option, i) => ({ ...option, correct: i === index })))
  }
  const setKind = (kind) => {
    if (kind === block.kind) return
    let next = options
    if (kind === 'single') {
      // "Pick one" can only have one right answer; keep the first.
      let kept = false
      next = options.map(option => {
        if (option.correct && !kept) { kept = true; return option }
        return { ...option, correct: false }
      })
    }
    onReplace({ ...block, kind, options: next })
  }

  return (
    <div className="awrite-quiz">
      <div className="awrite-quiz-head">
        <span className="awrite-quiz-label">Quick check</span>
        <div className="awrite-quiz-kinds" role="radiogroup" aria-label="Question type">
          {[['single', 'Pick one'], ['multiple', 'Select all that apply']].map(([value, label]) => (
            <button
              key={value}
              type="button"
              role="radio"
              aria-checked={(block.kind || 'single') === value}
              className={`awrite-chip${(block.kind || 'single') === value ? ' is-on' : ''}`}
              disabled={readOnly}
              onClick={() => setKind(value)}
            >
              {label}
            </button>
          ))}
        </div>
      </div>

      <AutoText
        className="awrite-quiz-question"
        value={block.question || ''}
        disabled={readOnly}
        placeholder="Ask the question…"
        onChange={event => onReplace({ ...block, question: event.target.value })}
      />

      <ol className="awrite-quiz-options">
        {options.map((option, index) => (
          <li key={option._key || index} className={option.correct ? 'is-correct' : ''}>
            <button
              type="button"
              role={multiple ? 'checkbox' : 'radio'}
              aria-checked={Boolean(option.correct)}
              aria-label={option.correct ? 'Marked correct' : 'Mark as correct'}
              title={option.correct ? 'Correct answer' : 'Mark as correct'}
              className={`awrite-quiz-mark${multiple ? ' is-box' : ''}`}
              disabled={readOnly}
              onClick={() => markCorrect(index)}
            />
            <input
              className="awrite-quiz-option"
              value={option.text || ''}
              disabled={readOnly}
              placeholder={`Option ${index + 1}`}
              onChange={event => setOption(index, { text: event.target.value })}
            />
            {!readOnly && options.length > 2 && (
              <button
                type="button"
                className="awrite-quiz-remove"
                aria-label={`Remove option ${index + 1}`}
                onClick={() => setOptions(options.filter((_, i) => i !== index))}
              >
                &times;
              </button>
            )}
          </li>
        ))}
      </ol>
      {!readOnly && options.length < 6 && (
        <button
          type="button"
          className="awrite-quiz-add"
          onClick={() => setOptions([...options, { _key: randomKey(), text: '', correct: false }])}
        >
          + Add option
        </button>
      )}

      <AutoText
        className="awrite-quiz-explain"
        value={block.explanation || ''}
        disabled={readOnly}
        placeholder="Why that's the answer — shown after they check, right or wrong."
        onChange={event => onReplace({ ...block, explanation: event.target.value })}
      />

      <p className={`awrite-quiz-status${correct ? '' : ' is-warn'}`}>
        {correct
          ? `${correct} correct ${correct === 1 ? 'answer' : 'answers'} marked — click the circle${multiple ? 's' : ''} to change.`
          : 'No correct answer marked yet. Click the circle beside the right option.'}
      </p>
    </div>
  )
}

function CalloutFields({ block, readOnly, onReplace, inputRef }) {
  return (
    <div className={`awrite-callout is-${block.intent || 'info'}`}>
      <div className="awrite-callout-head" role="radiogroup" aria-label="Callout type">
        {CALLOUT_INTENTS.map(intent => (
          <button
            key={intent.value}
            type="button"
            role="radio"
            aria-checked={(block.intent || 'info') === intent.value}
            className={`awrite-chip${(block.intent || 'info') === intent.value ? ' is-on' : ''}`}
            disabled={readOnly}
            onClick={() => onReplace({ ...block, intent: intent.value })}
          >
            {intent.label}
          </button>
        ))}
      </div>
      <AutoText
        inputRef={inputRef}
        className="awrite-callout-text"
        value={block.text || ''}
        disabled={readOnly}
        placeholder="A short aside — one or two sentences the reader shouldn't miss."
        onChange={event => onReplace({ ...block, text: event.target.value })}
      />
    </div>
  )
}

/**
 * A text block in Write mode. It keeps its own draft so the cursor never jumps,
 * and re-reads the block only when something outside it (a merge, an undo of
 * a style) has changed what it holds.
 */
function TextBlock({ block, index, number, readOnly, ops, register, onActivate }) {
  const external = blockToText(block)
  const [draft, setDraft] = useState(external)
  const emitted = useRef(external)
  if (external !== emitted.current) {
    emitted.current = external
    setDraft(external)
  }
  const style = block.style || 'normal'
  const listItem = block.listItem || null
  const elRef = useRef(null)

  const emit = (text, nextStyle = style) => {
    setDraft(text)
    const next = textToBlock(text, nextStyle, block)
    emitted.current = blockToText(next)
    ops.replace(index, next)
  }

  const setList = (kind, text = draft) => {
    setDraft(text)
    const next = withList(textToBlock(text, style, block), kind)
    emitted.current = blockToText(next)
    ops.replace(index, next)
  }

  const handleChange = (event) => {
    const text = event.target.value
    if (style === 'normal' && !listItem) {
      if (text === '```') { ops.replace(index, blankCodeBlock(), { focus: 'start' }); return }
      // "- " or "* " starts a bulleted list, "1. " a numbered one.
      if (/^[-*] /.test(text) && !/^[-*] /.test(draft)) { setList('bullet', text.slice(2)); return }
      if (text.startsWith('1. ') && !draft.startsWith('1. ')) { setList('number', text.slice(3)); return }
      const shortcut = SHORTCUTS.find(s => text.startsWith(s.prefix) && !draft.startsWith(s.prefix))
      if (shortcut) { emit(text.slice(shortcut.prefix.length), shortcut.style); return }
    }
    emit(text)
  }

  const handleKeyDown = (event) => {
    const el = event.currentTarget
    const atStart = el.selectionStart === 0 && el.selectionEnd === 0
    const atEnd = el.selectionStart === el.value.length && el.selectionEnd === el.value.length

    if (event.key === 'Enter' && !event.shiftKey && !event.nativeEvent.isComposing) {
      event.preventDefault()
      // Enter on an empty list item ends the list, as it does everywhere else.
      if (listItem && !el.value.trim()) { setList(null, ''); return }
      const before = el.value.slice(0, el.selectionStart)
      const after = el.value.slice(el.selectionEnd)
      // The next item of a list is another item; after anything else, a paragraph.
      const tail = listItem
        ? { ...textToBlock(after, 'normal'), listItem, level: block.level || 1 }
        : textToBlock(after, 'normal')
      ops.split(index, textToBlock(before, style, block), tail)
      return
    }
    if (event.key === 'Backspace' && atStart && listItem) {
      // First Backspace at the start of a list item takes it out of the list.
      event.preventDefault()
      setList(null)
      return
    }
    if (event.key === 'Backspace' && atStart) {
      if (style !== 'normal' && draft) {
        // First Backspace on a heading turns it back into a paragraph.
        event.preventDefault()
        emit(draft, 'normal')
        return
      }
      if (ops.mergeBack(index, draft)) event.preventDefault()
      return
    }
    if (event.key === 'ArrowUp' && atStart) { if (ops.focusSibling(index, -1)) event.preventDefault(); return }
    if (event.key === 'ArrowDown' && atEnd) { if (ops.focusSibling(index, 1)) event.preventDefault() }
  }

  const placeholder = {
    normal: index === 0 ? 'Start writing — type "## " for a heading, "```" for code' : 'Write…',
    h1: 'Large heading', h2: 'Heading', h3: 'Subheading', blockquote: 'A line worth quoting',
  }[style] || 'Write…'

  const field = (
    <AutoText
      inputRef={el => { elRef.current = el; register(block._key, el) }}
      className={`awrite-text is-${style}`}
      value={draft}
      disabled={readOnly}
      placeholder={listItem ? 'List item' : placeholder}
      onChange={handleChange}
      onKeyDown={handleKeyDown}
      onFocus={() => onActivate({
        key: block._key,
        el: elRef.current,
        style,
        listItem,
        setText: text => emit(text),
        setStyle: next => emit(draft, next),
        setList: kind => setList(kind === listItem ? null : kind),
      })}
    />
  )

  if (!listItem) return field
  return (
    <div className="awrite-li" style={{ '--level': block.level || 1 }}>
      <span className="awrite-li-mark" aria-hidden="true">{listItem === 'number' ? `${number || 1}.` : '•'}</span>
      {field}
    </div>
  )
}

/* ── The editor ────────────────────────────────────────────────────────── */

export default function BodyEditor({ value, onChange, readOnly }) {
  const blocks = Array.isArray(value) ? value : []
  const [mode, setMode] = useState('write')
  const [openKey, setOpenKey] = useState(null)
  const [query, setQuery] = useState('')
  const [active, setActive] = useState(null)       // the text block the formatting tools act on
  const [currentKey, setCurrentKey] = useState(null) // whichever block you are in, of any kind
  const [focusRequest, setFocusRequest] = useState(null)
  const fields = useRef(new Map())

  const register = (key, el) => {
    if (el) fields.current.set(key, el)
    else fields.current.delete(key)
  }

  // Focus is applied after the render that created the block it points at.
  useEffect(() => {
    if (!focusRequest) return
    const el = fields.current.get(focusRequest.key)
    // Refs are attached before effects run, so a missing field means the block
    // has none to focus (a quiz); drop the request rather than keep it pending.
    if (!el) { setFocusRequest(null); return }
    el.focus()
    const pos = focusRequest.pos === 'end' ? el.value.length : focusRequest.pos ?? 0
    el.setSelectionRange(pos, pos)
    setFocusRequest(null)
  }, [focusRequest, blocks])

  const commit = (next) => onChange(next)

  const ops = {
    replace(index, block, options) {
      commit(blocks.map((b, i) => (i === index ? block : b)))
      if (options?.focus) setFocusRequest({ key: block._key, pos: options.focus === 'end' ? 'end' : 0 })
    },
    insert(index, block) {
      const next = [...blocks]
      next.splice(index, 0, block)
      commit(next)
      setOpenKey(block._key)
      setFocusRequest({ key: block._key, pos: 0 })
    },
    split(index, head, tail) {
      const next = [...blocks]
      next.splice(index, 1, head, tail)
      commit(next)
      setFocusRequest({ key: tail._key, pos: 0 })
    },
    remove(index) {
      commit(blocks.filter((_, i) => i !== index))
    },
    move(index, direction) {
      const target = index + direction
      if (target < 0 || target >= blocks.length) return
      const next = [...blocks]
      ;[next[index], next[target]] = [next[target], next[index]]
      commit(next)
      // A moved node can drop focus; put it back on the block that moved.
      setFocusRequest({ key: blocks[index]._key, pos: 'end' })
    },
    /** Backspace at the start of a block. Returns true if it handled it. */
    mergeBack(index, text) {
      if (index === 0) return false
      const previous = blocks[index - 1]
      if (isTextBlock(previous)) {
        const head = blockToText(previous)
        const merged = textToBlock(head + text, previous.style, previous)
        const next = [...blocks]
        next.splice(index - 1, 2, merged)
        commit(next)
        setFocusRequest({ key: previous._key, pos: head.length })
        return true
      }
      if (!text) {
        // Nothing to carry over: drop the empty block under a code or quiz.
        commit(blocks.filter((_, i) => i !== index))
        return true
      }
      return false
    },
    focusSibling(index, direction) {
      for (let i = index + direction; i >= 0 && i < blocks.length; i += direction) {
        if (fields.current.has(blocks[i]._key)) {
          setFocusRequest({ key: blocks[i]._key, pos: direction < 0 ? 'end' : 0 })
          return true
        }
      }
      return false
    },
  }

  const currentIndex = currentKey ? blocks.findIndex(b => b._key === currentKey) : -1
  const insertPoint = currentIndex >= 0 ? currentIndex + 1 : blocks.length
  const plural = (n, word, many = `${word}s`) => `${n} ${n === 1 ? word : many}`

  // Wrap the selection in the active text block with a formatting marker.
  const wrap = (left, right = left, fallback = 'text') => {
    if (!active?.el || readOnly) return
    const el = active.el
    const start = el.selectionStart
    const end = el.selectionEnd
    const selected = el.value.slice(start, end) || fallback
    active.setText(`${el.value.slice(0, start)}${left}${selected}${right}${el.value.slice(end)}`)
    requestAnimationFrame(() => {
      el.focus()
      el.setSelectionRange(start + left.length, start + left.length + selected.length)
    })
  }

  // The number shown on each numbered list item: counted per level, and
  // restarted whenever something that isn't a list item breaks the run.
  const numbers = []
  let run = {}
  blocks.forEach((block, i) => {
    if (isTextBlock(block) && block.listItem === 'number') {
      const level = block.level || 1
      run[level] = (run[level] || 0) + 1
      for (const deeper of Object.keys(run)) if (Number(deeper) > level) delete run[deeper]
      numbers[i] = run[level]
    } else if (!(isTextBlock(block) && block.listItem)) {
      run = {}
    }
  })

  const counts = blocks.reduce((acc, block) => {
    if (isQuizBlock(block)) acc.quiz += 1
    else if (isCodeBlock(block)) acc.code += 1
    else if (isTextBlock(block) && /^h[1-3]$/.test(block.style || '')) acc.headings += 1
    return acc
  }, { headings: 0, code: 0, quiz: 0 })
  const words = blocks.reduce((n, block) => (
    isTextBlock(block) ? n + blockToText(block).split(/\s+/).filter(Boolean).length : n
  ), 0)

  return (
    <div className={`abody is-${mode}`}>
      <div className="abody-bar">
        <div className="awrite-modes" role="tablist" aria-label="Editor view">
          {[['write', 'Write'], ['outline', 'Outline']].map(([value, label]) => (
            <button
              key={value}
              type="button"
              role="tab"
              aria-selected={mode === value}
              className={`awrite-mode${mode === value ? ' is-on' : ''}`}
              onClick={() => setMode(value)}
            >
              {label}
            </button>
          ))}
        </div>
        <p className="abody-stats">
          {plural(words, 'word')} · {Math.max(1, Math.round(words / 220))} min read · {plural(counts.headings, 'section')} · {plural(counts.code, 'code sample')} · {plural(counts.quiz, 'quiz', 'quizzes')}
        </p>
      </div>

      {mode === 'write' && !readOnly && (
        <div className="awrite-toolbar" role="toolbar" aria-label="Formatting">
          <select
            className="awrite-style-select"
            aria-label="Block style"
            value={active?.style || 'normal'}
            disabled={!active}
            onChange={event => active?.setStyle(event.target.value)}
          >
            {TEXT_STYLES.map(style => <option key={style.value} value={style.value}>{style.label}</option>)}
          </select>
          <span className="awrite-sep" aria-hidden="true" />
          {/* onMouseDown keeps the text selection while the button is pressed. */}
          <button type="button" className="awrite-tool is-bold" title="Bold" disabled={!active} onMouseDown={e => e.preventDefault()} onClick={() => wrap('**')}>B</button>
          <button type="button" className="awrite-tool is-italic" title="Italic" disabled={!active} onMouseDown={e => e.preventDefault()} onClick={() => wrap('*')}>I</button>
          <button type="button" className="awrite-tool is-mono" title="Inline code" disabled={!active} onMouseDown={e => e.preventDefault()} onClick={() => wrap('`', '`', 'code')}>{'</>'}</button>
          <button type="button" className="awrite-tool" title="Link" disabled={!active} onMouseDown={e => e.preventDefault()} onClick={() => wrap('[', '](https://)', 'link text')}>Link</button>
          <span className="awrite-sep" aria-hidden="true" />
          <button type="button" className={`awrite-tool${active?.listItem === 'bullet' ? ' is-on' : ''}`} title="Bulleted list (or type - )" aria-pressed={active?.listItem === 'bullet'} disabled={!active} onMouseDown={e => e.preventDefault()} onClick={() => active?.setList('bullet')}>• List</button>
          <button type="button" className={`awrite-tool${active?.listItem === 'number' ? ' is-on' : ''}`} title="Numbered list (or type 1. )" aria-pressed={active?.listItem === 'number'} disabled={!active} onMouseDown={e => e.preventDefault()} onClick={() => active?.setList('number')}>1. List</button>
          <span className="awrite-sep" aria-hidden="true" />
          <button type="button" className="awrite-tool" onMouseDown={e => e.preventDefault()} onClick={() => ops.insert(insertPoint, blankCodeBlock())}>+ Code</button>
          <button type="button" className="awrite-tool" onMouseDown={e => e.preventDefault()} onClick={() => ops.insert(insertPoint, blankCalloutBlock())}>+ Callout</button>
          <button type="button" className="awrite-tool" onMouseDown={e => e.preventDefault()} onClick={() => ops.insert(insertPoint, blankQuizBlock())}>+ Quiz</button>
          {/* The block you're in can be moved or deleted from here, on any
              screen — nothing has to float over the text to offer it. */}
          <span className="awrite-sep" aria-hidden="true" />
          <button type="button" className="awrite-tool" title="Move block up" aria-label="Move block up" disabled={currentIndex <= 0} onMouseDown={e => e.preventDefault()} onClick={() => ops.move(currentIndex, -1)}>&uarr;</button>
          <button type="button" className="awrite-tool" title="Move block down" aria-label="Move block down" disabled={currentIndex < 0 || currentIndex >= blocks.length - 1} onMouseDown={e => e.preventDefault()} onClick={() => ops.move(currentIndex, 1)}>&darr;</button>
          <Confirm
            className="awrite-tool is-danger"
            disabled={currentIndex < 0}
            confirmLabel="Delete block"
            onConfirm={() => { ops.remove(currentIndex); setCurrentKey(null); setActive(null) }}
          >
            Delete
          </Confirm>
        </div>
      )}

      {mode === 'write' ? (
        <div className="awrite-page">
          {blocks.length === 0 && !readOnly && (
            <button type="button" className="awrite-start" onClick={() => ops.insert(0, blankTextBlock())}>
              Start writing
            </button>
          )}
          {blocks.map((block, index) => {
            const kind = kindOf(block)
            return (
              <div
                key={block._key || index}
                className={`awrite-block is-${kind.tone}${currentKey === block._key ? ' is-current' : ''}`}
                onFocusCapture={() => {
                  setCurrentKey(block._key)
                  // Formatting tools only make sense in prose.
                  if (!isTextBlock(block)) setActive(null)
                }}
              >
                {!readOnly && (
                  <div className="awrite-gutter" title={kind.label}>
                    <button type="button" aria-label={`Move ${kind.label} up`} title="Move up" disabled={index === 0} onClick={() => ops.move(index, -1)}>&uarr;</button>
                    <button type="button" aria-label={`Move ${kind.label} down`} title="Move down" disabled={index === blocks.length - 1} onClick={() => ops.move(index, 1)}>&darr;</button>
                  </div>
                )}
                {isTextBlock(block) && (
                  <TextBlock block={block} index={index} number={numbers[index]} readOnly={readOnly} ops={ops} register={register} onActivate={setActive} />
                )}
                {isCodeBlock(block) && (
                  <CodeFields block={block} readOnly={readOnly} inputRef={el => register(block._key, el)} onReplace={next => ops.replace(index, next)} />
                )}
                {isCalloutBlock(block) && (
                  <CalloutFields block={block} readOnly={readOnly} inputRef={el => register(block._key, el)} onReplace={next => ops.replace(index, next)} />
                )}
                {isQuizBlock(block) && (
                  <QuizFields block={block} readOnly={readOnly} onReplace={next => ops.replace(index, next)} />
                )}
                {!isTextBlock(block) && !isCodeBlock(block) && !isQuizBlock(block) && !isCalloutBlock(block) && (
                  <p className="awrite-other">
                    A <code>{block?._type}</code> block — kept exactly as it is. You can move or delete it.
                  </p>
                )}
              </div>
            )
          })}
          {blocks.length > 0 && !readOnly && (
            <div className="awrite-end">
              <button type="button" onClick={() => ops.insert(blocks.length, blankTextBlock())}>+ Paragraph</button>
              <button type="button" onClick={() => ops.insert(blocks.length, blankTextBlock('h2'))}>+ Heading</button>
              <button type="button" onClick={() => ops.insert(blocks.length, blankCodeBlock())}>+ Code</button>
              <button type="button" onClick={() => ops.insert(blocks.length, blankCalloutBlock())}>+ Callout</button>
              <button type="button" onClick={() => ops.insert(blocks.length, blankQuizBlock())}>+ Quiz</button>
            </div>
          )}
        </div>
      ) : (
        <Outline
          blocks={blocks}
          readOnly={readOnly}
          ops={ops}
          openKey={openKey}
          setOpenKey={setOpenKey}
          query={query}
          setQuery={setQuery}
          onWrite={key => { setMode('write'); setFocusRequest({ key, pos: 0 }) }}
        />
      )}
    </div>
  )
}

/* ── Outline ───────────────────────────────────────────────────────────── */

function Outline({ blocks, readOnly, ops, openKey, setOpenKey, query, setQuery, onWrite }) {
  const needle = query.trim().toLowerCase()
  return (
    <>
      <input
        className="actrl abody-find"
        type="search"
        value={query}
        placeholder="Find a block…"
        aria-label="Find a block"
        onChange={event => setQuery(event.target.value)}
      />
      <ol className="abody-list">
        {blocks.map((block, index) => {
          const kind = kindOf(block)
          const summary = summarize(block)
          if (needle && !summary.toLowerCase().includes(needle)) return null
          const open = openKey === block._key
          return (
            <li key={block._key || index} className={`abody-item${open ? ' is-open' : ''}`} data-tone={kind.tone}>
              <div className="abody-row">
                <button type="button" className="abody-grip" aria-expanded={open} onClick={() => setOpenKey(open ? null : block._key)}>
                  <span className="abody-kind">{kind.label}</span>
                  <span className="abody-summary">{summary}</span>
                </button>
                {!readOnly && (
                  <div className="aarray-tools">
                    <button type="button" aria-label="Move up" disabled={index === 0} onClick={() => ops.move(index, -1)}>&uarr;</button>
                    <button type="button" aria-label="Move down" disabled={index === blocks.length - 1} onClick={() => ops.move(index, 1)}>&darr;</button>
                    <Confirm className="aarray-remove" confirmLabel="Remove" onConfirm={() => ops.remove(index)}>Remove</Confirm>
                  </div>
                )}
              </div>
              {open && (
                <div className="abody-fields">
                  {isTextBlock(block) && (
                    <button type="button" className="abody-jump" onClick={() => onWrite(block._key)}>
                      Edit this in Write view &rarr;
                    </button>
                  )}
                  {isCodeBlock(block) && <CodeFields block={block} readOnly={readOnly} onReplace={next => ops.replace(index, next)} />}
                  {isQuizBlock(block) && <QuizFields block={block} readOnly={readOnly} onReplace={next => ops.replace(index, next)} />}
                  {isCalloutBlock(block) && <CalloutFields block={block} readOnly={readOnly} onReplace={next => ops.replace(index, next)} />}
                  {!readOnly && (
                    <div className="abody-insert">
                      <span>Insert below</span>
                      <button type="button" onClick={() => ops.insert(index + 1, blankTextBlock())}>Paragraph</button>
                      <button type="button" onClick={() => ops.insert(index + 1, blankTextBlock('h2'))}>Heading</button>
                      <button type="button" onClick={() => ops.insert(index + 1, blankCodeBlock())}>Code</button>
                      <button type="button" onClick={() => ops.insert(index + 1, blankQuizBlock())}>Quiz</button>
                    </div>
                  )}
                </div>
              )}
            </li>
          )
        })}
      </ol>
    </>
  )
}
