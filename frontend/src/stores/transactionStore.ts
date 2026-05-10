import { create } from 'zustand'
import type { Transaction, TransactionFilters } from '../types'
import { transactionApi, TransactionCreate, TransactionUpdate } from '../api/transactions'

interface TransactionState {
  transactions: Transaction[]
  total: number
  loading: boolean
  error: string | null
  filters: TransactionFilters

  // Actions
  fetchTransactions: (filters?: TransactionFilters) => Promise<void>
  createTransaction: (data: TransactionCreate) => Promise<void>
  updateTransaction: (id: number, data: TransactionUpdate) => Promise<void>
  deleteTransaction: (id: number) => Promise<void>
  setFilters: (filters: TransactionFilters) => void
  clearError: () => void
}

export const useTransactionStore = create<TransactionState>((set, get) => ({
  transactions: [],
  total: 0,
  loading: false,
  error: null,
  filters: {},

  fetchTransactions: async (filters?: TransactionFilters) => {
    set({ loading: true, error: null })
    try {
      const response = await transactionApi.getTransactions(filters)
      set({ 
        transactions: response.data, 
        total: response.total,
        loading: false,
        filters: filters || get().filters,
      })
    } catch (error: any) {
      set({ error: error.message || '获取收支记录失败', loading: false })
    }
  },

  createTransaction: async (data: TransactionCreate) => {
    set({ loading: true, error: null })
    try {
      await transactionApi.createTransaction(data)
      await get().fetchTransactions()
    } catch (error: any) {
      set({ error: error.message || '创建收支记录失败', loading: false })
      throw error
    }
  },

  updateTransaction: async (id: number, data: TransactionUpdate) => {
    set({ loading: true, error: null })
    try {
      await transactionApi.updateTransaction(id, data)
      await get().fetchTransactions()
    } catch (error: any) {
      set({ error: error.message || '更新收支记录失败', loading: false })
      throw error
    }
  },

  deleteTransaction: async (id: number) => {
    set({ loading: true, error: null })
    try {
      await transactionApi.deleteTransaction(id)
      await get().fetchTransactions()
    } catch (error: any) {
      set({ error: error.message || '删除收支记录失败', loading: false })
      throw error
    }
  },

  setFilters: (filters: TransactionFilters) => set({ filters }),

  clearError: () => set({ error: null }),
}))
