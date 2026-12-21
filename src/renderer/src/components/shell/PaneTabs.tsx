import { useRef } from 'react'
import { FileText, FolderTree, Play, SlidersHorizontal, Workflow, type LucideIcon } from 'lucide-react'
import type { Project } from '@shared/schema'
import { cx } from '../../lib/cx'
import { usePlay } from '../../store/play'
import { useProjectStore } from '../../store/projectStore'
import { useTests } from '../../store/tests'
import { useUi, type Pane } from '../../store/ui'
import { needsAttention, useProblems } from '../problems/ProblemsPanel'

/** The bottom tabs that switch panes on a phone. */
export function PaneTabs({ project, pane }: { project: Project; pane: Pane }) {
  const setPane = useUi((s) => s.setPane)
  const doc = useProjectStore((s) => s.activeDoc)
  const lastFlow = useRef<string | null>(null)
  if (doc?.kind === 'flow') lastFlow.current = doc.id
  const problems = needsAttention(useProblems(project, useTests((s) => s.results)))
  const errors = problems.some((p) => p.level === 'error')

  // Play the flow on screen; from an entity or a settings page, the last one opened.
  const flowId = lastFlow.current
  const flow = flowId ? project.flows[flowId] : undefined
  const canPlay = Boolean(flow && Object.keys(flow.nodes).length > 0)

  const showDoc = () => {
    // Coming back from Play: show the line the story is on.
    const { session, follow } = usePlay.getState()
    const at = session?.currentNodeId
    if (pane === 'play' && session && at && follow) useProjectStore.getState().focusNode(session.flowId, at)
    setPane('doc')
  }
  const showPlay = () => {
    if (!flow) return
    // Pick the play-through back up where it was, even if the story has moved on to another flow.
    const s = usePlay.getState()
    s.openFor(s.open && s.flowId && project.flows[s.flowId] && s.session?.startFlowId === flow.id ? s.flowId : flow.id)
  }

  const tabs: { id: Pane; label: string; icon: LucideIcon; onClick(): void; disabled?: boolean; badge?: number }[] = [
    { id: 'explorer', label: 'Explorer', icon: FolderTree, onClick: () => setPane('explorer'), badge: problems.length },
    { id: 'doc', label: doc?.kind === 'flow' ? 'Flow' : 'Page', icon: doc?.kind === 'flow' ? Workflow : FileText, onClick: showDoc },
    { id: 'play', label: 'Play', icon: Play, onClick: showPlay, disabled: !canPlay },
    { id: 'details', label: 'Details', icon: SlidersHorizontal, onClick: () => setPane('details') }
  ]

  return (
    <nav aria-label="Panes" className="grid shrink-0 grid-cols-4 border-t border-line bg-panel pb-[env(safe-area-inset-bottom)]">
      {tabs.map((t) => (
        <button
          key={t.id}
          type="button"
          aria-current={pane === t.id ? 'page' : undefined}
          disabled={t.disabled}
          onClick={t.onClick}
          className={cx(
            'relative flex h-14 flex-col items-center justify-center gap-1 text-2xs font-medium transition-colors disabled:opacity-35 [@media(max-height:499px)]:h-10 [@media(max-height:499px)]:flex-row [@media(max-height:499px)]:gap-2',
            pane === t.id ? 'text-accent' : 'text-muted'
          )}
        >
          <span className="relative">
            <t.icon size={20} strokeWidth={1.8} />
            {t.badge ? (
              <span
                aria-label={`${t.badge} problem${t.badge === 1 ? '' : 's'}`}
                className={cx('absolute -top-1 left-3.5 min-w-4 rounded-full px-1 text-center text-[10px] font-semibold leading-4 text-bg', errors ? 'bg-danger' : 'bg-warn')}
              >
                {t.badge}
              </span>
            ) : null}
          </span>
          {t.label}
        </button>
      ))}
    </nav>
  )
}
