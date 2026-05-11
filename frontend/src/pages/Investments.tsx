import { useEffect, useState } from 'react'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { investmentApi, type Investment, type InvestmentSummary } from '@/api/investments'
import { ResponsiveContainer, Tooltip, PieChart, Pie, Cell } from 'recharts'
import { formatMoney } from '@/lib/utils'

const TYPE_COLORS: Record<string, string> = {
  stock: '#3b82f6',
  fund: '#10b981',
  bond: '#f59e0b',
  other: '#6b7280',
}

const TYPE_NAMES: Record<string, string> = {
  stock: '股票',
  fund: '基金',
  bond: '债券',
  other: '其他',
}

export function Investments() {
  const [investments, setInvestments] = useState<Investment[]>([])
  const [summary, setSummary] = useState<InvestmentSummary | null>(null)
  const [loading, setLoading] = useState(true)
  const [showForm, setShowForm] = useState(false)
  const [editingId, setEditingId] = useState<number | null>(null)
  const [form, setForm] = useState({
    name: '',
    type: 'fund' as 'stock' | 'fund' | 'bond' | 'other',
    symbol: '',
    quantity: '',
    purchase_price: '',
    current_price: '',
    purchase_date: new Date().toISOString().split('T')[0],
    note: '',
  })

  const loadData = async () => {
    try {
      const [list, sum] = await Promise.all([
        investmentApi.list(),
        investmentApi.getSummary(),
      ])
      setInvestments(list)
      setSummary(sum)
    } catch (e) {
      console.error(e)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => { loadData() }, [])

  const formatPercent = (n: number) => `${n >= 0 ? '+' : ''}${n.toFixed(2)}%`

  const resetForm = () => {
    setForm({
      name: '', type: 'fund', symbol: '',
      quantity: '', purchase_price: '', current_price: '',
      purchase_date: new Date().toISOString().split('T')[0], note: '',
    })
    setEditingId(null)
    setShowForm(false)
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    try {
      const data = {
        ...form,
        quantity: Number(form.quantity),
        purchase_price: Number(form.purchase_price),
        current_price: form.current_price ? Number(form.current_price) : undefined,
      }
      if (editingId) {
        await investmentApi.update(editingId, data)
      } else {
        await investmentApi.create(data)
      }
      resetForm()
      loadData()
    } catch (e) {
      console.error(e)
    }
  }

  const handleEdit = (inv: Investment) => {
    setForm({
      name: inv.name,
      type: inv.type as 'stock' | 'fund' | 'bond' | 'other',
      symbol: inv.symbol || '',
      quantity: String(inv.quantity),
      purchase_price: String(inv.purchase_price),
      current_price: inv.current_price ? String(inv.current_price) : '',
      purchase_date: inv.purchase_date,
      note: inv.note || '',
    })
    setEditingId(inv.id)
    setShowForm(true)
  }

  const handleDelete = async (id: number) => {
    if (!confirm('确认删除？')) return
    try {
      await investmentApi.delete(id)
      loadData()
    } catch (e) {
      console.error(e)
    }
  }

  const pieData = summary ? Object.entries(summary.by_type).map(([type, v]) => ({
    name: TYPE_NAMES[type] || type,
    value: Number(v.total_value),
    color: TYPE_COLORS[type] || '#6b7280',
  })) : []

  if (loading) return <div className="flex justify-center py-20 text-gray-500">加载中...</div>

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h2 className="text-2xl font-bold">💹 投资记录</h2>
        <Button onClick={() => setShowForm(true)}>新增投资</Button>
      </div>

      {/* 统计卡片 */}
      {summary && (
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          <Card>
            <CardHeader className="pb-2"><CardTitle className="text-sm text-gray-500">总成本</CardTitle></CardHeader>
            <CardContent><div className="text-xl font-bold">{formatMoney(Number(summary.total_cost))}</div></CardContent>
          </Card>
          <Card>
            <CardHeader className="pb-2"><CardTitle className="text-sm text-gray-500">当前价值</CardTitle></CardHeader>
            <CardContent><div className="text-xl font-bold">{formatMoney(Number(summary.total_value))}</div></CardContent>
          </Card>
          <Card>
            <CardHeader className="pb-2"><CardTitle className="text-sm text-gray-500">盈亏</CardTitle></CardHeader>
            <CardContent>
              <div className={`text-xl font-bold ${Number(summary.profit_loss) >= 0 ? 'text-green-600' : 'text-red-600'}`}>
                {formatMoney(Number(summary.profit_loss))}
              </div>
            </CardContent>
          </Card>
          <Card>
            <CardHeader className="pb-2"><CardTitle className="text-sm text-gray-500">收益率</CardTitle></CardHeader>
            <CardContent>
              <div className={`text-xl font-bold ${summary.profit_loss_ratio >= 0 ? 'text-green-600' : 'text-red-600'}`}>
                {formatPercent(summary.profit_loss_ratio)}
              </div>
            </CardContent>
          </Card>
        </div>
      )}

      {/* 图表 */}
      {pieData.length > 0 && (
        <div className="grid md:grid-cols-2 gap-4">
          <Card>
            <CardHeader><CardTitle>按类型分布</CardTitle></CardHeader>
            <CardContent>
              <div className="h-48">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie data={pieData} dataKey="value" nameKey="name" cx="50%" cy="50%" outerRadius={70} label={({name, percent}) => `${name} ${(percent*100).toFixed(0)}%`}>
                      {pieData.map((entry, i) => <Cell key={i} fill={entry.color} />)}
                    </Pie>
                    <Tooltip formatter={(v: number) => formatMoney(v)} />
                  </PieChart>
                </ResponsiveContainer>
              </div>
            </CardContent>
          </Card>
        </div>
      )}

      {/* 投资列表 */}
      <Card>
        <CardHeader><CardTitle>持仓明细</CardTitle></CardHeader>
        <CardContent>
          {investments.length === 0 ? (
            <div className="text-center py-8 text-gray-500">暂无投资记录</div>
          ) : (
            <div className="space-y-3">
              {investments.map((inv) => {
                const cost = inv.purchase_price * inv.quantity
                const value = (inv.current_price || inv.purchase_price) * inv.quantity
                const pl = value - cost
                const plRatio = (pl / cost) * 100
                return (
                  <div key={inv.id} className="flex items-center justify-between p-3 border rounded-lg hover:bg-gray-50">
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 rounded-full flex items-center justify-center text-white font-bold"
                        style={{ backgroundColor: TYPE_COLORS[inv.type] || '#6b7280' }}>
                        {inv.type === 'stock' ? '📈' : inv.type === 'fund' ? '📊' : inv.type === 'bond' ? '📝' : '💼'}
                      </div>
                      <div>
                        <div className="font-medium">{inv.name}</div>
                        <div className="text-sm text-gray-500">
                          {TYPE_NAMES[inv.type] || inv.type} · {inv.quantity}份 · 成本 {formatMoney(inv.purchase_price)}
                        </div>
                      </div>
                    </div>
                    <div className="text-right">
                      <div className="font-medium">{formatMoney(value)}</div>
                      <div className={`text-sm ${pl >= 0 ? 'text-green-600' : 'text-red-600'}`}>
                        {pl >= 0 ? '+' : ''}{formatMoney(pl)} ({formatPercent(plRatio)})
                      </div>
                    </div>
                    <div className="flex gap-2 ml-4">
                      <Button size="sm" variant="outline" onClick={() => handleEdit(inv)}>编辑</Button>
                      <Button size="sm" variant="destructive" onClick={() => handleDelete(inv.id)}>删除</Button>
                    </div>
                  </div>
                )
              })}
            </div>
          )}
        </CardContent>
      </Card>

      {/* 弹窗表单 */}
      {showForm && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
          <div className="bg-white rounded-lg p-6 w-full max-w-md">
            <h3 className="text-lg font-bold mb-4">{editingId ? '编辑投资' : '新增投资'}</h3>
            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label className="block text-sm font-medium mb-1">名称</label>
                <Input value={form.name} onChange={e => setForm({...form, name: e.target.value})} placeholder="如：易方达沪深300ETF" required />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium mb-1">类型</label>
                  <select className="w-full border rounded px-3 py-2" value={form.type} onChange={e => setForm({...form, type: e.target.value as any})}>
                    <option value="stock">股票</option>
                    <option value="fund">基金</option>
                    <option value="bond">债券</option>
                    <option value="other">其他</option>
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-medium mb-1">代码（可选）</label>
                  <Input value={form.symbol} onChange={e => setForm({...form, symbol: e.target.value})} placeholder="如：510300" />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium mb-1">数量</label>
                  <Input type="number" step="any" value={form.quantity} onChange={e => setForm({...form, quantity: e.target.value})} required />
                </div>
                <div>
                  <label className="block text-sm font-medium mb-1">买入价格</label>
                  <Input type="number" step="any" value={form.purchase_price} onChange={e => setForm({...form, purchase_price: e.target.value})} required />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium mb-1">当前价格（可选）</label>
                  <Input type="number" step="any" value={form.current_price} onChange={e => setForm({...form, current_price: e.target.value})} />
                </div>
                <div>
                  <label className="block text-sm font-medium mb-1">买入日期</label>
                  <Input type="date" value={form.purchase_date} onChange={e => setForm({...form, purchase_date: e.target.value})} required />
                </div>
              </div>
              <div>
                <label className="block text-sm font-medium mb-1">备注</label>
                <Input value={form.note} onChange={e => setForm({...form, note: e.target.value})} placeholder="可选" />
              </div>
              <div className="flex gap-3 pt-2">
                <Button type="submit" className="flex-1">{editingId ? '保存' : '创建'}</Button>
                <Button type="button" variant="outline" onClick={resetForm}>取消</Button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  )
}
