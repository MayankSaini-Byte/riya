// Vercel's Hobby plan allows 12 serverless functions per deployment. Instead
// of one function per endpoint, each API area (admin, auth, public) is a single
// function at api/<area>/[route].js that hands the request to the matching
// handler in handlers/<area>/<route>.js. Public URLs are unchanged.
export function createRouter(routes) {
  return async function route(req, res) {
    const query = req.query || {}
    const name = Array.isArray(query.route) ? query.route[0] : query.route
    const handler = typeof name === 'string' && Object.hasOwn(routes, name) ? routes[name] : null
    if (!handler) {
      res.statusCode = 404
      res.setHeader('Content-Type', 'application/json; charset=utf-8')
      res.end(JSON.stringify({ error: 'Not found' }))
      return
    }
    // The dynamic segment is routing data, not an input to the handler.
    const { route: _ignored, ...rest } = query
    req.query = rest
    return handler(req, res)
  }
}
