<!-- Modified in the ArtemKo7v/skein fork; see FORK.md. -->
# Skein in the browser

Skein is a web app. The hosted copy is at [skein.charl.space](https://skein.charl.space)
(the front page; the editor itself is at [/app/](https://skein.charl.space/app/)),
and you can run your own (below). Either way, your projects are files on your own
computer: Skein reads and writes them through the browser, and nothing you write is
uploaded anywhere.

## What each browser can do

| | Chrome, Edge, Arc | Brave, Firefox, Safari |
|---|---|---|
| Projects | Folders (one file per flow), or single `.skein.json` files | Single `.skein.json` files |
| Open | The browser's folder or file picker; reads the real files | File picker (uploads a copy into the tab) |
| Save | Writes the real files in place (the browser asks once per visit) | Downloads the file |
| Recent projects | Remembered across visits | Not available |
| Changed on disk (a `git pull`) | Noticed within a couple of seconds | No |
| Images | Kept as files in the project's `media/` folder, as they were added | Kept inside the `.skein.json`, scaled down to 1024 px and saved as WebP |
| Export with **Include media** | Writes the export and a `media/` folder into a folder you pick | Downloads a `.zip` holding both |

Chrome, Edge and Arc have the [File System Access API](https://developer.mozilla.org/docs/Web/API/File_System_API).
Firefox and Safari don't offer it, so Skein falls back to uploads and downloads there.

**Brave** is built on Chromium but leaves the file and folder pickers out: `showDirectoryPicker`,
`showOpenFilePicker` and `showSaveFilePicker` were all missing in a standard installation
(checked in December 2026). It is said to have a setting for them in `brave://flags`; that
hasn't been tried with Skein.

The API also needs a secure page: `https://`, or `localhost`. On plain `http://` no browser
offers it. To edit a project from another device, see
[From your other devices](#from-your-other-devices).

## On a phone

On a narrow screen (or a phone held sideways) the editor shows one pane at a time, with
tabs along the bottom: **Explorer** (with search and problems), **Flow** (or the page
that's open), **Play** and **Details** (the inspector). Opening something from the
explorer, search or problems shows it straight away. New, Open, Save as and Export are
under **⋮** at the top.

On the canvas:

- Swipe to pan and pinch to zoom. A big flow opens on its first start node; **Fit to view**
  shows all of it.
- Tap a node or connection to select it. The bar at the bottom has **Edit**, **Add next**
  (a node connected after it), **Delete** and **More** (copy, duplicate, select after or before).
  **Back to flow** at the top of Details returns to the canvas.
- Only a selected node moves when you drag it, so swiping across the others is safe.
- **+** adds a node in the middle of the screen. To connect two nodes, select one and drag
  from its output.

What a phone's browser can open and save follows the table above. Where it can't open files
in place, Save downloads a copy.

## Shortcuts

| Keys | Does |
| --- | --- |
| Ctrl/⌘ + O | Open a project (a folder where the browser supports it) |
| Ctrl/⌘ + Shift + O | Open a single `.skein.json` file |
| Ctrl/⌘ + S, Ctrl/⌘ + Shift + S | Save, Save As |
| Ctrl/⌘ + E | Export for a game engine |
| Ctrl/⌘ + Z, Ctrl + Y (⌘ + Shift + Z) | Undo, redo |
| Alt + N | New project (browsers keep Ctrl+N for a new window) |
| Ctrl/⌘ + Shift + W | Close the project |
| Ctrl/⌘ + F | Search and replace (instead of the browser's find, which can't see the canvas) |
| ? | Every shortcut, including the canvas and quick line entry |

The page warns before the tab closes while there are unsaved changes. If it closes anyway
(or the browser crashes), the copy Skein keeps in browser storage is offered back on the
Welcome screen next time; see [Unsaved changes are kept](GUIDE.md#unsaved-changes-are-kept).

Copy and paste of nodes, and pasting an image into a portrait or image slot, use the
normal clipboard events, so the browser never asks for clipboard permission. Images are
shown from memory (`blob:` URLs), which the Content-Security-Policy allows; nothing is
fetched from anywhere.

## Run your own copy

Skein is a static site. Run it locally, on a laptop with no internet once installed, or
on any web server:

```bash
npm install
npm run dev        # http://localhost:5173 (front page) and /app/ (the editor), with hot reload
npm run build      # the static site, in dist/
npm run preview    # serve the build locally
```

### From your other devices

`npm run serve` opens one project folder of this computer in a browser on another device,
over a private network such as a WireGuard VPN. The browser there needs no access to
files, so any modern one will do, on plain `http://` too.

```bash
npm run build
npm run serve -- ~/Stories/Story.skein --export ~/Game/story.game.json --host 10.0.0.1 --port 8190
```

| Option | Means | Without it |
| --- | --- | --- |
| *(first argument)* | The project folder to open. **Open project** opens it and **Save** writes to it. | Required |
| `--export` | The one file **Export for game engine** writes | Export says it has nowhere to write |
| `--host` | The one address to listen on: this computer's address in that network | `127.0.0.1`, this computer only |
| `--port` | The port | `8190` |
| `--dist` | Another build of the editor | `dist/` |

**There is no password and no encryption of its own:** anyone who can reach the address can
edit the project. Use an address only your own devices can reach, never a public one.

The server touches nothing but that project's files (`project.json`, `flows/`,
`translations/`, `media/`) and the export file. It refuses to listen on every address at
once, and turns away requests made by other sites' pages (it checks `Host` and `Origin`).
Save As, other projects and exporting with **Include media** don't work through it.
Two devices can have the project open, but the last to save wins: the editor says when the
files changed underneath it.

The site has two pages. The **front page** at `/` (`web/index.html`, with its CSS and
fonts in `web/landing/`) says what Skein is, in plain HTML and CSS with none of the
editor's code. The **editor** is at `/app/` (`web/app/index.html`). `/app/?demo=coffee-order`,
`?demo=museum-heist` or `?demo=lantern-road` opens a demo straight away; the front page links to all three.

`src/renderer/src/web/browserApi.ts` is the bridge between the editor and the browser
(files, Recent, shortcuts); `src/renderer/src/web/main.tsx` installs it and starts the editor.

## Vercel

`vercel.json` holds the build settings (no framework preset, output `dist/`) and
security headers. Pushes to `main` deploy to production; pushes to `next` deploy a
preview (see [CONTRIBUTING.md](../CONTRIBUTING.md)).

## Analytics

The hosted copy uses [Vercel Web Analytics](https://vercel.com/docs/analytics) to count
visits. It sets no cookies and collects no personal data, and it never sees your
projects. A copy you run yourself sends nothing (on Vercel, only once you enable Web
Analytics for your own project). Remove the `inject()` call in `web/main.tsx` to drop it.
