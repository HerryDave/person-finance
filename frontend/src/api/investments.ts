import api from './api'

// ============ 投资 API ============

export interface Investment {
  id: number
  name: string
  type: 'stock' | 'fund' | 'bond' | 'other'
  symbol?: string
  quantity: number  // 买入为正，卖出为负
  purchase_price: number
  current_price?: number
  transaction_type: 'buy' | 'sell'
  transaction_date: string
  fee_rate?: number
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

// 聚合后的持仓项
export interface HoldingItem {
  name: string
  type: string
  symbol?: string
  quantity: number  // 持仓份额
  avg_cost: number  // 平均成本价
  current_price?: number
  current_value?: number
  profit_loss?: number
  profit_loss_ratio?: number
  transactions: Investment[]  // 该产品的所有交易记录
}

export interface HoldingsResponse {
  holdings: HoldingItem[]
  total_cost: number
  total_value: number
  total_profit_loss: number
  profit_loss_ratio: number
}

// ============ 已清仓记录 ============

export interface ClosedInvestment {
  id: number
  name: string
  type: string
  symbol?: string
  total_buy_quantity: number
  total_buy_amount: number
  total_sell_quantity: number
  total_sell_amount: number
  realized_profit: number
  profit_ratio?: number
  first_buy_date: string
  closed_date: string
  holding_days?: number
  buy_count: number
  sell_count: number
  note?: string
  account_id?: number
  created_at: string
}

export interface ClosedSummary {
  total_closed: number
  total_realized_profit: number
  total_profit_ratio: number
  closed_investments: ClosedInvestment[]
}

export const investmentApi = {
  // 获取持仓列表（按产品聚合）
  getHoldings: async (): Promise<HoldingsResponse> => {
    const res = await api.get<HoldingsResponse>('/investments/holdings')
    return res.data
  },

  // 获取所有交易记录
  list: async (): Promise<Investment[]> => {
    const res = await api.get<Investment[]>('/investments')
    return res.data
  },

  // 获取单条交易记录
  get: async (id: number): Promise<Investment> => {
    const res = await api.get<Investment>(`/investments/${id}`)
    return res.data
  },

  // 创建交易记录（买入或卖出）
  create: async (data: {
    name: string
    type: 'stock' | 'fund' | 'bond' | 'other'
    symbol?: string
    quantity: number
    purchase_price: number
    current_price?: number
    transaction_type: 'buy' | 'sell'
    transaction_date: string
    fee_rate?: number
    note?: string
    account_id?: number
  }): Promise<Investment> => {
    const res = await api.post<Investment>('/investments', data)
    return res.data
  },

  // 更新交易记录
  update: async (id: number, data: Partial<{
    name: string
    type: 'stock' | 'fund' | 'bond' | 'other'
    symbol?: string
    quantity: number
    purchase_price: number
    current_price?: number
    transaction_type: 'buy' | 'sell'
    transaction_date: string
    note?: string
    is_active: boolean
    account_id?: number
  }>): Promise<Investment> => {
    const res = await api.put<Investment>(`/investments/${id}`, data)
    return res.data
  },

  // 删除交易记录
  delete: async (id: number): Promise<void> => {
    await api.delete(`/investments/${id}`)
  },

  // 获取总览统计
  getSummary: async (): Promise<InvestmentSummary> => {
    const res = await api.get<InvestmentSummary>('/investments/summary/overview')
    return res.data
  },

  // 更新当前价格
  updatePrice: async (id: number, current_price: number): Promise<Investment> => {
    const res = await api.post<Investment>(`/investments/${id}/update-price?current_price=${current_price}`)
    return res.data
  },

  // 获取指定产品的交易记录
  getProductTransactions: async (name: string, type: string): Promise<Investment[]> => {
    const productKey = `${name}|${type}`
    const res = await api.get<Investment[]>(`/investments/transactions/${encodeURIComponent(productKey)}`)
    return res.data
  },

  // ============ 已清仓记录 ============

  // 获取已清仓列表
  getClosed: async (): Promise<ClosedInvestment[]> => {
    const res = await api.get<ClosedInvestment[]>('/investments/closed')
    return res.data
  },

  // 获取已清仓汇总
  getClosedSummary: async (): Promise<ClosedSummary> => {
    const res = await api.get<ClosedSummary>('/investments/closed/summary')
    return res.data
  },

  // 删除清仓记录
  deleteClosed: async (id: number): Promise<void> => {
    await api.delete(`/investments/closed/${id}`)
  },
}
