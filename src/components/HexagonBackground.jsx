import { useEffect, useMemo, useRef, useState } from 'react'
import './HexagonBackground.css'

/**
 * A honeycomb grid that fills its container and recounts its cells whenever the
 * container resizes. A hovered cell lights up at once and fades back over 1s, so
 * the pointer leaves a trail behind it. Nothing loops, so there is nothing to
 * pause; reduced motion keeps the fade because it is a colour change, not
 * movement.
 *
 * This is the Animate UI `HexagonBackground` API rebuilt in plain CSS: the
 * published component ships as a shadcn/Tailwind source drop, and this project
 * runs neither, so the grid is written against the site's own stylesheet
 * instead of being installed.
 */
export default function HexagonBackground({
  hexagonSize = 75,
  hexagonMargin = 3,
  hexagonProps,
  className,
  style,
  children,
  ...props
}) {
  const containerRef = useRef(null)
  const [grid, setGrid] = useState({ rows: 0, columns: 0 })

  // Pointy-top hexagons: the height of one is its width x 2/sqrt(3), and rows
  // overlap by a quarter of that height so the points interlock.
  const { hexagonHeight, rowStep, columnStep } = useMemo(() => {
    const height = hexagonSize * 1.1547
    return {
      hexagonHeight: height,
      rowStep: height * 0.75 + hexagonMargin,
      columnStep: hexagonSize + hexagonMargin,
    }
  }, [hexagonSize, hexagonMargin])

  useEffect(() => {
    const element = containerRef.current
    if (!element) return undefined

    const measure = () => {
      const { width, height } = element.getBoundingClientRect()
      // One row and column past the edge, so the staggered rows never leave a
      // bare strip along the right or the bottom.
      setGrid({
        rows: Math.max(0, Math.ceil(height / rowStep) + 1),
        columns: Math.max(0, Math.ceil(width / columnStep) + 1),
      })
    }

    measure()
    const observer = new ResizeObserver(measure)
    observer.observe(element)
    return () => observer.disconnect()
  }, [rowStep, columnStep])

  const { className: hexagonClassName, ...restHexagonProps } = hexagonProps || {}

  return (
    <div
      ref={containerRef}
      className={['hexbg', className].filter(Boolean).join(' ')}
      style={{
        '--hexbg-size': `${hexagonSize}px`,
        '--hexbg-height': `${hexagonHeight}px`,
        '--hexbg-margin': `${hexagonMargin}px`,
        '--hexbg-row-step': `${rowStep}px`,
        ...style,
      }}
      {...props}
    >
      <div className="hexbg-grid" aria-hidden="true">
        {Array.from({ length: grid.rows }, (_, row) => (
          <div className="hexbg-row" key={row}>
            {Array.from({ length: grid.columns }, (_, column) => (
              <div
                key={column}
                {...restHexagonProps}
                className={['hexbg-cell', hexagonClassName].filter(Boolean).join(' ')}
              />
            ))}
          </div>
        ))}
      </div>
      {children}
    </div>
  )
}
