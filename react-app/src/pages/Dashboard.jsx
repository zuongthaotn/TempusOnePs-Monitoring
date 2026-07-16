import { useEffect, useMemo, useState } from 'react'

const CANDLESTICK_SOURCE = {
  symbol: 'VN30F1M',
  resolution: '5',
  lookbackDays: 14,
  endpoint: 'https://dchart-api.vndirect.com.vn/dchart/history',
}

const DERIVATIVES_SESSION = {
  label: 'VN derivatives',
  timezone: 'Asia/Ho_Chi_Minh',
  activeWindows: [
    ['09:00', '11:29'],
    ['13:00', '14:29'],
    ['14:45', '14:45'],
  ],
}

const BACKTEST_RESULT = {
  file: '/backtest-result.json',
  buildModel: buildBacktestModel,
}

const VN30_SOURCE = {
  url: '/api/vn30',
  refreshMs: 60 * 1000,
}

const CANDLE_REFRESH_MS = Number(CANDLESTICK_SOURCE.resolution) * 60 * 1000

const fmtPoints = (value, compact = false) => {
  const number = Number(value || 0)
  const abs = Math.abs(number)
  const sign = number < 0 ? '-' : ''
  const suffix = ' điểm'

  if (compact && abs >= 1000000) return `${sign}${(abs / 1000000).toFixed(2)}M${suffix}`
  if (compact && abs >= 1000) return `${sign}${(abs / 1000).toFixed(1)}K${suffix}`
  return `${sign}${abs.toLocaleString(undefined, { maximumFractionDigits: abs < 100 ? 2 : 0 })}${suffix}`
}

const buildCandlestickUrl = (date = new Date()) => {
  const to = Math.floor(date.getTime() / 1000)
  const from = to - CANDLESTICK_SOURCE.lookbackDays * 24 * 60 * 60
  const params = new URLSearchParams({
    resolution: CANDLESTICK_SOURCE.resolution,
    symbol: CANDLESTICK_SOURCE.symbol,
    from: String(from),
    to: String(to),
  })

  return CANDLESTICK_SOURCE.endpoint + '?' + params.toString()
}
const getMsUntilNextCandleRefresh = (date = new Date()) => {
  const elapsed = (date.getMinutes() * 60 + date.getSeconds()) * 1000 + date.getMilliseconds()
  const remainder = elapsed % CANDLE_REFRESH_MS
  return remainder === 0 ? CANDLE_REFRESH_MS : CANDLE_REFRESH_MS - remainder
}

const formatCountdown = (ms) => {
  const safeMs = Math.max(0, ms)
  const totalSeconds = Math.ceil(safeMs / 1000)
  const minutes = Math.floor(totalSeconds / 60)
  const seconds = totalSeconds % 60
  return minutes + ':' + String(seconds).padStart(2, '0')
}
const formatStockPrice = (value) => {
  const number = Number(value || 0)
  return (number / 1000).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })
}

const formatLargeNumber = (value) => {
  const number = Number(value || 0)
  if (Math.abs(number) >= 1000000000) return (number / 1000000000).toFixed(1) + 'B'
  if (Math.abs(number) >= 1000000) return (number / 1000000).toFixed(1) + 'M'
  if (Math.abs(number) >= 1000) return (number / 1000).toFixed(1) + 'K'
  return number.toLocaleString()
}

const normalizeVn30Stock = (item) => {
  const price = Number(item.matchedPrice || item.expectedMatchedPrice || item.refPrice || 0)
  const change = Number(item.priceChange ?? item.expectedPriceChange ?? 0)
  const changePercent = Number(item.priceChangePercent ?? item.expectedPriceChangePercent ?? 0)
  const volume = Number(item.nmTotalTradedQty || item.stockVol || 0)
  const value = Number(item.nmTotalTradedValue || 0)

  return {
    symbol: item.stockSymbol,
    price,
    change,
    changePercent,
    volume,
    value,
    refPrice: Number(item.refPrice || item.priorClosePrice || 0),
    high: Number(item.highest || 0),
    low: Number(item.lowest || 0),
  }
}

const buildVn30MarketModel = (stocks) => {
  const rows = stocks.map(normalizeVn30Stock).filter((item) => item.symbol)
  const totalValue = rows.reduce((sum, item) => sum + item.value, 0)
  const totalVolume = rows.reduce((sum, item) => sum + item.volume, 0)
  const advancers = rows.filter((item) => item.changePercent > 0).length
  const decliners = rows.filter((item) => item.changePercent < 0).length
  const unchanged = rows.length - advancers - decliners
  const weightedChange = totalValue
    ? rows.reduce((sum, item) => sum + item.changePercent * item.value, 0) / totalValue
    : 0
  const maxValue = Math.max(...rows.map((item) => item.value), 1)

  return {
    rows: rows.sort((a, b) => Math.abs(b.changePercent) - Math.abs(a.changePercent)),
    totalValue,
    totalVolume,
    advancers,
    decliners,
    unchanged,
    weightedChange,
    maxValue,
  }
}
const fmtPct = (value) => `${Number(value || 0) >= 0 ? '+' : ''}${Number(value || 0).toFixed(2)}%`

const fmtDate = (value) => {
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return String(value || '').slice(0, 10)
  return date.toLocaleDateString(undefined, { month: 'short', day: '2-digit', year: '2-digit' })
}

const sampleSeries = (rows, maxPoints = 180) => {
  if (!Array.isArray(rows) || rows.length <= maxPoints) return rows || []
  const step = Math.ceil(rows.length / maxPoints)
  return rows.filter((_, index) => index % step === 0 || index === rows.length - 1)
}

const groupByTag = (trades) => {
  const map = new Map()

  trades.forEach((trade) => {
    const tag = trade.Tag || 'No tag'
    const pnl = Number(trade.PnL || 0)
    const current = map.get(tag) || {
      tag,
      trades: 0,
      pnl: 0,
      wins: 0,
      losses: 0,
      best: Number.NEGATIVE_INFINITY,
      worst: Number.POSITIVE_INFINITY,
    }

    current.trades += 1
    current.pnl += pnl
    current.wins += pnl > 0 ? 1 : 0
    current.losses += pnl <= 0 ? 1 : 0
    current.best = Math.max(current.best, pnl)
    current.worst = Math.min(current.worst, pnl)
    map.set(tag, current)
  })

  return [...map.values()].sort((a, b) => b.pnl - a.pnl)
}

const buildMonthlyHeatmap = (trades) => {
  const monthMap = new Map()

  trades.forEach((trade) => {
    const month = String(trade.ExitTime || trade.EntryTime || 'unknown').slice(0, 7)
    const list = monthMap.get(month) || []
    list.push(trade)
    monthMap.set(month, list)
  })

  return [...monthMap.entries()].slice(-6).map(([month, list]) => {
    const pnl = list.reduce((sum, trade) => sum + Number(trade.PnL || 0), 0)
    const wins = list.filter((trade) => Number(trade.PnL || 0) > 0).length
    const best = Math.max(...list.map((trade) => Number(trade.PnL || 0)), 0)
    const worst = Math.min(...list.map((trade) => Number(trade.PnL || 0)), 0)

    return {
      month,
      cells: [
        pnl,
        list.length,
        wins,
        list.length - wins,
        best,
        worst,
        pnl / Math.max(list.length, 1),
      ].map((value) => ({
        value,
        level:
          value > 20 ? 3 : value > 5 ? 2 : value > 0 ? 1 : value < -20 ? -3 : value < -5 ? -2 : value < 0 ? -1 : 0,
      })),
    }
  })
}

const formatCandleTime = (timestamp) => {
  const date = new Date(Number(timestamp) * 1000)
  if (Number.isNaN(date.getTime())) return ''
  return date.toLocaleString(undefined, { month: 'short', day: '2-digit', hour: '2-digit', minute: '2-digit' })
}

const convertDChartHistory = (payload) => {
  const times = payload?.t || []

  return times.map((time, index) => ({
    time,
    open: Number(payload.o?.[index]),
    high: Number(payload.h?.[index]),
    low: Number(payload.l?.[index]),
    close: Number(payload.c?.[index]),
    volume: Number(payload.v?.[index] || 0),
  })).filter((row) => [row.open, row.high, row.low, row.close].every(Number.isFinite))
}

const timeToMinutes = (value) => {
  const [hour, minute] = value.split(':').map(Number)
  return hour * 60 + minute
}

const DERIVATIVES_ACTIVE_BARS_PER_DAY = DERIVATIVES_SESSION.activeWindows.reduce((sum, [start, end]) => {
  const minutes = timeToMinutes(end) - timeToMinutes(start) + 1
  return sum + Math.ceil(minutes / Number(CANDLESTICK_SOURCE.resolution))
}, 0)

const getZonedDateParts = (timestamp) => {
  const date = new Date(Number(timestamp) * 1000)
  if (Number.isNaN(date.getTime())) return null

  return Object.fromEntries(
    new Intl.DateTimeFormat('en-CA', {
      timeZone: DERIVATIVES_SESSION.timezone,
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
      hour12: false,
    }).formatToParts(date).filter((part) => part.type !== 'literal').map((part) => [part.type, part.value]),
  )
}

const getCandleSessionKey = (timestamp) => {
  const parts = getZonedDateParts(timestamp)
  if (!parts) return 'unknown'
  return [parts.year, parts.month, parts.day].join('-')
}

const getCandleMinuteOfDay = (timestamp) => {
  const parts = getZonedDateParts(timestamp)
  if (!parts) return -1
  return Number(parts.hour) * 60 + Number(parts.minute)
}

const isDerivativeActiveBar = (timestamp) => {
  const minute = getCandleMinuteOfDay(timestamp)
  return DERIVATIVES_SESSION.activeWindows.some(([start, end]) => {
    return minute >= timeToMinutes(start) && minute <= timeToMinutes(end)
  })
}

const buildSessionBarStats = (candles) => {
  const activeCandles = candles.filter((candle) => isDerivativeActiveBar(candle.time))
  const sessions = activeCandles.reduce((map, candle) => {
    const key = getCandleSessionKey(candle.time)
    const item = map.get(key) || { key, bars: 0, firstTime: candle.time, lastTime: candle.time }

    item.bars += 1
    item.firstTime = Math.min(item.firstTime, candle.time)
    item.lastTime = Math.max(item.lastTime, candle.time)
    map.set(key, item)

    return map
  }, new Map())
  const rows = [...sessions.values()].sort((a, b) => a.firstTime - b.firstTime)
  const current = rows.at(-1) || { key: '-', bars: 0, firstTime: 0, lastTime: 0 }
  const totalBars = DERIVATIVES_ACTIVE_BARS_PER_DAY
  const percent = totalBars ? Math.min(100, Math.round((current.bars / totalBars) * 100)) : 0

  return { ...current, totalBars, percent, sessions: rows.length }
}

const buildDailyRangeStats = (candles) => {
  const sessions = candles.filter((candle) => isDerivativeActiveBar(candle.time)).reduce((map, candle) => {
    const key = getCandleSessionKey(candle.time)
    const item = map.get(key) || {
      key,
      high: Number.NEGATIVE_INFINITY,
      low: Number.POSITIVE_INFINITY,
      open: candle.open,
      close: candle.close,
      bars: 0,
      firstTime: candle.time,
      lastTime: candle.time,
    }

    item.high = Math.max(item.high, candle.high)
    item.low = Math.min(item.low, candle.low)
    item.close = candle.close
    item.bars += 1
    item.firstTime = Math.min(item.firstTime, candle.time)
    item.lastTime = Math.max(item.lastTime, candle.time)
    map.set(key, item)

    return map
  }, new Map())
  const rows = [...sessions.values()].sort((a, b) => a.firstTime - b.firstTime).map((row) => ({
    ...row,
    range: row.high - row.low,
    change: row.close - row.open,
  }))
  const current = rows.at(-1) || { key: '-', high: 0, low: 0, open: 0, close: 0, range: 0, change: 0, bars: 0 }
  const previous = rows.slice(0, -1)
  const averageRange = previous.length
    ? previous.reduce((sum, row) => sum + row.range, 0) / previous.length
    : current.range
  const rangePercent = averageRange ? Math.min(160, Math.round((current.range / averageRange) * 100)) : 0

  return { current, averageRange, rangePercent, sampleSize: previous.length }
}

const formatClock = (date) => date.toLocaleTimeString(undefined, { hour: '2-digit', minute: '2-digit', second: '2-digit' })
const makePath = (points) => points.map((point, index) => `${index ? 'L' : 'M'} ${point.x} ${point.y}`).join(' ')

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

function Vn30MarketHeatmap({ stocks, loading, error }) {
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

function buildBacktestModel(result) {
const summary = result.summary || {}
const trades = result.trades || []
const equityRows = sampleSeries(result.equity_curve || [])
const winners = trades.filter((trade) => Number(trade.PnL || 0) > 0)
const losers = trades.filter((trade) => Number(trade.PnL || 0) <= 0)
const totalPnl = trades.reduce((sum, trade) => sum + Number(trade.PnL || 0), 0)
const finalEquity = Number(summary['Equity Final [$]'] || equityRows.at(-1)?.Equity || 0)
const peakEquity = Number(summary['Equity Peak [$]'] || finalEquity)
const maxDrawdown = Number(summary['Max. Drawdown [%]'] || 0)
const exposure = Number(summary['Exposure Time [%]'] || 0)
const commissions = Number(summary['Commissions [$]'] || 0)
const returnPct = Number(summary['Return [%]'] || 0)
const winRate = Number(summary['Win Rate [%]'] || 0)
const sharpe = Number(summary['Sharpe Ratio'] || 0)
const profitFactor = Number(summary['Profit Factor'] || 0)
const tags = groupByTag(trades)
const heatmap = buildMonthlyHeatmap(trades)

return {
  summary,
  trades,
  equityRows,
  startLabel: fmtDate((result.equity_curve || [])[0]?.Date || summary.Start),
  endLabel: fmtDate((result.equity_curve || []).at(-1)?.Date || summary.End),
  valueLabel: fmtPoints(finalEquity, true),
  note: `${result.strategy || 'Strategy'} result: ${trades.length.toLocaleString()} trades, ${(result.equity_curve || []).length.toLocaleString()} equity points, generated ${result.generated_at || 'n/a'}.`,
  kpis: [
    { label: 'Final Equity', value: fmtPoints(finalEquity, true), delta: `${returnPct.toFixed(2)}% return`, trend: returnPct >= 0 ? 'up' : 'down', bars: [12, 14, 13, 18, 21, 20, 24, 28, 32, 35] },
    { label: 'Peak Equity', value: fmtPoints(peakEquity, true), delta: `${Number(summary['CAGR [%]'] || 0).toFixed(2)}% CAGR`, trend: 'up', bars: [9, 12, 16, 18, 22, 24, 25, 28, 31, 34] },
    { label: 'Max Drawdown', value: `${maxDrawdown.toFixed(2)}%`, delta: summary['Max. Drawdown Duration'] || 'duration n/a', trend: 'down', bars: [30, 26, 24, 18, 14, 12, 10, 8, 7, 6] },
    { label: 'Trades', value: trades.length.toLocaleString(), delta: `${winners.length}W / ${losers.length}L`, trend: 'up', bars: [8, 11, 16, 13, 18, 21, 19, 23, 27, 30] },
    { label: 'Win Rate', value: `${winRate.toFixed(2)}%`, delta: `PF ${profitFactor.toFixed(2)}`, trend: winRate >= 50 ? 'up' : 'down', bars: [15, 16, 14, 19, 20, 18, 22, 24, 21, 25] },
    { label: 'Sharpe', value: sharpe.toFixed(2), delta: `SQN ${Number(summary.SQN || 0).toFixed(2)}`, trend: sharpe >= 1 ? 'up' : 'down', bars: [10, 12, 13, 17, 19, 22, 23, 26, 28, 31] },
  ],
  risk: [
    ['Max DD', Math.min(100, Math.abs(maxDrawdown) * 12), Math.abs(maxDrawdown) > 10 ? 'bad' : Math.abs(maxDrawdown) > 5 ? 'warn' : 'good'],
    ['Exposure', Math.min(100, exposure), exposure > 60 ? 'warn' : 'good'],
    ['Commission pts', Math.min(100, (commissions / Math.max(Math.abs(totalPnl), 1)) * 100), commissions > Math.abs(totalPnl) * 0.25 ? 'warn' : 'good'],
    ['Volatility', Math.min(100, Number(summary['Volatility (Ann.) [%]'] || 0) * 6), 'good'],
    ['Beta', Math.min(100, Math.abs(Number(summary.Beta || 0)) * 100), 'good'],
    ['Losing trades', trades.length ? Math.round((losers.length / trades.length) * 100) : 0, losers.length > winners.length ? 'warn' : 'good'],
  ],
  orderStats: [
    ['Trades', trades.length.toLocaleString()],
    ['Winners', winners.length.toLocaleString()],
    ['Losers', losers.length.toLocaleString()],
    ['Avg Pts', fmtPoints(totalPnl / Math.max(trades.length, 1), true)],
  ],
  watchlist: tags.slice(0, 8),
  strategyBars: tags.slice(0, 6).map((item) => [`Tag ${item.tag}`, Number(item.pnl.toFixed(2))]),
  sectorBars: [
    ['Win rate', Number(winRate.toFixed(1))],
    ['Exposure', Number(exposure.toFixed(1))],
    ['Return', Number(returnPct.toFixed(1))],
    ['Ann. return', Number(Number(summary['Return (Ann.) [%]'] || 0).toFixed(1))],
    ['CAGR', Number(Number(summary['CAGR [%]'] || 0).toFixed(1))],
    ['Max DD', Number(Math.abs(maxDrawdown).toFixed(1))],
  ],
  alerts: [
    ['Result', `${result.strategy || 'Strategy'} loaded`, `Backtest range ${summary.Start || 'n/a'} to ${summary.End || 'n/a'}.`],
    ['Summary', 'Performance', `Return ${returnPct.toFixed(2)}%, Sharpe ${sharpe.toFixed(2)}, Profit Factor ${profitFactor.toFixed(2)}.`],
    ['Risk', 'Drawdown', `Max drawdown ${maxDrawdown.toFixed(2)}% over ${summary['Max. Drawdown Duration'] || 'n/a'}.`],
    ['Costs', 'Commissions', `Total commission points ${fmtPoints(commissions, true)} across ${trades.length.toLocaleString()} trades.`],
    ['Latest', 'Last closed trade', trades.length ? `Points ${fmtPoints(Number(trades.at(-1).PnL || 0))}, duration ${trades.at(-1).Duration}.` : 'No trades found.'],
  ],
  heatmap,
  latestTrades: trades.slice(-12).reverse(),
  journal: tags.slice(0, 8),
}
}

function Dashboard() {
  const [resultData, setResultData] = useState(null)
  const [loadError, setLoadError] = useState('')
  const [candles, setCandles] = useState([])
  const [candleError, setCandleError] = useState('')
  const [candlesLoading, setCandlesLoading] = useState(true)
  const [clock, setClock] = useState(() => new Date())
  const [nextCandleRefreshInMs, setNextCandleRefreshInMs] = useState(() => getMsUntilNextCandleRefresh())
  const [vn30Stocks, setVn30Stocks] = useState([])
  const [vn30Loading, setVn30Loading] = useState(true)
  const [vn30Error, setVn30Error] = useState('')

  useEffect(() => {
    let ignore = false

    fetch(BACKTEST_RESULT.file, { cache: 'no-store' })
      .then((response) => {
        if (!response.ok) throw new Error('HTTP ' + response.status)
        return response.json()
      })
      .then((payload) => {
        if (!ignore) setResultData(payload)
      })
      .catch((error) => {
        if (!ignore) setLoadError(error.message)
      })

    return () => {
      ignore = true
    }
  }, [])

  useEffect(() => {
    let ignore = false
    let timeoutId

    const loadCandles = () => {
      fetch(buildCandlestickUrl(new Date()), { cache: 'no-store' })
        .then((response) => {
          if (!response.ok) throw new Error('HTTP ' + response.status)
          return response.json()
        })
        .then((payload) => {
          if (!ignore) {
            setCandles(convertDChartHistory(payload))
            setCandleError('')
          }
        })
        .catch((error) => {
          if (!ignore) setCandleError(error.message)
        })
        .finally(() => {
          if (!ignore) {
            setCandlesLoading(false)
            timeoutId = window.setTimeout(loadCandles, getMsUntilNextCandleRefresh())
          }
        })
    }

    loadCandles()

    return () => {
      ignore = true
      window.clearTimeout(timeoutId)
    }
  }, [])

  useEffect(() => {
    const interval = window.setInterval(() => {
      const now = new Date()
      setClock(now)
      setNextCandleRefreshInMs(getMsUntilNextCandleRefresh(now))
    }, 1000)

    return () => window.clearInterval(interval)
  }, [])

  useEffect(() => {
    let ignore = false
    let intervalId

    const loadVn30 = () => {
      fetch(VN30_SOURCE.url, { cache: 'no-store' })
        .then((response) => {
          if (!response.ok) throw new Error('HTTP ' + response.status)
          return response.json()
        })
        .then((payload) => {
          if (!ignore) {
            setVn30Stocks(Array.isArray(payload.data) ? payload.data : [])
            setVn30Error('')
          }
        })
        .catch((error) => {
          if (!ignore) setVn30Error(error.message)
        })
        .finally(() => {
          if (!ignore) setVn30Loading(false)
        })
    }

    loadVn30()
    intervalId = window.setInterval(loadVn30, VN30_SOURCE.refreshMs)

    return () => {
      ignore = true
      window.clearInterval(intervalId)
    }
  }, [])

  const model = useMemo(() => BACKTEST_RESULT.buildModel(resultData || {}), [resultData])
  const vn30TapeRows = useMemo(() => buildVn30MarketModel(vn30Stocks).rows, [vn30Stocks])

  if (!resultData && !loadError) {
    return (
      <div className="loading-screen">
        <div className="mark">TM</div>
        <strong>Loading trading monitor</strong>
      </div>
    )
  }

  if (loadError) {
    return (
      <div className="loading-screen">
        <div className="mark">TM</div>
        <strong>Unable to load backtest-result.json</strong>
        <p>{loadError}</p>
      </div>
    )
  }

  return (
    <div className="app">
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

      <main>
        <header className="topbar">
          <div className="title">
            <h2>Intraday Command Center</h2>
            <p>{model.note}</p>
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

        <Vn30MarketHeatmap error={vn30Error} loading={vn30Loading} stocks={vn30Stocks} />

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
                  <ReactFragment key={row.month}>
                    <div className="time">{row.month}</div>
                    {row.cells.map((cell, index) => (
                      <div className={cell.level > 0 ? `gain${cell.level}` : cell.level < 0 ? `loss${Math.abs(cell.level)}` : ''} key={`${row.month}-${index}`}>
                        {index === 1 || index === 2 || index === 3 ? Math.round(cell.value) : fmtPoints(cell.value, true)}
                      </div>
                    ))}
                  </ReactFragment>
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
      </main>
    </div>
  )
}

function ReactFragment({ children }) {
  return children
}

export default Dashboard
