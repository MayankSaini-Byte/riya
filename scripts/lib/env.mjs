// Literal .env reader for scripts (keeps "$" in values intact, like the local API).
import { readFileSync } from 'node:fs'
import { join } from 'node:path'

export function loadEnv(root = process.cwd()) {
  for (const file of ['.env', '.env.local']) {
    let text
    try { text = readFileSync(join(root, file), 'utf8') } catch { continue }
    for (const line of text.split(/\r?\n/)) {
      const trimmed = line.trim()
      if (!trimmed || trimmed.startsWith('#') || !trimmed.includes('=')) continue
      const eq = line.indexOf('=')
      const key = line.slice(0, eq).trim()
      let value = line.slice(eq + 1).trim()
      if (value.length >= 2 && /^(["']).*\1$/.test(value)) value = value.slice(1, -1)
      if (process.env[key] === undefined) process.env[key] = value
    }
  }
}
