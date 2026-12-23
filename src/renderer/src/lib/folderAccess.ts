/** Why this browser can't open project folders, for the Welcome screen (null: it can). */
export function noFoldersReason(at: { supportsFolders: boolean; secure: boolean; brave: boolean }): string | null {
  if (at.supportsFolders) return null
  if (!at.secure) return 'Browsers only open project folders on https:// pages and on localhost, and this page is neither.'
  if (at.brave) return 'Brave turns off the access to files that project folders need, although it is built on Chromium.'
  return 'This browser can’t open project folders.'
}
