import { useEffect, useState } from 'react'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { dashboardApi } from '@/api'
import type { DashboardSummary } from '@/types'
import { LineChart, Line, XAxis, YAxis, ResponsiveContainer, Tooltip } from 'recharts'

export function Dashboard() {
  const [summary, setSummary] = useState<DashboardSummary | null>(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    dashboardApi.getSummary()
      .then(setSummary)
      .catch(console.error)
      .finally(() => setLoading(false))
  }, [])

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="text-gray-500">加载中...</div>
      </div>
    )
  }

  if (!summary) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="text-gray-500">加载失败</div>
      </div>
    )
  }

  const formatMoney = (amount: number) => {
    return new Intl.NumberFormat('zh-CN', {
      style: 'currency',
      currency: 'CNY',
      minimumFractionDigits: 2,
    }).format(amount)
  }

  return (
    <div className="space-y-6">
      <h2 className="text-2xl font-bold">仪表盘</h2>
      
      {/* 支出概览卡片 */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-gray-500">今日支出</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-red-600">
              {formatMoney(summary.today_expense)}
            </div>
          </CardContent>
        </Card>
        
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-gray-500">本周支出</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-red-600">
              {formatMoney(summary.week_expense)}
            </div>
          </CardContent>
        </Card>
        
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-gray-500">本月支出</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-red-600">
              {formatMoney(summary.month_expense)}
            </div>
          </CardContent>
        </Card>
      </div>
      
      {/* 净资产和本月结余 */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-gray-500">净资产</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-3xl font-bold text-blue-600">
              {formatMoney(summary.net_assets)}
            </div>
            <div className="mt-2 flex gap-4 text-sm text-gray-500">
              <span>总资产: {formatMoney(summary.total_assets)}</span>
              <span>总负债: {formatMoney(summary.total_debts)}</span>
            </div>
          </CardContent>
        </Card>
        
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-gray-500">本月收支结余</CardTitle>
          </CardHeader>
          <CardContent>
            <div className={`text-3xl font-bold ${summary.month_balance >= 0 ? 'text-green-600' : 'text-red-600'}`}>
              {summary.month_balance >= 0 ? '+' : ''}{formatMoney(summary.month_balance)}
            </div>
            <div className="mt-2 flex gap-4 text-sm text-gray-500">
              <span>收入: {formatMoney(summary.month_income)}</span>
              <span>支出: {formatMoney(summary.month_expense)}</span>
            </div>
          </CardContent>
        </Card>
      </div>
      
      {/* 各账户余额摘要 */}
      <Card>
        <CardHeader>
          <CardTitle>账户余额</CardTitle>
        </CardHeader>
        <CardContent>
          {!summary.accounts || summary.accounts.length === 0 ? (
            <div className="text-gray-500 text-center py-4">暂无账户</div>
          ) : (
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
              {summary.accounts.map((account) => (
                <div key={account.id} className="border rounded-lg p-3">
                  <div className="text-sm text-gray-500">{account.name}</div>
                  <div className={`text-lg font-semibold ${account.type === 'asset' ? 'text-green-600' : 'text-red-600'}`}>
                    {formatMoney(account.balance)}
                  </div>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>
      
      {/* 近7天消费趋势 */}
      <Card>
        <CardHeader>
          <CardTitle>近7天消费趋势</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={summary.trend}>
                <XAxis 
                  dataKey="date" 
                  tickFormatter={(value) => {
                    const date = new Date(value)
                    return `${date.getMonth() + 1}/${date.getDate()}`
                  }}
                />
                <YAxis />
                <Tooltip 
                  formatter={(value: number) => [formatMoney(value), '支出']}
                  labelFormatter={(label) => {
                    const date = new Date(label)
                    return `${date.getMonth() + 1}月${date.getDate()}日`
                  }}
                />
                <Line 
                  type="monotone" 
                  dataKey="amount" 
                  stroke="#ef4444" 
                  strokeWidth={2}
                  dot={{ fill: '#ef4444' }}
                />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </CardContent>
      </Card>
    </div>
  )
}
