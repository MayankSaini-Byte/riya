// Publishes the Markdown Minds in content/minds/*.md to Sanity.
//
//   node scripts/publish-minds.mjs            create Minds that are not in Sanity yet
//   node scripts/publish-minds.mjs --replace  also overwrite ones already there
//
// Markdown supported (the same blocks the admin editor saves):
//   ## / ### headings, paragraphs with **bold**, *italic*, `code`, [links](url)
//   - bullet lists, ```lang code fences (python, javascript, bash, json, text)
//   > [!info|warning|success] callout text
//   ?? question / - [x] right option / - [ ] wrong option / => explanation  (quiz)
// Front matter: title, slug, excerpt, tags (comma list), author, publishedAt.
import { readFileSync, readdirSync } from 'node:fs'
import { join } from 'node:path'
import { createClient } from '@sanity/client'
import { CODE_LANGUAGES, randomKey, textToBlock, withList } from '../src/pages/admin/portableText.js'
import { loadEnv } from './lib/env.mjs'

loadEnv()
const replace = process.argv.includes('--replace')

function parseMind(source) {
  const match = source.match(/^---\r?\n([\s\S]*?)\r?\n---\r?\n([\s\S]*)$/)
  if (!match) throw new Error('Missing front matter')
  const meta = {}
  for (const line of match[1].split(/\r?\n/)) {
    const i = line.indexOf(':')
    if (i > 0) meta[line.slice(0, i).trim()] = line.slice(i + 1).trim()
  }
  return { meta, body: parseBody(match[2]) }
}

function parseBody(markdown) {
  const lines = markdown.replace(/\r\n/g, '\n').split('\n')
  const blocks = []
  let paragraph = []
  const flush = () => {
    if (paragraph.length) blocks.push(textToBlock(paragraph.join(' ').trim(), 'normal'))
    paragraph = []
  }

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i]
    const trimmed = line.trim()

    if (!trimmed) { flush(); continue }

    if (trimmed.startsWith('```')) {
      flush()
      const language = trimmed.slice(3).trim() || 'text'
      const code = []
      while (++i < lines.length && !lines[i].trim().startsWith('```')) code.push(lines[i])
      blocks.push({
        _key: randomKey(),
        _type: 'code',
        language: CODE_LANGUAGES.includes(language) ? language : 'text',
        code: code.join('\n'),
      })
      continue
    }

    const heading = trimmed.match(/^(#{2,3})\s+(.*)$/)
    if (heading) {
      flush()
      blocks.push(textToBlock(heading[2], heading[1] === '##' ? 'h2' : 'h3'))
      continue
    }

    const callout = trimmed.match(/^>\s*\[!(info|warning|success)\]\s*(.*)$/)
    if (callout) {
      flush()
      blocks.push({ _key: randomKey(), _type: 'callout', intent: callout[1], text: callout[2] })
      continue
    }

    if (trimmed.startsWith('?? ')) {
      flush()
      const question = trimmed.slice(3).trim()
      const options = []
      let explanation = ''
      while (i + 1 < lines.length && lines[i + 1].trim()) {
        const next = lines[++i].trim()
        const option = next.match(/^-\s*\[( |x)\]\s*(.*)$/i)
        if (option) options.push({ _key: randomKey(), text: option[2], correct: option[1].toLowerCase() === 'x' })
        else if (next.startsWith('=>')) explanation = next.slice(2).trim()
      }
      const correct = options.filter(o => o.correct).length
      blocks.push({
        _key: randomKey(),
        _type: 'quiz',
        kind: correct > 1 ? 'multiple' : 'single',
        question,
        options,
        explanation,
      })
      continue
    }

    const bullet = trimmed.match(/^-\s+(.*)$/)
    if (bullet) {
      flush()
      blocks.push(withList(textToBlock(bullet[1], 'normal'), 'bullet'))
      continue
    }

    const numbered = trimmed.match(/^\d+\.\s+(.*)$/)
    if (numbered) {
      flush()
      blocks.push(withList(textToBlock(numbered[1], 'normal'), 'number'))
      continue
    }

    paragraph.push(trimmed)
  }
  flush()
  return blocks
}

const token = process.env.SANITY_API_WRITE_TOKEN
if (!token) {
  console.error('SANITY_API_WRITE_TOKEN is missing from .env')
  process.exit(1)
}
const client = createClient({
  projectId: process.env.SANITY_PROJECT_ID || process.env.VITE_SANITY_PROJECT_ID || '94wv2qdl',
  dataset: process.env.SANITY_DATASET || process.env.VITE_SANITY_DATASET || 'production',
  token,
  apiVersion: '2025-01-01',
  useCdn: false,
})

const dir = join(process.cwd(), 'content', 'minds')
for (const file of readdirSync(dir).filter(name => name.endsWith('.md')).sort()) {
  const { meta, body } = parseMind(readFileSync(join(dir, file), 'utf8'))
  const _id = `mind-${meta.slug}`
  const doc = {
    _id,
    _type: 'mind',
    title: meta.title,
    slug: { _type: 'slug', current: meta.slug },
    excerpt: meta.excerpt,
    authorName: meta.author || 'Binary Minds',
    tags: (meta.tags || '').split(',').map(tag => tag.trim()).filter(Boolean),
    publishedAt: meta.publishedAt || new Date().toISOString(),
    publicationStatus: 'published',
    body,
  }
  const exists = await client.fetch('*[_id == $id][0]{_id}', { id: _id })
  if (exists && !replace) {
    console.log(`= ${meta.title}: already in Sanity, skipped (use --replace to overwrite)`)
    continue
  }
  await client.createOrReplace(doc)
  console.log(`${exists ? '~ replaced' : '+ created'} ${meta.title} (${body.length} blocks) -> /minds/${meta.slug}`)
}
