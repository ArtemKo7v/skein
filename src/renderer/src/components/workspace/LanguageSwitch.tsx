import { Languages as LanguagesIcon } from 'lucide-react'
import type { Project } from '@shared/schema'
import { languageName } from '@shared/translations'
import { PSEUDO } from '@shared/localize'
import { useUi, useViewLanguage } from '../../store/ui'
import { cx } from '../../lib/cx'

/**
 * Which language the canvas, script view, inspector and Play show: the source,
 * a language it's translated into (set under Languages), or the pseudo-language.
 */
export function LanguageSwitch({ project }: { project: Project }) {
  const lang = useViewLanguage(project)
  const set = useUi((s) => s.setViewLanguage)
  const { source, targets } = project.languages
  return (
    <label
      className={cx(
        'relative mb-1 flex h-7 shrink-0 items-center gap-1.5 rounded-md px-2 ring-1 transition-colors compact:h-9 compact:px-2.5',
        lang ? 'bg-accent/10 text-accent ring-accent/40' : 'bg-bg text-faint ring-line hover:text-fg'
      )}
      title={lang === PSEUDO ? 'Every text accented and about 40% longer, to find text the game hard-codes or boxes too small. Nothing to edit.' : lang ? `Showing ${languageName(lang)}: edits change the translation, not the ${languageName(source)} text` : 'Show the story in another language'}
    >
      <LanguagesIcon size={12} className="compact:h-4 compact:w-4" />
      {/* On a phone the picker is just the icon (and the language, when it isn't the source). */}
      {lang && <span className="hidden font-mono text-2xs font-medium compact:inline">{lang === PSEUDO ? 'Test' : lang}</span>}
      <select
        aria-label="Language shown"
        value={lang ?? ''}
        onChange={(e) => set(e.target.value || null)}
        className="cursor-pointer bg-transparent pr-0.5 text-2xs font-medium outline-none compact:absolute compact:inset-0 compact:w-full compact:opacity-0"
      >
        <option value="">{languageName(source)} (written in)</option>
        {targets.map((t) => (
          <option key={t} value={t}>
            {languageName(t)}
          </option>
        ))}
        <option value={PSEUDO}>Pseudo-language (a test)</option>
      </select>
    </label>
  )
}
