export function num(value: number, maxFraction = 1, minFraction = 0): string {
  return value.toLocaleString('en-US', { minimumFractionDigits: minFraction, maximumFractionDigits: maxFraction })
}

export function cx(...parts: Array<string | false | null | undefined>): string {
  return parts.filter(Boolean).join(' ')
}
