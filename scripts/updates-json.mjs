// Writes the Zotero update manifest for a packaged release.
// Usage: node scripts/updates-json.mjs <xpi> <out> <owner/repo> [tag]
import {createHash} from 'node:crypto'
import {readFileSync, writeFileSync} from 'node:fs'

const [xpi, out, repo, tagArg] = process.argv.slice(2)
if (!xpi || !out || !repo) throw new Error('Usage: node scripts/updates-json.mjs <xpi> <out> <owner/repo>')
const manifest = JSON.parse(readFileSync(new URL('../addon/manifest.json', import.meta.url)))
const {id, strict_min_version, strict_max_version} = manifest.applications.zotero
const tag = tagArg || `v${manifest.version}`
const hash = createHash('sha256').update(readFileSync(xpi)).digest('hex')
const update = {
  version: manifest.version,
  update_link: `https://github.com/${repo}/releases/download/${tag}/Type-Papers.xpi`,
  update_hash: `sha256:${hash}`,
  applications: {zotero: {strict_min_version, strict_max_version}}
}
writeFileSync(out, JSON.stringify({addons: {[id]: {updates: [update]}}}, null, 2) + '\n')
