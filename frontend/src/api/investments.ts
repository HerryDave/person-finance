import api from './api'

// ============ 投资 API ============

export interface Investment {
  id: number
  name: string
  type: 'stock' | 'fund' | 'bond' | 'other'
  symbol?: string
  quantity: number
  purchase_price: number
  current_price?: number
  purchase_date: string
  note?: string
  is_active: boolean
  account_id?: number
  created_at: string
  updated_at?: string
}

export interface InvestmentSummary {
  total_investments: number
  total_cost: number
  total_value: number
  profit_loss: number
  profit_loss_ratio: number
  by_type: Record<string, {
    count: number
    total_cost: number
    total_value: number
  }>
}

export const investmentApi = {
  list: async (): Promise<Investment[]> => {
    const res = await api.get<Investment[]>('/investments')
    return res.data
  },

  get: async (id: number): Promise<Investment> => {
    const res = await api.get<Investment>(`/investments/${id}`)
    return res.data
  },

  create: async (data: {
    name: string
    type: 'stock' | 'fund' | 'bond' | 'other'
    symbol?: string
    quantity: number
    purchase_price: number
    current_price?: number
    purchase_date: string
    note?: string
    account_id?: number
  }): Promise<Investment> => {
    const res = await api.post<Investment>('/investments', data)
    return res.data
  },

  update: async (id: number, data: Partial<{
    name: string
    type: 'stock' | 'fund' | 'bond' | 'other'
    symbol?: string
    quantity: number
    purchase_price: number
    current_price?: number
    purchase_date: string
    note?: string
    is_active: boolean
    account_id?: number
  }>): Promise<Investment> => {
    const res = await api.put<Investment>(`/investments/${id}`, data)
    return res.data
  },

  delete: async (id: number): Promise<void> => {
    await api.delete(`/investments/${id}`)
  },

  getSummary: async (): Promise<InvestmentSummary> => {
    const res = await api.get<InvestmentSummary>('/investments/summary/overview')
    return res.data
  },

  updatePrice: async (id: number, current_price: number): Promise<Investment> => {
    const res = await api.post<Investment>(`/investments/${id}/update-price?current_price=${current_price}`)
    return res.data
  },
}
