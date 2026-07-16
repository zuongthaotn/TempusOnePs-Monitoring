import { useMemo } from 'react'
import {
  CANDLESTICK_SOURCE,
  DERIVATIVES_SESSION,
  buildDailyRangeStats,
  buildSessionBarStats,
  buildVn30MarketModel,
  fmtPct,
  formatCandleTime,
  formatClock,
  formatCountdown,
  formatLargeNumber,
  formatStockPrice,
} from '../../lib/dashboard.js'

function SessionProgressPanel({ candles, now, nextRefreshInMs }) {
  const stats = useMemo(() => buildSessionBarStats(candles), [candles])
  const radius = 48
  const circumference = 2 * Math.PI * radius
  const offset = circumference - (stats.percent / 100) * circumference

  return (
    <aside className="session-panel" aria-label="Trading session progress">
      <div className="clock-block">
        <span>Local Time</span>
        <strong>{formatClock(now)}</strong>
        <small>{DERIVATIVES_SESSION.label}</small>
      </div>

      <div className="countdown-block">
        <span>Next candle refresh</span>
        <strong>{formatCountdown(nextRefreshInMs)}</strong>
        <small>auto sync to 5m boundary</small>
      </div>

      <div className="session-progress">
        <svg viewBox="0 0 120 120" role="img" aria-label="Session bar progress">
          <circle className="progress-track" cx="60" cy="60" r={radius} />
          <circle
            className="progress-value"
            cx="60"
            cy="60"
            r={radius}
            strokeDasharray={circumference}
            strokeDashoffset={offset}
          />
          <text className="progress-text" x="60" y="56" textAnchor="middle">{stats.percent}%</text>
          <text className="progress-subtext" x="60" y="74" textAnchor="middle">bars</text>
        </svg>
      </div>

      <div className="session-bars">
        <div className="session-bar-line">
          <span style={{ width: stats.percent + '%' }} />
        </div>
        <div className="session-bar-meta">
          <strong>{stats.bars.toLocaleString()}</strong>
          <span>/ {stats.totalBars.toLocaleString()} active bars</span>
        </div>
      </div>

      <div className="session-meta-grid">
        <div>
          <span>Session</span>
          <strong>{stats.key}</strong>
        </div>
        <div>
          <span>Schedule</span>
          <strong>09:00-14:45</strong>
        </div>
      </div>
    </aside>
  )
}

function VolatilityRangePanel({ candles }) {
  const stats = useMemo(() => buildDailyRangeStats(candles), [candles])
  const width = 190
  const height = 58
  const markerX = Math.min(width - 8, Math.max(8, (stats.rangePercent / 160) * width))
  const changePositive = stats.current.change >= 0

  return (
    <aside className="volatility-panel" aria-label="Volatility range today">
      <div className="volatility-heading">
        <span>Volatility Range Today</span>
        <strong>{stats.current.range.toFixed(1)}</strong>
      </div>
      <svg className="range-chart" viewBox={`0 0 ${width} ${height}`} role="img" aria-label="Range today versus average range">
        <line className="range-track" x1="8" x2={width - 8} y1="30" y2="30" />
        <line className="range-average" x1={width * 0.625} x2={width * 0.625} y1="16" y2="44" />
        <circle className={changePositive ? 'range-marker up' : 'range-marker down'} cx={markerX} cy="30" r="7" />
        <text x="8" y="54">0</text>
        <text textAnchor="middle" x={width * 0.625} y="12">avg</text>
        <text textAnchor="end" x={width - 8} y="54">160%</text>
      </svg>
      <div className="range-stats">
        <div>
          <span>vs avg</span>
          <strong>{stats.rangePercent}%</strong>
        </div>
        <div>
          <span>Avg range</span>
          <strong>{stats.averageRange.toFixed(1)}</strong>
        </div>
        <div>
          <span>Move</span>
          <strong className={changePositive ? 'positive' : 'negative'}>{stats.current.change >= 0 ? '+' : ''}{stats.current.change.toFixed(1)}</strong>
        </div>
      </div>
    </aside>
  )
}

function DChartCandlestick({ candles, error, isLoading }) {
  const width = 1100
  const height = 420
  const pad = { top: 18, right: 58, bottom: 36, left: 46 }
  const volumeHeight = 70
  const priceBottom = height - pad.bottom - volumeHeight - 14
  const visibleCandles = candles.slice(-360)

  if (isLoading || error || visibleCandles.length === 0) {
    return (
      <div className="chart-state">
        <strong>{isLoading ? 'Loading candles' : error ? 'Unable to load candles' : 'No candle data'}</strong>
        {error && <span>{error}</span>}
      </div>
    )
  }

  const highs = visibleCandles.map((candle) => candle.high)
  const lows = visibleCandles.map((candle) => candle.low)
  const volumes = visibleCandles.map((candle) => candle.volume)
  const min = Math.min(...lows)
  const max = Math.max(...highs)
  const range = max - min || 1
  const priceMin = min - range * 0.04
  const priceMax = max + range * 0.04
  const maxVolume = Math.max(...volumes, 1)
  const plotWidth = width - pad.left - pad.right
  const gap = plotWidth / visibleCandles.length
  const bodyWidth = Math.max(2, Math.min(8, gap * 0.58))
  const y = (price) => priceBottom - ((price - priceMin) / (priceMax - priceMin)) * (priceBottom - pad.top)
  const x = (index) => pad.left + gap * index + gap / 2
  const volumeY = (volume) => height - pad.bottom - (volume / maxVolume) * volumeHeight
  const first = visibleCandles[0]
  const last = visibleCandles.at(-1)

  return (
    <svg className="chart" viewBox={`0 0 ${width} ${height}`} role="img" aria-label="VN30F1M candlestick chart">
      {[0, 1, 2, 3, 4].map((line) => {
        const lineY = pad.top + ((priceBottom - pad.top) / 4) * line
        return <line className="grid-line" key={line} x1={pad.left} x2={width - pad.right} y1={lineY} y2={lineY} />
      })}
      <line className="grid-line" x1={pad.left} x2={width - pad.right} y1={priceBottom + 12} y2={priceBottom + 12} />
      {visibleCandles.map((candle, index) => {
        const rising = candle.close >= candle.open
        const color = rising ? 'var(--green)' : 'var(--red)'
        const cx = x(index)
        const top = y(Math.max(candle.open, candle.close))
        const bottom = y(Math.min(candle.open, candle.close))
        const volTop = volumeY(candle.volume)

        return (
          <g key={`${candle.time}-${index}`}>
            <line stroke={color} strokeWidth="1.2" x1={cx} x2={cx} y1={y(candle.high)} y2={y(candle.low)} />
            <rect fill={color} height={Math.max(1, bottom - top)} width={bodyWidth} x={cx - bodyWidth / 2} y={top} />
            <rect fill={color} height={height - pad.bottom - volTop} opacity="0.24" width={Math.max(1, bodyWidth)} x={cx - bodyWidth / 2} y={volTop} />
          </g>
        )
      })}
      {[priceMin, priceMin + (priceMax - priceMin) / 2, priceMax].map((price, index) => (
        <text key={index} textAnchor="end" x={width - 8} y={y(price) + 4}>{price.toFixed(1)}</text>
      ))}
      <text x={pad.left} y={height - 12}>{formatCandleTime(first.time)}</text>
      <text textAnchor="end" x={width - pad.right} y={height - 12}>{formatCandleTime(last.time)}</text>
      <text fill="var(--ink)" textAnchor="end" x={width - pad.right} y={Math.max(18, y(last.close) - 8)}>{last.close.toFixed(1)}</text>
    </svg>
  )
}

function Vn30HeatmapItem({ item, maxValue }) {
  const absChange = Math.min(Math.abs(item.changePercent), 5)
  const alpha = 0.14 + (absChange / 5) * 0.72
  const positive = item.changePercent > 0
  const negative = item.changePercent < 0
  const color = positive ? '18, 128, 92' : negative ? '196, 61, 61' : '104, 115, 107'
  const liquidity = Math.max(0.45, Math.min(1, item.value / Math.max(maxValue, 1)))

  return (
    <article className={positive ? 'heatmap-item up' : negative ? 'heatmap-item down' : 'heatmap-item flat'} style={{ backgroundColor: `rgba(${color}, ${alpha})`, minHeight: 86 + liquidity * 54 }}>
      <div className="heatmap-item-top">
        <strong>{item.symbol}</strong>
        <span>{formatStockPrice(item.price)}</span>
      </div>
      <div className="heatmap-item-bottom">
        <div>
          <span>{formatStockPrice(item.change)}</span>
          <span>{fmtPct(item.changePercent)}</span>
        </div>
        <small>KL {formatLargeNumber(item.volume)}</small>
      </div>
    </article>
  )
}

export function Vn30MarketHeatmap({ stocks, loading, error }) {
  const model = useMemo(() => buildVn30MarketModel(stocks), [stocks])

  return (
    <section className="data-section vn30-section" aria-labelledby="vn30-market-heading">
      <div className="section-label">
        <h2 id="vn30-market-heading">VN30 Market Heatmap</h2>
        <span>{loading ? 'Loading SSI data' : error ? 'SSI data unavailable' : model.rows.length + ' symbols, refresh 60s'}</span>
      </div>
      <section className="panel">
        <div className="panel-header">
          <div>
            <h3>VN30 Breadth and Liquidity</h3>
            <span>Color shows price change; tile height follows traded value</span>
          </div>
          <span className={model.weightedChange >= 0 ? 'pill green' : 'pill red'}>{fmtPct(model.weightedChange)}</span>
        </div>
        <div className="panel-body">
          {error ? <div className="chart-state"><strong>Unable to load VN30</strong><span>{error}</span></div> : null}
          {!error && (
            <>
              <div className="market-breadth">
                <div><span>Advancers</span><strong>{model.advancers}</strong></div>
                <div><span>Decliners</span><strong>{model.decliners}</strong></div>
                <div><span>Unchanged</span><strong>{model.unchanged}</strong></div>
                <div><span>Total value</span><strong>{formatLargeNumber(model.totalValue)}</strong></div>
                <div><span>Total volume</span><strong>{formatLargeNumber(model.totalVolume)}</strong></div>
              </div>
              <div className="vn30-heatmap">
                {model.rows.map((item) => <Vn30HeatmapItem item={item} key={item.symbol} maxValue={model.maxValue} />)}
              </div>
            </>
          )}
        </div>
      </section>
    </section>
  )
}

export function MarketDataSection({
  candles,
  candleError,
  candlesLoading,
  clock,
  nextCandleRefreshInMs,
  vn30Error,
  vn30Loading,
  vn30TapeRows,
}) {
  return (
    <section className="data-section market-data-section" aria-labelledby="market-data-heading">
      <div className="section-label">
        <h2 id="market-data-heading">Market Data</h2>
        <span>{vn30Loading ? 'Loading VN30 tape' : vn30Error ? 'VN30 tape unavailable' : vn30TapeRows.length + ' VN30 symbols'}</span>
      </div>
      <div className="ticker" aria-label="VN30 market tape">
        <div className="ticker-track">
          {vn30TapeRows.length ? [...vn30TapeRows, ...vn30TapeRows].map((item, index) => (
            <span className="ticker-item" key={`${item.symbol}-${index}`}>
              <b>{item.symbol}</b>
              <span>{formatStockPrice(item.price)}</span>
              <span className={`delta ${item.changePercent >= 0 ? 'up' : 'down'}`}>{formatStockPrice(item.change)} / {fmtPct(item.changePercent)}</span>
              <span>KL {formatLargeNumber(item.volume)}</span>
            </span>
          )) : (
            <span className="ticker-item">
              <b>VN30</b>
              <span>{vn30Loading ? 'Loading SSI data' : vn30Error || 'No symbols'}</span>
            </span>
          )}
        </div>
      </div>

      <section className="panel market-chart-panel">
        <div className="panel-header">
          <div>
            <h3>{CANDLESTICK_SOURCE.symbol} Candlestick</h3>
            <span>{CANDLESTICK_SOURCE.resolution}-minute OHLCV, latest {CANDLESTICK_SOURCE.lookbackDays} days</span>
          </div>
          <span className="pill blue">{candles.length.toLocaleString()} bars</span>
        </div>
        <div className="panel-body">
          <div className="market-chart-grid">
            <div className="market-side-stack">
              <SessionProgressPanel candles={candles} nextRefreshInMs={nextCandleRefreshInMs} now={clock} />
              <VolatilityRangePanel candles={candles} />
            </div>
            <div className="chart-wrap candlestick-wrap">
              <DChartCandlestick candles={candles} error={candleError} isLoading={candlesLoading} />
            </div>
          </div>
        </div>
      </section>
    </section>
  )
}
