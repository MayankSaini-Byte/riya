// Module-level handle on the Lenis instance so any component can scrollTo/stop/start.
let instance = null

export function setLenis(lenis) { instance = lenis }
export function getLenis() { return instance }

// easeInOutQuart, the reference's anchor-scroll curve
export const easeInOutQuart = (t) => (t < 0.5 ? 8 * t ** 4 : 1 - (-2 * t + 2) ** 4 / 2)

export function scrollToTarget(target, { offset = 0, duration = 1, immediate = false } = {}) {
  if (instance) {
    instance.scrollTo(target, { offset, duration, immediate, easing: easeInOutQuart, force: true })
    return
  }
  if (typeof target === 'number') {
    window.scrollTo({ top: target, behavior: immediate ? 'auto' : 'smooth' })
    return
  }
  const el = typeof target === 'string' ? document.querySelector(target) : target
  if (!el) return
  const top = el.getBoundingClientRect().top + window.scrollY + offset
  window.scrollTo({ top, behavior: immediate ? 'auto' : 'smooth' })
}

export function lockScroll(locked) {
  if (instance) {
    if (locked) instance.stop()
    else instance.start()
  }
  document.documentElement.classList.toggle('is-scroll-locked', locked)
}
