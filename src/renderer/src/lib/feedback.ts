import { SCHEMA_VERSION } from '@shared/schema'
import { SKEIN_VERSION } from '@shared/version'

/** A new GitHub issue, with the version filled in. Only the version goes along: no project content. */
export const FEEDBACK_URL = `https://github.com/charlfourie/skein/issues/new?body=${encodeURIComponent(
  `**What happened?**\n\n\n**What did you expect?**\n\n\n**Steps to see it** (a demo is fine)\n\n\n---\nSkein ${SKEIN_VERSION} · format v${SCHEMA_VERSION}`
)}`
