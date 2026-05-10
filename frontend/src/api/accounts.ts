import apiClient from './client'
import type { Account, AccountBalanceSummary } from '../types'

export interface AccountCreate {
  name: string
  type: 'asset' | 'debt'
  subtype: string
  initial_balance: number
  note?: string
}

export interface AccountUpdate extends Partial<AccountCreate> {}

export const accountApi = {
  // 获取账户列表
  getAccounts: async (): Promise<Account[]> => {
    return apiClient.get('/accounts')
  },

  // 获取账户详情
  getAccount: async (id: number): Promise<Account> => {
    return apiClient.get(`/accounts/${id}`)
  },

  // 创建账户
  createAccount: async (data: AccountCreate): Promise<Account> => {
    return apiClient.post('/accounts', data)
  },

  // 更新账户
  updateAccount: async (id: number, data: AccountUpdate): Promise<Account> => {
    return apiClient.put(`/accounts/${id}`, data)
  },

  // 删除账户
  deleteAccount: async (id: number): Promise<void> => {
    return apiClient.delete(`/accounts/${id}`)
  },

  // 获取资产负债表摘要
  getBalanceSummary: async (): Promise<AccountBalanceSummary> => {
    return apiClient.get('/accounts/balance-summary')
  },
}
