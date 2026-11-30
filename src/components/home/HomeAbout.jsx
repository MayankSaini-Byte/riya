import { KAZIRANGA_URL } from '../../lib/site'
import { ArrowLink, DevelopImage, Reveal, SplitLines, SplitTitle } from '../../motion'

const PILLARS = [
  { n: '01', title: 'Discuss', text: 'Open conversations about tech, tools and whatever we are into this week.' },
  { n: '02', title: 'Write', text: 'Members publish Minds: tutorials, explainers and deep dives worth keeping.' },
  { n: '03', title: 'Gather', text: 'Talks, ideathons and build nights through the year, open to every level.' },
]

// One compact chapter instead of a long scroll story: statement + image,
// then three plain pillars of what the community actually does.
export default function HomeAbout() {
  return (
    <section className="home-about" data-theme="light" aria-labelledby="about-title">
      <div className="container">
        <div className="home-about__top u-grid">
          <div className="home-about__copy">
            <Reveal className="t-label home-about__label" simple>About — Binary Minds</Reveal>
            <SplitTitle as="h2" id="about-title" className="t-h2 home-about__title" spacing="0.3em" duration={1.4}>
              The tech circle of <em>Kaziranga</em> House
            </SplitTitle>
            <SplitLines as="p" className="home-about__text t-body" mode="rise">
              Binary Minds is where Kaziranga House, IIT Madras BS, talks tech. We share what we are
              curious about, write it up as Minds, and get together for events through the year.
              No gatekeeping. Beginners and seasoned builders sit at the same table.
            </SplitLines>
            <Reveal index={2}>
              <ArrowLink href={KAZIRANGA_URL}>Part of Kaziranga House</ArrowLink>
            </Reveal>
          </div>
          <DevelopImage
            className="home-about__image"
            src="/images/community-discussion.jpg"
            alt="Four members talking around a table at a community event"
            ratio="4 / 5"
            veil="light"
            imgProps={{ sizes: '(min-width: 1024px) 40vw, 100vw' }}
          />
        </div>

        <ol className="home-about__pillars u-grid">
          {PILLARS.map((p, i) => (
            <Reveal as="li" key={p.n} className="home-about__pillar" index={i}>
              <span className="t-label home-about__num">{p.n}</span>
              <h3 className="t-h4">{p.title}</h3>
              <p className="home-about__pillar-text">{p.text}</p>
            </Reveal>
          ))}
        </ol>
      </div>
    </section>
  )
}
