import { create } from 'zustand'
import type { Account, AccountBalanceSummary } from '../types'
import { accountApi, AccountCreate, AccountUpdate } from '../api/accounts'

interface AccountState {
  accounts: Account[]
  balanceSummary: AccountBalanceSummary | null
  loading: boolean
  error: string | null

  // Actions
  fetchAccounts: () => Promise<void>
  fetchBalanceSummary: () => Promise<void>
  createAccount: (data: AccountCreate) => Promise<void>
  updateAccount: (id: number, data: AccountUpdate) => Promise<void>
  deleteAccount: (id: number) => Promise<void>
  clearError: () => void
}

export const useAccountStore = create<AccountState>((set, get) => ({
  accounts: [],
  balanceSummary: null,
  loading: false,
  error: null,

  fetchAccounts: async () => {
    set({ loading: true, error: null })
    try {
      const accounts = await accountApi.getAccounts()
      set({ accounts, loading: false })
    } catch (error: any) {
      set({ error: error.message || '获取账户列表失败', loading: false })
    }
  },

  fetchBalanceSummary: async () => {
    try {
      const balanceSummary = await accountApi.getBalanceSummary()
      set({ balanceSummary })
    } catch (error: any) {
      set({ error: error.message || '获取资产负债表失败' })
    }
  },

  createAccount: async (data: AccountCreate) => {
    set({ loading: true, error: null })
    try {
      await accountApi.createAccount(data)
      await get().fetchAccounts()
      await get().fetchBalanceSummary()
    } catch (error: any) {
      set({ error: error.message || '创建账户失败', loading: false })
      throw error
    }
  },

  updateAccount: async (id: number, data: AccountUpdate) => {
    set({ loading: true, error: null })
    try {
      await accountApi.updateAccount(id, data)
      await get().fetchAccounts()
      await get().fetchBalanceSummary()
    } catch (error: any) {
      set({ error: error.message || '更新账户失败', loading: false })
      throw error
    }
  },

  deleteAccount: async (id: number) => {
    set({ loading: true, error: null })
    try {
      await accountApi.deleteAccount(id)
      await get().fetchAccounts()
      await get().fetchBalanceSummary()
    } catch (error: any) {
      set({ error: error.message || '删除账户失败', loading: false })
      throw error
    }
  },

  clearError: () => set({ error: null }),
}))
