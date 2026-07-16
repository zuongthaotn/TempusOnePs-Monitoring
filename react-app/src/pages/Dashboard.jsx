import { useEffect, useMemo, useState } from 'react'
import { BacktestResultSection } from '../components/dashboard/backtest.jsx'
import { LoadingScreen, Sidebar, Topbar } from '../components/dashboard/layout.jsx'
import { MarketDataSection, Vn30MarketHeatmap } from '../components/dashboard/market.jsx'
import {
  BACKTEST_RESULT,
  VN30_SOURCE,
  buildCandlestickUrl,
  buildVn30MarketModel,
  convertDChartHistory,
  getMsUntilNextCandleRefresh,
} from '../lib/dashboard.js'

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

  if (!resultData && !loadError) return <LoadingScreen />
  if (loadError) return <LoadingScreen error={loadError} />

  return (
    <div className="grid min-h-screen grid-cols-[236px_minmax(0,1fr)] bg-bg font-sans text-ink max-[900px]:grid-cols-1">
      <Sidebar />

      <main className="min-w-0">
        <Topbar note={model.note} />
        <MarketDataSection
          candles={candles}
          candleError={candleError}
          candlesLoading={candlesLoading}
          clock={clock}
          nextCandleRefreshInMs={nextCandleRefreshInMs}
          vn30Error={vn30Error}
          vn30Loading={vn30Loading}
          vn30TapeRows={vn30TapeRows}
        />
        <Vn30MarketHeatmap error={vn30Error} loading={vn30Loading} stocks={vn30Stocks} />
        <BacktestResultSection model={model} />
      </main>
    </div>
  )
}

export default Dashboard
