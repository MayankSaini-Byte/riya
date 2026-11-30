import { useEffect } from 'react'
import { ScrollTrigger } from '../lib/gsap'
import { useDomReady } from './DomReady'

// Fixed UI (nav rail / top bar) reads the theme of the section under it.
// Any element with data-theme="light|dark" inside .route-view participates;
// the deepest active one wins. Rebuilt when the page's DOM changes.
const PROBE = 44 // px from the top of the viewport where the bar sits

export default function UiThemeWatcher() {
  const { ready, cycle } = useDomReady()

  useEffect(() => {
    if (!ready) return undefined
    const root = document.documentElement
    const view = document.querySelector('.route-view')
    if (!view) return undefined
    let triggers = []
    let timer

    const apply = () => {
      const active = triggers.filter(t => t.isActive)
      const last = active[active.length - 1]
      root.dataset.uiTheme = last ? last.vars.theme : 'dark'
    }

    const build = () => {
      triggers.forEach(t => t.kill())
      const nodes = [...view.querySelectorAll('[data-theme]')]
      triggers = nodes.map(node => ScrollTrigger.create({
        trigger: node,
        start: `top ${PROBE}px`,
        end: `bottom ${PROBE}px`,
        theme: node.getAttribute('data-theme'),
        onToggle: apply,
      }))
      apply()
    }

    build()
    const mo = new MutationObserver(() => {
      clearTimeout(timer)
      timer = setTimeout(build, 250)
    })
    mo.observe(view, { childList: true, subtree: true, attributes: true, attributeFilter: ['data-theme'] })

    return () => {
      mo.disconnect()
      clearTimeout(timer)
      triggers.forEach(t => t.kill())
    }
  }, [ready, cycle])

  return null
}
