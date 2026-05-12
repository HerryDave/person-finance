import { useEffect, useState } from 'react'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { investmentApi, type HoldingItem, type HoldingsResponse, type ClosedInvestment, type ClosedSummary } from '@/api/investments'
import { accountApi, type Account } from '@/api'
import { ResponsiveContainer, Tooltip, PieChart, Pie, Cell } from 'recharts'
import { formatMoney, formatPrice } from '@/lib/utils'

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

const TYPE_ICONS: Record<string, string> = {
  stock: '📈',
  fund: '📊',
  bond: '📝',
  other: '💼',
}

export function Investments() {
  const [holdings, setHoldings] = useState<HoldingItem[]>([])
  const [summary, setSummary] = useState<HoldingsResponse | null>(null)
  const [loading, setLoading] = useState(true)

  // 已清仓记录
  const [closedList, setClosedList] = useState<ClosedInvestment[]>([])
  const [closedSummary, setClosedSummary] = useState<ClosedSummary | null>(null)
  const [showClosed, setShowClosed] = useState(false)

  // 账户列表
  const [accounts, setAccounts] = useState<Account[]>([])
  const [selectedAccountId, setSelectedAccountId] = useState<number | undefined>(undefined)

  // 交易表单
  const [showForm, setShowForm] = useState(false)
  const [transactionType, setTransactionType] = useState<'buy' | 'sell'>('buy')
  const [isNewProduct, setIsNewProduct] = useState(false)  // 是否新增产品
  const [form, setForm] = useState({
    name: '',
    type: 'fund' as 'stock' | 'fund' | 'bond' | 'other',
    symbol: '',
    quantity: '',
    price: '',
    transaction_date: new Date().toISOString().split('T')[0],
    fee_rate: '',
    note: '',
  })

  // 详情弹窗
  const [detailItem, setDetailItem] = useState<HoldingItem | null>(null)

  const loadData = async () => {
    try {
      const [holdingsRes, summaryRes] = await Promise.all([
        investmentApi.getHoldings(),
        investmentApi.getSummary(),
      ])
      setHoldings(holdingsRes.holdings)
      setSummary(summaryRes as any)
    } catch (e) {
      console.error(e)
    } finally {
      setLoading(false)
    }
  }

  const loadClosedData = async () => {
    try {
      const [listRes, summaryRes] = await Promise.all([
        investmentApi.getClosed(),
        investmentApi.getClosedSummary(),
      ])
      setClosedList(listRes)
      setClosedSummary(summaryRes as any)
    } catch (e) {
      console.error(e)
    }
  }

  const loadAccounts = async () => {
    try {
      const accs = await accountApi.list()
      setAccounts(accs.filter(a => a.is_active))
      // 默认选择证券账户 (subtype=stock)
      const securitiesAccount = accs.find(a => a.subtype === 'stock' && a.is_active)
      if (securitiesAccount) {
        setSelectedAccountId(securitiesAccount.id)
      }
    } catch (e) {
      console.error(e)
    }
  }

  useEffect(() => { loadAccounts() }, [])

  useEffect(() => { loadData() }, [])

  const formatPercent = (n: number) => `${n >= 0 ? '+' : ''}${n.toFixed(2)}%`

  const resetForm = () => {
    setForm({
      name: '', type: 'fund', symbol: '',
      quantity: '', price: '',
      transaction_date: new Date().toISOString().split('T')[0], fee_rate: '', note: '',
    })
    setTransactionType('buy')
    setIsNewProduct(false)
    setShowForm(false)
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    try {
      await investmentApi.create({
        name: form.name,
        type: form.type,
        symbol: form.symbol || undefined,
        quantity: Number(form.quantity),
        purchase_price: Number(form.price),
        current_price: undefined,
        transaction_type: transactionType,
        transaction_date: form.transaction_date,
        fee_rate: Number(form.fee_rate) || 0,
        note: form.note || undefined,
        account_id: selectedAccountId,
      })
      resetForm()
      loadData()
      loadClosedData()
    } catch (e) {
      console.error(e)
    }
  }

  const handleDelete = async (id: number) => {
    if (!confirm('确认删除该条交易记录？')) return
    try {
      await investmentApi.delete(id)
      loadData()
      setDetailItem(null)
    } catch (e) {
      console.error(e)
    }
  }

  const pieData = summary ? Object.entries((summary as any).by_type || {}).map(([type, v]: [string, any]) => ({
    name: TYPE_NAMES[type] || type,
    value: v.total_value,
    color: TYPE_COLORS[type] || '#6b7280',
  })) : []

  const openBuyForm = (holding?: HoldingItem) => {
    if (holding) {
      setForm({
        name: holding.name,
        type: holding.type as 'stock' | 'fund' | 'bond' | 'other',
        symbol: holding.symbol || '',
        quantity: '',
        price: holding.current_price ? String(holding.current_price) : '',
        transaction_date: new Date().toISOString().split('T')[0],
        fee_rate: '',
        note: '',
      })
      setIsNewProduct(false)
      // 使用该持仓关联的账户
      if (holding.transactions.length > 0) {
        setSelectedAccountId(holding.transactions[0].account_id)
      }
    } else {
      setForm({
        name: '', type: 'fund', symbol: '',
        quantity: '', price: '',
        transaction_date: new Date().toISOString().split('T')[0], fee_rate: '', note: '',
      })
      setIsNewProduct(true)
    }
    setTransactionType('buy')
    setShowForm(true)
  }

  const openSellForm = (holding: HoldingItem) => {
    setForm({
      name: holding.name,
      type: holding.type as 'stock' | 'fund' | 'bond' | 'other',
      symbol: holding.symbol || '',
      quantity: '',
      price: holding.current_price ? String(holding.current_price) : '',
      transaction_date: new Date().toISOString().split('T')[0],
      fee_rate: '',
      note: '',
    })
    setIsNewProduct(false)
    // 使用该持仓关联的账户
    if (holding.transactions.length > 0) {
      setSelectedAccountId(holding.transactions[0].account_id)
    }
    setTransactionType('sell')
    setShowForm(true)
  }

  if (loading) return <div className="flex justify-center py-20 text-gray-500">加载中...</div>

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h2 className="text-2xl font-bold">💹 投资记录</h2>
        <div className="flex gap-2">
          <Button variant="outline" onClick={() => { loadClosedData(); setShowClosed(true); }}>
            📋 已清仓 ({closedList.length})
          </Button>
          <Button onClick={() => openBuyForm()}>新增投资</Button>
        </div>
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
              <div className={`text-xl font-bold ${Number(summary.total_profit_loss) >= 0 ? 'text-green-600' : 'text-red-600'}`}>
                {formatMoney(Number(summary.total_profit_loss))}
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

      {/* 持仓列表 */}
      <Card>
        <CardHeader><CardTitle>持仓明细</CardTitle></CardHeader>
        <CardContent>
          {holdings.length === 0 ? (
            <div className="text-center py-8 text-gray-500">暂无持仓</div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead>
                  <tr className="text-left text-sm text-gray-500 border-b">
                    <th className="pb-2">名称/代码</th>
                    <th className="pb-2 text-right">持仓份额</th>
                    <th className="pb-2 text-right">成本价</th>
                    <th className="pb-2 text-right">现价</th>
                    <th className="pb-2 text-right">持仓盈亏</th>
                    <th className="pb-2 text-center">操作</th>
                  </tr>
                </thead>
                <tbody>
                  {holdings.map((holding, idx) => {
                    const pl = holding.profit_loss || 0
                    const plRatio = holding.profit_loss_ratio || 0
                    return (
                      <tr key={idx} className="border-b hover:bg-gray-50">
                        <td className="py-3">
                          <div className="flex items-center gap-2">
                            <div className="w-8 h-8 rounded-full flex items-center justify-center text-white text-sm font-bold"
                              style={{ backgroundColor: TYPE_COLORS[holding.type] || '#6b7280' }}>
                              {TYPE_ICONS[holding.type] || '💼'}
                            </div>
                            <div>
                              <div className="font-medium">{holding.name}</div>
                              <div className="text-xs text-gray-400">
                                {TYPE_NAMES[holding.type] || holding.type} {holding.symbol ? `· ${holding.symbol}` : ''}
                              </div>
                            </div>
                          </div>
                        </td>
                        <td className="py-3 text-right font-medium">{Math.floor(Number(holding.quantity))}</td>
                        <td className="py-3 text-right">{formatPrice(Number(holding.avg_cost))}</td>
                        <td className="py-3 text-right">
                          {holding.current_price ? formatMoney(Number(holding.current_price)) : '-'}
                        </td>
                        <td className={`py-3 text-right font-medium ${pl >= 0 ? 'text-green-600' : 'text-red-600'}`}>
                          {formatMoney(pl)}<br />
                          <span className="text-xs">{formatPercent(plRatio)}</span>
                        </td>
                        <td className="py-3 text-center">
                          <div className="flex gap-1 justify-center">
                            <Button size="sm" variant="outline" onClick={() => openBuyForm(holding)}>买入</Button>
                            <Button size="sm" variant="outline" onClick={() => openSellForm(holding)}>卖出</Button>
                            <Button size="sm" variant="outline" onClick={() => setDetailItem(holding)}>详情</Button>
                            <Button size="sm" variant="destructive" onClick={() => {
                              // 删除该产品的最后一条交易记录（简化处理）
                              if (holding.transactions.length > 0) {
                                handleDelete(holding.transactions[0].id)
                              }
                            }}>删除</Button>
                          </div>
                        </td>
                      </tr>
                    )
                  })}
                </tbody>
              </table>
            </div>
          )}
        </CardContent>
      </Card>

      {/* 交易表单弹窗 */}
      {showForm && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
          <div className="bg-white rounded-lg p-6 w-full max-w-md">
            <h3 className="text-lg font-bold mb-4">
              {transactionType === 'buy' ? '买入' : '卖出'} - {form.name || '新增投资'}
            </h3>
            <form onSubmit={handleSubmit} className="space-y-4">
              {isNewProduct && (
                <div>
                  <label className="block text-sm font-medium mb-1">名称</label>
                  <Input value={form.name} onChange={e => setForm({...form, name: e.target.value})} placeholder="如：易方达沪深300ETF" required />
                </div>
              )}
              {isNewProduct && (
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
              )}
              <div>
                <label className="block text-sm font-medium mb-1">账户</label>
                <select
                  className="w-full border rounded px-3 py-2"
                  value={selectedAccountId || ''}
                  onChange={e => setSelectedAccountId(Number(e.target.value) || undefined)}
                  required
                >
                  <option value="">选择账户</option>
                  {accounts.filter(a => a.type === 'asset').map(acc => (
                    <option key={acc.id} value={acc.id}>
                      {acc.name} ({formatMoney(Number(acc.balance))})
                    </option>
                  ))}
                </select>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium mb-1">数量（份额）</label>
                  <Input type="number" step="1" value={form.quantity} onChange={e => setForm({...form, quantity: e.target.value})} required />
                </div>
                <div>
                  <label className="block text-sm font-medium mb-1">价格</label>
                  <Input type="number" step="0.001" value={form.price} onChange={e => setForm({...form, price: e.target.value})} required />
                </div>
              </div>
              <div>
                <label className="block text-sm font-medium mb-1">交易日期</label>
                <Input type="date" value={form.transaction_date} onChange={e => setForm({...form, transaction_date: e.target.value})} required />
              </div>
              <div>
                <label className="block text-sm font-medium mb-1">手续费率(%)</label>
                <Input type="number" step="0.001" value={form.fee_rate} onChange={e => setForm({...form, fee_rate: e.target.value})} placeholder="如: 0.03" />
              </div>
              <div>
                <label className="block text-sm font-medium mb-1">备注</label>
                <Input value={form.note} onChange={e => setForm({...form, note: e.target.value})} placeholder="可选" />
              </div>
              <div className="flex gap-3 pt-2">
                <Button type="submit" className="flex-1">{transactionType === 'buy' ? '确认买入' : '确认卖出'}</Button>
                <Button type="button" variant="outline" onClick={resetForm}>取消</Button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* 详情弹窗 */}
      {detailItem && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
          <div className="bg-white rounded-lg p-6 w-full max-w-2xl max-h-[80vh] overflow-y-auto">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-lg font-bold">
                {detailItem.name}
                <span className="text-sm font-normal text-gray-500 ml-2">
                  {TYPE_NAMES[detailItem.type]} {detailItem.symbol ? `· ${detailItem.symbol}` : ''}
                </span>
              </h3>
              <Button variant="outline" size="sm" onClick={() => setDetailItem(null)}>关闭</Button>
            </div>

            {/* 汇总信息 */}
            <div className="grid grid-cols-3 gap-4 mb-6 p-4 bg-gray-50 rounded-lg">
              <div className="text-center">
                <div className="text-xs text-gray-500">持仓份额</div>
                <div className="text-lg font-bold">{Math.floor(Number(detailItem.quantity))}</div>
              </div>
              <div className="text-center">
                <div className="text-xs text-gray-500">平均成本</div>
                <div className="text-lg font-bold">{formatPrice(Number(detailItem.avg_cost))}</div>
              </div>
              <div className="text-center">
                <div className="text-xs text-gray-500">当前价值</div>
                <div className="text-lg font-bold">{formatMoney(Number(detailItem.current_value))}</div>
              </div>
            </div>

            {/* 交易记录 */}
            <div>
              <h4 className="font-medium mb-2">交易记录</h4>
              <div className="space-y-2">
                {detailItem.transactions.map((tx) => (
                  <div key={tx.id} className="flex items-center justify-between p-3 border rounded-lg">
                    <div className="flex items-center gap-3">
                      <span className={`text-xs px-2 py-1 rounded ${tx.transaction_type?.toLowerCase() === 'buy' ? 'bg-green-100 text-green-700' : 'bg-red-100 text-red-700'}`}>
                        {tx.transaction_type?.toLowerCase() === 'buy' ? '买入' : '卖出'}
                      </span>
                      <div>
                        <div className="text-sm">{tx.transaction_date}</div>
                        <div className="text-xs text-gray-500">
                          {Math.floor(Number(Math.abs(tx.quantity)))}份 × {formatMoney(Number(tx.purchase_price))}{(tx.fee_rate ?? 0) > 0 ? ` + ${formatMoney(Math.abs(Number(tx.quantity)) * Number(tx.purchase_price) * (tx.fee_rate ?? 0) / 100)}手续费(${tx.fee_rate}%)` : ''}
                        </div>
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      <div className="text-right">
                        <div className="text-sm font-medium">
                          {formatMoney(Math.abs(Number(tx.quantity) * Number(tx.purchase_price)) * (1 + (tx.fee_rate ?? 0) / 100))}
                        </div>
                        {tx.note && <div className="text-xs text-gray-400">{tx.note}</div>}
                      </div>
                      <Button size="sm" variant="destructive" onClick={() => handleDelete(tx.id)}>删除</Button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* 已清仓记录弹窗 */}
      {showClosed && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
          <div className="bg-white rounded-lg p-6 w-full max-w-3xl max-h-[85vh] overflow-y-auto">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-lg font-bold">📋 已清仓记录</h3>
              <Button variant="outline" size="sm" onClick={() => setShowClosed(false)}>关闭</Button>
            </div>

            {/* 汇总统计 */}
            {closedSummary && (
              <div className="grid grid-cols-3 gap-4 mb-6 p-4 bg-gray-50 rounded-lg">
                <div className="text-center">
                  <div className="text-xs text-gray-500">清仓产品数</div>
                  <div className="text-xl font-bold">{closedSummary.total_closed}</div>
                </div>
                <div className="text-center">
                  <div className="text-xs text-gray-500">已实现收益</div>
                  <div className={`text-xl font-bold ${closedSummary.total_realized_profit >= 0 ? 'text-green-600' : 'text-red-600'}`}>
                    {formatMoney(closedSummary.total_realized_profit)}
                  </div>
                </div>
                <div className="text-center">
                  <div className="text-xs text-gray-500">收益率</div>
                  <div className={`text-xl font-bold ${closedSummary.total_profit_ratio >= 0 ? 'text-green-600' : 'text-red-600'}`}>
                    {formatPercent(closedSummary.total_profit_ratio)}
                  </div>
                </div>
              </div>
            )}

            {/* 清仓列表 */}
            {closedList.length === 0 ? (
              <div className="text-center py-8 text-gray-500">暂无已清仓记录</div>
            ) : (
              <div className="space-y-3">
                {closedList.map((item) => (
                  <div key={item.id} className="border rounded-lg p-4">
                    <div className="flex items-center justify-between mb-3">
                      <div className="flex items-center gap-2">
                        <span className="font-medium">{item.name}</span>
                        <span className="text-xs text-gray-500">
                          {TYPE_NAMES[item.type]} {item.symbol ? `· ${item.symbol}` : ''}
                        </span>
                      </div>
                      <Button size="sm" variant="destructive" onClick={async () => {
                        if (!confirm('确认删除该清仓记录？')) return
                        await investmentApi.deleteClosed(item.id)
                        loadClosedData()
                      }}>删除</Button>
                    </div>

                    <div className="grid grid-cols-4 gap-4 text-sm">
                      <div>
                        <div className="text-xs text-gray-500">买入</div>
                        <div>{Math.floor(Number(item.total_buy_quantity))}份 / {formatMoney(Number(item.total_buy_amount))}</div>
                      </div>
                      <div>
                        <div className="text-xs text-gray-500">卖出</div>
                        <div>{Math.floor(Number(item.total_sell_quantity))}份 / {formatMoney(Number(item.total_sell_amount))}</div>
                      </div>
                      <div>
                        <div className="text-xs text-gray-500">已实现收益</div>
                        <div className={`font-medium ${item.realized_profit >= 0 ? 'text-green-600' : 'text-red-600'}`}>
                          {formatMoney(item.realized_profit)} ({item.profit_ratio?.toFixed(2)}%)
                        </div>
                      </div>
                      <div>
                        <div className="text-xs text-gray-500">持仓时间</div>
                        <div>{item.holding_days || 0}天</div>
                      </div>
                    </div>

                    <div className="mt-2 text-xs text-gray-400">
                      {item.first_buy_date} ~ {item.closed_date} · 买入{item.buy_count}次 卖出{item.sell_count}次
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  )
}
