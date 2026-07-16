import { cn } from './tw.js'

const logoClass = 'grid h-[34px] w-[34px] place-items-center rounded-[7px] bg-[conic-gradient(from_210deg,#1aa37a,#e0a32b,#3f73c8,#1aa37a)] font-extrabold text-white shadow-[inset_0_0_0_1px_rgba(255,255,255,0.25)]'
const iconButtonClass = 'grid h-9 w-9 cursor-pointer place-items-center rounded-[7px] border border-line bg-panel text-ink'
const iconClass = 'h-[17px] w-[17px] fill-none stroke-current stroke-2 [stroke-linecap:round] [stroke-linejoin:round]'
const selectClass = 'h-9 min-w-[132px] rounded-[7px] border border-line bg-panel px-2.5 text-ink max-[620px]:min-w-full'

export function LoadingScreen({ error }) {
  return (
    <div className="grid min-h-screen place-content-center justify-items-center gap-3 bg-bg p-6 text-center text-ink">
      <div className={logoClass}>TM</div>
      <strong className="text-lg">{error ? 'Unable to load backtest-result.json' : 'Loading trading monitor'}</strong>
      {error && <p className="m-0 text-[13px] text-muted">{error}</p>}
    </div>
  )
}

export function Sidebar() {
  return (
    <aside className="sticky top-0 flex h-screen flex-col gap-[18px] bg-[#111a15] px-3.5 py-[18px] text-[#f5f7f3] max-[900px]:static max-[900px]:h-auto max-[900px]:flex-row max-[900px]:items-center max-[900px]:overflow-x-auto">
      <div className="flex items-center gap-2.5 border-b border-white/10 px-2 pb-3.5 pt-2 max-[900px]:border-b-0 max-[900px]:pb-2">
        <div className={logoClass}>TM</div>
        <div>
          <h1 className="m-0 text-[15px] leading-[1.15]">Trading Monitor</h1>
          <span className="text-xs text-[#f5f7f3]/65">Day trading desk</span>
        </div>
      </div>
      <nav className="grid gap-1 max-[900px]:flex max-[900px]:min-w-max" aria-label="Dashboard navigation">
        {[
          ['Overview', 'overview', '01'],
          ['Positions', 'positions', '02'],
          ['Risk', 'risk', '03'],
          ['Reports', 'reports', '04'],
          ['Journal', 'journal', '05'],
        ].map(([label, id, num], index) => (
          <a
            className={cn(
              'flex items-center justify-between rounded-[7px] px-[11px] py-2.5 text-[13px] text-[#f5f7f3]/80 no-underline hover:bg-white/10 hover:text-white',
              index === 0 && 'bg-white/10 text-white',
            )}
            href={`#${id}`}
            key={id}
          >
            {label} <span>{num}</span>
          </a>
        ))}
      </nav>
      <div className="mt-auto rounded-lg border border-white/10 bg-white/10 p-2.5 max-[900px]:hidden">
        <strong className="mb-2 block text-xs">Backtest dataset</strong>
        <p className="m-0 text-xs leading-[1.45] text-[#f5f7f3]/70">Metrics are loaded from backtest-result.json and rendered in a React single page app.</p>
      </div>
    </aside>
  )
}

export function Topbar({ note }) {
  return (
    <header className="sticky top-0 z-10 flex min-h-[60px] items-center justify-between gap-[9px] border-b border-line bg-bg/90 px-[18px] py-2.5 backdrop-blur max-[900px]:static max-[900px]:flex-col max-[900px]:items-start max-[620px]:px-3.5">
      <div className="min-w-0">
        <h2 className="m-0 text-xl leading-[1.18]">Intraday Command Center</h2>
        <p className="mb-0 mt-1 text-[13px] text-muted">{note}</p>
      </div>
      <div className="flex flex-wrap items-center justify-end gap-2 max-[900px]:justify-start">
        <select className={selectClass} aria-label="Account" defaultValue="Prop A">
          <option value="Prop A">Account: Prop A</option>
          <option value="Sim Desk">Account: Sim Desk</option>
          <option value="Personal">Account: Personal</option>
        </select>
        <select className={selectClass} aria-label="Trading session" defaultValue="Backtest">
          <option value="Backtest">Session: Backtest</option>
          <option value="This week">Session: This week</option>
          <option value="Month to date">Session: Month to date</option>
        </select>
        <button className={iconButtonClass} title="Refresh dashboard" aria-label="Refresh dashboard" type="button">
          <svg className={iconClass} viewBox="0 0 24 24"><path d="M21 12a9 9 0 1 1-2.64-6.36" /><path d="M21 3v6h-6" /></svg>
        </button>
        <button className={iconButtonClass} title="Export report" aria-label="Export report" type="button">
          <svg className={iconClass} viewBox="0 0 24 24"><path d="M12 3v12" /><path d="m7 10 5 5 5-5" /><path d="M5 21h14" /></svg>
        </button>
      </div>
    </header>
  )
}
