import test from 'node:test'
import assert from 'node:assert/strict'
import { blockToText, textToBlock } from '../src/pages/admin/portableText.js'

// What a block *means*: its runs of text and the formatting on each, with
// links resolved to their href. Keys and how runs happen to be split are
// incidental, so adjacent runs with the same formatting are merged.
function meaning(block) {
  const hrefs = new Map((block.markDefs || []).map(def => [def._key, def.href]))
  const runs = []
  for (const span of block.children || []) {
    if (!span.text) continue
    const marks = (span.marks || [])
      .map(mark => (hrefs.has(mark) ? `link:${hrefs.get(mark)}` : mark))
      .sort()
      .join('|')
    const last = runs[runs.length - 1]
    if (last && last.marks === marks) last.text += span.text
    else runs.push({ text: span.text, marks })
  }
  // List membership is part of the meaning: a bullet that comes back as a
  // paragraph has lost something, even if its words are intact.
  return { style: block.style || 'normal', listItem: block.listItem || null, level: block.level || null, runs }
}

const span = (text, marks = []) => ({ _key: Math.random().toString(36).slice(2), _type: 'span', marks, text })

function roundTrip(block) {
  return textToBlock(blockToText(block), block.style, block)
}

test('plain paragraphs and headings survive an edit untouched', () => {
  for (const style of ['normal', 'h2', 'h3', 'blockquote']) {
    const block = { _key: 'k', _type: 'block', style, markDefs: [], children: [span('What is NumPy?')] }
    assert.deepEqual(meaning(roundTrip(block)), meaning(block))
  }
})

test('bold, italic and inline code keep their formatting', () => {
  const block = {
    _key: 'k', _type: 'block', style: 'normal', markDefs: [],
    children: [
      span('NumPy is a library for '),
      span('fast numerical computing', ['strong']),
      span(', built around the '),
      span('ndarray', ['code']),
      span(' — '),
      span('really', ['em']),
      span('.'),
    ],
  }
  assert.deepEqual(meaning(roundTrip(block)), meaning(block))
})

// Regression: the NumPy article has a span that is bold and code at once.
// Wrapping code outermost turned the asterisks into literal text.
test('a span that is both bold and code keeps both', () => {
  const block = {
    _key: 'k', _type: 'block', style: 'normal', markDefs: [],
    children: [span("'S10'", ['strong', 'code']), span(' (Bytes string)', ['strong']), span(': stores text as bytes.')],
  }
  assert.deepEqual(meaning(roundTrip(block)), meaning(block))
})

test('links keep their href, including bold text inside a link', () => {
  const block = {
    _key: 'k', _type: 'block', style: 'normal',
    markDefs: [{ _key: 'lnk', _type: 'link', href: 'https://numpy.org/doc/' }],
    children: [span('See the '), span('NumPy docs', ['strong', 'lnk']), span(' for more.')],
  }
  assert.deepEqual(meaning(roundTrip(block)), meaning(block))
})

// Regression: both live articles use bullet lists (66 items between them).
// Rebuilding a block from style and text alone turned an edited bullet into a
// plain paragraph.
test('an edited bullet stays a bullet, at its level', () => {
  const block = { _key: 'k', _type: 'block', style: 'normal', listItem: 'bullet', level: 2, markDefs: [], children: [span('N-dimensional arrays', ['strong'])] }
  const edited = textToBlock('**N-dimensional arrays** (1D, 2D, 3D…)', 'normal', block)
  assert.equal(edited.listItem, 'bullet')
  assert.equal(edited.level, 2)
  assert.deepEqual(meaning(roundTrip(block)), meaning(block))
})

test('an edited block keeps its key, so Sanity sees an edit, not a replacement', () => {
  const block = { _key: 'keep-me', _type: 'block', style: 'h2', markDefs: [], children: [span('Setup')] }
  assert.equal(roundTrip(block)._key, 'keep-me')
})

test('an unfinished marker while typing stays literal text instead of vanishing', () => {
  const block = textToBlock('half-typed **bold', 'normal')
  assert.equal(blockToText(block), 'half-typed **bold')
})
