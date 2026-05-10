// ============ 账户类型 ============
export type AccountType = 'asset' | 'debt'

export type AccountSubtype =
  | 'cash'        // 现金
  | 'bank'        // 银行
  | 'stock'       // 股票
  | 'fund'        // 基金
  | 'credit_card' // 信用卡
  | 'loan'        // 贷款
  | 'other'       // 其他

export interface Account {
  id: number
  name: string
  type: AccountType
  subtype: AccountSubtype
  balance: number
  initial_balance: number
  note: string | null
  is_active: boolean
  created_at: string
  updated_at: string
}

export interface AccountBalanceSummary {
  total_assets: number
  total_debts: number
  net_worth: number
}

// ============ 分类类型 ============
export type CategoryType = 'income' | 'expense'

export interface Category {
  id: number
  name: string
  type: CategoryType
  icon: string
  is_system: boolean
  created_at: string
}

// ============ 收支记录类型 ============
export type TransactionType = 'income' | 'expense'

export interface Transaction {
  id: number
  date: string
  amount: number
  type: TransactionType
  category_id: number
  account_id: number
  note: string | null
  created_at: string
  updated_at: string
  // 关联数据
  category?: Category
  account?: Account
}

export interface TransactionCreate {
  date: string
  amount: number
  type: TransactionType
  category_id: number
  account_id: number
  note?: string
}

export interface TransactionUpdate extends Partial<TransactionCreate> {}

// ============ 仪表盘类型 ============
export interface DashboardSummary {
  today_expense: number
  week_expense: number
  month_expense: number
  total_assets: number
  total_debts: number
  net_assets: number
  net_worth: number
  month_income: number
  month_balance: number
  accounts: Array<{
    id: number
    name: string
    type: AccountType
    balance: number
  }>
  trend: Array<{
    date: string
    amount: number
  }>
}

// ============ API 响应类型 ============
export interface ApiResponse<T> {
  data: T
  message?: string
}

export interface PaginatedResponse<T> {
  data: T[]
  total: number
  limit: number
  offset: number
}

// ============ 筛选参数类型 ============
export interface TransactionFilters {
  start_date?: string
  end_date?: string
  category_id?: number
  account_id?: number
  type?: TransactionType
  limit?: number
  offset?: number
}

// ============ 组件 Props 类型 ============
export interface DialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  children: React.ReactNode
}
