interface ProgressBarProps {
  current: number
  total: number
}

export function ProgressBar({ current, total }: ProgressBarProps) {
  const safeTotal = Math.max(total, 1)
  const percent = Math.min(100, Math.round((current / safeTotal) * 100))

  return (
    <div className="space-y-2" aria-label={`Question ${current} of ${total}`}>
      <div className="flex items-center justify-between text-sm text-zinc-600">
        <span>
          Question {current} of {total}
        </span>
        <span>{percent}%</span>
      </div>
      <div className="h-2 overflow-hidden rounded-full bg-zinc-200">
        <div className="h-full rounded-full bg-zinc-900 transition-all" style={{ width: `${percent}%` }} />
      </div>
    </div>
  )
}
