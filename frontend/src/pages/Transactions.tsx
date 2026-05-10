import { useEffect, useState } from 'react'
import { useTransactionStore } from '@/stores/transactionStore'
import { useAccountStore } from '@/stores/accountStore'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Select } from '@/components/ui/select'
import { Table, TableHeader, TableBody, TableRow, TableHead, TableCell } from '@/components/ui/table'
import { Plus, Pencil, Trash2, Filter, X } from 'lucide-react'
import dayjs from 'dayjs'

export function Transactions() {
  const {
    transactions,
    total,
    loading,
    filters,
    fetchTransactions,
    createTransaction,
    updateTransaction,
    deleteTransaction,
    setFilters,
  } = useTransactionStore()

  const { accounts, categories, fetchAccounts, fetchCategories } = useAccountStore()

  const [dialogOpen, setDialogOpen] = useState(false)
  const [editingId, setEditingId] = useState<number | null>(null)
  const [deleteConfirmId, setDeleteConfirmId] = useState<number | null>(null)
  const [filterOpen, setFilterOpen] = useState(false)
  const [filterValues, setFilterValues] = useState({
    start_date: '',
    end_date: '',
    type: '' as '' | 'income' | 'expense',
    category_id: '' as number | '',
    account_id: '' as number | '',
  })
  const [formData, setFormData] = useState({
    date: dayjs().format('YYYY-MM-DD'),
    amount: '',
    type: 'expense' as 'income' | 'expense',
    category_id: '' as number | '',
    account_id: '' as number | '',
    note: '',
  })

  useEffect(() => {
    fetchTransactions()
    fetchAccounts()
    fetchCategories()
  }, [])

  const formatMoney = (amount: number) => {
    return new Intl.NumberFormat('zh-CN', {
      style: 'currency',
      currency: 'CNY',
    }).format(amount)
  }

  const handleFilter = () => {
    setFilters({
      start_date: filterValues.start_date || undefined,
      end_date: filterValues.end_date || undefined,
      type: filterValues.type || undefined,
      category_id: filterValues.category_id || undefined,
      account_id: filterValues.account_id || undefined,
    })
    fetchTransactions()
    setFilterOpen(false)
  }

  const handleSubmit = async () => {
    try {
      const data = {
        date: formData.date,
        amount: parseFloat(formData.amount),
        type: formData.type,
        category_id: formData.category_id as number,
        account_id: formData.account_id as number,
        note: formData.note || undefined,
      }
      if (editingId) {
        await updateTransaction(editingId, data)
      } else {
        await createTransaction(data)
      }
      setDialogOpen(false)
      resetForm()
      fetchTransactions()
      fetchAccounts()
    } catch (e) {
      console.error(e)
    }
  }

  const handleEdit = (transaction: typeof transactions[0]) => {
    setEditingId(transaction.id)
    setFormData({
      date: transaction.date,
      amount: transaction.amount.toString(),
      type: transaction.type,
      category_id: transaction.category_id,
      account_id: transaction.account_id,
      note: transaction.note || '',
    })
    setDialogOpen(true)
  }

  const handleDelete = async (id: number) => {
    try {
      await deleteTransaction(id)
      setDeleteConfirmId(null)
      fetchAccounts()
    } catch (e) {
      console.error(e)
    }
  }

  const resetForm = () => {
    setEditingId(null)
    setFormData({
      date: dayjs().format('YYYY-MM-DD'),
      amount: '',
      type: 'expense',
      category_id: '',
      account_id: '',
      note: '',
    })
  }

  const filteredCategories = categories.filter(c => c.type === formData.type)

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h2 className="text-2xl font-bold">记账</h2>
        <div className="flex gap-2">
          <Button variant="outline" onClick={() => setFilterOpen(!filterOpen)}>
            <Filter className="w-4 h-4 mr-2" />
            筛选
          </Button>
          <Button onClick={() => { resetForm(); setDialogOpen(true) }}>
            <Plus className="w-4 h-4 mr-2" />
            记一笔
          </Button>
        </div>
      </div>

      {/* 筛选区域 */}
      {filterOpen && (
        <Card>
          <CardContent className="pt-4">
            <div className="grid grid-cols-2 md:grid-cols-5 gap-4">
              <div>
                <label className="block text-sm font-medium mb-1">开始日期</label>
                <Input
                  type="date"
                  value={filterValues.start_date}
                  onChange={e => setFilterValues({ ...filterValues, start_date: e.target.value })}
                />
              </div>
              <div>
                <label className="block text-sm font-medium mb-1">结束日期</label>
                <Input
                  type="date"
                  value={filterValues.end_date}
                  onChange={e => setFilterValues({ ...filterValues, end_date: e.target.value })}
                />
              </div>
              <div>
                <label className="block text-sm font-medium mb-1">类型</label>
                <Select
                  value={filterValues.type}
                  onChange={e => setFilterValues({ ...filterValues, type: e.target.value as any })}
                >
                  <option value="">全部</option>
                  <option value="income">收入</option>
                  <option value="expense">支出</option>
                </Select>
              </div>
              <div>
                <label className="block text-sm font-medium mb-1">分类</label>
                <Select
                  value={filterValues.category_id}
                  onChange={e => setFilterValues({ ...filterValues, category_id: e.target.value ? parseInt(e.target.value) : '' })}
                >
                  <option value="">全部</option>
                  {categories.map(c => (
                    <option key={c.id} value={c.id}>{c.icon} {c.name}</option>
                  ))}
                </Select>
              </div>
              <div>
                <label className="block text-sm font-medium mb-1">账户</label>
                <Select
                  value={filterValues.account_id}
                  onChange={e => setFilterValues({ ...filterValues, account_id: e.target.value ? parseInt(e.target.value) : '' })}
                >
                  <option value="">全部</option>
                  {accounts.map(a => (
                    <option key={a.id} value={a.id}>{a.name}</option>
                  ))}
                </Select>
              </div>
            </div>
            <div className="flex justify-end mt-4">
              <Button onClick={handleFilter}>应用筛选</Button>
            </div>
          </CardContent>
        </Card>
      )}

      {/* 交易列表 */}
      <Card>
        <CardContent className="p-0">
          {loading ? (
            <div className="text-center py-8 text-gray-500">加载中...</div>
          ) : transactions.length === 0 ? (
            <div className="text-center py-8 text-gray-500">暂无记录</div>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>日期</TableHead>
                  <TableHead>类型</TableHead>
                  <TableHead>分类</TableHead>
                  <TableHead>账户</TableHead>
                  <TableHead className="text-right">金额</TableHead>
                  <TableHead>备注</TableHead>
                  <TableHead>操作</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {transactions.map(transaction => (
                  <TableRow key={transaction.id}>
                    <TableCell>{dayjs(transaction.date).format('YYYY-MM-DD')}</TableCell>
                    <TableCell>
                      <span className={`px-2 py-1 rounded text-xs ${
                        transaction.type === 'income' ? 'bg-green-100 text-green-700' : 'bg-red-100 text-red-700'
                      }`}>
                        {transaction.type === 'income' ? '收入' : '支出'}
                      </span>
                    </TableCell>
                    <TableCell>
                      {transaction.category_icon} {transaction.category_name}
                    </TableCell>
                    <TableCell>{transaction.account_name}</TableCell>
                    <TableCell className={`text-right font-medium ${
                      transaction.type === 'income' ? 'text-green-600' : 'text-red-600'
                    }`}>
                      {transaction.type === 'income' ? '+' : '-'}{formatMoney(Math.abs(transaction.amount))}
                    </TableCell>
                    <TableCell className="text-gray-500">{transaction.note || '-'}</TableCell>
                    <TableCell>
                      <div className="flex gap-2">
                        <Button variant="ghost" size="icon" onClick={() => handleEdit(transaction)}>
                          <Pencil className="w-4 h-4" />
                        </Button>
                        <Button variant="ghost" size="icon" onClick={() => setDeleteConfirmId(transaction.id)}>
                          <Trash2 className="w-4 h-4 text-red-500" />
                        </Button>
                      </div>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
          {total > 0 && (
            <div className="p-4 border-t text-sm text-gray-500">
              共 {total} 条记录
            </div>
          )}
        </CardContent>
      </Card>

      {/* 新增/编辑弹窗 */}
      {dialogOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center">
          <div className="fixed inset-0 bg-black/50" onClick={() => setDialogOpen(false)} />
          <div className="relative z-50 w-full max-w-lg rounded-lg bg-white p-6 shadow-lg">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-lg font-semibold">{editingId ? '编辑记录' : '记一笔'}</h3>
              <button
                onClick={() => setDialogOpen(false)}
                className="p-1 rounded hover:bg-gray-100"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium mb-1">日期</label>
                <Input
                  type="date"
                  value={formData.date}
                  onChange={e => setFormData({ ...formData, date: e.target.value })}
                />
              </div>
              <div>
                <label className="block text-sm font-medium mb-1">类型</label>
                <Select
                  value={formData.type}
                  onChange={e => setFormData({ 
                    ...formData, 
                    type: e.target.value as 'income' | 'expense',
                    category_id: ''
                  })}
                >
                  <option value="expense">支出</option>
                  <option value="income">收入</option>
                </Select>
              </div>
              <div>
                <label className="block text-sm font-medium mb-1">金额</label>
                <Input
                  type="number"
                  step="0.01"
                  value={formData.amount}
                  onChange={e => setFormData({ ...formData, amount: e.target.value })}
                  placeholder="0.00"
                />
              </div>
              <div>
                <label className="block text-sm font-medium mb-1">分类</label>
                <select
                  className="flex h-10 w-full items-center justify-between rounded-md border border-input bg-background px-3 py-2 text-sm"
                  value={formData.category_id}
                  onChange={e => setFormData({ ...formData, category_id: parseInt(e.target.value) })}
                >
                  <option value="">请选择分类</option>
                  {filteredCategories.map(c => (
                    <option key={c.id} value={c.id}>{c.icon} {c.name}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium mb-1">账户</label>
                <select
                  className="flex h-10 w-full items-center justify-between rounded-md border border-input bg-background px-3 py-2 text-sm"
                  value={formData.account_id}
                  onChange={e => setFormData({ ...formData, account_id: parseInt(e.target.value) })}
                >
                  <option value="">请选择账户</option>
                  {accounts.map(a => (
                    <option key={a.id} value={a.id}>{a.name}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium mb-1">备注</label>
                <Input
                  value={formData.note}
                  onChange={e => setFormData({ ...formData, note: e.target.value })}
                  placeholder="可选"
                />
              </div>
              <div className="flex justify-end gap-2">
                <Button variant="outline" onClick={() => setDialogOpen(false)}>取消</Button>
                <Button 
                  onClick={handleSubmit}
                  disabled={!formData.amount || !formData.category_id || !formData.account_id}
                >
                  {editingId ? '保存' : '确定'}
                </Button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* 删除确认弹窗 */}
      {deleteConfirmId && (
        <div className="fixed inset-0 z-50 flex items-center justify-center">
          <div className="fixed inset-0 bg-black/50" onClick={() => setDeleteConfirmId(null)} />
          <div className="relative z-50 w-full max-w-md rounded-lg bg-white p-6 shadow-lg">
            <h3 className="text-lg font-semibold mb-2">确认删除</h3>
            <p className="text-gray-600 mb-4">确定要删除这条记录吗？账户余额将会还原。</p>
            <div className="flex justify-end gap-2">
              <Button variant="outline" onClick={() => setDeleteConfirmId(null)}>取消</Button>
              <Button variant="destructive" onClick={() => deleteConfirmId && handleDelete(deleteConfirmId)}>
                删除
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
