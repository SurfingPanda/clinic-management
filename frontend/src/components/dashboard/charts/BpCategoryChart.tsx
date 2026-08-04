import "@/lib/chartSetup"
import { Bar } from "react-chartjs-2"
import { CHART_INK, tooltipBase, gridBase, tickBase } from "@/lib/chartTheme"

export default function BpCategoryChart({
  labels,
  values,
  colors,
  unitLabel = "reading",
}: {
  labels: string[]
  values: number[]
  colors: string[]
  unitLabel?: string
}) {
  return (
    <Bar
      data={{
        labels,
        datasets: [
          {
            data: values,
            backgroundColor: colors,
            borderRadius: { topLeft: 4, topRight: 4, bottomLeft: 0, bottomRight: 0 },
            borderSkipped: false,
            maxBarThickness: 40,
          },
        ],
      }}
      options={{
        responsive: true,
        maintainAspectRatio: false,
        plugins: {
          legend: { display: false },
          tooltip: {
            ...tooltipBase,
            callbacks: {
              title: (items) => items[0]?.label ?? "",
              label: (ctx) => `${ctx.formattedValue} ${unitLabel}${ctx.parsed.y === 1 ? "" : "s"}`,
            },
          },
        },
        scales: {
          x: {
            grid: { display: false },
            border: { color: CHART_INK.axis },
            ticks: { ...tickBase, autoSkip: false },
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
