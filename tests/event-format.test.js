import test from 'node:test'
import assert from 'node:assert/strict'
import {
  normalizeEventLink,
  parseDescriptionBlocks,
  parseInlineRuns,
  safeHref,
  stripFormatting,
} from '../src/lib/eventFormat.js'

test('safeHref accepts https, mailto, tel, bare emails, and site-relative paths', () => {
  assert.equal(safeHref('https://binaryminds.org/events'), 'https://binaryminds.org/events')
  assert.equal(safeHref('mailto:events@binaryminds.org'), 'mailto:events@binaryminds.org')
  assert.equal(safeHref('events@binaryminds.org'), 'mailto:events@binaryminds.org')
  assert.equal(safeHref('tel:+919876543210'), 'tel:+919876543210')
  assert.equal(safeHref('/events/ideathon'), '/events/ideathon')
})

test('safeHref and normalizeEventLink block unsafe protocols', () => {
  assert.equal(safeHref('javascript:alert(1)'), '')
  assert.equal(safeHref('data:text/html,<script>'), '')
  assert.equal(safeHref('//evil.example/path'), '')
  assert.equal(normalizeEventLink('javascript:alert(1)'), '')
  assert.equal(normalizeEventLink('organiser@iitmbs.ac.in'), 'mailto:organiser@iitmbs.ac.in')
  assert.equal(normalizeEventLink('example.com/rules'), 'https://example.com/rules')
})

test('parseInlineRuns handles highlights, bold, italic, code, web links and mail links', () => {
  const runs = parseInlineRuns(
    'Join **now** for ==prizes==, *fun*, `code`, [rules](https://example.com) or [mail us](mailto:team@example.com).'
  )
  assert.equal(runs.some(r => r.type === 'strong' && r.children[0].text === 'now'), true)
  assert.equal(runs.some(r => r.type === 'mark' && r.children[0].text === 'prizes'), true)
  assert.equal(runs.some(r => r.type === 'em' && r.children[0].text === 'fun'), true)
  assert.equal(runs.some(r => r.type === 'code' && r.text === 'code'), true)

  const webLink = runs.find(r => r.type === 'link' && !r.isMail)
  assert.equal(webLink?.href, 'https://example.com')
  assert.equal(webLink?.external, true)

  const mailLink = runs.find(r => r.type === 'link' && r.isMail)
  assert.equal(mailLink?.href, 'mailto:team@example.com')
  assert.equal(mailLink?.external, false)
})

test('parseInlineRuns auto-links bare emails and mailto: URLs without trailing punctuation', () => {
  const runs = parseInlineRuns('Reach out at events@iitmbs.ac.in, or mailto:lead@iitmbs.ac.in.')
  const links = runs.filter(r => r.type === 'link')
  assert.equal(links.length, 2)
  assert.equal(links[0].href, 'mailto:events@iitmbs.ac.in')
  assert.equal(links[0].children[0].text, 'events@iitmbs.ac.in')
  assert.equal(links[1].href, 'mailto:lead@iitmbs.ac.in')
  assert.equal(links[1].children[0].text, 'lead@iitmbs.ac.in')
})

test('parseInlineRuns keeps unfinished markers literal', () => {
  const runs = parseInlineRuns('Half-typed **bold and ==highlight')
  assert.deepEqual(runs, [{ type: 'text', text: 'Half-typed **bold and ==highlight' }])
})

test('parseDescriptionBlocks splits headings, paragraphs and bullet lists', () => {
  const blocks = parseDescriptionBlocks(
    '## Overview\n\nFirst paragraph line 1\nFirst paragraph line 2\n\n- Bullet one\n- Bullet two'
  )
  assert.deepEqual(blocks, [
    { type: 'heading', text: 'Overview' },
    { type: 'paragraph', lines: ['First paragraph line 1', 'First paragraph line 2'] },
    { type: 'list', items: ['Bullet one', 'Bullet two'] },
  ])
})

test('stripFormatting removes markers and keeps link labels', () => {
  assert.equal(
    stripFormatting('**Bold**, ==marked==, *em*, `code`, [Email](mailto:a@b.com)'),
    'Bold, marked, em, code, Email'
  )
})
