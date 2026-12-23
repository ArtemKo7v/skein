import { createHash } from 'node:crypto'
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import type { Server } from 'node:http'
import type { AddressInfo } from 'node:net'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { createContext, runInContext } from 'node:vm'
import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import { createEditorServer } from './server.mjs'

/* eslint-disable @typescript-eslint/no-explicit-any */
const root = mkdtempSync(join(tmpdir(), 'skein-page-'))
const project = join(root, 'Story.skein')
const script = readFileSync(fileURLToPath(new URL('./page.js', import.meta.url)), 'utf8')
let server: Server

/** A page on plain http, as another device sees it: no pickers, no randomUUID, no subtle. */
function open(exportName: string | null): any {
  const at = `http://127.0.0.1:${(server.address() as AddressInfo).port}`
  const page: any = {
    crypto: { getRandomValues: (a: Uint8Array) => globalThis.crypto.getRandomValues(a) },
    document: { getElementById: () => ({ textContent: JSON.stringify({ projectName: 'Story.skein', exportName }) }) },
    fetch: (path: string, options?: RequestInit) => fetch(at + path, options),
    Blob,
    File,
    DOMException
  }
  page.window = page
  runInContext(script, createContext(page))
  return page
}

async function write(handle: any, ...parts: unknown[]) {
  const out = await handle.createWritable()
  for (const part of parts) await out.write(part)
  await out.close()
}

beforeAll(async () => {
  mkdirSync(join(project, 'flows'), { recursive: true })
  writeFileSync(join(project, 'project.json'), '{}')
  writeFileSync(join(project, 'flows', 'one.json'), 'one')
  server = createEditorServer({ project, exportFile: join(root, 'story.json'), dist: root, host: '127.0.0.1', port: 0 })
  await new Promise<void>((done) => server.listen(0, '127.0.0.1', done))
})
afterAll(async () => {
  await new Promise((done) => server.close(done))
  rmSync(root, { recursive: true, force: true })
})

describe('the page’s stand-in for folder access', () => {
  it('opens the one project, reads it and saves into it', async () => {
    const shelf = await open(null).showDirectoryPicker({ id: 'skein-project', mode: 'readwrite' })
    await expect(shelf.getFileHandle('project.json')).rejects.toMatchObject({ name: 'NotFoundError' })
    const inside = []
    for await (const entry of shelf.values()) inside.push(entry)
    expect(inside.map((e) => e.name)).toEqual(['Story.skein'])

    const dir = inside[0]
    expect(await (await (await dir.getFileHandle('project.json')).getFile()).text()).toBe('{}')
    await expect(dir.getDirectoryHandle('translations')).rejects.toMatchObject({ name: 'NotFoundError' })

    const flows = await dir.getDirectoryHandle('flows', { create: true })
    await write(await flows.getFileHandle('два.json', { create: true }), 'два')
    expect(readFileSync(join(project, 'flows', 'два.json'), 'utf8')).toBe('два')
    const names = []
    for await (const entry of flows.values()) names.push(entry.name)
    expect(names.sort()).toEqual(['one.json', 'два.json'])
    await flows.removeEntry('два.json')
    expect(existsSync(join(project, 'flows', 'два.json'))).toBe(false)
  })

  it('refuses Save As, other files and an export with images', async () => {
    const page = open('story.json')
    const shelf = await page.showDirectoryPicker({ id: 'skein-project' })
    await expect(shelf.getDirectoryHandle('Other.skein', { create: true })).rejects.toThrow('Story.skein only')
    await expect(page.showOpenFilePicker({})).rejects.toThrow('Story.skein only')
    await expect(page.showSaveFilePicker({ id: 'skein-project' })).rejects.toThrow('Story.skein only')
    await expect(page.showDirectoryPicker({ id: 'skein-export-folder' })).rejects.toThrow('Include media')
  })

  it('writes the export where the server was told to, or says there is nowhere', async () => {
    const handle = await open('story.json').showSaveFilePicker({ id: 'skein-export' })
    expect(handle.name).toBe('story.json')
    await write(handle, '{"a":', '1}')
    expect(readFileSync(join(root, 'story.json'), 'utf8')).toBe('{"a":1}')
    await expect(open(null).showSaveFilePicker({ id: 'skein-export' })).rejects.toThrow('--export')
  })

  it('makes ids and image names without the browser’s help', async () => {
    const { crypto } = open(null)
    const ids = new Set(Array.from({ length: 50 }, () => crypto.randomUUID()))
    expect(ids.size).toBe(50)
    for (const id of ids) expect(id).toMatch(/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/)
    const bytes = new Uint8Array([1, 2, 255])
    expect(Buffer.from(await crypto.subtle.digest('SHA-256', bytes)).toString('hex')).toBe(createHash('sha256').update(bytes).digest('hex'))
  })
})
