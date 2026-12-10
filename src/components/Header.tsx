import { useI18n } from '../i18n'

export function LogoMark({ size = 38 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 28 28" aria-hidden="true">
      <rect width="28" height="28" rx="8" fill="#176B50" />
      <path d="M8 20c0-7 5-11 12-12 0 7-4 12-12 12zM8 20l6-6" stroke="#D6F36A" strokeWidth="2" fill="none" strokeLinecap="round" />
    </svg>
  )
}

export function Header() {
  const { t, toggle } = useI18n()
  return (
    <header className="flex h-[84px] items-center justify-between">
      <div className="flex items-center gap-2.5">
        <LogoMark />
        <span className="text-[26px] font-bold text-forest-dark" dir="ltr">
          dailyplate
        </span>
      </div>
      <div className="flex items-center gap-3">
        <button
          type="button"
          onClick={toggle}
          aria-label={t.langToggleLabel}
          className="h-10 rounded-full bg-forest-dark px-4 text-[13px] font-bold text-lime transition hover:bg-forest motion-reduce:transition-none"
        >
          {t.langToggle}
        </button>
      </div>
    </header>
  )
}
