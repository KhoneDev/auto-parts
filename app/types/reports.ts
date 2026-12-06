import type { Part } from './inventory'
import type { Sale } from './commerce'

export interface DashboardChartPoint {
  label: string
  sales: number
  profit: number
  orders: number
}

export interface PaymentBreakdown {
  method: 'cash' | 'transfer' | 'credit'
  amount: number
  count: number
}

export interface DashboardSummary {
  period: 'day' | 'month' | 'year'
  today_sales: number
  today_profit: number
  today_count: number
  month_sales: number
  month_profit: number
  month_count: number
  year_sales: number
  year_profit: number
  year_count: number
  month_purchases: number
  total_parts: number
  low_stock_count: number
  inventory_value: number
  chart_series: DashboardChartPoint[]
  payment_breakdown: PaymentBreakdown[]
  low_stock_parts: Part[]
  recent_sales: Sale[]
}

export interface ReportOverview {
  from: string
  to: string
  total_sales: number
  total_orders: number
  total_cost: number
  gross_profit: number
  total_purchases: number
  inventory_cost_value: number
  inventory_retail_value: number
  cashflow?: {
    income_cash_lak: number
    income_transfer_lak: number
    income_cash_thb: number
    income_transfer_thb: number
    income_credit_lak: number
    expense_cash_lak: number
    expense_transfer_lak: number
    expense_cash_thb: number
    expense_transfer_thb: number
  }
  top_parts: Array<{
    part_id: number
    part_name: string
    sku: string
    image_url?: string
    total_qty: number
    revenue: number
    profit: number
  }>
}
