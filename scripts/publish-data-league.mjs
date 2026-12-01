// Structures the Data League event (slug "dataleague") using the verified
// live site content: overview description, case pack link, rounds, tools,
// three case problem statements (with Drive folder links), and organisers.
//
// Keeps dates, poster, status, registration link, rule book, contactEmail,
// and any Round 1 submission link already configured in the admin portal.
//
// Run AFTER deploying the updated site (which reads `description` and
// `organizers` from Sanity):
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

const description = [
  '**Data League:** three cases in data analysis and business insight.',
  'Each one of you can choose one case file. The central problem is never stated directly. Read the evidence, separate symptoms from root causes, and build a defensible rebranding and growth response for the next three years.',
  '==Acronym, Maheshwari Sweets and Willow== are fictional brands. Every figure, survey result, quote, city and financial in the case pack is invented for the competition.',
].join('\n\n')

const organizers = [
  {
    name: 'Kartik S.',
    role: 'Organiser',
    email: '25f2000634@ds.study.iitm.ac.in',
    phone: '',
    link: '',
  },
  {
    name: 'Mayank Saini',
    role: 'Organiser',
    email: '25f2002552@ds.study.iitm.ac.in',
    phone: '',
    link: '',
  },
  {
    name: 'Lucky Kapoor',
    role: 'Organiser',
    email: '25f2009250@ds.study.iitm.ac.in',
    phone: '',
    link: '',
  },
]

const details = [
  {
    sectionTitle: 'Case Pack & Guidelines',
    tag: 'CHALLENGES',
    documentLink: 'https://drive.google.com/drive/folders/1eWpsNlrPwNRfw_gsFEGRQdH3E59kDT7n',
    content: [
      'Choose **one** of the three case files from the shared case pack folder.',
      'Separate symptoms from root causes, use numbers and customer quotes as evidence, and label assumptions clearly.',
      'Open the case pack folder below or view the individual case briefs under Problem Statements.',
    ],
  },
  {
    sectionTitle: ROUND_1,
    tag: 'SUBMISSION',
    content: [
      '==Worth 40% of the final score.== Submitted online.',
      '**Analysis:** your own reading of the data in Excel, Python, Power BI, Tableau or any tool. Show the workings behind your claims.',
      '**Brand response:** positioning, how the brand expresses itself (communication, store, packaging, loyalty, partnerships) and a three-year roadmap.',
      '**Assumptions:** label every assumption you make and any data you would want but do not have.',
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
    sectionTitle: 'Tools',
    tag: 'TOOLS',
    content: ['Excel, Python, Power BI, Tableau or any tool you prefer.'],
  },
]

const problemStatements = [
  {
    text: 'Case 1, Acronym (fashion, “Align with the trend”): What should Acronym stand for in the minds of young shoppers over the next three years, and how should the brand express that change?',
    url: 'https://drive.google.com/drive/folders/1Bq3_VYXFaHIE4k5af1tPjys2Ld6uAPgp?usp=drive_link',
  },
  {
    text: 'Case 2, Maheshwari Sweets (sweet shop, “The taste of Kaziranga”): What should Maheshwari Sweets mean to customers beyond festivals over the next three years, and what should “The taste of Kaziranga” come to represent?',
    url: 'https://drive.google.com/drive/folders/1MC2SK7plbu1xekJDbr-AAOsMCZwkTydm?usp=drive_link',
  },
  {
    text: 'Case 3, Willow (gift shop, “Send your feeling”): What role should Willow play in customers’ lives over the next three years, and how should “Send your feeling” become something customers actually experience?',
    url: 'https://drive.google.com/drive/folders/14ewVpy_TCdoCa8JnX0qx4Gq6TbgwRaL9?usp=drive_link',
  },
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
  description,
  organizers: organizers.map(org => ({ _key: randomKey(), ...org })),
  details: details.map(detail => ({
    _key: randomKey(),
    ...detail,
    ...(detail.sectionTitle === ROUND_1 ? { submissionLink: keptLink } : {}),
  })),
  problemStatements: problemStatements.map(point => ({ _key: randomKey(), ...point })),
}).commit()

console.log(
  `Updated ${event._id}: description, ${organizers.length} organisers, ${details.length} sections, ${problemStatements.length} problem statements${keptLink ? ', kept Round 1 link' : ''}`,
)
