import { cx } from '../lib/format'

interface Props {
  tone: 'dark' | 'light'
  title: string
  value: string
  unit: string
  percent: number
  note: string
  ring: string
  track: string
}

const R = 34
const CIRCUMFERENCE = 2 * Math.PI * R

export function MetricCard({ tone, title, value, unit, percent, note, ring, track }: Props) {
  const dark = tone === 'dark'
  const dash = (Math.min(Math.max(percent, 0), 100) / 100) * CIRCUMFERENCE
  return (
    <div
      className={cx(
        'flex items-center gap-5 rounded-[20px] border p-6 shadow-card',
        dark ? 'border-forest-dark bg-forest-dark text-white' : 'border-line bg-white',
      )}
    >
      <div className="relative h-[84px] w-[84px] shrink-0">
        <svg width="84" height="84" viewBox="0 0 84 84" aria-hidden="true">
          <circle cx="42" cy="42" r={R} fill="none" stroke={track} strokeWidth="9" />
          <circle
            cx="42"
            cy="42"
            r={R}
            fill="none"
            stroke={ring}
            strokeWidth="9"
            strokeLinecap="round"
            strokeDasharray={`${dash} ${CIRCUMFERENCE}`}
            transform="rotate(-90 42 42)"
            className="transition-[stroke-dasharray] duration-500 motion-reduce:transition-none"
          />
        </svg>
        <b className="absolute inset-0 grid place-items-center text-base font-bold tabular-nums">{Math.round(percent)}%</b>
      </div>
      <div className="min-w-0">
        <p className={cx('text-sm font-medium', dark ? 'text-dark-muted' : 'text-muted')}>{title}</p>
        <p className="text-[38px] font-bold tabular-nums leading-[1.25]">
          {value} <span className="text-base font-medium">{unit}</span>
        </p>
        <p className={cx('text-[13px]', dark ? 'text-dark-muted' : 'text-muted')}>{note}</p>
      </div>
    </div>
  )
}
