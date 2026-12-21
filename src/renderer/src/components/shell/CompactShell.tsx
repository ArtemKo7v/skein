import { useEffect, useRef } from 'react'
import type { Project } from '@shared/schema'
import { cx } from '../../lib/cx'
import { usePlay } from '../../store/play'
import { useProjectStore } from '../../store/projectStore'
import { useUi, type Pane } from '../../store/ui'
import { Inspector } from '../inspector/Inspector'
import { PlayPanel } from '../play/PlayPanel'
import { Workspace } from '../workspace/Workspace'
import { CompactTopBar } from './CompactTopBar'
import { ExternalChangeBanner } from './ExternalChangeBanner'
import { LeftPanel } from './LeftPanel'
import { PaneTabs } from './PaneTabs'

/**
 * The shell on a phone: the same explorer, workspace, Play panel and inspector as
 * the desktop shell, one at a time, with tabs along the bottom.
 */
export function CompactShell({ project }: { project: Project }) {
  const stored = useUi((s) => s.pane)
  const playFlowId = usePlay((s) => (s.open ? s.flowId : null))
  const canPlay = playFlowId !== null && Boolean(project.flows[playFlowId])
  // Play was closed or its flow deleted: there's nothing to show there.
  const pane: Pane = stored === 'play' && !canPlay ? 'doc' : stored
  useFollowNavigation()

  return (
    <div className="flex h-full flex-col bg-bg pl-[env(safe-area-inset-left)] pr-[env(safe-area-inset-right)] text-fg">
      <CompactTopBar />
      <ExternalChangeBanner />
      <div className="relative min-h-0 flex-1">
        {/* The workspace stays laid out underneath, so the canvas keeps its place and its measured nodes. */}
        <div className={cx('absolute inset-0', pane !== 'doc' && 'invisible')}>
          <Workspace />
        </div>
        {pane === 'explorer' && (
          <div className="absolute inset-0">
            <LeftPanel />
          </div>
        )}
        {pane === 'play' && playFlowId && (
          <div className="absolute inset-0">
            <PlayPanel project={project} flowId={playFlowId} />
          </div>
        )}
        {pane === 'details' && (
          <div className="absolute inset-0">
            <Inspector />
          </div>
        )}
      </div>
      <PaneTabs project={project} pane={pane} />
    </div>
  )
}

/**
 * Opening something from the explorer, search, problems or the inspector shows it.
 * An edit that also opens what it made (New entity, say) doesn't count: its name is
 * still being typed in the explorer. Nor does undo.
 */
function useFollowNavigation(): void {
  const project = useProjectStore((s) => s.project)
  const activeDoc = useProjectStore((s) => s.activeDoc)
  const selection = useProjectStore((s) => s.selection)
  const last = useRef({ project, activeDoc, selection })
  useEffect(() => {
    const before = last.current
    last.current = { project, activeDoc, selection }
    if (before.project !== project) return
    const { pane, setPane } = useUi.getState()
    if (pane !== 'explorer' && pane !== 'details') return
    if (before.activeDoc !== activeDoc && activeDoc) setPane('doc')
    else if (before.selection !== selection && selection?.kind === 'project') setPane('details')
  }, [project, activeDoc, selection])
}
