import { useEffect, useState } from 'react'
import { useAccountStore } from '@/stores/accountStore'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Select } from '@/components/ui/select'
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { Table, TableHeader, TableBody, TableRow, TableHead, TableCell } from '@/components/ui/table'
import { Plus, Pencil, Trash2 } from 'lucide-react'
import { formatMoney } from '@/lib/utils'

const ACCOUNT_SUBTYPES = {
  asset: [
    { value: 'cash', label: '现金' },
    { value: 'bank', label: '银行活期' },
    { value: 'fixed_deposit', label: '定期存款' },
    { value: 'stock', label: '股票账户' },
    { value: 'fund', label: '基金账户' },
    { value: 'alipay', label: '支付宝' },
    { value: 'wechat', label: '微信钱包' },
    { value: 'real_estate', label: '房产' },
    { value: 'vehicle', label: '车辆' },
    { value: 'other_asset', label: '其他资产' },
  ],
  debt: [
    { value: 'credit_card', label: '信用卡' },
    { value: 'mortgage', label: '房贷' },
    { value: 'car_loan', label: '车贷' },
    { value: 'consumer_loan', label: '消费贷' },
    { value: 'other_debt', label: '其他负债' },
  ],
}

export function Accounts() {
  const {
    accounts,
    balanceSummary,
    fetchAccounts,
    fetchBalanceSummary,
    createAccount,
    updateAccount,
    deleteAccount,
  } = useAccountStore()

  const [dialogOpen, setDialogOpen] = useState(false)
  const [editingId, setEditingId] = useState<number | null>(null)
  const [deleteConfirmId, setDeleteConfirmId] = useState<number | null>(null)
  const [formData, setFormData] = useState({
    name: '',
    type: 'asset' as 'asset' | 'debt',
    subtype: 'cash',
    initial_balance: 0,
    note: '',
  })

  useEffect(() => {
    fetchAccounts()
    fetchBalanceSummary()
  }, [])

  const handleSubmit = async () => {
    try {
      if (editingId) {
        await updateAccount(editingId, formData)
      } else {
        await createAccount(formData)
      }
      setDialogOpen(false)
      resetForm()
    } catch (e) {
      console.error(e)
    }
  }

  const handleEdit = (account: typeof accounts[0]) => {
    setEditingId(account.id)
    setFormData({
      name: account.name,
      type: account.type,
      subtype: account.subtype,
      initial_balance: account.initial_balance,
      note: account.note || '',
    })
    setDialogOpen(true)
  }

  const handleDelete = async (id: number) => {
    try {
      await deleteAccount(id)
      setDeleteConfirmId(null)
    } catch (e) {
      console.error(e)
    }
  }

  const resetForm = () => {
    setEditingId(null)
    setFormData({
      name: '',
      type: 'asset',
      subtype: 'cash',
      initial_balance: 0,
      note: '',
    })
  }

  const openCreateDialog = () => {
    resetForm()
    setDialogOpen(true)
  }

  const assetAccounts = accounts.filter(a => a.type === 'asset')
  const debtAccounts = accounts.filter(a => a.type === 'debt')

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h2 className="text-2xl font-bold">账户管理</h2>
        <Button onClick={openCreateDialog}>
          <Plus className="w-4 h-4 mr-2" />
          新增账户
        </Button>
      </div>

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
            <div className="text-2xl font-bold text-blue-600">
              {formatMoney(balanceSummary?.net_assets || 0)}
            </div>
          </CardContent>
        </Card>
      </div>

      {/* 资产账户列表 */}
      <Card>
        <CardHeader>
          <CardTitle>资产账户</CardTitle>
        </CardHeader>
        <CardContent>
          {assetAccounts.length === 0 ? (
            <div className="text-center py-8 text-gray-500">暂无资产账户</div>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>账户名称</TableHead>
                  <TableHead>子类型</TableHead>
                  <TableHead>初始余额</TableHead>
                  <TableHead>当前余额</TableHead>
                  <TableHead>备注</TableHead>
                  <TableHead>操作</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {assetAccounts.map(account => (
                  <TableRow key={account.id}>
                    <TableCell className="font-medium">{account.name}</TableCell>
                    <TableCell>{ACCOUNT_SUBTYPES.asset.find(s => s.value === account.subtype)?.label || account.subtype}</TableCell>
                    <TableCell>{formatMoney(account.initial_balance)}</TableCell>
                    <TableCell className={account.balance >= 0 ? 'text-green-600' : 'text-red-600'}>
                      {formatMoney(account.balance)}
                    </TableCell>
                    <TableCell className="text-gray-500">{account.note || '-'}</TableCell>
                    <TableCell>
                      <div className="flex gap-2">
                        <Button variant="ghost" size="icon" onClick={() => handleEdit(account)}>
                          <Pencil className="w-4 h-4" />
                        </Button>
                        <Button variant="ghost" size="icon" onClick={() => setDeleteConfirmId(account.id)}>
                          <Trash2 className="w-4 h-4 text-red-500" />
                        </Button>
                      </div>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>

      {/* 负债账户列表 */}
      <Card>
        <CardHeader>
          <CardTitle>负债账户</CardTitle>
        </CardHeader>
        <CardContent>
          {debtAccounts.length === 0 ? (
            <div className="text-center py-8 text-gray-500">暂无负债账户</div>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>账户名称</TableHead>
                  <TableHead>子类型</TableHead>
                  <TableHead>初始余额</TableHead>
                  <TableHead>当前余额</TableHead>
                  <TableHead>备注</TableHead>
                  <TableHead>操作</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {debtAccounts.map(account => (
                  <TableRow key={account.id}>
                    <TableCell className="font-medium">{account.name}</TableCell>
                    <TableCell>{ACCOUNT_SUBTYPES.debt.find(s => s.value === account.subtype)?.label || account.subtype}</TableCell>
                    <TableCell>{formatMoney(account.initial_balance)}</TableCell>
                    <TableCell className="text-red-600">
                      {formatMoney(account.balance)}
                    </TableCell>
                    <TableCell className="text-gray-500">{account.note || '-'}</TableCell>
                    <TableCell>
                      <div className="flex gap-2">
                        <Button variant="ghost" size="icon" onClick={() => handleEdit(account)}>
                          <Pencil className="w-4 h-4" />
                        </Button>
                        <Button variant="ghost" size="icon" onClick={() => setDeleteConfirmId(account.id)}>
                          <Trash2 className="w-4 h-4 text-red-500" />
                        </Button>
                      </div>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>

      {/* 新增/编辑对话框 */}
      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{editingId ? '编辑账户' : '新增账户'}</DialogTitle>
          </DialogHeader>
          <div className="space-y-4 py-4">
            <div>
              <label className="block text-sm font-medium mb-1">账户名称</label>
              <Input
                value={formData.name}
                onChange={e => setFormData({ ...formData, name: e.target.value })}
                placeholder="例如：我的银行卡"
              />
            </div>
            <div>
              <label className="block text-sm font-medium mb-1">账户类型</label>
              <Select
                value={formData.type}
                onChange={e => setFormData({ 
                  ...formData, 
                  type: e.target.value as 'asset' | 'debt',
                  subtype: ACCOUNT_SUBTYPES[e.target.value as 'asset' | 'debt'][0].value
                })}
              >
                <option value="asset">资产</option>
                <option value="debt">负债</option>
              </Select>
            </div>
            <div>
              <label className="block text-sm font-medium mb-1">子类型</label>
              <Select
                value={formData.subtype}
                onChange={e => setFormData({ ...formData, subtype: e.target.value })}
              >
                {ACCOUNT_SUBTYPES[formData.type].map(sub => (
                  <option key={sub.value} value={sub.value}>{sub.label}</option>
                ))}
              </Select>
            </div>
            <div>
              <label className="block text-sm font-medium mb-1">初始余额</label>
              <Input
                type="number"
                value={formData.initial_balance}
                onChange={e => setFormData({ ...formData, initial_balance: parseFloat(e.target.value) || 0 })}
              />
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
              <Button onClick={handleSubmit} disabled={!formData.name}>
                {editingId ? '保存' : '创建'}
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
          <p className="py-4">确定要删除这个账户吗？此操作不可撤销。</p>
          <div className="flex justify-end gap-2">
            <Button variant="outline" onClick={() => setDeleteConfirmId(null)}>取消</Button>
            <Button variant="destructive" onClick={() => deleteConfirmId && handleDelete(deleteConfirmId)}>
              删除
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  )
}
