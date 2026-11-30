import { useEffect, useState } from 'react'
import PageTransition from '../components/PageTransition'
import HomeHero from '../components/home/HomeHero'
import HomeAbout from '../components/home/HomeAbout'
import MindsChapter from '../components/home/MindsChapter'
import NextDoors from '../components/home/NextDoors'
import { fetchMinds } from '../lib/sanity'
import { useSitePages } from '../lib/siteSettings'
import './Home.css'

// Home, kept short: darkness → emergence (hero) → who we are (light) →
// latest Minds (dark) → two doors out.
export default function Hero() {
  const [minds, setMinds] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(false)
  const { showMinds } = useSitePages()

  useEffect(() => {
    let active = true
    fetchMinds()
      .then(list => { if (active) setMinds(list.slice(0, 6)) })
      .catch(() => { if (active) setError(true) })
      .finally(() => { if (active) setLoading(false) })
    return () => { active = false }
  }, [])

  return (
    <PageTransition className="page home">
      <HomeHero />
      <HomeAbout />
      {showMinds && <MindsChapter minds={minds} loading={loading} error={error} />}
      <NextDoors />
    </PageTransition>
  )
}
