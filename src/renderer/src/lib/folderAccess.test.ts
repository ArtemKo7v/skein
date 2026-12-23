import { describe, expect, it } from 'vitest'
import { noFoldersReason } from './folderAccess'

describe('why project folders are missing', () => {
  it('says nothing where they work, and tells an http page and Brave apart from the rest', () => {
    expect(noFoldersReason({ supportsFolders: true, secure: true, brave: true })).toBeNull()
    expect(noFoldersReason({ supportsFolders: false, secure: false, brave: true })).toMatch(/https/)
    expect(noFoldersReason({ supportsFolders: false, secure: true, brave: true })).toMatch(/Brave/)
    expect(noFoldersReason({ supportsFolders: false, secure: true, brave: false })).toMatch(/This browser/)
  })
})
