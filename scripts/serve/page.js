// Runs in the page before the editor, when it is served by scripts/serve/server.mjs.
// Browsers give no folder access to plain http pages, so the file pickers are replaced
// by handles that read and write one project folder through that server.
;(() => {
  const { projectName, exportName } = JSON.parse(document.getElementById('skein-serve').textContent)

  const url = (path) => '/files/' + path.split('/').map(encodeURIComponent).join('/')
  const fail = (name, message) => {
    throw new DOMException(message, name)
  }
  const ask = async (path, options) => {
    const reply = await fetch(url(path), { cache: 'no-store', ...options })
    if (reply.status === 404) fail('NotFoundError', 'Not found: ' + path)
    if (!reply.ok) throw new Error(`The server refused ${path} (${reply.status}).`)
    return reply
  }

  const file = (path, name = path.split('/').pop()) => ({
    kind: 'file',
    name,
    getFile: async () => {
      const reply = await ask(path)
      return new File([await reply.arrayBuffer()], name, { lastModified: Number(reply.headers.get('x-modified')) })
    },
    createWritable: async () => {
      const parts = []
      return {
        write: async (data) => void parts.push(data),
        close: async () => void (await ask(path, { method: 'PUT', body: new Blob(parts) }))
      }
    }
  })

  const folder = (path, name) => ({
    kind: 'directory',
    name,
    getFileHandle: async (child, options) => {
      if (!options?.create) await ask(`${path}/${child}`, { method: 'HEAD' })
      return file(`${path}/${child}`)
    },
    getDirectoryHandle: async (child, options) => {
      if (!options?.create) await ask(`${path}/${child}/`)
      return folder(`${path}/${child}`, child)
    },
    removeEntry: async (child) => void (await ask(`${path}/${child}`, { method: 'DELETE' })),
    values: async function* () {
      // A folder the project doesn't have yet reads as empty; any other failure must not.
      let entries = []
      try {
        entries = await (await ask(path + '/')).json()
      } catch (err) {
        if (err.name !== 'NotFoundError') throw err
      }
      for (const entry of entries) yield entry.folder ? folder(`${path}/${entry.name}`, entry.name) : file(`${path}/${entry.name}`)
    }
  })

  // The picker answers with a folder that holds the project, not the project itself:
  // Save As accepts a picked project folder, and would write another project over it.
  const only = `This server opens and saves ${projectName} only.`
  const shelf = {
    kind: 'directory',
    name: 'server',
    getFileHandle: async () => fail('NotFoundError', only),
    getDirectoryHandle: async () => {
      throw new Error(only)
    },
    values: async function* () {
      yield folder('project', projectName)
    }
  }

  window.showDirectoryPicker = async (options) => {
    if (options?.id !== 'skein-project') throw new Error('This server can’t export with “Include media”. Turn it off to export the story.')
    return shelf
  }
  window.showOpenFilePicker = async () => {
    throw new Error(only)
  }
  window.showSaveFilePicker = async (options) => {
    if (options?.id !== 'skein-export') throw new Error(only)
    if (!exportName) throw new Error('This server was started without --export, so it has nowhere to write the export.')
    return file('export', exportName)
  }

  // Browsers leave these out of plain http pages too.
  if (!crypto.randomUUID) {
    crypto.randomUUID = () => {
      const bytes = crypto.getRandomValues(new Uint8Array(16))
      bytes[6] = (bytes[6] & 0x0f) | 0x40
      bytes[8] = (bytes[8] & 0x3f) | 0x80
      const hex = Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('')
      return [hex.slice(0, 8), hex.slice(8, 12), hex.slice(12, 16), hex.slice(16, 20), hex.slice(20)].join('-')
    }
  }
  if (!crypto.subtle) {
    // Only SHA-256 is asked for (image names).
    const digest = async (_algorithm, bytes) => {
      const reply = await fetch('/sha256', { method: 'PUT', body: bytes })
      if (!reply.ok) throw new Error(`The server refused the image (${reply.status}).`)
      return reply.arrayBuffer()
    }
    Object.defineProperty(crypto, 'subtle', { value: { digest } })
  }
})()
