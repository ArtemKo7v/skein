import type { Server } from 'node:http'

export function createEditorServer(options: { project: string; exportFile?: string | null; dist: string; host: string; port: number }): Server
