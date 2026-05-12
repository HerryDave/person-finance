import api from './api'
import type {
  Account,
  BalanceSummary,
  Category,
  Transaction,
  TransactionFilter,
  DashboardSummary,
  ApiListResponse,
  TransactionType,
  CategoryType,
  AccountType,
} from '@/types'
export type { Account }
export * from './investments'
export * from './goals'
export * from './budgets'
export * from './reminders'
export * from './reports'

// ============ 账户 API ============

export const accountApi = {
  list: async (): Promise<Account[]> => {
    const res = await api.get<{ items: Account[]; total: number }>('/accounts')
    return res.data.items
  },

  get: async (id: number): Promise<Account> => {
    const res = await api.get<Account>(`/accounts/${id}`)
    return res.data
  },

  create: async (data: {
    name: string
    type: AccountType
    subtype: string
    initial_balance: number
    note?: string
  }): Promise<Account> => {
    const res = await api.post<Account>('/accounts', data)
    return res.data
  },

  update: async (id: number, data: Partial<{
    name: string
    type: AccountType
    subtype: string
    initial_balance: number
    note?: string
    is_active: boolean
  }>): Promise<Account> => {
    const res = await api.put<Account>(`/accounts/${id}`, data)
    return res.data
  },

  delete: async (id: number): Promise<void> => {
    await api.delete(`/accounts/${id}`)
  },

  getBalanceSummary: async (): Promise<BalanceSummary> => {
    const res = await api.get<BalanceSummary>('/accounts/balance-summary')
    return res.data
  },
}

// ============ 分类 API ============

export const categoryApi = {
  list: async (): Promise<Category[]> => {
    const res = await api.get<{ items: Category[]; total: number }>('/categories')
    return res.data.items
  },

  create: async (data: {
    name: string
    type: CategoryType
    icon: string
  }): Promise<Category> => {
    const res = await api.post<Category>('/categories', data)
    return res.data
  },

  update: async (id: number, data: Partial<{
    name: string
    icon: string
  }>): Promise<Category> => {
    const res = await api.put<Category>(`/categories/${id}`, data)
    return res.data
  },

  delete: async (id: number): Promise<void> => {
    await api.delete(`/categories/${id}`)
  },
}

// ============ 交易 API ============

export const transactionApi = {
  list: async (filters?: TransactionFilter): Promise<ApiListResponse<Transaction>> => {
    const res = await api.get<ApiListResponse<Transaction>>('/transactions', {
      params: filters,
    })
    return res.data
  },

  get: async (id: number): Promise<Transaction> => {
    const res = await api.get<Transaction>(`/transactions/${id}`)
    return res.data
  },

  create: async (data: {
    date: string
    amount: number
    type: TransactionType
    category_id: number
    account_id: number
    note?: string
  }): Promise<Transaction> => {
    const res = await api.post<Transaction>('/transactions', data)
    return res.data
  },

  update: async (id: number, data: Partial<{
    date: string
    amount: number
    type: TransactionType
    category_id: number
    account_id: number
    note?: string
  }>): Promise<Transaction> => {
    const res = await api.put<Transaction>(`/transactions/${id}`, data)
    return res.data
  },

  delete: async (id: number): Promise<void> => {
    await api.delete(`/transactions/${id}`)
  },

  export: async (filters?: {
    start_date?: string
    end_date?: string
    type?: string
  }): Promise<Blob> => {
    const params = new URLSearchParams()
    if (filters?.start_date) params.set('start_date', filters.start_date)
    if (filters?.end_date) params.set('end_date', filters.end_date)
    if (filters?.type) params.set('type', filters.type)
    const res = await api.post(`/transactions/export?${params.toString()}`, {}, {
      responseType: 'blob',
    })
    return res.data
  },

  import: async (file: File): Promise<{
    message: string
    success_count: number
    failed_count: number
    failed: { row: number; error: string }[]
  }> => {
    const formData = new FormData()
    formData.append('file', file)
    const res = await api.post('/transactions/import', formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    })
    return res.data
  },
}

// ============ 仪表盘 API ============

export const dashboardApi = {
  getSummary: async (): Promise<DashboardSummary> => {
    const res = await api.get<DashboardSummary>('/dashboard/summary')
    return res.data
  },
}