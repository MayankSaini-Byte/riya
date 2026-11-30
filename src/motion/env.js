// Device / preference flags mirrored onto <html>, kept live.
// is-touch: no hover shaders, no parallax, no per-letter splitting (reference §11).
// is-reduced-motion: every entrance resolves instantly.

const hasWindow = typeof window !== 'undefined'
const touchQuery = hasWindow ? window.matchMedia('(hover: none), (pointer: coarse)') : null
const reducedQuery = hasWindow ? window.matchMedia('(prefers-reduced-motion: reduce)') : null

export const env = {
  get touch() { return !!touchQuery?.matches },
  get reduced() { return !!reducedQuery?.matches },
  get desktop() { return hasWindow && window.innerWidth >= 1024 },
}

let installed = false
export function installEnvClasses() {
  if (!hasWindow || installed) return
  installed = true
  const root = document.documentElement
  const sync = () => {
    root.classList.toggle('is-touch', env.touch)
    root.classList.toggle('is-reduced-motion', env.reduced)
  }
  sync()
  touchQuery?.addEventListener?.('change', sync)
  reducedQuery?.addEventListener?.('change', sync)
  root.classList.add('is-loaded')
}
