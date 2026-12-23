/**
 * Serves the built editor to your other devices, with one project folder on this
 * computer opened and saved straight from the page.
 *
 *   npm run build
 *   npm run serve -- <project folder> [--export <file>] [--host <address>] [--port <port>]
 *
 * There is no password: anyone who can reach the address can edit the project, so
 * listen on an address of a private network (a VPN such as WireGuard), or on
 * 127.0.0.1 (the default). It only ever touches the project folder and the export file.
 */
import { createHash } from 'node:crypto'
import { createServer } from 'node:http'
import { mkdir, readdir, readFile, rename, rm, stat, writeFile } from 'node:fs/promises'
import { basename, dirname, extname, join, resolve, sep } from 'node:path'
import { fileURLToPath } from 'node:url'
import { parseArgs } from 'node:util'

const HERE = dirname(fileURLToPath(import.meta.url))
const USAGE = 'Usage: npm run serve -- <project folder> [--export <file>] [--host <address>] [--port <port>] [--dist <built editor>]'
const MAX_BODY = 32 << 20
const LOOPBACK = ['127.0.0.1', 'localhost', '[::1]']
const TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.webp': 'image/webp',
  '.gif': 'image/gif',
  '.woff': 'font/woff',
  '.woff2': 'font/woff2'
}

/** An error the visitor gets as an HTTP status. */
const refuse = (status, message) => Object.assign(new Error(message), { status })

/**
 * The file or folder a request path may touch, or null. `project` and `export`
 * are the only roots, and inside the project only what a Skein project is made of.
 */
function locate(path, project, exportFile) {
  if (path === 'export') return exportFile
  const match = /^project\/(?:(project\.json)|(flows|translations|media)(?:\/([^/\\\0]+))?)$/.exec(path)
  if (!match || match[3]?.startsWith('.')) return null
  return join(project, match[1] ?? match[2], match[3] ?? '')
}

async function readBody(request) {
  const parts = []
  let size = 0
  for await (const part of request) {
    if ((size += part.length) > MAX_BODY) throw refuse(413, 'Too large')
    parts.push(part)
  }
  return Buffer.concat(parts)
}

/** Written beside the target and renamed over it, so a broken connection never leaves half a file. */
async function writeWhole(target, data) {
  await mkdir(dirname(target), { recursive: true })
  const draft = join(dirname(target), `.${basename(target)}.${process.pid}-${Date.now()}.tmp`)
  try {
    await writeFile(draft, data)
    await rename(draft, target)
  } catch (err) {
    await rm(draft, { force: true })
    throw err
  }
}

/** The server, not yet listening. `host` and `port` are what visitors type: other Host headers are refused. */
export function createEditorServer({ project, exportFile = null, dist, host, port }) {
  const site = resolve(dist)
  const root = resolve(project)
  const target = exportFile && resolve(exportFile)
  if (target && (target + sep).startsWith(root + sep)) throw new Error('The export file must be outside the project folder.')

  const allowedHosts = () => {
    const at = server.address()?.port ?? port
    const names = LOOPBACK.includes(host) || host === '::1' ? LOOPBACK : [host.includes(':') ? `[${host}]` : host]
    return names.flatMap((name) => (at === 80 ? [name, `${name}:80`] : [`${name}:${at}`]))
  }

  async function files(request, reply, path) {
    const listing = path.endsWith('/')
    const at = locate(listing ? path.slice(0, -1) : path, root, target)
    if (!at) throw refuse(403, 'Outside the project')
    const isFolder = dirname(at) === root && basename(at) !== 'project.json' && at !== target
    if (listing !== isFolder) throw refuse(listing ? 404 : 403, 'Not a file')
    if (request.method === 'PUT') {
      if (listing) throw refuse(403, 'Not a file')
      await writeWhole(at, await readBody(request))
      return reply.end()
    }
    if (request.method === 'DELETE') {
      if (listing || at === target || path === 'project/project.json') throw refuse(403, 'Never deleted')
      await rm(at)
      return reply.end()
    }
    if (listing) {
      const entries = await readdir(at, { withFileTypes: true })
      reply.setHeader('content-type', TYPES['.json'])
      return reply.end(JSON.stringify(entries.map((e) => ({ name: e.name, folder: e.isDirectory() }))))
    }
    const info = await stat(at)
    if (!info.isFile()) throw refuse(404, 'Not a file')
    reply.setHeader('content-type', 'application/octet-stream')
    reply.setHeader('x-modified', Math.floor(info.mtimeMs))
    reply.end(request.method === 'HEAD' ? undefined : await readFile(at))
  }

  async function answer(request, reply) {
    // A page of another site must not reach the files through the visitor's browser: neither
    // directly (Origin) nor by pointing its own name at this address (Host).
    const { host: asked, origin } = request.headers
    if (!allowedHosts().includes(asked) || (origin && origin !== `http://${asked}`)) throw refuse(403, 'Another site')
    if (!['GET', 'HEAD', 'PUT', 'DELETE'].includes(request.method)) throw refuse(405, 'Method')
    reply.setHeader('cache-control', 'no-store')
    reply.setHeader('x-content-type-options', 'nosniff')

    let path
    try {
      path = decodeURIComponent(new URL(request.url, 'http://local').pathname)
    } catch {
      throw refuse(400, 'Bad address')
    }
    if (path.startsWith('/files/')) return files(request, reply, path.slice(7))
    if (path === '/sha256' && request.method === 'PUT') return reply.end(createHash('sha256').update(await readBody(request)).digest())
    if (!['GET', 'HEAD'].includes(request.method)) throw refuse(405, 'Method')
    if (path === '/' || path === '/app') return reply.writeHead(302, { location: '/app/' }).end()

    const own = path === '/serve-page.js' ? join(HERE, 'page.js') : resolve(site, '.' + (path.endsWith('/') ? path + 'index.html' : path))
    if (path !== '/serve-page.js' && !own.startsWith(site + sep)) throw refuse(403, 'Outside the site')
    let data = await readFile(own)
    if (path === '/app/') {
      const settings = JSON.stringify({ projectName: basename(root), exportName: target && basename(target) }).replaceAll('<', '\\u003c')
      const head = `</title>\n    <script type="application/json" id="skein-serve">${settings}</script>\n    <script src="/serve-page.js"></script>`
      data = data.toString().replace('</title>', () => head)
    }
    reply.setHeader('content-type', TYPES[extname(own)] ?? 'application/octet-stream')
    reply.end(request.method === 'HEAD' ? undefined : data)
  }

  const server = createServer((request, reply) => {
    answer(request, reply).catch((err) => {
      const status = err.status ?? (['ENOENT', 'ENOTDIR', 'EISDIR'].includes(err.code) ? 404 : 500)
      if (status === 500) console.error(err)
      if (!reply.headersSent) reply.writeHead(status)
      reply.end()
    })
  })
  return server
}

async function main() {
  const { values, positionals } = parseArgs({
    allowPositionals: true,
    options: {
      export: { type: 'string' },
      host: { type: 'string', default: '127.0.0.1' },
      port: { type: 'string', default: '8190' },
      dist: { type: 'string', default: resolve(HERE, '../../dist') }
    }
  })
  const [project] = positionals
  const port = Number(values.port)
  if (positionals.length !== 1 || !Number.isInteger(port) || port < 1 || port > 65535) throw new Error(USAGE)
  if (['0.0.0.0', '::', '[::]', '*', ''].includes(values.host)) throw new Error('Give one address to listen on, not every address of this computer.')
  await stat(join(project, 'project.json')).catch(() => {
    throw new Error(`${project} isn't a Skein project folder: it has no project.json.`)
  })
  await stat(join(values.dist, 'app/index.html')).catch(() => {
    throw new Error('The editor isn’t built yet: run npm run build first.')
  })
  const host = values.host.replace(/^\[|\]$/g, '')
  const server = createEditorServer({ project, exportFile: values.export, dist: values.dist, host, port })
  server.on('error', (err) => {
    console.error(err.message)
    process.exitCode = 1
  })
  server.listen(port, host, () => {
    console.log(`Skein: http://${host.includes(':') ? `[${host}]` : host}:${port}/app/`)
    console.log(`Project: ${resolve(project)}`)
    console.log(`Export:  ${values.export ? resolve(values.export) : 'not set (--export <file>)'}`)
    console.log('No password: anyone who can reach this address can edit the project.')
  })
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  main().catch((err) => {
    console.error(err.message)
    process.exitCode = 1
  })
}
