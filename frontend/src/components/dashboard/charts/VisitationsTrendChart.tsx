import "@/lib/chartSetup"
import { Line } from "react-chartjs-2"
import { CHART_INK, SEQUENTIAL_BLUE, SEQUENTIAL_BLUE_FILL, tooltipBase, gridBase, tickBase } from "@/lib/chartTheme"

export default function VisitationsTrendChart({
  labels,
  values,
}: {
  labels: string[]
  values: number[]
}) {
  return (
    <Line
      data={{
        labels,
        datasets: [
          {
            data: values,
            borderColor: SEQUENTIAL_BLUE,
            backgroundColor: SEQUENTIAL_BLUE_FILL,
            borderWidth: 2,
            tension: 0.35,
            fill: true,
            pointRadius: 3,
            pointHoverRadius: 5,
            pointBackgroundColor: SEQUENTIAL_BLUE,
            pointBorderColor: "#ffffff",
            pointBorderWidth: 2,
          },
        ],
      }}
      options={{
        responsive: true,
        maintainAspectRatio: false,
        interaction: { mode: "index", intersect: false },
        plugins: {
          legend: { display: false },
          tooltip: {
            ...tooltipBase,
            callbacks: {
              title: (items) => items[0]?.label ?? "",
              label: (ctx) => `${ctx.formattedValue} visit${ctx.parsed.y === 1 ? "" : "s"}`,
            },
          },
        },
        scales: {
          x: {
            grid: { display: false },
            border: { color: CHART_INK.axis },
            ticks: tickBase,
          },
          y: {
            beginAtZero: true,
            grid: gridBase,
            border: { display: false },
            ticks: { ...tickBase, precision: 0, maxTicksLimit: 5 },
          },
        },
      }}
    />
  )
}
