import { useCallback, useRef } from 'react'

/**
 * Reference menu-card hover: when the group is hovered every word dims, and
 * the hovered card's words come back one by one with a random 0.1/0.2/0.3s
 * delay, reshuffled on every pointerenter. Wrap the hover target with
 * `useFlicker()` handlers and render text with <FlickerText>.
 * Words separated by " & " get the italic ampersand.
 */
export function FlickerText({ text, className = '' }) {
  const parts = String(text).split(/\s+/)
  return (
    <span className={`flicker ${className}`}>
      {parts.map((word, i) => (
        <span key={`${word}-${i}`} className={`flicker__w${word === '&' ? ' flicker__amp' : ''}`}>
          {word}{i < parts.length - 1 ? ' ' : ''}
        </span>
      ))}
    </span>
  )
}

export function useFlicker() {
  const ref = useRef(null)
  const shuffle = useCallback(() => {
    ref.current?.querySelectorAll('.flicker__w').forEach(w => {
      w.style.transitionDelay = `${[0.1, 0.2, 0.3][Math.floor(Math.random() * 3)]}s`
    })
  }, [])
  return { ref, onPointerEnter: shuffle, onFocus: shuffle }
}
