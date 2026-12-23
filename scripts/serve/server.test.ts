import { mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs'
import { request, type IncomingHttpHeaders, type Server } from 'node:http'
import type { AddressInfo } from 'node:net'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import { createEditorServer } from './server.mjs'

const root = mkdtempSync(join(tmpdir(), 'skein-serve-'))
const project = join(root, 'Story.skein')
const exportFile = join(root, 'game', 'story.json')
const dist = join(root, 'dist')
let server: Server
let port: number

interface Answer {
  status: number
  headers: IncomingHttpHeaders
  body: string
}

/** Raw paths and headers, which fetch would tidy or refuse to send. */
function ask(path: string, options: { method?: string; headers?: Record<string, string>; body?: string } = {}): Promise<Answer> {
  return new Promise((resolve, reject) => {
    const req = request({ host: '127.0.0.1', port, path, method: options.method, headers: options.headers }, (res) => {
      let body = ''
      res.setEncoding('utf8').on('data', (d: string) => (body += d))
      res.on('end', () => resolve({ status: res.statusCode!, headers: res.headers, body }))
    })
    req.on('error', reject)
    req.end(options.body)
  })
}
const put = (path: string, body = 'x', headers = {}) => ask(path, { method: 'PUT', body, headers })

beforeAll(async () => {
  mkdirSync(join(project, 'flows'), { recursive: true })
  mkdirSync(join(dist, 'app'), { recursive: true })
  writeFileSync(join(project, 'project.json'), '{"a":1}')
  writeFileSync(join(project, 'flows', 'one.json'), '{}')
  writeFileSync(join(project, 'notes.txt'), 'private')
  writeFileSync(join(root, 'secret.txt'), 'private')
  writeFileSync(join(dist, 'app', 'index.html'), '<head><title>Skein</title></head>')
  server = createEditorServer({ project, exportFile, dist, host: '127.0.0.1', port: 0 })
  await new Promise<void>((done) => server.listen(0, '127.0.0.1', done))
  port = (server.address() as AddressInfo).port
})
afterAll(async () => {
  await new Promise((done) => server.close(done))
  rmSync(root, { recursive: true, force: true })
})

describe('serving the editor to other devices', () => {
  it('puts its page script and the names (never the paths) into the editor', async () => {
    const page = await ask('/app/')
    expect(page.body).toContain('"projectName":"Story.skein"')
    expect(page.body).toContain('"exportName":"story.json"')
    expect(page.body).toContain('/serve-page.js')
    expect(page.body).not.toContain(root)
    expect((await ask('/serve-page.js')).headers['content-type']).toMatch('javascript')
  })

  it('reads, lists, writes and removes the project’s own files', async () => {
    expect((await ask('/files/project/project.json')).body).toBe('{"a":1}')
    expect(JSON.parse((await ask('/files/project/flows/')).body)).toEqual([{ name: 'one.json', folder: false }])
    expect((await ask('/files/project/translations/')).status).toBe(404)
    expect((await put('/files/project/translations/en.json', 'hello')).status).toBe(200)
    expect(readFileSync(join(project, 'translations', 'en.json'), 'utf8')).toBe('hello')
    expect(readdirSync(join(project, 'translations'))).toEqual(['en.json']) // no half-written files left
    expect((await ask('/files/project/translations/en.json', { method: 'DELETE' })).status).toBe(200)
    expect(readdirSync(join(project, 'translations'))).toEqual([])
  })

  it('writes the export, making its folder', async () => {
    expect((await put('/files/export', '{"story":1}')).status).toBe(200)
    expect(readFileSync(exportFile, 'utf8')).toBe('{"story":1}')
  })

  it.each([
    '/files/project/notes.txt',
    '/files/project/../secret.txt',
    '/files/project/flows/../../secret.txt',
    '/files/project/flows/..%2f..%2fsecret.txt',
    '/files/project/flows/%2e%2e',
    '/files/project/flows/.hidden',
    '/files/project/flows/a%5cb',
    '/files/project/flows/a%00b',
    '/files/export/other.json',
    '/files/etc/passwd',
    '/..%2fsecret.txt'
  ])('has no way out through %s', async (path) => {
    for (const method of ['GET', 'PUT', 'DELETE']) {
      const answer = await ask(path, { method, body: method === 'PUT' ? 'x' : undefined })
      expect(answer.status).toBeGreaterThanOrEqual(400)
      expect(answer.body).toBe('')
    }
    expect(readFileSync(join(root, 'secret.txt'), 'utf8')).toBe('private')
    expect(readFileSync(join(project, 'notes.txt'), 'utf8')).toBe('private')
  })

  it('never deletes project.json, a folder or the export', async () => {
    for (const path of ['/files/project/project.json', '/files/project/flows/', '/files/project/flows', '/files/export'])
      expect((await ask(path, { method: 'DELETE' })).status).toBe(403)
  })

  it('turns away other sites: a foreign Origin, or their name pointed at this address', async () => {
    const own = `127.0.0.1:${port}`
    expect((await put('/files/project/flows/one.json', '{}', { origin: `http://${own}` })).status).toBe(200)
    expect((await put('/files/project/flows/one.json', 'bad', { origin: 'http://evil.example' })).status).toBe(403)
    expect((await put('/files/project/flows/one.json', 'bad', { origin: 'null' })).status).toBe(403)
    expect((await ask('/files/project/project.json', { headers: { host: `evil.example:${port}` } })).status).toBe(403)
    expect(readFileSync(join(project, 'flows', 'one.json'), 'utf8')).toBe('{}')
    expect((await ask('/app/', { headers: { host: `localhost:${port}` } })).status).toBe(200)
  })

  it('refuses other methods, broken addresses and an export inside the project', async () => {
    expect((await ask('/app/', { method: 'POST' })).status).toBe(405)
    expect((await put('/app/index.html')).status).toBe(405)
    expect((await ask('/%E0%A4%A')).status).toBe(400)
    expect(() => createEditorServer({ project, exportFile: join(project, 'project.json'), dist, host: '127.0.0.1', port: 1 })).toThrow(/outside/)
  })
})
