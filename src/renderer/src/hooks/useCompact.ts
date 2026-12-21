import { useSyncExternalStore } from 'react'

/**
 * Phones, upright or sideways: too narrow (or too short) for three columns, so the
 * shell shows one pane at a time. Keep in step with the `compact:` variant in tailwind.config.cjs.
 */
export const COMPACT_QUERY = '(max-width: 767px), (max-height: 499px) and (pointer: coarse)'

const query = typeof window !== 'undefined' && window.matchMedia ? window.matchMedia(COMPACT_QUERY) : null

export const isCompact = (): boolean => query?.matches ?? false

function subscribe(onChange: () => void): () => void {
  query?.addEventListener('change', onChange)
  return () => query?.removeEventListener('change', onChange)
}

export function useCompact(): boolean {
  return useSyncExternalStore(subscribe, isCompact, () => false)
}
