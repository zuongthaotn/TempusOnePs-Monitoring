export const CANDLESTICK_SOURCE = {
  symbol: 'VN30F1M',
  resolution: '5',
  lookbackDays: 14,
  endpoint: 'https://dchart-api.vndirect.com.vn/dchart/history',
}

export const DERIVATIVES_SESSION = {
  label: 'VN derivatives',
  timezone: 'Asia/Ho_Chi_Minh',
  activeWindows: [
    ['09:00', '11:29'],
    ['13:00', '14:29'],
    ['14:45', '14:45'],
  ],
}

export const BACKTEST_RESULT = {
  file: '/backtest-result.json',
  buildModel: buildBacktestModel,
}

export const VN30_SOURCE = {
  url: '/api/vn30',
  refreshMs: 60 * 1000,
}

const CANDLE_REFRESH_MS = Number(CANDLESTICK_SOURCE.resolution) * 60 * 1000

export const fmtPoints = (value, compact = false) => {
  const number = Number(value || 0)
  const abs = Math.abs(number)
  const sign = number < 0 ? '-' : ''
  const suffix = ' điểm'

  if (compact && abs >= 1000000) return `${sign}${(abs / 1000000).toFixed(2)}M${suffix}`
  if (compact && abs >= 1000) return `${sign}${(abs / 1000).toFixed(1)}K${suffix}`
  return `${sign}${abs.toLocaleString(undefined, { maximumFractionDigits: abs < 100 ? 2 : 0 })}${suffix}`
}

export const buildCandlestickUrl = (date = new Date()) => {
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

export const getMsUntilNextCandleRefresh = (date = new Date()) => {
  const elapsed = (date.getMinutes() * 60 + date.getSeconds()) * 1000 + date.getMilliseconds()
  const remainder = elapsed % CANDLE_REFRESH_MS
  return remainder === 0 ? CANDLE_REFRESH_MS : CANDLE_REFRESH_MS - remainder
}

export const formatCountdown = (ms) => {
  const safeMs = Math.max(0, ms)
  const totalSeconds = Math.ceil(safeMs / 1000)
  const minutes = Math.floor(totalSeconds / 60)
  const seconds = totalSeconds % 60
  return minutes + ':' + String(seconds).padStart(2, '0')
}

export const formatStockPrice = (value) => {
  const number = Number(value || 0)
  return (number / 1000).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })
}

export const formatLargeNumber = (value) => {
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

export const buildVn30MarketModel = (stocks) => {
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

export const fmtPct = (value) => `${Number(value || 0) >= 0 ? '+' : ''}${Number(value || 0).toFixed(2)}%`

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

export const formatCandleTime = (timestamp) => {
  const date = new Date(Number(timestamp) * 1000)
  if (Number.isNaN(date.getTime())) return ''
  return date.toLocaleString(undefined, { month: 'short', day: '2-digit', hour: '2-digit', minute: '2-digit' })
}

export const convertDChartHistory = (payload) => {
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

export const buildSessionBarStats = (candles) => {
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

export const buildDailyRangeStats = (candles) => {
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

export const formatClock = (date) => date.toLocaleTimeString(undefined, { hour: '2-digit', minute: '2-digit', second: '2-digit' })
export const makePath = (points) => points.map((point, index) => `${index ? 'L' : 'M'} ${point.x} ${point.y}`).join(' ')

export function buildBacktestModel(result) {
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
