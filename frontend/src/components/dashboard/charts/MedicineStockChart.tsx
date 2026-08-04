import "@/lib/chartSetup"
import { Bar } from "react-chartjs-2"
import { tooltipBase, gridBase, tickBase } from "@/lib/chartTheme"

export default function MedicineStockChart({
  labels,
  values,
  colors,
}: {
  labels: string[]
  values: number[]
  colors: string[]
}) {
  return (
    <Bar
      data={{
        labels,
        datasets: [
          {
            data: values,
            backgroundColor: colors,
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
              label: (ctx) => `${ctx.formattedValue} in stock`,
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
