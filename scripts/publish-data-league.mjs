// Fills the Data League event (slug "dataleague") with its sections and the
// three case problem statements, taken from the participant case pack.
// Keeps everything else on the event (dates, poster, registration link) and
// keeps any submission link already added to Round 1 in the admin portal.
//
//   node scripts/publish-data-league.mjs
import { createClient } from '@sanity/client'
import { randomKey } from '../src/pages/admin/portableText.js'
import { loadEnv } from './lib/env.mjs'

loadEnv()
const client = createClient({
  projectId: process.env.SANITY_PROJECT_ID || process.env.VITE_SANITY_PROJECT_ID || '94wv2qdl',
  dataset: process.env.SANITY_DATASET || process.env.VITE_SANITY_DATASET || 'production',
  token: process.env.SANITY_API_WRITE_TOKEN,
  apiVersion: '2025-01-01',
  useCdn: false,
})

const ROUND_1 = 'Round 1: Report'

const details = [
  {
    sectionTitle: 'About the Event',
    tag: 'INFO',
    content: [
      'Brand Reinvention: three cases in data analysis and business insight.',
      'Each team receives one case file. The central problem is never stated directly. Read the evidence, separate symptoms from root causes, and build a defensible rebranding and growth response for the next three years.',
      'Acronym, Maheshwari Sweets and Willow are fictional brands. Every figure, survey result, quote, city and financial in the case pack is invented for the competition.',
    ],
  },
  {
    sectionTitle: ROUND_1,
    tag: 'SUBMISSION',
    content: [
      '==Worth 40% of the final score.== Submitted online.',
      'Analysis: your own reading of the data in Excel, Python, Power BI, Tableau or any tool. Show the workings behind your claims.',
      'Brand response: positioning, how the brand expresses itself (communication, store, packaging, loyalty, partnerships) and a three-year roadmap.',
      'Assumptions: label every assumption you make and any data you would want but do not have.',
    ],
  },
  {
    sectionTitle: 'Round 2: Presentation',
    tag: 'PRESENTATION',
    content: [
      '==Worth 60% of the final score.== Presented live on Google Meet.',
      'A slide deck or an interactive dashboard that walks from evidence to root cause to recommendation.',
    ],
  },
  {
    sectionTitle: 'How Teams Are Judged',
    tag: 'JUDGING',
    content: [
      'Insight from data: right problem identified; symptoms separated from root causes; numbers and quotes used as proof.',
      'Strategic clarity: a single, memorable positioning that follows from the evidence.',
      'Brand expression: ideas that respect the stated constraints and can be executed.',
      'Feasibility and impact: realistic roadmap, sensible metrics, honest trade-offs.',
      'Communication: clear visuals and a persuasive, structured presentation.',
    ],
  },
  {
    sectionTitle: 'The Three Cases',
    tag: 'CHALLENGES',
    content: [
      'Each team receives one of three cases: Acronym (fashion), Maheshwari Sweets (sweet shop) or Willow (gift shop).',
      'Before you build: separate symptoms from root causes, use numbers and customer quotes as evidence, and label assumptions clearly. More than one defensible solution is possible.',
    ],
  },
  {
    sectionTitle: 'Tools',
    tag: 'TOOLS',
    content: ['Excel, Python, Power BI, Tableau or any tool you prefer.'],
  },
]

const problemStatements = [
  'Case 1, Acronym (fashion, “Align with the trend”): What should Acronym stand for in the minds of young shoppers over the next three years, and how should the brand express that change?',
  'Case 2, Maheshwari Sweets (sweet shop, “The taste of Kaziranga”): What should Maheshwari Sweets mean to customers beyond festivals over the next three years, and what should “The taste of Kaziranga” come to represent?',
  'Case 3, Willow (gift shop, “Send your feeling”): What role should Willow play in customers’ lives over the next three years, and how should “Send your feeling” become something customers actually experience?',
]

const event = await client.fetch('*[_type == "siteEvent" && slug.current == "dataleague"][0]{_id, title, details}')
if (!event) {
  console.error('No event with slug "dataleague" found in Sanity.')
  process.exit(1)
}

// Keep a Google Form link someone already added to Round 1 in the admin.
const keptLink = (event.details || []).find(d => d.sectionTitle === ROUND_1)?.submissionLink || ''

await client.patch(event._id).set({
  title: (event.title || 'Data League').trim(),
  details: details.map(detail => ({
    _key: randomKey(),
    ...detail,
    ...(detail.sectionTitle === ROUND_1 ? { submissionLink: keptLink } : {}),
  })),
  problemStatements: problemStatements.map(text => ({ _key: randomKey(), text, url: '' })),
}).commit()

console.log(`Updated ${event._id}: ${details.length} sections, ${problemStatements.length} problem statements${keptLink ? ', kept Round 1 link' : ''}`)
