import { useEffect, useState } from 'react'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { budgetApi, type Budget } from '@/api/budgets'
import { formatMoney } from '@/lib/utils'

export function Budgets() {
  const [budgets, setBudgets] = useState<Budget[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    budgetApi.list()
      .then(setBudgets)
      .catch(console.error)
      .finally(() => setLoading(false))
  }, [])

  const getProgressColor = (spent: number, budgeted: number, threshold: number) => {
    const percentage = (spent / budgeted) * 100
    if (percentage >= 100) return 'bg-red-500'
    if (percentage >= threshold) return 'bg-orange-500'
    return 'bg-green-500'
  }

  const getAlertIcon = (spent: number, budgeted: number, threshold: number) => {
    const percentage = (spent / budgeted) * 100
    if (percentage >= 100) return '🔴'
    if (percentage >= threshold) return '🟡'
    return '🟢'
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="text-gray-500">加载中...</div>
      </div>
    )
  }

  return (
    <div className="space-y-6">
      <h2 className="text-2xl font-bold">📊 预算管理</h2>

      {/* 概览卡片 */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-gray-500">总预算</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-blue-600">
              {formatMoney(budgets.reduce((sum, b) => sum + b.budgeted_amount, 0))}
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-gray-500">总已支出</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-red-600">
              {formatMoney(budgets.reduce((sum, b) => sum + b.spent_amount, 0))}
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-gray-500">总剩余</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-green-600">
              {formatMoney(
                budgets.reduce((sum, b) => sum + b.budgeted_amount - b.spent_amount, 0)
              )}
            </div>
          </CardContent>
        </Card>
      </div>

      {/* 预算列表 */}
      <Card>
        <CardHeader>
          <CardTitle>预算明细</CardTitle>
        </CardHeader>
        <CardContent>
          {budgets.length === 0 ? (
            <div className="text-gray-500 text-center py-8">
              暂无预算，去添加一个吧
            </div>
          ) : (
            <div className="space-y-4">
              {budgets.map((budget) => {
                const percentage = Math.min((budget.spent_amount / budget.budgeted_amount) * 100, 100)
                const remaining = budget.budgeted_amount - budget.spent_amount
                const isOverBudget = budget.spent_amount > budget.budgeted_amount

                return (
                  <div
                    key={budget.id}
                    className="border rounded-lg p-4 space-y-3"
                  >
                    {/* 标题行 */}
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <span className="text-xl">{getAlertIcon(budget.spent_amount, budget.budgeted_amount, budget.threshold)}</span>
                        <span className="font-semibold">{budget.name}</span>
                        {budget.category_name && (
                          <span className="text-sm text-gray-500">({budget.category_name})</span>
                        )}
                      </div>
                      <span className={`text-sm ${isOverBudget ? 'text-red-600 font-semibold' : 'text-gray-500'}`}>
                        {isOverBudget ? '⚠️ 超支' : ''}
                      </span>
                    </div>

                    {/* 金额行 */}
                    <div className="flex justify-between text-sm">
                      <span className="text-gray-500">
                        已支出: <span className={isOverBudget ? 'text-red-600 font-semibold' : 'text-gray-700'}>
                          {formatMoney(budget.spent_amount)}
                        </span>
                      </span>
                      <span className="text-gray-500">
                        预算: {formatMoney(budget.budgeted_amount)}
                      </span>
                    </div>

                    {/* 进度条 */}
                    <div className="relative">
                      <div className="h-3 bg-gray-200 rounded-full overflow-hidden">
                        <div
                          className={`h-full transition-all duration-300 ${getProgressColor(budget.spent_amount, budget.budgeted_amount, budget.threshold)}`}
                          style={{ width: `${percentage}%` }}
                        />
                      </div>
                      {/* 阈值标记 */}
                      <div
                        className="absolute top-0 h-3 w-0.5 bg-gray-800"
                        style={{ left: `${budget.threshold}%` }}
                        title={`阈值: ${budget.threshold}%`}
                      />
                    </div>

                    {/* 底部信息 */}
                    <div className="flex justify-between text-xs text-gray-500">
                      <span>{percentage.toFixed(1)}%</span>
                      <span>
                        剩余: {formatMoney(Math.max(remaining, 0))}
                        {remaining < 0 && <span className="text-red-600 ml-1">（超支 {formatMoney(Math.abs(remaining))}）</span>}
                      </span>
                    </div>
                  </div>
                )
              })}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  )
}
