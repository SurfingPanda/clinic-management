import "@/lib/chartSetup"
import { Bar } from "react-chartjs-2"
import { CHART_INK, tooltipBase } from "@/lib/chartTheme"

export default function AbsenceTypeChart({
  segments,
}: {
  segments: { label: string; count: number; color: string }[]
}) {
  return (
    <Bar
      data={{
        labels: [""],
        datasets: segments.map((segment) => ({
          label: segment.label,
          data: [segment.count],
          backgroundColor: segment.color,
          borderColor: CHART_INK.surface,
          borderWidth: 2,
          borderRadius: 4,
          borderSkipped: false,
          maxBarThickness: 24,
        })),
      }}
      options={{
        indexAxis: "y" as const,
        responsive: true,
        maintainAspectRatio: false,
        scales: {
          x: { stacked: true, display: false },
          y: { stacked: true, display: false },
        },
        plugins: {
          legend: { display: false },
          tooltip: {
            ...tooltipBase,
            callbacks: {
              title: (items) => items[0]?.dataset.label ?? "",
              label: (ctx) => `${ctx.formattedValue} case${ctx.parsed.x === 1 ? "" : "s"}`,
            },
          },
        },
      }}
    />
  )
}
