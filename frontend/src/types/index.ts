// 账户相关类型
export type AccountType = 'asset' | 'debt'

export interface Account {
  id: number
  name: string
  type: AccountType
  subtype: string
  balance: number
  initial_balance: number
  note?: string
  is_active: boolean
  created_at: string
  updated_at: string
}

export interface BalanceSummary {
  total_assets: number
  total_debts: number
  net_assets: number
}

// 分类相关类型
export type CategoryType = 'income' | 'expense'

export interface Category {
  id: number
  name: string
  type: CategoryType
  icon: string
  is_system: boolean
  created_at: string
}

// 交易相关类型
export type TransactionType = 'income' | 'expense'

export interface Transaction {
  id: number
  date: string
  amount: number
  type: TransactionType
  category_id: number
  account_id: number
  note?: string
  created_at: string
  updated_at: string
  category_name?: string
  category_icon?: string
  account_name?: string
}

export interface TransactionFilter {
  start_date?: string
  end_date?: string
  type?: TransactionType
  category_id?: number
  account_id?: number
  page?: number
  page_size?: number
}

// 仪表盘相关类型
export interface DashboardSummary {
  today_expense: number
  week_expense: number
  month_expense: number
  month_income: number
  month_balance: number
  net_assets: number
  total_assets: number
  total_debts: number
  accounts: {
    id: number
    name: string
    type: AccountType
    subtype: string
    balance: number
  }[]
  trend: {
    date: string
    amount: number
  }[]
}

// API 响应类型
export interface ApiListResponse<T> {
  items: T[]
  total: number
  page?: number
  page_size?: number
}