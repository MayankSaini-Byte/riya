// One-time import: copies the built-in events (src/lib/events.js, e.g. the
// IRIDESCENT ideathon) into Sanity so they appear in the admin portal and can
// be edited there. Safe to re-run: existing documents are left untouched.
//
//   node scripts/import-legacy-events.mjs
//
// Needs SANITY_API_WRITE_TOKEN (and SANITY_PROJECT_ID / SANITY_DATASET) in .env.
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { randomUUID } from 'node:crypto'
import { createClient } from '@sanity/client'
import { eventsData } from '../src/lib/events.js'

const root = process.cwd()

// Literal .env reader (keeps "$" in values intact), same rules as the local API.
function loadEnv(file) {
  let text
  try { text = readFileSync(join(root, file), 'utf8') } catch { return }
  for (const line of text.split(/\r?\n/)) {
    const trimmed = line.trim()
    if (!trimmed || trimmed.startsWith('#') || !trimmed.includes('=')) continue
    const eq = line.indexOf('=')
    const key = line.slice(0, eq).trim()
    let value = line.slice(eq + 1).trim()
    if (value.length >= 2 && /^(["']).*\1$/.test(value)) value = value.slice(1, -1)
    if (process.env[key] === undefined) process.env[key] = value
  }
}
loadEnv('.env')
loadEnv('.env.local')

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

const problems = JSON.parse(readFileSync(join(root, 'src/lib/eventSpecificData.json'), 'utf8'))
const key = () => randomUUID().replace(/-/g, '').slice(0, 12)
const ended = (event) => event.endDate && new Date(event.endDate).getTime() < Date.now()

for (const event of eventsData) {
  const _id = `event-${event.id}`
  const existing = await client.fetch('*[_id == $id][0]{_id}', { id: _id })
  if (existing) {
    console.log(`= ${event.title}: already in Sanity (${_id}), skipped`)
    continue
  }

  let image
  if (event.image?.startsWith('/')) {
    const file = readFileSync(join(root, 'public', event.image))
    const asset = await client.assets.upload('image', file, { filename: event.image.slice(1) })
    image = { _type: 'image', asset: { _type: 'reference', _ref: asset._id } }
    console.log(`  uploaded poster ${event.image} -> ${asset._id}`)
  }

  const doc = {
    _id,
    _type: 'siteEvent',
    eventId: event.id,
    title: event.title,
    slug: { _type: 'slug', current: event.id },
    type: event.type,
    status: ended(event) ? 'Completed' : event.status || 'Upcoming',
    startDate: event.startDate,
    endDate: event.endDate,
    registrationLink: event.registrationLink || '',
    ruleBookLink: event.ruleBookLink || '',
    footerText: event.footerText || '',
    ...(image ? { image } : {}),
    details: (event.details || []).map(detail => ({
      _key: key(),
      sectionTitle: detail.sectionTitle || '',
      tag: detail.tag || 'INFO',
      content: detail.content || [],
      ...(detail.isSubmissionSection ? { isSubmissionSection: true } : {}),
      ...(detail.ruleBookLink ? { ruleBookLink: detail.ruleBookLink } : {}),
    })),
    problemStatements: (problems[event.id] || []).map(point => ({
      _key: key(),
      text: point.text,
      url: typeof point.url === 'string' ? point.url : point.url?.link || '',
    })),
    publicationStatus: 'published',
  }

  await client.createIfNotExists(doc)
  console.log(`+ ${event.title}: created ${_id} with ${doc.details.length} sections and ${doc.problemStatements.length} problem statements`)
}
