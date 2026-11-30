import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react'

// Staged readiness, mirroring the reference boot sequence (§2):
//   cycle start -> +0.4s  `ready`   (html.has-dom-ready: entrances may start)
//               -> +1.0s  `settled` (html.has-dom-ready-callback)
// A new cycle starts on first load and after every route swap, so every
// page replays its entrance.
const READY_DELAY = 400
const CALLBACK_DELAY = 1000

const DomReadyContext = createContext({ ready: true, settled: true, firstLoad: false, cycle: 0 })

export function DomReadyProvider({ children }) {
  const [state, setState] = useState({ ready: false, settled: false, firstLoad: true, cycle: 0 })
  const timers = useRef([])

  const clear = () => {
    timers.current.forEach(clearTimeout)
    timers.current = []
  }

  const startCycle = useCallback((firstLoad = false) => {
    clear()
    const root = document.documentElement
    root.classList.remove('has-dom-ready', 'has-dom-ready-callback')
    setState(prev => ({ ready: false, settled: false, firstLoad, cycle: prev.cycle + 1 }))
    timers.current.push(setTimeout(() => {
      root.classList.add('has-dom-ready')
      setState(prev => ({ ...prev, ready: true }))
    }, READY_DELAY))
    timers.current.push(setTimeout(() => {
      root.classList.add('has-dom-ready-callback')
      setState(prev => ({ ...prev, settled: true }))
    }, READY_DELAY + CALLBACK_DELAY))
  }, [])

  useEffect(() => {
    startCycle(true)
    return clear
  }, [startCycle])

  const value = useMemo(() => ({ ...state, startCycle }), [state, startCycle])
  return <DomReadyContext.Provider value={value}>{children}</DomReadyContext.Provider>
}

export function useDomReady() {
  return useContext(DomReadyContext)
}
