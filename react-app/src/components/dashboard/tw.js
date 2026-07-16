export const cn = (...classes) => classes.filter(Boolean).join(' ')

export const panel = 'min-w-0 overflow-hidden rounded-lg border border-line bg-panel shadow-panel'
export const panelHeader = 'flex min-h-11 items-center justify-between gap-2.5 border-b border-line px-3 py-2.5'
export const panelTitle = 'm-0 text-[13px] font-semibold text-ink'
export const panelMeta = 'text-[11px] text-muted'
export const panelBody = 'p-3'
export const dataSection = 'grid gap-2 px-[18px] pt-3 max-[620px]:px-3.5'
export const sectionLabel = 'flex items-center justify-between gap-2.5'
export const sectionTitle = 'm-0 text-xs uppercase tracking-[0.04em] text-muted'
export const sectionMeta = 'text-[11px] text-muted tabular-nums'
export const chart = 'block h-full w-full'
export const chartWrap = 'h-60 min-h-[200px]'
export const chartWrapShort = 'h-[200px] min-h-[180px]'
export const tableNumber = 'text-right tabular-nums'

const badgeBase = 'inline-flex items-center justify-center whitespace-nowrap rounded-full px-[7px] py-[3px] text-[11px] font-bold'

export const badge = (tone = 'blue') => cn(
  badgeBase,
  tone === 'green' && 'bg-greenSoft text-green',
  tone === 'red' && 'bg-redSoft text-red',
  tone === 'amber' && 'bg-amberSoft text-amber',
  tone === 'blue' && 'bg-blueSoft text-blue',
)

export const statusBadge = (state = 'good') => cn(
  badgeBase,
  state === 'good' && 'bg-greenSoft text-green',
  state === 'bad' && 'bg-redSoft text-red',
  state === 'warn' && 'bg-amberSoft text-amber',
)

export const trendText = (positive) => positive ? 'text-green' : 'text-red'
