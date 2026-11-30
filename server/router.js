// Vercel's Hobby plan allows 12 serverless functions per deployment. Instead
// of one function per endpoint, each API area is a single function
// (api/admin.js, api/auth.js, api/public.js). vercel.json rewrites
// /api/<area>/<name> to /api/<area>?route=<name>, and this router hands the
// request to handlers/<area>/<name>.js. Public URLs are unchanged.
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
    // The route name is routing data, not an input to the handler.
    const { route: _ignored, ...rest } = query
    req.query = rest
    return handler(req, res)
  }
}
