import api from './api'

export interface MonthlyReport {
  month: string
  total_income: number
  total_expense: number
  balance: number
  by_category: {
    category_id: number
    category_name: string
    category_icon: string
    amount: number
    percentage: number
  }[]
  top_transactions: {
    id: number
    date: string
    amount: number
    type: string
    category_name: string
    note?: string
  }[]
}

export interface YearlyReport {
  year: string
  total_income: number
  total_expense: number
  balance: number
  by_month: {
    month: string
    income: number
    expense: number
    balance: number
  }[]
  by_category: {
    category_name: string
    category_icon: string
    amount: number
    percentage: number
  }[]
}

export const reportApi = {
  getMonthly: async (year: number, month: number): Promise<MonthlyReport> => {
    const res = await api.get<MonthlyReport>('/reports/monthly', {
      params: { year, month }
    })
    return res.data
  },
  getYearly: async (year: number): Promise<YearlyReport> => {
    const res = await api.get<YearlyReport>('/reports/yearly', {
      params: { year }
    })
    return res.data
  },
}
