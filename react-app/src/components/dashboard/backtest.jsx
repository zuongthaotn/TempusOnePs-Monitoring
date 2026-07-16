import { Fragment } from 'react'
import { fmtPoints, makePath } from '../../lib/dashboard.js'

function StatCard({ item }) {
  return (
    <article className="metric">
      <label>
        {item.label}
        <span className={`delta ${item.trend === 'up' ? 'up' : 'down'}`}>{item.delta}</span>
      </label>
      <strong>{item.value}</strong>
      <div className="micro-bars" aria-hidden="true">
        {item.bars.map((height, index) => (
          <span
            className={item.trend === 'up' ? 'positive' : 'negative'}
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
    <svg className="chart" viewBox={`0 0 ${width} ${height}`} role="img" aria-label="Equity curve">
      <defs>
        <linearGradient id="equityFill" x1="0" x2="0" y1="0" y2="1">
          <stop offset="0%" stopColor="rgba(18,128,92,0.26)" />
          <stop offset="100%" stopColor="rgba(18,128,92,0)" />
        </linearGradient>
      </defs>
      {[0, 1, 2, 3, 4].map((line) => {
        const lineY = pad + ((height - pad * 2) / 4) * line
        return <line className="grid-line" key={line} x1={pad} x2={width - pad} y1={lineY} y2={lineY} />
      })}
      <path d={area} fill="url(#equityFill)" />
      <path className="line-green" d={makePath(points)} />
      <line className="dash-line" x1={pad} x2={width - pad} y1={zeroY} y2={zeroY} />
      <circle cx={last.x} cy={last.y} fill="var(--green)" r="5" />
      <text x={pad} y={height - 10}>{startLabel}</text>
      <text textAnchor="end" x={width - pad} y={height - 10}>{endLabel}</text>
      <text textAnchor="end" x={width - pad} y={Math.max(18, last.y - 10)}>{valueLabel}</text>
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
    <svg className="chart short" viewBox={`0 0 ${width} ${height}`} role="img" aria-label="Bar chart">
      {items.map(([label, value], index) => {
        const y = pad + index * rowHeight + 3
        const barWidth = (Math.abs(value) / max) * (width - labelPad - pad)
        const positive = value >= 0

        return (
          <g key={label}>
            <text x={pad} y={y + barHeight - 3}>{label}</text>
            <rect
              fill={positive ? (blue ? 'var(--blue)' : 'var(--green)') : 'var(--red)'}
              height={barHeight}
              rx="3"
              width={barWidth}
              x={labelPad}
              y={y}
            />
            <text fill="var(--ink)" x={Math.min(labelPad + barWidth + 8, width - pad - 54)} y={y + barHeight - 3}>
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
    <div className="risk-list">
      {rows.map(([label, value, state]) => (
        <div className="risk-row" key={label}>
          <strong>{label}</strong>
          <div className="bar">
            <span className={state === 'warn' ? 'warn' : state === 'bad' ? 'bad' : ''} style={{ width: `${value}%` }} />
          </div>
          <span className={`status ${state}`}>{Math.round(value)}%</span>
        </div>
      ))}
    </div>
  )
}

function DataTable({ columns, rows, renderRow }) {
  return (
    <div className="table-scroll">
      <table>
        <thead>
          <tr>
            {columns.map((column) => (
              <th className={column.num ? 'num' : ''} key={column.label}>{column.label}</th>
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
    <section className="data-section backtest-section" aria-labelledby="backtest-result-heading">
      <div className="section-label">
        <h2 id="backtest-result-heading">Backtest Result</h2>
        <span>{model.trades.length.toLocaleString()} trades</span>
      </div>
      <div className="content" id="overview">
      <div className="grid kpis">
        {model.kpis.map((item) => <StatCard item={item} key={item.label} />)}
      </div>

      <div className="grid layout">
        <section className="panel">
          <div className="panel-header">
            <div>
              <h3>Equity Curve and Drawdown</h3>
              <span>Backtest equity sampled from backtest-result.json</span>
            </div>
            <div className="segmented" aria-label="Equity time range">
              <button className="active" type="button">All</button>
              <button type="button">1Y</button>
              <button type="button">MTD</button>
            </div>
          </div>
          <div className="panel-body">
            <div className="chart-wrap">
              <EquityChart endLabel={model.endLabel} rows={model.equityRows} startLabel={model.startLabel} valueLabel={model.valueLabel} />
            </div>
          </div>
        </section>

        <div className="stack">
          <section className="panel">
            <div className="panel-header">
              <div>
                <h3>Risk Limits</h3>
                <span>Backtest guardrails</span>
              </div>
              <span className="status warn">1 warning</span>
            </div>
            <div className="panel-body">
              <RiskList rows={model.risk} />
            </div>
          </section>

          <section className="panel">
            <div className="panel-header">
              <div>
                <h3>Execution Quality</h3>
                <span>Fill and outcome report</span>
              </div>
            </div>
            <div className="panel-body">
              <div className="orders">
                {model.orderStats.map(([label, value]) => (
                  <div className="order-tile" key={label}>
                    <label>{label}</label>
                    <strong>{value}</strong>
                  </div>
                ))}
              </div>
            </div>
          </section>
        </div>
      </div>

      <div className="grid two-col" id="positions">
        <section className="panel">
          <div className="panel-header">
            <div>
              <h3>Open Positions</h3>
              <span>Latest closed executions from backtest</span>
            </div>
            <span className="pill blue">12 trades</span>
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
                  <td><span className="symbol"><i className={`dot ${pnl >= 0 ? 'green' : 'red'}`} />Tag {trade.Tag || '-'}</span></td>
                  <td><span className={`pill ${side === 'Long' ? 'green' : 'red'}`}>{side}</span></td>
                  <td className="num">{Math.abs(Number(trade.Size || 0))}</td>
                  <td className="num">{Number(trade.EntryPrice || 0).toFixed(2)}</td>
                  <td className="num">{Number(trade.ExitPrice || 0).toFixed(2)}</td>
                  <td className="num" style={{ color: pnl >= 0 ? 'var(--green)' : 'var(--red)' }}>{fmtPoints(pnl)}</td>
                </tr>
              )
            }}
          />
        </section>

        <section className="panel">
          <div className="panel-header">
            <div>
              <h3>Watchlist Momentum</h3>
              <span>Strategy tags ranked by realized points</span>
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
                <td><span className="symbol"><i className={`dot ${item.pnl >= 0 ? 'green' : 'amber'}`} />Tag {item.tag}</span></td>
                <td className="num">{item.trades}</td>
                <td className="num">{item.wins}/{item.losses}</td>
                <td className="num" style={{ color: item.pnl >= 0 ? 'var(--green)' : 'var(--red)' }}>{fmtPoints(item.pnl)}</td>
                <td><span className={`pill ${item.pnl >= 0 ? 'green' : 'amber'}`}>{item.pnl >= 0 ? 'Ready' : 'Wait'}</span></td>
              </tr>
            )}
          />
        </section>
      </div>

      <div className="grid three-col" id="risk">
        <section className="panel">
          <div className="panel-header">
            <div>
              <h3>Performance Mix</h3>
              <span>Summary metrics as percent values</span>
            </div>
          </div>
          <div className="panel-body">
            <div className="chart-wrap short">
              <BarChart blue items={model.sectorBars} percent />
            </div>
          </div>
        </section>

        <section className="panel">
          <div className="panel-header">
            <div>
              <h3>Strategy Points</h3>
              <span>Points by trade tag</span>
            </div>
          </div>
          <div className="panel-body">
            <div className="chart-wrap short">
              <BarChart items={model.strategyBars} />
            </div>
          </div>
        </section>

        <section className="panel">
          <div className="panel-header">
            <div>
              <h3>Alert Feed</h3>
              <span>Rules, events, and backtest structure</span>
            </div>
          </div>
          <div className="panel-body">
            <div className="feed">
              {model.alerts.map(([time, title, text]) => (
                <div className="feed-item" key={`${time}-${title}`}>
                  <div className="feed-time">{time}</div>
                  <div>
                    <strong>{title}</strong>
                    <p>{text}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </section>
      </div>

      <section className="panel" id="reports">
        <div className="panel-header">
          <div>
            <h3>Session Heatmap</h3>
            <span>Recent monthly behavior by trade outcomes</span>
          </div>
        </div>
        <div className="panel-body">
          <div className="heatmap">
            <div />
            {['Pts', 'Trades', 'Win', 'Loss', 'Best', 'Worst', 'Avg'].map((label) => (
              <div className="head" key={label}>{label}</div>
            ))}
            {model.heatmap.map((row) => (
              <Fragment key={row.month}>
                <div className="time">{row.month}</div>
                {row.cells.map((cell, index) => (
                  <div className={cell.level > 0 ? `gain${cell.level}` : cell.level < 0 ? `loss${Math.abs(cell.level)}` : ''} key={`${row.month}-${index}`}>
                    {index === 1 || index === 2 || index === 3 ? Math.round(cell.value) : fmtPoints(cell.value, true)}
                  </div>
                ))}
              </Fragment>
            ))}
          </div>
        </div>
      </section>

      <div className="grid two-col">
        <section className="panel">
          <div className="panel-header">
            <div>
              <h3>Trade Blotter</h3>
              <span>Latest executions and realized outcomes</span>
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
                  <td><span className={`pill ${action === 'Buy' ? 'green' : 'red'}`}>{action}</span></td>
                  <td className="num">{Math.abs(Number(trade.Size || 0))}</td>
                  <td className="num">{Number(trade.ExitPrice || trade.EntryPrice || 0).toFixed(2)}</td>
                  <td className="num" style={{ color: pnl >= 0 ? 'var(--green)' : 'var(--red)' }}>{fmtPoints(pnl)}</td>
                  <td>{trade.Duration || 'Closed'}</td>
                </tr>
              )
            }}
          />
        </section>

        <section className="panel" id="journal">
          <div className="panel-header">
            <div>
              <h3>Post Trade Journal</h3>
              <span>Strategy tags and behavior notes</span>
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
                <td><span className="pill blue">{item.pnl >= 0 ? 'A' : 'C'}</span></td>
                <td>{item.trades} trades, {item.wins} wins</td>
                <td className="num" style={{ color: item.pnl >= 0 ? 'var(--green)' : 'var(--red)' }}>{fmtPoints(item.pnl)}</td>
                <td>Best {fmtPoints(item.best)}, worst {fmtPoints(item.worst)}</td>
              </tr>
            )}
          />
        </section>
      </div>

      <p className="footer-note">React SPA dashboard generated from trading-monitor-dashboard.html and backtest-result.json.</p>
      </div>
    </section>
  )
}
