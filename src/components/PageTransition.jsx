import { forwardRef } from 'react'

// Route transitions now live in src/motion/RouteTransition.jsx. Pages keep
// wrapping themselves in <PageTransition className="..."> as their <main>.
const PageTransition = forwardRef(function PageTransition({ children, className = '', style, ...rest }, ref) {
  return (
    <main ref={ref} className={className} style={style} {...rest}>
      {children}
    </main>
  )
})

export default PageTransition
