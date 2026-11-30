import React, { useState } from 'react'
import { motion } from 'framer-motion'
import { Link } from 'react-router-dom'
import './MindViewer.css'
import { PortableText } from '@portabletext/react'
import { urlFor } from '../lib/sanity'
import ScrollIndex from './ScrollIndex'
import { textToBlock } from '../pages/admin/portableText'

// Short pieces of text inside a quiz or callout use the same **bold**,
// *italic*, `code` and [link](…) as paragraphs, rendered through the article's
// own mark styles — without being wrapped in a paragraph of their own.
function Inline({ text }) {
  return <PortableText value={[textToBlock(String(text || ''), 'normal')]} components={inlineComponents} />
}

// The same text with its markers removed, for places that take plain text
// (an aria-label, say).
const plain = (text) => String(text || '').replace(/\*\*|[*`]/g, '').replace(/\[([^\]]+)\]\([^)]+\)/g, '$1')
import { FiFileText, FiCopy, FiCheck } from 'react-icons/fi'
import CodeMirror from '@uiw/react-codemirror'
import { vscodeDark } from '@uiw/codemirror-theme-vscode'
import { javascript } from '@codemirror/lang-javascript'
import { python } from '@codemirror/lang-python'

// Code in an article is there to be read, not executed. Blocks are
// syntax-highlighted and copyable; nothing is evaluated in the reader's
// browser, so there is no runtime to download and nothing to go wrong.
const LANGUAGE_LABELS = {
  js: 'JavaScript', javascript: 'JavaScript', jsx: 'JavaScript',
  ts: 'TypeScript', tsx: 'TypeScript', typescript: 'TypeScript',
  py: 'Python', python: 'Python',
  bash: 'Shell', sh: 'Shell', shell: 'Shell',
  json: 'JSON', text: 'Text',
}

function normalizeLanguage(language) {
  const key = String(language || '').toLowerCase()
  return LANGUAGE_LABELS[key] || (language ? String(language) : 'Code')
}

function getLanguageExtension(language) {
  const key = String(language || '').toLowerCase()
  if (key === 'py' || key === 'python') return [python()]
  if (['js', 'javascript', 'jsx', 'ts', 'tsx', 'typescript'].includes(key)) {
    return [javascript({ jsx: true, typescript: key.startsWith('ts') })]
  }
  return []
}

const CodeBlock = ({ value }) => {
  const [copied, setCopied] = useState(false)
  if (!value || !value.code) return null
  const code = value.code

  const handleCopy = () => {
    navigator.clipboard.writeText(code)
    setCopied(true)
    setTimeout(() => setCopied(false), 2000)
  }

  return (
    <figure className="article-code">
      <figcaption className="article-code-head">
        <span className="article-code-lang">
          {value.filename || normalizeLanguage(value.language)}
        </span>
        <button type="button" className="article-code-copy" onClick={handleCopy}>
          {copied ? <FiCheck size={13} aria-hidden="true" /> : <FiCopy size={13} aria-hidden="true" />}
          {copied ? 'Copied' : 'Copy'}
        </button>
      </figcaption>
      <CodeMirror
        value={code}
        theme={vscodeDark}
        extensions={getLanguageExtension(value.language)}
        editable={false}
        basicSetup={{
          lineNumbers: true,
          foldGutter: false,
          highlightActiveLine: false,
          highlightActiveLineGutter: false,
        }}
      />
    </figure>
  )
}

// Custom portable text components to match NextWork aesthetic
// A quick check between sections. The reader picks, then checks; every option
// is then marked right or wrong and the explanation opens, so a wrong answer
// still teaches something. It can be retried, and nothing is recorded.
const QuizBlock = ({ value }) => {
  const options = Array.isArray(value?.options) ? value.options.filter(option => option?.text) : []
  const multiple = value?.kind === 'multiple'
  const [picked, setPicked] = useState([])
  const [checked, setChecked] = useState(false)
  if (!value?.question || options.length < 2) return null

  const correctKeys = options.filter(option => option.correct).map(option => option._key)
  const isRight = checked
    && picked.length === correctKeys.length
    && picked.every(key => correctKeys.includes(key))

  const toggle = (key) => {
    if (checked) return
    if (multiple) setPicked(current => (current.includes(key) ? current.filter(k => k !== key) : [...current, key]))
    else setPicked([key])
  }

  const reset = () => { setPicked([]); setChecked(false) }

  return (
    <fieldset className={`article-quiz${checked ? (isRight ? ' is-right' : ' is-wrong') : ''}`}>
      <legend className="article-quiz-label">
        Quick check · {multiple ? 'Select all that apply' : 'Pick one'}
      </legend>
      <p className="article-quiz-question"><Inline text={value.question} /></p>

      <div className="article-quiz-options" role={multiple ? 'group' : 'radiogroup'} aria-label={plain(value.question)}>
        {options.map((option, index) => {
          const chosen = picked.includes(option._key)
          let state = ''
          if (checked && option.correct) state = 'is-correct'
          else if (checked && chosen) state = 'is-incorrect'
          return (
            <button
              key={option._key || index}
              type="button"
              role={multiple ? 'checkbox' : 'radio'}
              aria-checked={chosen}
              className={`article-quiz-option${chosen ? ' is-chosen' : ''} ${state}`.trim()}
              disabled={checked}
              onClick={() => toggle(option._key)}
            >
              <span className={`article-quiz-mark${multiple ? ' is-box' : ''}`} aria-hidden="true" />
              <span className="article-quiz-text"><Inline text={option.text} /></span>
              {checked && option.correct && <span className="article-quiz-tag">Correct</span>}
              {checked && chosen && !option.correct && <span className="article-quiz-tag">Your pick</span>}
            </button>
          )
        })}
      </div>

      <div className="article-quiz-foot" aria-live="polite">
        {!checked ? (
          <button type="button" className="article-quiz-check" disabled={!picked.length} onClick={() => setChecked(true)}>
            Check answer
          </button>
        ) : (
          <>
            <p className="article-quiz-result">
              {isRight ? 'Correct.' : multiple ? 'Not quite — check which ones you missed.' : 'Not quite.'}
              {value.explanation && <span> <Inline text={value.explanation} /></span>}
            </p>
            <button type="button" className="article-quiz-retry" onClick={reset}>Try again</button>
          </>
        )}
      </div>
    </fieldset>
  )
}

const components = {
  types: {
    quiz: QuizBlock,
    image: ({ value }) => {
      if (!value?.asset?._ref) return null
      return (
        <div className="article-image-container">
          <img
            alt={value.alt || 'Article Image'}
            loading="lazy"
            src={urlFor(value).auto('format').fit('max').width(800).url()}
            className="article-image"
          />
        </div>
      )
    },
    code: CodeBlock,
    // An aside set off from the prose. Named by its job, in the same words the
    // editor uses, so what the writer picked is what the reader sees.
    callout: ({ value }) => {
      if (!value?.text) return null
      const intent = ['info', 'warning', 'success'].includes(value.intent) ? value.intent : 'info'
      const label = { info: 'Tip', warning: 'Watch out', success: 'Key point' }[intent]
      return (
        <aside className={`article-callout is-${intent}`}>
          <span className="article-callout-label">{label}</span>
          <p><Inline text={value.text} /></p>
        </aside>
      )
    },
  },
  block: {
    h1: ({ children, value }) => <h1 id={`heading-${value._key}`} className="article-h1">{children}</h1>,
    h2: ({ children, value }) => <h2 id={`heading-${value._key}`} className="article-h2">{children}</h2>,
    h3: ({ children, value }) => <h3 id={`heading-${value._key}`} className="article-h3">{children}</h3>,
    normal: ({ children }) => <p className="article-p">{children}</p>,
    blockquote: ({ children }) => <blockquote className="article-quote">{children}</blockquote>,
  },
  marks: {
    em: ({ children }) => <em className="article-em">{children}</em>,
    strong: ({ children }) => <strong className="article-strong">{children}</strong>,
    underline: ({ children }) => <u style={{ textDecoration: 'underline', textUnderlineOffset: '4px' }}>{children}</u>,
    'strike-through': ({ children }) => <del style={{ textDecoration: 'line-through', opacity: 0.6 }}>{children}</del>,
    code: ({ children }) => <code style={{ background: 'rgba(255,255,255,0.1)', padding: '0.2rem 0.4rem', borderRadius: '4px', fontFamily: '"JetBrains Mono", monospace', fontSize: '0.9em', color: '#38bdf8' }}>{children}</code>,
    link: ({ value, children }) => {
      const target = (value?.href || '').startsWith('http') ? '_blank' : undefined
      return (
        <a href={value?.href} target={target} rel={target === '_blank' ? 'noindex nofollow' : ''} className="article-link">
          {children}
        </a>
      )
    },
  },
}

// The article's marks (bold, code, links), with a plain paragraph rendered as
// bare inline content — so Inline text sits inside whatever wraps it.
const inlineComponents = {
  ...components,
  block: { normal: ({ children }) => <>{children}</> },
}

// Reading time from what is actually read: prose at a reading pace, code at a
// scanning pace, and a moment for each question.
function readingMinutes(body) {
  const words = (Array.isArray(body) ? body : []).reduce((total, block) => {
    if (block?._type === 'block') {
      const text = (block.children || []).map(span => span?.text || '').join(' ')
      return total + text.split(/\s+/).filter(Boolean).length
    }
    if (block?._type === 'code') return total + String(block.code || '').split('\n').length * 3
    if (block?._type === 'quiz') return total + 40
    return total
  }, 0)
  return Math.max(1, Math.round(words / 220))
}

function notebookLink(url) {
  if (!url) return null
  if (url.includes('colab.research.google.com')) return 'Open in Colab'
  if (url.includes('kaggle.com')) return 'Open in Kaggle'
  return 'Open the notebook'
}

export default function MindViewer({ mind, fullWidth = false, related = [] }) {
  if (!mind) {
    return (
      <div className="mind-viewer empty-state">
        <div className="empty-icon"><FiFileText size={48} color="var(--border)" /></div>
        <h3>No Mind Selected</h3>
        <p>Select a mind from the sidebar to start reading.</p>
      </div>
    )
  }

  const { title, publishedAt, mainImage, body, notebookUrl, authorName, excerpt, categories } = mind
  const author = authorName || 'Binary Minds'
  const date = publishedAt
    ? new Date(publishedAt).toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' })
    : null
  const topics = Array.isArray(categories) ? categories.filter(Boolean).slice(0, 3) : []
  const minutes = readingMinutes(body)
  const notebook = notebookLink(notebookUrl)

  return (
    <motion.article
      key={mind.slug?.current || title}
      className={`mind-viewer prose ${fullWidth ? 'full-width' : ''}`}
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.5 }}
    >
      <div className="article-content-wrapper">
        {/* What you are about to read comes first; the picture comes after. */}
        <header className="article-masthead">
          {topics.length > 0 && <p className="article-eyebrow">{topics.join(' · ')}</p>}
          <h1 className="article-title">{title}</h1>
          {excerpt && <p className="article-dek">{excerpt}</p>}

          <div className="article-byline">
            <span className="article-author-avatar" aria-hidden="true">{author[0].toUpperCase()}</span>
            <span className="article-byline-text">
              <span className="article-author-name">{author}</span>
              <span className="article-author-date">
                {date && <time dateTime={publishedAt}>{date}</time>}
                {date && <span aria-hidden="true"> · </span>}
                {minutes} min read
              </span>
            </span>
            {notebook && (
              <a className="article-notebook" href={notebookUrl} target="_blank" rel="noopener noreferrer">
                {notebook} <span aria-hidden="true">↗</span>
              </a>
            )}
          </div>
        </header>

        {mainImage && (
          <figure className="article-cover">
            <img src={urlFor(mainImage).auto('format').fit('max').width(1400).url()} alt="" />
          </figure>
        )}

        {/* Article body, with a section rail that tracks the headings. */}
        <ScrollIndex>
          <div className="article-body">
            {body ? (
              <PortableText value={body} components={components} />
            ) : (
              <p className="article-p">This mind is empty. Ask the author to add some content!</p>
            )}
          </div>
        </ScrollIndex>

        {/* An ending, so finishing the piece leads somewhere. */}
        <footer className="article-end">
          <p className="article-end-mark" aria-hidden="true">· · ·</p>

          {topics.length > 0 && (
            <ul className="article-end-topics" aria-label="Topics">
              {topics.map(topic => <li key={topic}>{topic}</li>)}
            </ul>
          )}

          <div className="article-end-author">
            <span className="article-author-avatar" aria-hidden="true">{author[0].toUpperCase()}</span>
            <span>
              <span className="article-end-label">Written by</span>
              <span className="article-author-name">{author}</span>
            </span>
          </div>

          {related.length > 0 && (
            <section className="article-next" aria-labelledby="article-next-title">
              <h2 id="article-next-title" className="article-next-heading">Keep reading</h2>
              <div className="article-next-list">
                {related.map(next => {
                  const nextTopics = Array.isArray(next.categories) ? next.categories.filter(Boolean).slice(0, 2) : []
                  return (
                    <Link key={next._id || next.slug?.current} to={`/minds/${next.slug?.current}`} className="article-next-card">
                      {nextTopics.length > 0 && <span className="article-next-topics">{nextTopics.join(' · ')}</span>}
                      <span className="article-next-title">{next.title}</span>
                      {next.excerpt && <span className="article-next-excerpt">{next.excerpt}</span>}
                      <span className="article-next-cue">Read <span aria-hidden="true">→</span></span>
                    </Link>
                  )
                })}
              </div>
            </section>
          )}

          <Link to="/minds" className="article-back-all"><span aria-hidden="true">←</span> All minds</Link>
        </footer>
      </div>
    </motion.article>
  )
}
