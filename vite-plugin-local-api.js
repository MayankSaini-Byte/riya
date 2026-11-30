// Local API dev server.
//
// In production the files under /api run as Vercel serverless functions.
// `vite dev` only serves the frontend, so this plugin runs those same handlers
// inside the dev server — meaning `npm run dev` gives you the admin portal and
// its API locally, with no Vercel account, login, or deployment involved.
//
// It adapts the Vercel (req, res) shape to Node's native http objects and loads
// your git-ignored .env into process.env so the handlers find their secrets.

import { readFileSync } from 'node:fs'
import { stat } from 'node:fs/promises'
import { join } from 'node:path'

// Minimal .env reader that keeps values literal. We cannot use Vite's loadEnv
// here: it runs dotenv's variable expansion, which eats the "$" in scrypt
// password hashes (scrypt$salt$hash) and corrupts ADMIN_USERS_JSON.
function readEnvFile(path) {
  let text
  try { text = readFileSync(path, 'utf8') } catch { return {} }
  const result = {}
  for (const line of text.split(/\r?\n/)) {
    const trimmed = line.trim()
    if (!trimmed || trimmed.startsWith('#')) continue
    const eq = line.indexOf('=')
    if (eq < 0) continue
    const key = line.slice(0, eq).trim()
    let value = line.slice(eq + 1).trim()
    if (value.length >= 2 && ((value[0] === '"' && value.endsWith('"')) || (value[0] === "'" && value.endsWith("'")))) {
      value = value.slice(1, -1)
    }
    result[key] = value
  }
  return result
}

function readBody(req) {
  const method = (req.method || 'GET').toUpperCase()
  if (method === 'GET' || method === 'HEAD') return Promise.resolve(undefined)
  return new Promise(resolve => {
    const chunks = []
    req.on('data', chunk => chunks.push(chunk))
    req.on('end', () => {
      const raw = Buffer.concat(chunks).toString('utf8')
      if (!raw) return resolve(undefined)
      if ((req.headers['content-type'] || '').includes('application/json')) {
        try { return resolve(JSON.parse(raw)) } catch { return resolve(raw) }
      }
      resolve(raw)
    })
    req.on('error', () => resolve(undefined))
  })
}

export function localApi() {
  return {
    name: 'local-api',
    apply: 'serve',

    // Load every .env var into process.env (Vite only exposes VITE_ ones),
    // reading literally so "$" in secrets survives. A value already set in the
    // real environment wins; .env.local overrides .env.
    config() {
      const merged = { ...readEnvFile(join(process.cwd(), '.env')), ...readEnvFile(join(process.cwd(), '.env.local')) }
      for (const [key, value] of Object.entries(merged)) {
        if (process.env[key] === undefined) process.env[key] = value
      }

      // The admin writes through the server's project; the public pages read
      // the VITE_ project. If they differ, nothing saved shows up on the site.
      const serverProject = process.env.SANITY_PROJECT_ID || process.env.SANITY_API_PROJECT_ID || '94wv2qdl'
      const siteProject = process.env.VITE_SANITY_PROJECT_ID || '94wv2qdl'
      if (serverProject !== siteProject) {
        console.warn(`\n\x1b[33m⚠  Sanity mismatch: the admin writes to project "${serverProject}" but the site reads "${siteProject}".\n   Set SANITY_PROJECT_ID and VITE_SANITY_PROJECT_ID to the same project in .env.\x1b[0m\n`)
      }
    },

    configureServer(server) {
      const apiDir = join(server.config.root, 'api')

      server.middlewares.use(async (req, res, next) => {
        if (!req.url || !req.url.startsWith('/api/')) return next()

        const url = new URL(req.url, 'http://localhost')
        const route = url.pathname.replace(/^\/api\//, '').replace(/\/+$/, '')

        const sendJson = (status, body) => {
          res.statusCode = status
          res.setHeader('Content-Type', 'application/json; charset=utf-8')
          res.end(JSON.stringify(body))
        }

        // Resolve like Vercel: an exact file (api/<route>.js) wins, otherwise
        // a dynamic segment file (api/<area>/[route].js) receives the last
        // path segment as req.query.route.
        const exists = async path => { try { await stat(path); return true } catch { return false } }
        let file = join(apiDir, `${route}.js`)
        const dynamicParams = {}
        if (!(await exists(file))) {
          const slash = route.lastIndexOf('/')
          const dynamic = slash > 0 ? join(apiDir, route.slice(0, slash), '[route].js') : null
          if (!dynamic || !(await exists(dynamic))) {
            return sendJson(404, { error: `No local API route for /api/${route}` })
          }
          file = dynamic
          dynamicParams.route = route.slice(slash + 1)
        }

        try {
          // Shape the request the way the Vercel runtime would.
          req.query = { ...Object.fromEntries(url.searchParams.entries()), ...dynamicParams }
          req.body = await readBody(req)
          req.headers['x-forwarded-proto'] = 'http' // so the same-origin check matches http://localhost
          if (!req.headers['x-real-ip']) req.headers['x-real-ip'] = '127.0.0.1'

          // Add the Express-style helpers the handlers expect on res.
          res.status = code => { res.statusCode = code; return res }
          res.json = body => {
            if (!res.getHeader('Content-Type')) res.setHeader('Content-Type', 'application/json; charset=utf-8')
            res.end(JSON.stringify(body))
          }
          res.send = body => res.end(body)

          // Load through Vite's SSR module graph rather than a bare import(): it
          // invalidates a route *and its dependencies* (server/*.js) when files
          // change, so a git pull or edit never leaves a stale copy in memory.
          const module = await server.ssrLoadModule(file)
          if (typeof module.default !== 'function') {
            return sendJson(500, { error: `/api/${route} has no default export handler` })
          }
          await module.default(req, res)
        } catch (error) {
          server.config.logger.error(`[local-api] /api/${route} failed:\n${error?.stack || error}`)
          if (!res.writableEnded) sendJson(500, { error: `Local API error: ${error?.message || 'unknown'}` })
        }
      })
    },
  }
}
