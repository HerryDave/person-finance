import { create } from 'zustand'
import { accountApi, categoryApi } from '@/api'
import type { Account, BalanceSummary, Category } from '@/types'

interface AccountState {
  accounts: Account[]
  balanceSummary: BalanceSummary | null
  categories: Category[]
  loading: boolean
  error: string | null
  
  // Actions
  fetchAccounts: () => Promise<void>
  fetchBalanceSummary: () => Promise<void>
  fetchCategories: () => Promise<void>
  createAccount: (data: {
    name: string
    type: 'asset' | 'debt'
    subtype: string
    initial_balance: number
    note?: string
  }) => Promise<Account>
  updateAccount: (id: number, data: Partial<Account>) => Promise<Account>
  deleteAccount: (id: number) => Promise<void>
}

export const useAccountStore = create<AccountState>((set, get) => ({
  accounts: [],
  balanceSummary: null,
  categories: [],
  loading: false,
  error: null,

  fetchAccounts: async () => {
    set({ loading: true, error: null })
    try {
      const accounts = await accountApi.list()
      set({ accounts, loading: false })
    } catch (e: any) {
      set({ error: e.message, loading: false })
    }
  },

  fetchBalanceSummary: async () => {
    try {
      const balanceSummary = await accountApi.getBalanceSummary()
      set({ balanceSummary })
    } catch (e: any) {
      console.error('Failed to fetch balance summary:', e)
    }
  },

  fetchCategories: async () => {
    try {
      const categories = await categoryApi.list()
      set({ categories })
    } catch (e: any) {
      console.error('Failed to fetch categories:', e)
    }
  },

  createAccount: async (data) => {
    const account = await accountApi.create(data)
    set({ accounts: [...get().accounts, account] })
    await get().fetchBalanceSummary()
    return account
  },

  updateAccount: async (id, data) => {
    const account = await accountApi.update(id, data)
    set({
      accounts: get().accounts.map(a => a.id === id ? account : a)
    })
    await get().fetchBalanceSummary()
    return account
  },

  deleteAccount: async (id) => {
    await accountApi.delete(id)
    set({ accounts: get().accounts.filter(a => a.id !== id) })
    await get().fetchBalanceSummary()
  },
}))