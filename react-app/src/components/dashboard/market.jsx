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
import { badge, chart, cn, dataSection, panel, panelBody, panelHeader, panelMeta, panelTitle, sectionLabel, sectionMeta, sectionTitle, trendText } from './tw.js'

const statBox = 'grid min-w-0 gap-1 rounded-md border border-line bg-panel p-[9px]'
const mutedTiny = 'text-[11px] text-muted'
const chartState = 'grid h-full w-full place-content-center justify-items-center gap-1.5 rounded-md border border-dashed border-line bg-[#fbfcfa] text-center text-muted'
const gridLine = 'stroke-[#e3e8e2] stroke-[1]'

function SessionProgressPanel({ candles, now, nextRefreshInMs }) {
  const stats = useMemo(() => buildSessionBarStats(candles), [candles])
  const radius = 48
  const circumference = 2 * Math.PI * radius
  const offset = circumference - (stats.percent / 100) * circumference

  return (
    <aside className="grid min-h-0 content-start gap-3.5 rounded-[7px] border border-line bg-[#fbfcfa] p-3 max-[1100px]:grid-cols-[minmax(160px,0.9fr)_minmax(140px,0.8fr)_minmax(180px,1fr)] max-[1100px]:items-center max-[620px]:grid-cols-1" aria-label="Trading session progress">
      <div className="grid gap-1">
        <span className={mutedTiny}>Local Time</span>
        <strong className="text-[28px] leading-none tabular-nums">{formatClock(now)}</strong>
        <small className="text-xs text-muted">{DERIVATIVES_SESSION.label}</small>
      </div>

      <div className="grid gap-1 rounded-md border border-line bg-panel p-[9px]">
        <span className={mutedTiny}>Next candle refresh</span>
        <strong className="text-xl leading-none text-blue tabular-nums">{formatCountdown(nextRefreshInMs)}</strong>
        <small className="text-xs text-muted">auto sync to 5m boundary</small>
      </div>

      <div className="grid place-items-center">
        <svg className="h-auto w-[min(150px,100%)] overflow-visible" viewBox="0 0 120 120" role="img" aria-label="Session bar progress">
          <circle className="fill-none stroke-[#e7ebe6] stroke-[11]" cx="60" cy="60" r={radius} />
          <circle
            className="origin-[60px_60px] -rotate-90 fill-none stroke-green stroke-[11] transition-[stroke-dashoffset] duration-200 [stroke-linecap:round]"
            cx="60"
            cy="60"
            r={radius}
            strokeDasharray={circumference}
            strokeDashoffset={offset}
          />
          <text className="fill-ink text-2xl font-extrabold tabular-nums" x="60" y="56" textAnchor="middle">{stats.percent}%</text>
          <text className="fill-muted text-[11px] uppercase" x="60" y="74" textAnchor="middle">bars</text>
        </svg>
      </div>

      <div className="grid gap-2">
        <div className="h-[9px] overflow-hidden rounded-full bg-[#e7ebe6]">
          <span className="block h-full rounded-[inherit] bg-green" style={{ width: stats.percent + '%' }} />
        </div>
        <div className="flex items-baseline justify-between gap-2 tabular-nums">
          <strong className="text-lg">{stats.bars.toLocaleString()}</strong>
          <span className={mutedTiny}>/ {stats.totalBars.toLocaleString()} active bars</span>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-2">
        <div className={statBox}>
          <span className={mutedTiny}>Session</span>
          <strong className="[overflow-wrap:anywhere] text-xs tabular-nums">{stats.key}</strong>
        </div>
        <div className={statBox}>
          <span className={mutedTiny}>Schedule</span>
          <strong className="[overflow-wrap:anywhere] text-xs tabular-nums">09:00-14:45</strong>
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
    <aside className="grid gap-2.5 rounded-[7px] border border-line bg-[#fbfcfa] p-3" aria-label="Volatility range today">
      <div className="flex items-baseline justify-between gap-2">
        <span className={mutedTiny}>Volatility Range Today</span>
        <strong className="text-[22px] tabular-nums">{stats.current.range.toFixed(1)}</strong>
      </div>
      <svg className="block h-[58px] w-full" viewBox={`0 0 ${width} ${height}`} role="img" aria-label="Range today versus average range">
        <line className="stroke-[#e7ebe6] stroke-[9] [stroke-linecap:round]" x1="8" x2={width - 8} y1="30" y2="30" />
        <line className="stroke-blue stroke-2 [stroke-dasharray:3_3]" x1={width * 0.625} x2={width * 0.625} y1="16" y2="44" />
        <circle className={cn('stroke-white stroke-[3]', changePositive ? 'fill-green' : 'fill-red')} cx={markerX} cy="30" r="7" />
        <text className="fill-muted text-[10px]" x="8" y="54">0</text>
        <text className="fill-muted text-[10px]" textAnchor="middle" x={width * 0.625} y="12">avg</text>
        <text className="fill-muted text-[10px]" textAnchor="end" x={width - 8} y="54">160%</text>
      </svg>
      <div className="grid grid-cols-3 gap-1.5">
        <div className={statBox}>
          <span className={mutedTiny}>vs avg</span>
          <strong className="[overflow-wrap:anywhere] text-xs tabular-nums">{stats.rangePercent}%</strong>
        </div>
        <div className={statBox}>
          <span className={mutedTiny}>Avg range</span>
          <strong className="[overflow-wrap:anywhere] text-xs tabular-nums">{stats.averageRange.toFixed(1)}</strong>
        </div>
        <div className={statBox}>
          <span className={mutedTiny}>Move</span>
          <strong className={cn('[overflow-wrap:anywhere] text-xs tabular-nums', trendText(changePositive))}>{stats.current.change >= 0 ? '+' : ''}{stats.current.change.toFixed(1)}</strong>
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
      <div className={chartState}>
        <strong className="text-[13px] text-ink">{isLoading ? 'Loading candles' : error ? 'Unable to load candles' : 'No candle data'}</strong>
        {error && <span className="text-xs">{error}</span>}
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
    <svg className={chart} viewBox={`0 0 ${width} ${height}`} role="img" aria-label="VN30F1M candlestick chart">
      {[0, 1, 2, 3, 4].map((line) => {
        const lineY = pad.top + ((priceBottom - pad.top) / 4) * line
        return <line className={gridLine} key={line} x1={pad.left} x2={width - pad.right} y1={lineY} y2={lineY} />
      })}
      <line className={gridLine} x1={pad.left} x2={width - pad.right} y1={priceBottom + 12} y2={priceBottom + 12} />
      {visibleCandles.map((candle, index) => {
        const rising = candle.close >= candle.open
        const color = rising ? '#12805c' : '#c43d3d'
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
        <text className="fill-muted text-xs" key={index} textAnchor="end" x={width - 8} y={y(price) + 4}>{price.toFixed(1)}</text>
      ))}
      <text className="fill-muted text-xs" x={pad.left} y={height - 12}>{formatCandleTime(first.time)}</text>
      <text className="fill-muted text-xs" textAnchor="end" x={width - pad.right} y={height - 12}>{formatCandleTime(last.time)}</text>
      <text className="fill-ink text-xs" textAnchor="end" x={width - pad.right} y={Math.max(18, y(last.close) - 8)}>{last.close.toFixed(1)}</text>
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
    <article className={cn('grid content-between gap-3.5 overflow-hidden rounded-lg p-2.5 text-white shadow-[inset_0_0_0_1px_rgba(255,255,255,0.22),0_6px_14px_rgba(28,38,31,0.08)]', !positive && !negative && 'bg-panel2 text-ink')} style={{ backgroundColor: `rgba(${color}, ${alpha})`, minHeight: 86 + liquidity * 54 }}>
      <div className="flex items-start justify-between gap-2">
        <strong className="text-xl leading-none tracking-normal">{item.symbol}</strong>
        <span className="text-[13px] font-extrabold tabular-nums">{formatStockPrice(item.price)}</span>
      </div>
      <div className="grid gap-1 text-xs tabular-nums">
        <div className="flex items-baseline gap-2 font-extrabold">
          <span>{formatStockPrice(item.change)}</span>
          <span>{fmtPct(item.changePercent)}</span>
        </div>
        <small className="whitespace-nowrap text-[11px] opacity-80">KL {formatLargeNumber(item.volume)}</small>
      </div>
    </article>
  )
}

export function Vn30MarketHeatmap({ stocks, loading, error }) {
  const model = useMemo(() => buildVn30MarketModel(stocks), [stocks])

  return (
    <section className={cn(dataSection, 'pt-3.5')} aria-labelledby="vn30-market-heading">
      <div className={sectionLabel}>
        <h2 className={sectionTitle} id="vn30-market-heading">VN30 Market Heatmap</h2>
        <span className={sectionMeta}>{loading ? 'Loading SSI data' : error ? 'SSI data unavailable' : model.rows.length + ' symbols, refresh 60s'}</span>
      </div>
      <section className={panel}>
        <div className={panelHeader}>
          <div>
            <h3 className={panelTitle}>VN30 Breadth and Liquidity</h3>
            <span className={panelMeta}>Color shows price change; tile height follows traded value</span>
          </div>
          <span className={badge(model.weightedChange >= 0 ? 'green' : 'red')}>{fmtPct(model.weightedChange)}</span>
        </div>
        <div className="grid gap-3 p-3">
          {error ? <div className={chartState}><strong className="text-[13px] text-ink">Unable to load VN30</strong><span className="text-xs">{error}</span></div> : null}
          {!error && (
            <>
              <div className="grid grid-cols-[repeat(5,minmax(120px,1fr))] gap-2 max-[620px]:grid-cols-2">
                <div className="grid min-w-0 gap-[5px] rounded-[7px] border border-line bg-[#fbfcfa] p-2.5"><span className={mutedTiny}>Advancers</span><strong className="text-lg leading-none tabular-nums">{model.advancers}</strong></div>
                <div className="grid min-w-0 gap-[5px] rounded-[7px] border border-line bg-[#fbfcfa] p-2.5"><span className={mutedTiny}>Decliners</span><strong className="text-lg leading-none tabular-nums">{model.decliners}</strong></div>
                <div className="grid min-w-0 gap-[5px] rounded-[7px] border border-line bg-[#fbfcfa] p-2.5"><span className={mutedTiny}>Unchanged</span><strong className="text-lg leading-none tabular-nums">{model.unchanged}</strong></div>
                <div className="grid min-w-0 gap-[5px] rounded-[7px] border border-line bg-[#fbfcfa] p-2.5"><span className={mutedTiny}>Total value</span><strong className="text-lg leading-none tabular-nums">{formatLargeNumber(model.totalValue)}</strong></div>
                <div className="grid min-w-0 gap-[5px] rounded-[7px] border border-line bg-[#fbfcfa] p-2.5"><span className={mutedTiny}>Total volume</span><strong className="text-lg leading-none tabular-nums">{formatLargeNumber(model.totalVolume)}</strong></div>
              </div>
              <div className="grid items-stretch gap-2 [grid-template-columns:repeat(auto-fit,minmax(104px,1fr))] max-[620px]:[grid-template-columns:repeat(auto-fit,minmax(92px,1fr))]">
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
    <section className={dataSection} aria-labelledby="market-data-heading">
      <div className={sectionLabel}>
        <h2 className={sectionTitle} id="market-data-heading">Market Data</h2>
        <span className={sectionMeta}>{vn30Loading ? 'Loading VN30 tape' : vn30Error ? 'VN30 tape unavailable' : vn30TapeRows.length + ' VN30 symbols'}</span>
      </div>
      <div className="flex min-h-[42px] items-center overflow-hidden rounded-lg border border-line bg-white" aria-label="VN30 market tape">
        <div className="flex w-max min-w-max shrink-0 gap-4 whitespace-nowrap px-4 [animation:ticker_180s_linear_infinite]">
          {vn30TapeRows.length ? [...vn30TapeRows, ...vn30TapeRows].map((item, index) => (
            <span className="inline-flex items-center gap-[9px] text-[15px]" key={`${item.symbol}-${index}`}>
              <b className="text-sm">{item.symbol}</b>
              <span>{formatStockPrice(item.price)}</span>
              <span className={badge(item.changePercent >= 0 ? 'green' : 'red')}>{formatStockPrice(item.change)} / {fmtPct(item.changePercent)}</span>
              <span>KL {formatLargeNumber(item.volume)}</span>
            </span>
          )) : (
            <span className="inline-flex items-center gap-[9px] text-[15px]">
              <b className="text-sm">VN30</b>
              <span>{vn30Loading ? 'Loading SSI data' : vn30Error || 'No symbols'}</span>
            </span>
          )}
        </div>
      </div>

      <section className={panel}>
        <div className={panelHeader}>
          <div>
            <h3 className={panelTitle}>{CANDLESTICK_SOURCE.symbol} Candlestick</h3>
            <span className={panelMeta}>{CANDLESTICK_SOURCE.resolution}-minute OHLCV, latest {CANDLESTICK_SOURCE.lookbackDays} days</span>
          </div>
          <span className={badge('blue')}>{candles.length.toLocaleString()} bars</span>
        </div>
        <div className={panelBody}>
          <div className="grid items-stretch gap-3 [grid-template-columns:240px_minmax(0,1fr)] max-[1100px]:grid-cols-1">
            <div className="grid min-h-full content-stretch gap-3 max-[1100px]:grid-cols-2 max-[620px]:grid-cols-1">
              <SessionProgressPanel candles={candles} nextRefreshInMs={nextCandleRefreshInMs} now={clock} />
              <VolatilityRangePanel candles={candles} />
            </div>
            <div className="h-[50vh] min-h-[320px] max-h-[520px] max-[620px]:min-h-[280px]">
              <DChartCandlestick candles={candles} error={candleError} isLoading={candlesLoading} />
            </div>
          </div>
        </div>
      </section>
    </section>
  )
}
