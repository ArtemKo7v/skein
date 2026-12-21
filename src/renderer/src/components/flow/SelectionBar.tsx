import { CornerDownRight, EllipsisVertical, SlidersHorizontal, Trash2 } from 'lucide-react'
import type { ReactNode } from 'react'
import { cx } from '../../lib/cx'

/**
 * What a phone has instead of right-click and the Delete key: actions for whatever is
 * selected on the canvas, along its bottom edge.
 */
export function SelectionBar({
  title,
  onEdit,
  onAddNext,
  onMore,
  onDelete
}: {
  title: string
  onEdit?(): void
  onAddNext?(at: DOMRect): void
  onMore?(at: DOMRect): void
  onDelete(): void
}) {
  return (
    <div role="toolbar" aria-label="Selection" className="absolute inset-x-2 bottom-2 z-10 rounded-xl border border-line bg-panel/95 shadow-pop backdrop-blur">
      <p className="truncate px-3 pt-2 text-2xs text-muted">{title}</p>
      <div className="flex p-1">
        {onEdit && <BarButton icon={<SlidersHorizontal size={16} />} label="Edit" onClick={onEdit} />}
        {onAddNext && <BarButton icon={<CornerDownRight size={16} />} label="Add next" onClick={onAddNext} />}
        <BarButton icon={<Trash2 size={16} />} label="Delete" danger onClick={onDelete} />
        {onMore && <BarButton icon={<EllipsisVertical size={16} />} label="More" onClick={onMore} />}
      </div>
    </div>
  )
}

function BarButton({ icon, label, danger, onClick }: { icon: ReactNode; label: string; danger?: boolean; onClick(at: DOMRect): void }) {
  return (
    <button
      type="button"
      onClick={(e) => onClick(e.currentTarget.getBoundingClientRect())}
      className={cx('flex h-11 min-w-0 flex-1 items-center justify-center gap-1.5 rounded-lg text-xs font-medium active:bg-raised', danger ? 'text-danger' : 'text-fg')}
    >
      {icon}
      {label}
    </button>
  )
}
