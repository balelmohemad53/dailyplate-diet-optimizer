import foodIcons from '../assets/foodIcons'
import { cx } from '../lib/format'
import type { FoodId } from '../types'

const fallbackLeaf = (size: number) => (
  <svg width={size} height={size} viewBox="0 0 48 48" aria-hidden="true">
    <circle cx="24" cy="24" r="18" fill="#176B50" opacity="0.14" />
    <path d="M14 31c0-9 7-15 19-16-1 10-7 17-19 16z" fill="#176B50" />
    <path d="M14 31l10-10" stroke="#D6F36A" strokeWidth="2.5" strokeLinecap="round" />
  </svg>
)

export function FoodIcon({ id, size = 44 }: { id: FoodId; size?: number }) {
  const src = foodIcons[id]
  if (src) {
    return (
      <img
        src={src}
        width={size}
        height={size}
        alt=""
        className="object-contain contrast-[1.06] saturate-[1.12] drop-shadow-[0_1px_2px_rgba(23,63,50,0.22)]"
      />
    )
  }
  return fallbackLeaf(size)
}

export function FoodTile({
  id,
  box = 60,
  icon = 44,
  selected = false,
}: {
  id: FoodId
  box?: number
  icon?: number
  selected?: boolean
}) {
  return (
    <span
      className={cx(
        'grid shrink-0 place-items-center rounded-[14px] border transition-colors',
        selected ? 'border-white/15 bg-[#F6F4EC]' : 'border-[#E5E2D5] bg-[#F3F1E8]',
      )}
      style={{ width: box, height: box }}
    >
      <FoodIcon id={id} size={icon} />
    </span>
  )
}
