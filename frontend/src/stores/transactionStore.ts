import { create } from 'zustand'
import { transactionApi } from '@/api'
import type { Transaction, TransactionFilter } from '@/types'

interface TransactionState {
  transactions: Transaction[]
  total: number
  page: number
  pageSize: number
  loading: boolean
  error: string | null
  filters: TransactionFilter
  
  // Actions
  fetchTransactions: (filters?: TransactionFilter) => Promise<void>
  createTransaction: (data: {
    date: string
    amount: number
    type: 'income' | 'expense'
    category_id: number
    account_id: number
    note?: string
  }) => Promise<Transaction>
  updateTransaction: (id: number, data: Partial<Transaction>) => Promise<Transaction>
  deleteTransaction: (id: number) => Promise<void>
  setFilters: (filters: TransactionFilter) => void
}

export const useTransactionStore = create<TransactionState>((set, get) => ({
  transactions: [],
  total: 0,
  page: 1,
  pageSize: 50,
  loading: false,
  error: null,
  filters: {},

  fetchTransactions: async (filters) => {
    set({ loading: true, error: null })
    try {
      const finalFilters = { ...get().filters, ...filters, page: 1 }
      const res = await transactionApi.list(finalFilters)
      set({
        transactions: res.items,
        total: res.total,
        page: res.page || 1,
        pageSize: res.page_size || 50,
        filters: finalFilters,
        loading: false
      })
    } catch (e: any) {
      set({ error: e.message, loading: false })
    }
  },

  createTransaction: async (data) => {
    const transaction = await transactionApi.create(data)
    await get().fetchTransactions()
    return transaction
  },

  updateTransaction: async (id, data) => {
    const transaction = await transactionApi.update(id, data)
    set({
      transactions: get().transactions.map(t => t.id === id ? transaction : t)
    })
    return transaction
  },

  deleteTransaction: async (id) => {
    await transactionApi.delete(id)
    set({
      transactions: get().transactions.filter(t => t.id !== id),
      total: get().total - 1
    })
  },

  setFilters: (filters) => {
    set({ filters: { ...get().filters, ...filters } })
  },
}))