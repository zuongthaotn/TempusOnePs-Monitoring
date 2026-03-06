import { useEffect, useRef } from "react"
import * as echarts from "echarts"

function LineChart() {

    const chartRef = useRef(null)

    useEffect(() => {

        const chart = echarts.init(chartRef.current)

        const option = {
            xAxis: {
                type: "category",
                data: ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"]
            },
            yAxis: {
                type: "value"
            },
            series: [
                {
                    data: [820, 932, 901, 934, 1290, 1330, 1320],
                    type: "line",
                    smooth: true
                }
            ]
        }

        chart.setOption(option)

    }, [])

    return <div ref={chartRef} style={{ height: 400 }} />
}

export default LineChart