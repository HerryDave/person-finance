/**
 * 类型定义测试
 */
import { describe, it, expect } from 'vitest'
import type {
  Account, BalanceSummary, Category, Transaction,
  TransactionFilter, ApiListResponse,
  AccountType, CategoryType, TransactionType
} from '@/types'

describe('types', () => {
  describe('Account', () => {
    it('正确的资产账户结构', () => {
      const account: Account = {
        id: 1,
        name: '测试账户',
        type: 'asset',
        subtype: 'bank',
        balance: 10000,
        initial_balance: 10000,
        note: '测试',
        is_active: true,
        created_at: '2026-01-01T00:00:00',
        updated_at: '2026-01-01T00:00:00'
      }
      expect(account.type).toBe('asset')
      expect(account.balance).toBeGreaterThan(0)
    })

    it('正确的负债账户结构', () => {
      const account: Account = {
        id: 2,
        name: '信用卡',
        type: 'debt',
        subtype: 'credit_card',
        balance: -5000,
        initial_balance: -5000,
        is_active: true,
        created_at: '2026-01-01T00:00:00',
        updated_at: '2026-01-01T00:00:00'
      }
      expect(account.type).toBe('debt')
      expect(account.balance).toBeLessThan(0)
    })
  })

  describe('BalanceSummary', () => {
    it('正确计算净资产', () => {
      const summary: BalanceSummary = {
        total_assets: 100000,
        total_debts: 30000,
        net_assets: 70000
      }
      expect(summary.net_assets).toBe(summary.total_assets - summary.total_debts)
    })
  })

  describe('Category', () => {
    it('区分系统分类和自定义分类', () => {
      const systemCat: Category = {
        id: 1, name: '餐饮', type: 'expense', icon: '🍜',
        is_system: true, created_at: '2026-01-01T00:00:00'
      }
      const customCat: Category = {
        id: 2, name: '自定义', type: 'expense', icon: '🎮',
        is_system: false, created_at: '2026-01-01T00:00:00'
      }
      expect(systemCat.is_system).toBe(true)
      expect(customCat.is_system).toBe(false)
    })
  })

  describe('Transaction', () => {
    it('支出金额为负', () => {
      const tx: Transaction = {
        id: 1, date: '2026-05-01', amount: -100, type: 'expense',
        category_id: 1, account_id: 1,
        category_name: '餐饮', category_icon: '🍜',
        account_name: '银行卡',
        created_at: '2026-01-01T00:00:00', updated_at: '2026-01-01T00:00:00'
      }
      expect(tx.amount).toBeLessThan(0)
      expect(tx.type).toBe('expense')
    })

    it('收入金额为正', () => {
      const tx: Transaction = {
        id: 2, date: '2026-05-01', amount: 5000, type: 'income',
        category_id: 2, account_id: 1,
        category_name: '工资', category_icon: '💰',
        account_name: '银行卡',
        created_at: '2026-01-01T00:00:00', updated_at: '2026-01-01T00:00:00'
      }
      expect(tx.amount).toBeGreaterThan(0)
      expect(tx.type).toBe('income')
    })
  })

  describe('TransactionFilter', () => {
    it('支持空筛选条件', () => {
      const filter: TransactionFilter = {}
      expect(filter.start_date).toBeUndefined()
      expect(filter.end_date).toBeUndefined()
      expect(filter.type).toBeUndefined()
    })

    it('支持完整筛选条件', () => {
      const filter: TransactionFilter = {
        start_date: '2026-01-01',
        end_date: '2026-12-31',
        type: 'expense',
        category_id: 1,
        account_id: 1,
        page: 1,
        page_size: 20
      }
      expect(filter.start_date).toBe('2026-01-01')
      expect(filter.type).toBe('expense')
    })
  })

  describe('ApiListResponse', () => {
    it('分页信息完整', () => {
      const response: ApiListResponse<Account> = {
        items: [],
        total: 0,
        page: 1,
        page_size: 20
      }
      expect(response.page).toBe(1)
      expect(response.page_size).toBe(20)
    })
  })

  describe('类型别名', () => {
    it('AccountType 只有 asset 和 debt', () => {
      const t1: AccountType = 'asset'
      const t2: AccountType = 'debt'
      expect(t1).not.toBe(t2)
    })

    it('CategoryType 只有 income 和 expense', () => {
      const t1: CategoryType = 'income'
      const t2: CategoryType = 'expense'
      expect(t1).not.toBe(t2)
    })

    it('TransactionType 只有 income 和 expense', () => {
      const t1: TransactionType = 'income'
      const t2: TransactionType = 'expense'
      expect(t1).not.toBe(t2)
    })
  })
})
