// Validated against dataviz skill's reference palette (references/palette.md).
// Sequential magnitude uses one hue (blue); status is the fixed, pre-validated
// good/warning/serious/critical ramp — never repurposed as a categorical series.

export const CHART_INK = {
  primary: "#0b0b0b",
  secondary: "#52514e",
  muted: "#898781",
  grid: "#e1e0d9",
  axis: "#c3c2b7",
  surface: "#ffffff",
}

export const SEQUENTIAL_BLUE = "#2a78d6"
export const SEQUENTIAL_BLUE_FILL = "rgba(42, 120, 214, 0.1)"

// Fixed hue order — assign in sequence (slot 1, 2, 3…), never cycle or
// reorder per chart. Only the leading N slots are ever taken as a group.
export const CATEGORICAL = [
  "#2a78d6", // 1 blue
  "#eb6834", // 2 orange
  "#1baf7a", // 3 aqua
  "#eda100", // 4 yellow
  "#e87ba4", // 5 magenta
  "#008300", // 6 green
  "#4a3aa7", // 7 violet
  "#e34948", // 8 red
]

export const STATUS = {
  good: "#0ca30c",
  warning: "#fab219",
  serious: "#ec835a",
  critical: "#d03b3b",
}

export const CHART_FONT = {
  family: "'Geist Variable', system-ui, sans-serif",
  size: 12,
}

export const tooltipBase = {
  enabled: true as const,
  backgroundColor: "#ffffff",
  titleColor: CHART_INK.secondary,
  titleFont: { family: CHART_FONT.family, size: 12, weight: 500 as const },
  bodyColor: CHART_INK.primary,
  bodyFont: { family: CHART_FONT.family, size: 13, weight: 700 as const },
  borderColor: "rgba(11,11,11,0.10)",
  borderWidth: 1,
  padding: 10,
  cornerRadius: 8,
  displayColors: false,
}

export const gridBase = {
  color: CHART_INK.grid,
  drawTicks: false,
}

export const tickBase = {
  color: CHART_INK.muted,
  font: { family: CHART_FONT.family, size: 11 },
}
