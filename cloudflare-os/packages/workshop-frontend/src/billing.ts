/**
 * Billing data model + pure helpers (the cost/usage surface — the "Costs / governance everywhere"
 * North-Star characteristic + PROJECTSITES-ABSORPTION §6). The route (routes/billing.tsx) pairs a
 * REAL usage card (AuthenticatedApi.getCloudflareUsage — daily used/limit + AI Gateway balance +
 * connection) with this SAMPLE per-gadget cost breakdown + spend trend. The derived logic (totals,
 * formatting, series max) is pure + unit-proven in billing.test.ts.
 *
 * DEMO-LEVEL for the per-gadget/trend parts (labeled "sample" in the UI); the usage card is LIVE.
 * Real per-gadget metering (AI Gateway cost logs per gadget) is a later, prod-data slice.
 */

export type GadgetCost = {
  name: string
  /** Month-to-date spend, USD. */
  spend: number
  requests: number
  model: string
}

export function formatUsd(n: number): string {
  return `$${n.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`
}

export function totalSpend(costs: GadgetCost[]): number {
  return Math.round(costs.reduce((sum, c) => sum + c.spend, 0) * 100) / 100
}

export function totalRequests(costs: GadgetCost[]): number {
  return costs.reduce((sum, c) => sum + c.requests, 0)
}

/** The max in the series — the bar-chart scale. 0 for an empty series (callers guard /0). */
export function seriesMax(series: number[]): number {
  return series.length === 0 ? 0 : Math.max(...series)
}

export const SAMPLE_GADGET_COSTS: GadgetCost[] = [
  { name: 'Research Assistant', spend: 18.42, requests: 12840, model: 'DeepSeek V4' },
  { name: 'Marketing Site', spend: 9.1, requests: 6210, model: 'Workers AI · Llama 3.3' },
  { name: 'Billing Agent', spend: 6.75, requests: 2480, model: 'Claude Opus 4.8' },
  { name: 'Growth Operator', spend: 4.3, requests: 3910, model: 'DeepSeek V4' },
  { name: 'Inbox Triager', spend: 2.18, requests: 1720, model: 'Workers AI · Llama 3.3' },
]

// 14-day daily spend (USD) — deterministic sample so the chart is snapshot-stable.
export const SPEND_SERIES: number[] = [
  1.2, 1.4, 1.1, 1.8, 2.3, 0.9, 0.7, 1.9, 2.1, 2.6, 3.1, 3.4, 1.6, 1.3,
]
