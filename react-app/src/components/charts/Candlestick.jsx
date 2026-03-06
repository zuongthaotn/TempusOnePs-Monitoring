
import { useEffect, useRef } from "react"
import * as echarts from 'echarts';

function Candlestick() {

    const chartRef = useRef(null)

    useEffect(() => {
        var chart = echarts.init(chartRef.current);
        var option;

        option = {
            xAxis: {
                data: ['2017-10-24', '2017-10-25', '2017-10-26', '2017-10-27']
            },
            yAxis: {},
            series: [
                {
                    type: 'candlestick',
                    data: [
                        [20, 34, 10, 38],
                        [40, 35, 30, 50],
                        [31, 38, 33, 44],
                        [38, 15, 5, 42]
                    ]
                }
            ]
        };
        chart.setOption(option)
    }, [])

    return <div ref={chartRef} style={{ height: 400, width: 800 }} />
}

export default Candlestick
