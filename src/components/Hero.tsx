import { ArrowDown } from 'lucide-react'
import { useI18n } from '../i18n'

function Plate({ className }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 300 300" aria-hidden="true">
      <circle cx="150" cy="150" r="146" fill="none" stroke="rgba(255,255,255,.12)" />
      <circle cx="150" cy="150" r="136" fill="#E9E7DA" />
      <circle cx="150" cy="150" r="106" fill="#F6F3E4" stroke="#DDD9C4" />
      <path d="M92 210c-20-45 5-85 40-95 18 40 0 85-40 95z" fill="#4E8A5C" />
      <path d="M135 195c20-35 60-45 85-30-20 35-55 45-85 30z" fill="#6FA34F" />
      <ellipse cx="150" cy="112" rx="30" ry="22" fill="#D9955B" />
      <ellipse cx="200" cy="100" rx="22" ry="30" fill="#E0B063" />
      <circle cx="85" cy="130" r="17" fill="#D9644A" />
      <circle cx="215" cy="205" r="16" fill="#D9644A" />
      <ellipse cx="170" cy="215" rx="22" ry="28" fill="#E0B063" />
    </svg>
  )
}

export function Hero({ onStart }: { onStart?: () => void }) {
  const { t } = useI18n()
  return (
    <section className="relative flex flex-col items-start gap-8 overflow-hidden rounded-[28px] bg-forest-dark px-6 py-9 sm:px-10 sm:py-11 lg:min-h-[410px] lg:flex-row lg:items-center lg:justify-between lg:gap-10 lg:rounded-[32px] lg:px-[64px] lg:py-14">
      <div className="flex max-w-[780px] flex-col justify-center">
        <h1 className="mb-3.5 flex flex-wrap items-baseline gap-x-5 gap-y-1 text-[40px] font-bold leading-[1.15] text-white sm:text-[54px] lg:text-[66px]">
          <span>{t.hero.l1}</span>
          <span className="text-lime">{t.hero.l2}</span>
        </h1>
        <p className="max-w-[620px] text-base leading-[1.65] text-hero-sub sm:text-[19px] lg:text-[21px]">
          {t.hero.sub}
        </p>
        <div className="mt-10 flex flex-wrap items-center gap-3">
          <button
            type="button"
            onClick={onStart}
            className="inline-flex h-12 items-center gap-2.5 rounded-[14px] bg-lime px-7 text-[15px] font-bold text-forest-dark transition hover:bg-[#cae858] active:scale-[.99] motion-reduce:transition-none"
          >
            <span>{t.hero.cta}</span>
            <ArrowDown size={17} strokeWidth={2.5} aria-hidden="true" />
          </button>
          <span className="inline-flex h-9 items-center rounded-full bg-white/[.12] px-3.5 text-[13px] font-medium text-white">
            {t.hero.chip1}
          </span>
          <span className="inline-flex h-9 items-center rounded-full bg-white/[.12] px-3.5 text-[13px] font-medium text-white">
            {t.hero.chip2}
          </span>
        </div>
      </div>
      <Plate className="h-[195px] w-[195px] shrink-0 self-center lg:h-[275px] lg:w-[275px]" />
    </section>
  )
}
