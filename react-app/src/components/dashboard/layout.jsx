export function LoadingScreen({ error }) {
  return (
    <div className="loading-screen">
      <div className="mark">TM</div>
      <strong>{error ? 'Unable to load backtest-result.json' : 'Loading trading monitor'}</strong>
      {error && <p>{error}</p>}
    </div>
  )
}

export function Sidebar() {
  return (
    <aside className="sidebar">
      <div className="brand">
        <div className="mark">TM</div>
        <div>
          <h1>Trading Monitor</h1>
          <span>Day trading desk</span>
        </div>
      </div>
      <nav className="nav" aria-label="Dashboard navigation">
        {[
          ['Overview', 'overview', '01'],
          ['Positions', 'positions', '02'],
          ['Risk', 'risk', '03'],
          ['Reports', 'reports', '04'],
          ['Journal', 'journal', '05'],
        ].map(([label, id, num], index) => (
          <a className={index === 0 ? 'active' : ''} href={`#${id}`} key={id}>
            {label} <span>{num}</span>
          </a>
        ))}
      </nav>
      <div className="side-block">
        <strong>Backtest dataset</strong>
        <p>Metrics are loaded from backtest-result.json and rendered in a React single page app.</p>
      </div>
    </aside>
  )
}

export function Topbar({ note }) {
  return (
    <header className="topbar">
      <div className="title">
        <h2>Intraday Command Center</h2>
        <p>{note}</p>
      </div>
      <div className="controls">
        <select className="control" aria-label="Account" defaultValue="Prop A">
          <option value="Prop A">Account: Prop A</option>
          <option value="Sim Desk">Account: Sim Desk</option>
          <option value="Personal">Account: Personal</option>
        </select>
        <select className="control" aria-label="Trading session" defaultValue="Backtest">
          <option value="Backtest">Session: Backtest</option>
          <option value="This week">Session: This week</option>
          <option value="Month to date">Session: Month to date</option>
        </select>
        <button className="icon-button" title="Refresh dashboard" aria-label="Refresh dashboard" type="button">
          <svg viewBox="0 0 24 24"><path d="M21 12a9 9 0 1 1-2.64-6.36" /><path d="M21 3v6h-6" /></svg>
        </button>
        <button className="icon-button" title="Export report" aria-label="Export report" type="button">
          <svg viewBox="0 0 24 24"><path d="M12 3v12" /><path d="m7 10 5 5 5-5" /><path d="M5 21h14" /></svg>
        </button>
      </div>
    </header>
  )
}
