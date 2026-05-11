import { useEffect, useState, useRef } from 'react'
import { useTransactionStore } from '@/stores/transactionStore'
import { useAccountStore } from '@/stores/accountStore'
import { Card, CardContent } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Select } from '@/components/ui/select'
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { Table, TableHeader, TableBody, TableRow, TableHead, TableCell } from '@/components/ui/table'
import { Plus, Pencil, Trash2, Filter, Upload, Download } from 'lucide-react'
import dayjs from 'dayjs'
import { formatMoney } from '@/lib/utils'
import { transactionApi } from '@/api'

export function Transactions() {
  const {
    transactions,
    total,
    loading,
    fetchTransactions,
    createTransaction,
    updateTransaction,
    deleteTransaction,
  } = useTransactionStore()

  const { accounts, categories, fetchAccounts, fetchCategories } = useAccountStore()

  const [dialogOpen, setDialogOpen] = useState(false)
  const [editingId, setEditingId] = useState<number | null>(null)
  const [deleteConfirmId, setDeleteConfirmId] = useState<number | null>(null)
  const [filterOpen, setFilterOpen] = useState(false)
  const [importOpen, setImportOpen] = useState(false)
  const [importResult, setImportResult] = useState<{ success_count: number; failed_count: number; failed: { row: number; error: string }[] } | null>(null)
  const [exportMsg, setExportMsg] = useState('')
  const fileInputRef = useRef<HTMLInputElement>(null)
  const [filterValues, setFilterValues] = useState({
    start_date: '',
    end_date: '',
    type: '' as '' | 'income' | 'expense',
    category_id: '' as string,
    account_id: '' as string,
  })
  const [formData, setFormData] = useState({
    date: dayjs().format('YYYY-MM-DD'),
    amount: '',
    type: 'expense' as 'income' | 'expense',
    category_id: '' as string,
    account_id: '' as string,
    note: '',
  })

  useEffect(() => {
    fetchTransactions()
    fetchAccounts()
    fetchCategories()
  }, [])

  const handleFilter = () => {
    const { fetchTransactions: fetch } = useTransactionStore.getState()
    fetch({
      start_date: filterValues.start_date || undefined,
      end_date: filterValues.end_date || undefined,
      type: filterValues.type || undefined,
      category_id: filterValues.category_id ? parseInt(filterValues.category_id) : undefined,
      account_id: filterValues.account_id ? parseInt(filterValues.account_id) : undefined,
    })
    setFilterOpen(false)
  }

  const handleSubmit = async () => {
    try {
      const data = {
        date: formData.date,
        amount: parseFloat(formData.amount),
        type: formData.type,
        category_id: parseInt(formData.category_id),
        account_id: parseInt(formData.account_id),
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
      category_id: transaction.category_id.toString(),
      account_id: transaction.account_id.toString(),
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

  // 导出
  const handleExport = async () => {
    try {
      const blob = await transactionApi.export({
        start_date: filterValues.start_date || undefined,
        end_date: filterValues.end_date || undefined,
        type: filterValues.type || undefined,
      })
      const url = URL.createObjectURL(blob)
      const a = document.createElement('a')
      a.href = url
      a.download = `transactions_${dayjs().format('YYYYMMDD')}.csv`
      a.click()
      URL.revokeObjectURL(url)
      setExportMsg('')
    } catch (e: any) {
      const msg = e?.response?.data?.detail || '导出失败，请确认后端已重启'
      setExportMsg(msg)
      console.error('导出失败', e)
    }
  }

  // 导入
  const handleImportClick = () => {
    setImportResult(null)
    setImportOpen(true)
    fileInputRef.current?.click()
  }

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return
    try {
      const result = await transactionApi.import(file)
      setImportResult(result)
      if (result.success_count > 0) {
        fetchTransactions()
        fetchAccounts()
      }
    } catch (err: any) {
      setImportResult({
        success_count: 0,
        failed_count: 1,
        failed: [{ row: 0, error: err?.response?.data?.detail || '导入失败' }],
      })
    }
    e.target.value = ''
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
          <Button variant="outline" onClick={handleExport}>
            <Download className="w-4 h-4 mr-2" />
            导出
          </Button>
          {exportMsg && <span className="text-red-500 text-sm">{exportMsg}</span>}
          <Button variant="outline" onClick={handleImportClick}>
            <Upload className="w-4 h-4 mr-2" />
            导入
          </Button>
          <input
            ref={fileInputRef}
            type="file"
            accept=".csv"
            style={{ display: 'none' }}
            onChange={handleFileChange}
          />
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
                <select
                  className="w-full border rounded px-3 py-2"
                  value={filterValues.type}
                  onChange={e => setFilterValues({ ...filterValues, type: e.target.value as '' | 'income' | 'expense' })}
                >
                  <option value="">全部</option>
                  <option value="income">收入</option>
                  <option value="expense">支出</option>
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium mb-1">分类</label>
                <Select
                  value={filterValues.category_id}
                  onChange={e => setFilterValues({ ...filterValues, category_id: e.target.value })}
                >
                  <option value="">全部</option>
                  {categories.map(c => (
                    <option key={c.id} value={c.id.toString()}>{c.icon} {c.name}</option>
                  ))}
                </Select>
              </div>
              <div>
                <label className="block text-sm font-medium mb-1">账户</label>
                <Select
                  value={filterValues.account_id}
                  onChange={e => setFilterValues({ ...filterValues, account_id: e.target.value })}
                >
                  <option value="">全部</option>
                  {accounts.map(a => (
                    <option key={a.id} value={a.id.toString()}>{a.name}</option>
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

      {/* 新增/编辑对话框 */}
      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{editingId ? '编辑记录' : '记一笔'}</DialogTitle>
          </DialogHeader>
          <div className="space-y-4 py-4">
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
              <Select
                value={formData.category_id}
                onChange={e => setFormData({ ...formData, category_id: e.target.value })}
              >
                <option value="">请选择分类</option>
                {filteredCategories.map(c => (
                  <option key={c.id} value={c.id.toString()}>{c.icon} {c.name}</option>
                ))}
              </Select>
            </div>
            <div>
              <label className="block text-sm font-medium mb-1">账户</label>
              <Select
                value={formData.account_id}
                onChange={e => setFormData({ ...formData, account_id: e.target.value })}
              >
                <option value="">请选择账户</option>
                {accounts.map(a => (
                  <option key={a.id} value={a.id.toString()}>{a.name}</option>
                ))}
              </Select>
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
        </DialogContent>
      </Dialog>

      {/* 删除确认对话框 */}
      <Dialog open={!!deleteConfirmId} onOpenChange={() => setDeleteConfirmId(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>确认删除</DialogTitle>
          </DialogHeader>
          <p className="py-4">确定要删除这条记录吗？账户余额将会还原。</p>
          <div className="flex justify-end gap-2">
            <Button variant="outline" onClick={() => setDeleteConfirmId(null)}>取消</Button>
            <Button variant="destructive" onClick={() => deleteConfirmId && handleDelete(deleteConfirmId)}>
              删除
            </Button>
          </div>
        </DialogContent>
      </Dialog>

      {/* 导入结果对话框 */}
      <Dialog open={importOpen} onOpenChange={setImportOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>导入结果</DialogTitle>
          </DialogHeader>
          {importResult ? (
            <div className="space-y-3">
              <div className="flex gap-4">
                <span className="text-green-600 font-medium">成功：{importResult.success_count} 条</span>
                <span className="text-red-600 font-medium">失败：{importResult.failed_count} 条</span>
              </div>
              {importResult.failed.length > 0 && (
                <div className="max-h-40 overflow-y-auto text-sm text-gray-600">
                  {importResult.failed.map((f, i) => (
                    <div key={i}>第 {f.row} 行：{f.error}</div>
                  ))}
                </div>
              )}
              <div className="flex justify-end">
                <Button onClick={() => setImportOpen(false)}>关闭</Button>
              </div>
            </div>
          ) : (
            <p className="py-4 text-gray-500">正在选择文件...</p>
          )}
        </DialogContent>
      </Dialog>
    </div>
  )
}
