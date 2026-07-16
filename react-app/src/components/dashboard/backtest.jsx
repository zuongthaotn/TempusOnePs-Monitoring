import { Fragment } from 'react'
import { fmtPoints, makePath } from '../../lib/dashboard.js'
import { badge, chart, chartWrap, chartWrapShort, cn, dataSection, panel, panelBody, panelHeader, panelMeta, panelTitle, sectionLabel, sectionMeta, sectionTitle, statusBadge, tableNumber, trendText } from './tw.js'

const gridLine = 'stroke-[#e3e8e2] stroke-[1]'
const tableClass = 'w-full border-collapse [&_td]:whitespace-nowrap [&_td]:border-b [&_td]:border-line [&_td]:px-2.5 [&_td]:py-2 [&_td]:text-left [&_td]:text-xs [&_th]:whitespace-nowrap [&_th]:border-b [&_th]:border-line [&_th]:bg-[#fbfcfa] [&_th]:px-2.5 [&_th]:py-2 [&_th]:text-left [&_th]:text-[11px] [&_th]:font-bold [&_th]:uppercase [&_th]:tracking-[0.04em] [&_th]:text-muted [&_tr:last-child_td]:border-b-0'
const dotBase = 'inline-block h-2 w-2 flex-none rounded-full'

const heatmapCellClass = (level) => cn(
  'grid min-h-[34px] place-items-center rounded-md bg-panel2 text-[11px] text-muted tabular-nums max-[620px]:min-h-[30px]',
  level === 1 && 'bg-greenSoft text-[#0b6548]',
  level === 2 && 'bg-[#98dfc4] text-[#0a4d37]',
  level === 3 && 'bg-[#39aa7f] text-white',
  level === -1 && 'bg-redSoft text-[#9f2828]',
  level === -2 && 'bg-[#ee9b92] text-[#761b1b]',
  level === -3 && 'bg-red text-white',
)

function StatCard({ item }) {
  const positive = item.trend === 'up'

  return (
    <article className="grid min-h-[88px] content-between gap-2.5 rounded-lg border border-line bg-panel p-2.5 shadow-panel">
      <label className="flex items-center justify-between gap-2 text-xs text-muted">
        {item.label}
        <span className={badge(positive ? 'green' : 'red')}>{item.delta}</span>
      </label>
      <strong className="text-xl leading-none">{item.value}</strong>
      <div className="flex h-[22px] items-end gap-[3px]" aria-hidden="true">
        {item.bars.map((height, index) => (
          <span
            className={cn('min-w-[3px] flex-1 rounded-t-sm', positive ? 'bg-green' : 'bg-red')}
            key={`${item.label}-${index}`}
            style={{ height, opacity: 0.45 + index / 18 }}
          />
        ))}
      </div>
    </article>
  )
}

function EquityChart({ rows, startLabel, endLabel, valueLabel }) {
  const width = 900
  const height = 300
  const pad = 34
  const values = rows.map((row) => Number(row.Equity || 0))
  const minRaw = Math.min(...values)
  const maxRaw = Math.max(...values)
  const range = maxRaw - minRaw || 1
  const min = minRaw - range * 0.08
  const max = maxRaw + range * 0.08
  const y = (value) => height - pad - ((value - min) / (max - min)) * (height - pad * 2)
  const x = (index) => pad + (index / Math.max(values.length - 1, 1)) * (width - pad * 2)
  const points = values.map((value, index) => ({ x: x(index), y: y(value) }))
  const area = `${makePath(points)} L ${width - pad} ${height - pad} L ${pad} ${height - pad} Z`
  const last = points[points.length - 1] || { x: pad, y: height - pad }
  const zeroY = y(0)

  return (
    <svg className={chart} viewBox={`0 0 ${width} ${height}`} role="img" aria-label="Equity curve">
      <defs>
        <linearGradient id="equityFill" x1="0" x2="0" y1="0" y2="1">
          <stop offset="0%" stopColor="rgba(18,128,92,0.26)" />
          <stop offset="100%" stopColor="rgba(18,128,92,0)" />
        </linearGradient>
      </defs>
      {[0, 1, 2, 3, 4].map((line) => {
        const lineY = pad + ((height - pad * 2) / 4) * line
        return <line className={gridLine} key={line} x1={pad} x2={width - pad} y1={lineY} y2={lineY} />
      })}
      <path d={area} fill="url(#equityFill)" />
      <path className="fill-none stroke-green stroke-[3] [stroke-linecap:round] [stroke-linejoin:round]" d={makePath(points)} />
      <line className="stroke-[#b9c2b8] [stroke-dasharray:5_6]" x1={pad} x2={width - pad} y1={zeroY} y2={zeroY} />
      <circle cx={last.x} cy={last.y} fill="#12805c" r="5" />
      <text className="fill-muted text-xs" x={pad} y={height - 10}>{startLabel}</text>
      <text className="fill-muted text-xs" textAnchor="end" x={width - pad} y={height - 10}>{endLabel}</text>
      <text className="fill-muted text-xs" textAnchor="end" x={width - pad} y={Math.max(18, last.y - 10)}>{valueLabel}</text>
    </svg>
  )
}

function BarChart({ items, percent = false, blue = false }) {
  const width = 420
  const height = 240
  const pad = 28
  const labelPad = 88
  const max = Math.max(...items.map((item) => Math.abs(item[1])), 1) * 1.2
  const rowHeight = (height - pad * 2) / items.length
  const barHeight = Math.max(14, rowHeight - 9)

  return (
    <svg className={chart} viewBox={`0 0 ${width} ${height}`} role="img" aria-label="Bar chart">
      {items.map(([label, value], index) => {
        const y = pad + index * rowHeight + 3
        const barWidth = (Math.abs(value) / max) * (width - labelPad - pad)
        const positive = value >= 0

        return (
          <g key={label}>
            <text className="fill-muted text-[11px]" x={pad} y={y + barHeight - 3}>{label}</text>
            <rect
              fill={positive ? (blue ? '#2563a9' : '#12805c') : '#c43d3d'}
              height={barHeight}
              rx="3"
              width={barWidth}
              x={labelPad}
              y={y}
            />
            <text className="fill-ink text-[11px]" x={Math.min(labelPad + barWidth + 8, width - pad - 54)} y={y + barHeight - 3}>
              {percent ? `${value}%` : fmtPoints(value)}
            </text>
          </g>
        )
      })}
    </svg>
  )
}

function RiskList({ rows }) {
  return (
    <div className="grid gap-3">
      {rows.map(([label, value, state]) => (
        <div className="grid grid-cols-[92px_minmax(0,1fr)_54px] items-center gap-2.5 text-xs" key={label}>
          <strong>{label}</strong>
          <div className="h-[9px] overflow-hidden rounded-full bg-[#e7ebe6]">
            <span className={cn('block h-full rounded-[inherit]', state === 'warn' ? 'bg-amber' : state === 'bad' ? 'bg-red' : 'bg-green')} style={{ width: `${value}%` }} />
          </div>
          <span className={statusBadge(state)}>{Math.round(value)}%</span>
        </div>
      ))}
    </div>
  )
}

function DataTable({ columns, rows, renderRow }) {
  return (
    <div className="overflow-x-auto">
      <table className={tableClass}>
        <thead>
          <tr>
            {columns.map((column) => (
              <th className={column.num ? tableNumber : ''} key={column.label}>{column.label}</th>
            ))}
          </tr>
        </thead>
        <tbody>{rows.map(renderRow)}</tbody>
      </table>
    </div>
  )
}

export function BacktestResultSection({ model }) {
  return (
    <section className={cn(dataSection, 'pt-3.5 pb-[18px]')} aria-labelledby="backtest-result-heading">
      <div className={sectionLabel}>
        <h2 className={sectionTitle} id="backtest-result-heading">Backtest Result</h2>
        <span className={sectionMeta}>{model.trades.length.toLocaleString()} trades</span>
      </div>
      <div className="grid gap-3 p-0" id="overview">
      <div className="grid grid-cols-[repeat(6,minmax(128px,1fr))] gap-2.5 max-[1280px]:grid-cols-[repeat(3,minmax(160px,1fr))] max-[900px]:grid-cols-1">
        {model.kpis.map((item) => <StatCard item={item} key={item.label} />)}
      </div>

      <div className="grid grid-cols-[minmax(0,1.55fr)_minmax(360px,0.85fr)] items-start gap-2.5 max-[1280px]:grid-cols-1">
        <section className={panel}>
          <div className={panelHeader}>
            <div>
              <h3 className={panelTitle}>Equity Curve and Drawdown</h3>
              <span className={panelMeta}>Backtest equity sampled from backtest-result.json</span>
            </div>
            <div className="inline-flex gap-0.5 rounded-[7px] border border-line bg-panel2 p-[3px]" aria-label="Equity time range">
              <button className="h-[27px] cursor-pointer rounded-[5px] border-0 bg-panel px-[9px] text-xs text-ink shadow-[0_1px_4px_rgba(20,28,22,0.1)]" type="button">All</button>
              <button className="h-[27px] cursor-pointer rounded-[5px] border-0 bg-transparent px-[9px] text-xs text-muted" type="button">1Y</button>
              <button className="h-[27px] cursor-pointer rounded-[5px] border-0 bg-transparent px-[9px] text-xs text-muted" type="button">MTD</button>
            </div>
          </div>
          <div className={panelBody}>
            <div className={chartWrap}>
              <EquityChart endLabel={model.endLabel} rows={model.equityRows} startLabel={model.startLabel} valueLabel={model.valueLabel} />
            </div>
          </div>
        </section>

        <div className="grid gap-3.5">
          <section className={panel}>
            <div className={panelHeader}>
              <div>
                <h3 className={panelTitle}>Risk Limits</h3>
                <span className={panelMeta}>Backtest guardrails</span>
              </div>
              <span className={statusBadge('warn')}>1 warning</span>
            </div>
            <div className={panelBody}>
              <RiskList rows={model.risk} />
            </div>
          </section>

          <section className={panel}>
            <div className={panelHeader}>
              <div>
                <h3 className={panelTitle}>Execution Quality</h3>
                <span className={panelMeta}>Fill and outcome report</span>
              </div>
            </div>
            <div className={panelBody}>
              <div className="grid grid-cols-4 overflow-hidden rounded-lg border border-line max-[900px]:grid-cols-2">
                {model.orderStats.map(([label, value], index) => (
                  <div className={cn('border-r border-line bg-[#fbfcfa] p-2.5 last:border-r-0', index === 1 && 'max-[900px]:border-r-0', index < 2 && 'max-[900px]:border-b max-[900px]:border-line')} key={label}>
                    <label className="mb-1.5 block text-[11px] text-muted">{label}</label>
                    <strong className="text-lg">{value}</strong>
                  </div>
                ))}
              </div>
            </div>
          </section>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-2.5 max-[900px]:grid-cols-1" id="positions">
        <section className={panel}>
          <div className={panelHeader}>
            <div>
              <h3 className={panelTitle}>Open Positions</h3>
              <span className={panelMeta}>Latest closed executions from backtest</span>
            </div>
            <span className={badge('blue')}>12 trades</span>
          </div>
          <DataTable
            columns={[
              { label: 'Entry Time' },
              { label: 'Exit Time' },
              { label: 'Tag' },
              { label: 'Side' },
              { label: 'Size', num: true },
              { label: 'Entry Px', num: true },
              { label: 'Exit Px', num: true },
              { label: 'Pts', num: true },
            ]}
            rows={model.latestTrades}
            renderRow={(trade) => {
              const pnl = Number(trade.PnL || 0)
              const side = Number(trade.Size || 0) >= 0 ? 'Long' : 'Short'
              return (
                <tr key={trade.index}>
                  <td>{String(trade.EntryTime || '').replace('T', ' ').slice(0, 16)}</td>
                  <td>{String(trade.ExitTime || '').replace('T', ' ').slice(0, 16)}</td>
                  <td><span className="flex items-center gap-2 font-extrabold"><i className={cn(dotBase, pnl >= 0 ? 'bg-green' : 'bg-red')} />Tag {trade.Tag || '-'}</span></td>
                  <td><span className={badge(side === 'Long' ? 'green' : 'red')}>{side}</span></td>
                  <td className={tableNumber}>{Math.abs(Number(trade.Size || 0))}</td>
                  <td className={tableNumber}>{Number(trade.EntryPrice || 0).toFixed(2)}</td>
                  <td className={tableNumber}>{Number(trade.ExitPrice || 0).toFixed(2)}</td>
                  <td className={cn(tableNumber, trendText(pnl >= 0))}>{fmtPoints(pnl)}</td>
                </tr>
              )
            }}
          />
        </section>

        <section className={panel}>
          <div className={panelHeader}>
            <div>
              <h3 className={panelTitle}>Watchlist Momentum</h3>
              <span className={panelMeta}>Strategy tags ranked by realized points</span>
            </div>
          </div>
          <DataTable
            columns={[
              { label: 'Tag' },
              { label: 'Trades', num: true },
              { label: 'Win/Loss', num: true },
              { label: 'Net Pts', num: true },
              { label: 'State' },
            ]}
            rows={model.watchlist}
            renderRow={(item) => (
              <tr key={item.tag}>
                <td><span className="flex items-center gap-2 font-extrabold"><i className={cn(dotBase, item.pnl >= 0 ? 'bg-green' : 'bg-amber')} />Tag {item.tag}</span></td>
                <td className={tableNumber}>{item.trades}</td>
                <td className={tableNumber}>{item.wins}/{item.losses}</td>
                <td className={cn(tableNumber, trendText(item.pnl >= 0))}>{fmtPoints(item.pnl)}</td>
                <td><span className={badge(item.pnl >= 0 ? 'green' : 'amber')}>{item.pnl >= 0 ? 'Ready' : 'Wait'}</span></td>
              </tr>
            )}
          />
        </section>
      </div>

      <div className="grid grid-cols-3 gap-2.5 max-[1280px]:grid-cols-1" id="risk">
        <section className={panel}>
          <div className={panelHeader}>
            <div>
              <h3 className={panelTitle}>Performance Mix</h3>
              <span className={panelMeta}>Summary metrics as percent values</span>
            </div>
          </div>
          <div className={panelBody}>
            <div className={chartWrapShort}>
              <BarChart blue items={model.sectorBars} percent />
            </div>
          </div>
        </section>

        <section className={panel}>
          <div className={panelHeader}>
            <div>
              <h3 className={panelTitle}>Strategy Points</h3>
              <span className={panelMeta}>Points by trade tag</span>
            </div>
          </div>
          <div className={panelBody}>
            <div className={chartWrapShort}>
              <BarChart items={model.strategyBars} />
            </div>
          </div>
        </section>

        <section className={panel}>
          <div className={panelHeader}>
            <div>
              <h3 className={panelTitle}>Alert Feed</h3>
              <span className={panelMeta}>Rules, events, and backtest structure</span>
            </div>
          </div>
          <div className={panelBody}>
            <div className="grid gap-3">
              {model.alerts.map(([time, title, text]) => (
                <div className="grid grid-cols-[58px_minmax(0,1fr)] items-start gap-2.5 border-b border-line pb-3 last:border-b-0 last:pb-0" key={`${time}-${title}`}>
                  <div className="text-[11px] text-muted tabular-nums">{time}</div>
                  <div>
                    <strong className="mb-[3px] block text-xs">{title}</strong>
                    <p className="m-0 text-xs leading-[1.4] text-muted">{text}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </section>
      </div>

      <section className={panel} id="reports">
        <div className={panelHeader}>
          <div>
            <h3 className={panelTitle}>Session Heatmap</h3>
            <span className={panelMeta}>Recent monthly behavior by trade outcomes</span>
          </div>
        </div>
        <div className={panelBody}>
          <div className="grid grid-cols-[78px_repeat(7,minmax(44px,1fr))] items-stretch gap-1.5 text-[11px] max-[620px]:grid-cols-[58px_repeat(7,minmax(38px,1fr))] max-[620px]:gap-1">
            <div />
            {['Pts', 'Trades', 'Win', 'Loss', 'Best', 'Worst', 'Avg'].map((label) => (
              <div className="grid min-h-[34px] place-items-center rounded-md bg-transparent font-bold text-muted tabular-nums max-[620px]:min-h-[30px]" key={label}>{label}</div>
            ))}
            {model.heatmap.map((row) => (
              <Fragment key={row.month}>
                <div className="grid min-h-[34px] place-items-center rounded-md bg-transparent font-bold text-muted tabular-nums max-[620px]:min-h-[30px]">{row.month}</div>
                {row.cells.map((cell, index) => (
                  <div className={heatmapCellClass(cell.level)} key={`${row.month}-${index}`}>
                    {index === 1 || index === 2 || index === 3 ? Math.round(cell.value) : fmtPoints(cell.value, true)}
                  </div>
                ))}
              </Fragment>
            ))}
          </div>
        </div>
      </section>

      <div className="grid grid-cols-2 gap-2.5 max-[900px]:grid-cols-1">
        <section className={panel}>
          <div className={panelHeader}>
            <div>
              <h3 className={panelTitle}>Trade Blotter</h3>
              <span className={panelMeta}>Latest executions and realized outcomes</span>
            </div>
          </div>
          <DataTable
            columns={[
              { label: 'Time' },
              { label: 'Tag' },
              { label: 'Action' },
              { label: 'Qty', num: true },
              { label: 'Price', num: true },
              { label: 'Pts', num: true },
              { label: 'Duration' },
            ]}
            rows={model.latestTrades}
            renderRow={(trade) => {
              const pnl = Number(trade.PnL || 0)
              const action = Number(trade.Size || 0) >= 0 ? 'Buy' : 'Sell'
              return (
                <tr key={`blotter-${trade.index}`}>
                  <td>{String(trade.ExitTime || trade.EntryTime || '').replace('T', ' ').slice(0, 16)}</td>
                  <td><strong>Tag {trade.Tag || '-'}</strong></td>
                  <td><span className={badge(action === 'Buy' ? 'green' : 'red')}>{action}</span></td>
                  <td className={tableNumber}>{Math.abs(Number(trade.Size || 0))}</td>
                  <td className={tableNumber}>{Number(trade.ExitPrice || trade.EntryPrice || 0).toFixed(2)}</td>
                  <td className={cn(tableNumber, trendText(pnl >= 0))}>{fmtPoints(pnl)}</td>
                  <td>{trade.Duration || 'Closed'}</td>
                </tr>
              )
            }}
          />
        </section>

        <section className={panel} id="journal">
          <div className={panelHeader}>
            <div>
              <h3 className={panelTitle}>Post Trade Journal</h3>
              <span className={panelMeta}>Strategy tags and behavior notes</span>
            </div>
          </div>
          <DataTable
            columns={[
              { label: 'Playbook' },
              { label: 'Grade' },
              { label: 'Tag' },
              { label: 'Pts', num: true },
              { label: 'Adjustment' },
            ]}
            rows={model.journal}
            renderRow={(item) => (
              <tr key={`journal-${item.tag}`}>
                <td><strong>Tag {item.tag}</strong></td>
                <td><span className={badge('blue')}>{item.pnl >= 0 ? 'A' : 'C'}</span></td>
                <td>{item.trades} trades, {item.wins} wins</td>
                <td className={cn(tableNumber, trendText(item.pnl >= 0))}>{fmtPoints(item.pnl)}</td>
                <td>Best {fmtPoints(item.best)}, worst {fmtPoints(item.worst)}</td>
              </tr>
            )}
          />
        </section>
      </div>

      <p className="pb-2 text-center text-xs text-muted">React SPA dashboard generated from trading-monitor-dashboard.html and backtest-result.json.</p>
      </div>
    </section>
  )
}
