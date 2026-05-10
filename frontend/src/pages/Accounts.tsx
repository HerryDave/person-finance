import { useEffect, useState } from 'react'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Select } from '@/components/ui/select'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { Plus, Pencil, Trash2, Wallet, CreditCard, PiggyBank, TrendingUp, X } from 'lucide-react'
import { useAccountStore } from '@/stores/accountStore'
import type { Account, AccountType } from '@/types'

const ACCOUNT_SUBTYPES = {
  asset: [
    { value: 'cash', label: '现金' },
    { value: 'bank', label: '银行' },
    { value: 'stock', label: '股票' },
    { value: 'fund', label: '基金' },
    { value: 'other', label: '其他' },
  ],
  debt: [
    { value: 'credit_card', label: '信用卡' },
    { value: 'loan', label: '贷款' },
    { value: 'other', label: '其他' },
  ],
}

const getSubtypeIcon = (subtype: string) => {
  switch (subtype) {
    case 'cash': return <Wallet className="w-4 h-4" />
    case 'bank': return <PiggyBank className="w-4 h-4" />
    case 'stock': return <TrendingUp className="w-4 h-4" />
    case 'credit_card': return <CreditCard className="w-4 h-4" />
    default: return <Wallet className="w-4 h-4" />
  }
}

export function Accounts() {
  const {
    accounts,
    balanceSummary,
    loading,
    error,
    fetchAccounts,
    fetchBalanceSummary,
    createAccount,
    updateAccount,
    deleteAccount,
    clearError,
  } = useAccountStore()

  const [dialogOpen, setDialogOpen] = useState(false)
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false)
  const [editingAccount, setEditingAccount] = useState<Account | null>(null)
  const [deletingAccount, setDeletingAccount] = useState<Account | null>(null)

  // Form state
  const [formData, setFormData] = useState({
    name: '',
    type: 'asset' as AccountType,
    subtype: 'bank',
    initial_balance: 0,
    note: '',
  })

  useEffect(() => {
    fetchAccounts()
    fetchBalanceSummary()
  }, [])

  const assetAccounts = accounts.filter((a) => a.type === 'asset' && a.is_active)
  const debtAccounts = accounts.filter((a) => a.type === 'debt' && a.is_active)

  const formatMoney = (amount: number) => {
    return new Intl.NumberFormat('zh-CN', {
      style: 'currency',
      currency: 'CNY',
      minimumFractionDigits: 2,
    }).format(amount)
  }

  const handleOpenDialog = (account?: Account) => {
    if (account) {
      setEditingAccount(account)
      setFormData({
        name: account.name,
        type: account.type,
        subtype: account.subtype,
        initial_balance: account.initial_balance,
        note: account.note || '',
      })
    } else {
      setEditingAccount(null)
      setFormData({
        name: '',
        type: 'asset',
        subtype: 'bank',
        initial_balance: 0,
        note: '',
      })
    }
    setDialogOpen(true)
    clearError()
  }

  const handleCloseDialog = () => {
    setDialogOpen(false)
    setEditingAccount(null)
    clearError()
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    try {
      if (editingAccount) {
        await updateAccount(editingAccount.id, formData)
      } else {
        await createAccount(formData)
      }
      handleCloseDialog()
    } catch (error) {
      // Error is handled by store
    }
  }

  const handleDelete = async () => {
    if (deletingAccount) {
      try {
        await deleteAccount(deletingAccount.id)
        setDeleteDialogOpen(false)
        setDeletingAccount(null)
      } catch (error) {
        // Error is handled by store
      }
    }
  }

  const handleTypeChange = (type: AccountType) => {
    setFormData({
      ...formData,
      type,
      subtype: type === 'asset' ? 'bank' : 'credit_card',
    })
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h2 className="text-2xl font-bold">账户管理</h2>
        <Button onClick={() => handleOpenDialog()}>
          <Plus className="w-4 h-4 mr-2" />
          新增账户
        </Button>
      </div>

      {error && (
        <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded">
          {error}
        </div>
      )}

      {/* 资产负债表摘要 */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-gray-500">总资产</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-green-600">
              {formatMoney(balanceSummary?.total_assets || 0)}
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-gray-500">总负债</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-red-600">
              {formatMoney(balanceSummary?.total_debts || 0)}
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-gray-500">净资产</CardTitle>
          </CardHeader>
          <CardContent>
            <div className={`text-2xl font-bold ${(balanceSummary?.net_worth || 0) >= 0 ? 'text-blue-600' : 'text-red-600'}`}>
              {formatMoney(balanceSummary?.net_worth || 0)}
            </div>
          </CardContent>
        </Card>
      </div>

      {/* 资产账户 */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Wallet className="w-5 h-5 text-green-600" />
            资产账户
          </CardTitle>
        </CardHeader>
        <CardContent>
          {loading && accounts.length === 0 ? (
            <div className="text-center py-8 text-gray-500">加载中...</div>
          ) : assetAccounts.length === 0 ? (
            <div className="text-center py-8 text-gray-500">暂无资产账户</div>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>账户名称</TableHead>
                  <TableHead>类型</TableHead>
                  <TableHead className="text-right">余额</TableHead>
                  <TableHead className="text-right">操作</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {assetAccounts.map((account) => (
                  <TableRow key={account.id}>
                    <TableCell className="font-medium">
                      <div className="flex items-center gap-2">
                        {getSubtypeIcon(account.subtype)}
                        {account.name}
                      </div>
                    </TableCell>
                    <TableCell>
                      {ACCOUNT_SUBTYPES.asset.find((s) => s.value === account.subtype)?.label || account.subtype}
                    </TableCell>
                    <TableCell className="text-right text-green-600 font-semibold">
                      {formatMoney(account.balance)}
                    </TableCell>
                    <TableCell className="text-right">
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => handleOpenDialog(account)}
                      >
                        <Pencil className="w-4 h-4" />
                      </Button>
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => {
                          setDeletingAccount(account)
                          setDeleteDialogOpen(true)
                        }}
                      >
                        <Trash2 className="w-4 h-4 text-red-500" />
                      </Button>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>

      {/* 负债账户 */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <CreditCard className="w-5 h-5 text-red-600" />
            负债账户
          </CardTitle>
        </CardHeader>
        <CardContent>
          {loading && accounts.length === 0 ? (
            <div className="text-center py-8 text-gray-500">加载中...</div>
          ) : debtAccounts.length === 0 ? (
            <div className="text-center py-8 text-gray-500">暂无负债账户</div>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>账户名称</TableHead>
                  <TableHead>类型</TableHead>
                  <TableHead className="text-right">余额</TableHead>
                  <TableHead className="text-right">操作</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {debtAccounts.map((account) => (
                  <TableRow key={account.id}>
                    <TableCell className="font-medium">
                      <div className="flex items-center gap-2">
                        {getSubtypeIcon(account.subtype)}
                        {account.name}
                      </div>
                    </TableCell>
                    <TableCell>
                      {ACCOUNT_SUBTYPES.debt.find((s) => s.value === account.subtype)?.label || account.subtype}
                    </TableCell>
                    <TableCell className="text-right text-red-600 font-semibold">
                      {formatMoney(Math.abs(account.balance))}
                    </TableCell>
                    <TableCell className="text-right">
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => handleOpenDialog(account)}
                      >
                        <Pencil className="w-4 h-4" />
                      </Button>
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => {
                          setDeletingAccount(account)
                          setDeleteDialogOpen(true)
                        }}
                      >
                        <Trash2 className="w-4 h-4 text-red-500" />
                      </Button>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>

      {/* 新增/编辑弹窗 */}
      {dialogOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center">
          <div className="fixed inset-0 bg-black/50" onClick={handleCloseDialog} />
          <div className="relative z-50 w-full max-w-lg rounded-lg bg-white p-6 shadow-lg">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-lg font-semibold">{editingAccount ? '编辑账户' : '新增账户'}</h3>
              <button onClick={handleCloseDialog} className="p-1 rounded hover:bg-gray-100">
                <X className="w-5 h-5" />
              </button>
            </div>
            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label className="block text-sm font-medium mb-1">账户名称</label>
                <Input
                  value={formData.name}
                  onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                  placeholder="请输入账户名称"
                  required
                />
              </div>

              <div>
                <label className="block text-sm font-medium mb-1">账户类型</label>
                <select
                  className="flex h-10 w-full items-center justify-between rounded-md border border-input bg-background px-3 py-2 text-sm"
                  value={formData.type}
                  onChange={(e) => handleTypeChange(e.target.value as AccountType)}
                >
                  <option value="asset">资产</option>
                  <option value="debt">负债</option>
                </select>
              </div>

              <div>
                <label className="block text-sm font-medium mb-1">子类型</label>
                <select
                  className="flex h-10 w-full items-center justify-between rounded-md border border-input bg-background px-3 py-2 text-sm"
                  value={formData.subtype}
                  onChange={(e) => setFormData({ ...formData, subtype: e.target.value })}
                >
                  {ACCOUNT_SUBTYPES[formData.type].map((subtype) => (
                    <option key={subtype.value} value={subtype.value}>
                      {subtype.label}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-sm font-medium mb-1">
                  {formData.type === 'asset' ? '初始余额' : '欠款金额'}
                </label>
                <Input
                  type="number"
                  step="0.01"
                  value={formData.initial_balance}
                  onChange={(e) => setFormData({ ...formData, initial_balance: parseFloat(e.target.value) || 0 })}
                />
              </div>

              <div>
                <label className="block text-sm font-medium mb-1">备注</label>
                <Input
                  value={formData.note}
                  onChange={(e) => setFormData({ ...formData, note: e.target.value })}
                  placeholder="可选"
                />
              </div>

              <div className="flex justify-end gap-2 pt-4">
                <Button type="button" variant="outline" onClick={handleCloseDialog}>
                  取消
                </Button>
                <Button type="submit" disabled={loading}>
                  {loading ? '保存中...' : '保存'}
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* 删除确认弹窗 */}
      {deleteDialogOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center">
          <div className="fixed inset-0 bg-black/50" onClick={() => setDeleteDialogOpen(false)} />
          <div className="relative z-50 w-full max-w-md rounded-lg bg-white p-6 shadow-lg">
            <h3 className="text-lg font-semibold mb-2">确认删除</h3>
            <p className="text-gray-600 mb-4">
              确定要删除账户 <strong>{deletingAccount?.name}</strong> 吗？此操作不可恢复。
            </p>
            <div className="flex justify-end gap-2">
              <Button variant="outline" onClick={() => setDeleteDialogOpen(false)}>
                取消
              </Button>
              <Button variant="destructive" onClick={handleDelete} disabled={loading}>
                {loading ? '删除中...' : '删除'}
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
