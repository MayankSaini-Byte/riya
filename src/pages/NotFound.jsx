import PageTransition from '../components/PageTransition'
import SignalField from '../components/home/SignalField'
import { ArrowLink, Reveal, SplitTitle } from '../motion'
import './NotFound.css'

export default function NotFound() {
  return (
    <PageTransition className="page not-found" data-theme="dark">
      <div className="not-found__field" aria-hidden="true">
        <SignalField density={0.5} />
      </div>
      <div className="not-found__inner container">
        <Reveal className="t-label not-found__label" trigger="mount" simple>Error — signal lost</Reveal>
        <SplitTitle as="h1" className="not-found__code" trigger="mount" delay={0.1} spacing="0.3em">
          404
        </SplitTitle>
        <SplitTitle as="h2" className="t-h4" trigger="mount" delay={0.5} spacing="0.3em">
          Lost in <em>binary</em> space
        </SplitTitle>
        <Reveal as="p" className="not-found__text" trigger="mount" delay={0.8}>
          The memory address you are looking for has been dereferenced or moved to another dimension.
        </Reveal>
        <Reveal className="not-found__actions" trigger="mount" delay={1}>
          <ArrowLink to="/">Back to home</ArrowLink>
          <ArrowLink to="/minds">Explore Minds</ArrowLink>
        </Reveal>
      </div>
    </PageTransition>
  )
}
