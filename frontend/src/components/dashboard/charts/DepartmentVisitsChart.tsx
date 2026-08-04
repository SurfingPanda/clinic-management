import "@/lib/chartSetup"
import { Bar } from "react-chartjs-2"
import { SEQUENTIAL_BLUE, tooltipBase, gridBase, tickBase } from "@/lib/chartTheme"

export default function DepartmentVisitsChart({
  labels,
  values,
  color = SEQUENTIAL_BLUE,
  unitLabel = "visit",
}: {
  labels: string[]
  values: number[]
  color?: string
  unitLabel?: string
}) {
  return (
    <Bar
      data={{
        labels,
        datasets: [
          {
            data: values,
            backgroundColor: color,
            borderRadius: { topLeft: 0, bottomLeft: 0, topRight: 4, bottomRight: 4 },
            borderSkipped: false,
            maxBarThickness: 22,
          },
        ],
      }}
      options={{
        indexAxis: "y" as const,
        responsive: true,
        maintainAspectRatio: false,
        plugins: {
          legend: { display: false },
          tooltip: {
            ...tooltipBase,
            callbacks: {
              title: (items) => items[0]?.label ?? "",
              label: (ctx) => `${ctx.formattedValue} ${unitLabel}${ctx.parsed.x === 1 ? "" : "s"}`,
            },
          },
        },
        scales: {
          x: {
            beginAtZero: true,
            grid: gridBase,
            border: { display: false },
            ticks: { ...tickBase, precision: 0, maxTicksLimit: 5 },
          },
          y: {
            grid: { display: false },
            border: { display: false },
            ticks: tickBase,
          },
        },
      }}
    />
  )
}
