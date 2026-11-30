import { useEffect, useRef, useState } from 'react'
import './ScrollIndex.css'

/**
 * A section rail for a long page: one tick per heading, which you can hover,
 * click or drag to scrub. The head shows where in the page you are, and the
 * name of the section you scroll into flashes beside the rail.
 *
 * Ported from kokonutui's Scroll Index (MIT, @dorianbaffier) to plain CSS —
 * the published component is written in Tailwind, which this project does not
 * use. The scroll logic is kept as designed; only the styling is rewritten.
 */

const RAIL = 280      // rail height in px
const OFFSET = 16     // headings land this far below the top when jumped to
const SWELL = 1.6     // peak tick magnification near the pointer
const REACH = 26      // how far that magnification reaches, in px
const SNAP = 18       // a flick landing this close to a tick settles on it
const FLASH = 900     // how long the section name stays up, in ms

function easeInOut(t) {
  return t < 0.5 ? 8 * t ** 4 : 1 - (-2 * t + 2) ** 4 / 2
}

function markTicks(ticks, active) {
  ticks.forEach((tick, i) => {
    if (!tick) return
    tick.dataset.state = i === active ? 'current' : i < active ? 'passed' : 'ahead'
    // One tab stop for the whole rail; the arrow keys move between ticks.
    tick.tabIndex = i === Math.max(active, 0) ? 0 : -1
    if (i === active) tick.setAttribute('aria-current', 'location')
    else tick.removeAttribute('aria-current')
  })
}

export default function ScrollIndex({ children, selector = 'h2, h3', className }) {
  const contentRef = useRef(null)
  const railRef = useRef(null)
  const headRef = useRef(null)
  const labelRef = useRef(null)
  const tickRefs = useRef([])
  const [sections, setSections] = useState([])
  const api = useRef({ jump: () => {}, show: () => {} })

  useEffect(() => {
    const content = contentRef.current
    const rail = railRef.current
    const head = headRef.current
    const label = labelRef.current
    if (!(content && rail && head && label)) return undefined

    const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches

    let list = []
    let start = 0
    let end = 1
    let active = -1
    let height = RAIL
    let raf = 0
    let tween = 0
    let flashTimer = 0
    let painted = false
    let hover = null
    let drag = null
    const swell = []

    const getScroll = () => window.scrollY
    const setScroll = (value) => window.scrollTo(0, value)

    const measure = () => {
      const scroll = getScroll()
      const top = content.getBoundingClientRect().top + scroll
      start = Math.max(top - OFFSET, 0)
      end = Math.max(top + content.offsetHeight - window.innerHeight, start + 1)
      list = Array.from(content.querySelectorAll(selector)).map((el) => {
        const at = Math.min(
          Math.max(el.getBoundingClientRect().top + scroll - OFFSET, start),
          end,
        )
        return {
          el,
          text: el.textContent?.trim() ?? '',
          level: Number(el.tagName.slice(1)) || 2,
          at,
          pos: (at - start) / (end - start),
        }
      })
      height = rail.clientHeight || RAIL
      setSections(list.map(({ text, level, pos }) => ({ text, level, pos })))
    }

    const fraction = () => Math.min(Math.max((getScroll() - start) / (end - start), 0), 1)

    const nearest = (y) => {
      let best = -1
      let distance = Number.POSITIVE_INFINITY
      list.forEach((section, i) => {
        const d = Math.abs(section.pos * height - y)
        if (d < distance) { distance = d; best = i }
      })
      return { index: best, distance }
    }

    const placeLabel = (index, visible) => {
      const section = list[index]
      if (!section) { label.style.opacity = '0'; return }
      if (label.textContent !== section.text) label.textContent = section.text
      label.style.transform = `translate3d(0, ${(section.pos * height).toFixed(1)}px, 0) translateY(-50%)`
      label.style.opacity = visible ? '1' : '0'
    }

    /** The section being read: the last heading at or above the top edge. */
    const current = () => {
      const scroll = getScroll() + 1
      let index = -1
      for (let i = 0; i < list.length; i += 1) if (list[i].at <= scroll) index = i
      return index
    }

    function schedule() {
      if (!raf) raf = requestAnimationFrame(paint)
    }

    function paint() {
      raf = 0
      head.style.transform = `translate3d(0, ${(fraction() * height).toFixed(1)}px, 0)`
      const now = current()
      if (now !== active) {
        active = now
        markTicks(tickRefs.current, active)
        if (painted && hover === null && !drag && active >= 0) {
          placeLabel(active, true)
          window.clearTimeout(flashTimer)
          flashTimer = window.setTimeout(() => {
            if (hover === null && !drag) label.style.opacity = '0'
          }, FLASH)
        }
      }
      // Ticks ease toward their swell, so magnification follows the pointer.
      let moving = false
      tickRefs.current.forEach((tick, i) => {
        if (!tick) return
        const y = (list[i]?.pos ?? 0) * height
        const target = hover === null || reduceMotion
          ? 1
          : 1 + SWELL * Math.exp(-((hover - y) ** 2) / (2 * REACH * REACH))
        const value = (swell[i] ?? 1) + (target - (swell[i] ?? 1)) * 0.35
        swell[i] = Math.abs(value - target) < 0.005 ? target : value
        moving ||= swell[i] !== target
        tick.style.setProperty('--swell', swell[i].toFixed(3))
      })
      painted = true
      if (moving) schedule()
    }

    const stopTween = () => { cancelAnimationFrame(tween); tween = 0 }

    const scrollTo = (target) => {
      stopTween()
      const from = getScroll()
      const to = Math.max(target, 0)
      if (reduceMotion || Math.abs(to - from) < 2) { setScroll(to); return }
      const duration = Math.min(Math.max(260 + Math.abs(to - from) * 0.12, 300), 650)
      const begin = performance.now()
      const step = (now) => {
        const t = Math.min((now - begin) / duration, 1)
        setScroll(from + (to - from) * easeInOut(t))
        tween = t < 1 ? requestAnimationFrame(step) : 0
      }
      tween = requestAnimationFrame(step)
    }

    api.current = {
      jump: (index) => { const s = list[index]; if (s) scrollTo(s.at) },
      show: (index) => {
        hover = (list[index]?.pos ?? 0) * height
        placeLabel(index, true)
        schedule()
      },
    }

    const railY = (event) =>
      Math.min(Math.max(event.clientY - rail.getBoundingClientRect().top, 0), height)

    const scrub = (y) => setScroll(start + (y / height) * (end - start))

    const onDown = (event) => {
      if (drag || event.button !== 0) return
      event.preventDefault()
      rail.setPointerCapture(event.pointerId)
      stopTween()
      const y = railY(event)
      drag = { id: event.pointerId, moved: false, y, t: event.timeStamp, v: 0 }
      hover = y
      rail.dataset.dragging = ''
      placeLabel(nearest(y).index, true)
      schedule()
    }

    const onMove = (event) => {
      const y = railY(event)
      if (drag && event.pointerId === drag.id) {
        const dt = Math.max(event.timeStamp - drag.t, 1)
        drag.v = drag.v * 0.4 + ((y - drag.y) / dt) * 0.6
        drag.moved ||= Math.abs(y - drag.y) > 3
        drag.y = y
        drag.t = event.timeStamp
        if (drag.moved) scrub(y)
      } else if (event.pointerType !== 'mouse') {
        return
      }
      hover = y
      placeLabel(nearest(y).index, true)
      schedule()
    }

    const onUp = (event) => {
      if (!drag || event.pointerId !== drag.id) return
      const { moved, y, v } = drag
      drag = null
      delete rail.dataset.dragging
      if (event.pointerType !== 'mouse') { hover = null; placeLabel(-1, false) }
      // Where the flick was heading, then the tick nearest to that.
      const projected = moved ? y + v * 120 : y
      const hit = nearest(projected)
      if (hit.index >= 0 && (!moved || hit.distance < SNAP)) api.current.jump(hit.index)
      schedule()
    }

    const onLeave = () => {
      if (drag) return
      hover = null
      placeLabel(-1, false)
      schedule()
    }

    const onScroll = () => schedule()
    const onInput = () => stopTween()

    measure()
    paint()
    const resize = new ResizeObserver(() => { measure(); schedule() })
    resize.observe(content)
    window.addEventListener('scroll', onScroll, { passive: true })
    window.addEventListener('wheel', onInput, { passive: true })
    window.addEventListener('touchstart', onInput, { passive: true })
    rail.addEventListener('pointerdown', onDown)
    rail.addEventListener('pointermove', onMove)
    rail.addEventListener('pointerup', onUp)
    rail.addEventListener('pointercancel', onUp)
    rail.addEventListener('pointerleave', onLeave)

    return () => {
      cancelAnimationFrame(raf)
      stopTween()
      window.clearTimeout(flashTimer)
      resize.disconnect()
      window.removeEventListener('scroll', onScroll)
      window.removeEventListener('wheel', onInput)
      window.removeEventListener('touchstart', onInput)
      rail.removeEventListener('pointerdown', onDown)
      rail.removeEventListener('pointermove', onMove)
      rail.removeEventListener('pointerup', onUp)
      rail.removeEventListener('pointercancel', onUp)
      rail.removeEventListener('pointerleave', onLeave)
    }
  }, [selector, children])

  const onTickKey = (index, event) => {
    if (event.key !== 'ArrowDown' && event.key !== 'ArrowUp') return
    event.preventDefault()
    const next = Math.min(
      Math.max(index + (event.key === 'ArrowDown' ? 1 : -1), 0),
      sections.length - 1,
    )
    tickRefs.current[next]?.focus()
  }

  return (
    <div className={['sx', className].filter(Boolean).join(' ')}>
      <div className="sx-content" ref={contentRef}>{children}</div>

      <nav className="sx-nav" aria-label="Sections">
        <div className="sx-rail" ref={railRef} style={{ height: RAIL }}>
          {sections.map((section, index) => (
            <button
              key={`${index}-${section.text}`}
              type="button"
              className="sx-tick"
              data-state="ahead"
              data-level={section.level <= 2 ? 'h2' : 'h3'}
              style={{ top: `${(section.pos * 100).toFixed(3)}%` }}
              tabIndex={index === 0 ? 0 : -1}
              aria-label={section.text}
              onFocus={() => api.current.show(index)}
              onBlur={() => labelRef.current?.style.setProperty('opacity', '0')}
              onKeyDown={(event) => onTickKey(index, event)}
              onClick={(event) => {
                // The rail handles pointer clicks; this is the keyboard path.
                if (event.detail === 0) api.current.jump(index)
              }}
              ref={(el) => { tickRefs.current[index] = el }}
            >
              <span className="sx-tick-line" />
            </button>
          ))}
          <span className="sx-head" ref={headRef} aria-hidden="true" />
          <span className="sx-label" ref={labelRef} aria-hidden="true" />
        </div>
      </nav>
    </div>
  )
}
