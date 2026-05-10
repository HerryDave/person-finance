import apiClient from './client'
import type { Transaction, TransactionFilters } from '../types'

export interface TransactionCreate {
  date: string
  amount: number
  type: 'income' | 'expense'
  category_id: number
  account_id: number
  note?: string
}

export interface TransactionUpdate extends Partial<TransactionCreate> {}

export interface TransactionListResponse {
  data: Transaction[]
  total: number
  limit: number
  offset: number
}

export const transactionApi = {
  // 获取收支列表
  getTransactions: async (filters?: TransactionFilters): Promise<TransactionListResponse> => {
    return apiClient.get('/transactions', { params: filters })
  },

  // 获取收支详情
  getTransaction: async (id: number): Promise<Transaction> => {
    return apiClient.get(`/transactions/${id}`)
  },

  // 创建收支记录
  createTransaction: async (data: TransactionCreate): Promise<Transaction> => {
    return apiClient.post('/transactions', data)
  },

  // 更新收支记录
  updateTransaction: async (id: number, data: TransactionUpdate): Promise<Transaction> => {
    return apiClient.put(`/transactions/${id}`, data)
  },

  // 删除收支记录
  deleteTransaction: async (id: number): Promise<void> => {
    return apiClient.delete(`/transactions/${id}`)
  },
}
