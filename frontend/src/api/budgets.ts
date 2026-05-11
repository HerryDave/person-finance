import api from './api'

export interface Budget {
  id: number
  name: string
  budgeted_amount: number
  spent_amount: number
  threshold: number // percentage, e.g., 80 means 80%
  category_id?: number
  category_name?: string
  period: 'monthly' | 'weekly' | 'yearly'
  is_active: boolean
  created_at: string
  updated_at?: string
}

export interface BudgetCreate {
  name: string
  budgeted_amount: number
  threshold?: number
  category_id?: number
  period?: 'monthly' | 'weekly' | 'yearly'
}

export interface BudgetUpdate {
  name?: string
  budgeted_amount?: number
  threshold?: number
  category_id?: number
  period?: 'monthly' | 'weekly' | 'yearly'
  is_active?: boolean
}

export const budgetApi = {
  list: async (): Promise<Budget[]> => {
    const res = await api.get<{ items: Budget[] }>('/budgets')
    return res.data.items
  },

  get: async (id: number): Promise<Budget> => {
    const res = await api.get<Budget>(`/budgets/${id}`)
    return res.data
  },

  create: async (data: BudgetCreate): Promise<Budget> => {
    const res = await api.post<Budget>('/budgets', data)
    return res.data
  },

  update: async (id: number, data: BudgetUpdate): Promise<Budget> => {
    const res = await api.put<Budget>(`/budgets/${id}`, data)
    return res.data
  },

  delete: async (id: number): Promise<void> => {
    await api.delete(`/budgets/${id}`)
  },
}
