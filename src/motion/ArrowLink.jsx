import { forwardRef } from 'react'
import { Link } from 'react-router-dom'

const Arrow = () => (
  <svg viewBox="0 0 20 8" width="20" height="8" fill="none" aria-hidden="true">
    <path d="M0 4h18.5M15 .5 18.5 4 15 7.5" stroke="currentColor" strokeWidth="1" />
  </svg>
)

/**
 * The reference's caps button: underline, label left, arrow right; on hover
 * the label dims and the arrow is swapped by a second one sliding in.
 *   to        -> react-router Link
 *   href      -> external <a> (new tab)
 *   otherwise -> <button>
 * variant: 'line' (default) | 'solid' (filled, for primary form actions)
 * reverse: arrow points left and sits first (back links)
 */
const ArrowLink = forwardRef(function ArrowLink(
  { to, href, children, className = '', variant = 'line', reverse = false, type = 'button', newTab = true, ...rest },
  ref,
) {
  const cls = `arrow-link arrow-link--${variant}${reverse ? ' arrow-link--reverse' : ''} ${className}`
  const inner = (
    <>
      <span className="arrow-link__text">{children}</span>
      <span className="arrow-link__icon" aria-hidden="true">
        <span className="arrow-link__a"><Arrow /></span>
        <span className="arrow-link__b"><Arrow /></span>
      </span>
    </>
  )
  if (to !== undefined) {
    return <Link ref={ref} to={to} className={cls} {...rest}>{inner}</Link>
  }
  if (href !== undefined) {
    const external = /^https?:/i.test(href)
    return (
      <a
        ref={ref}
        href={href}
        className={cls}
        {...(external && newTab ? { target: '_blank', rel: 'noopener noreferrer' } : {})}
        {...rest}
      >
        {inner}
      </a>
    )
  }
  return <button ref={ref} type={type} className={cls} {...rest}>{inner}</button>
})

export default ArrowLink
