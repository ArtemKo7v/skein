# About this fork

This is a fork of [Skein](https://github.com/charlfourie/skein) by Charl Fourie, based on
version 0.11.1 (commit `36c36f3`). It is not the official version and its author doesn't
support it. It fixes a few problems and adds no story features: **the project format, the
export format and the runtimes are the original ones**, so projects and exports move freely
between this fork and the original.

`main` is an unchanged copy of the author's `main`. Everything below is on the `fixes`
branch.

## What is different

**Typed text is no longer lost.** Fields put their text in the project when the cursor
leaves them, and in several cases that came too late or never. Now everything typed is taken
in before anything reads the project or moves on (`src/renderer/src/lib/drafts.ts`):

- Ctrl+S with the cursor still in a field saves what you typed, and the cursor stays there.
- Selecting another line in the script view keeps text typed in the inspector.
- A condition or action survives opening the **Insert** menu and clicking elsewhere.
- Closing the project, starting a new one or opening another asks first, and closing the
  browser tab warns, when the only change is still in a field.
- The export dialog shows, and Play runs, what is on the screen.
- A comment that wasn't sent, or a scene that wasn't added, is still there when you come back.
  They are kept in memory, so closing the tab still loses them, after a warning.

**A server for your other devices.** `npm run serve` opens one project folder in a browser on
another device in your private network. See
[docs/WEB.md](docs/WEB.md#from-your-other-devices).

**Plain `http://` pages.** The copy buttons no longer fail where the browser has no
`navigator.clipboard`.

**Brave.** The documentation no longer says that Brave can open project folders, and the
Welcome screen says why folders are missing.

## Taking a new version from the author

```bash
git fetch upstream
git switch main && git merge --ff-only upstream/main && git push origin main
git switch fixes && git rebase main
npm ci --ignore-scripts && npm run typecheck && npm test && npm run build
git push --force-with-lease origin fixes
```

If the author has fixed something listed here, drop that commit during the rebase. Read the
new version's notes on formats in [docs/VERSIONING.md](docs/VERSIONING.md) before saving a
project with it: a project saved in a newer format doesn't open in an older Skein.

## Licence

The licences are the original ones: Apache 2.0 for the editor ([LICENSE](LICENSE),
[NOTICE](NOTICE)) and MIT for the runtimes ([runtimes/LICENSE](runtimes/LICENSE)). The
runtimes are unchanged.

Every changed file says so in a comment at its top, except `package.json`, which can't hold
one: a `serve` script was added to it. New files: `FORK.md`, `scripts/serve/`, and in
`src/renderer/src/lib/`: `copyText.ts`, `drafts.ts`, `drafts.test.ts`, `folderAccess.ts`,
`folderAccess.test.ts`.
