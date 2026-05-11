import { useEffect, useState } from 'react'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { reportApi, type MonthlyReport, type YearlyReport } from '@/api/reports'
import { PieChart, Pie, Cell, BarChart, Bar, XAxis, YAxis, ResponsiveContainer, Tooltip, Legend } from 'recharts'
import { formatMoney, getYearOptions } from '@/lib/utils'

const COLORS = ['#3b82f6', '#10b981', '#f59e0b', '#ef4444', '#8b5cf6', '#ec4899', '#06b6d4', '#84cc16']

export function Reports() {
  const [monthly, setMonthly] = useState<MonthlyReport | null>(null)
  const [yearly, setYearly] = useState<YearlyReport | null>(null)
  const [year, setYear] = useState(new Date().getFullYear())
  const [month, setMonth] = useState(new Date().getMonth() + 1)
  const [loading, setLoading] = useState(true)

  const loadData = async () => {
    setLoading(true)
    try {
      const [m, y] = await Promise.all([
        reportApi.getMonthly(year, month).catch(() => null),
        reportApi.getYearly(year).catch(() => null),
      ])
      setMonthly(m)
      setYearly(y)
    } catch (e) {
      console.error(e)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => { loadData() }, [year, month])

  const monthName = `${year}年${month}月`

  if (loading) return <div className="flex justify-center py-20 text-gray-500">加载中...</div>

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h2 className="text-2xl font-bold">📈 报表中心</h2>
        <div className="flex gap-2 items-center">
          <select className="border rounded px-2 py-1" value={year} onChange={e => setYear(Number(e.target.value))}>
            {getYearOptions(5).map(y => <option key={y} value={y}>{y}年</option>)}
          </select>
          <select className="border rounded px-2 py-1" value={month} onChange={e => setMonth(Number(e.target.value))}>
            {Array.from({ length: 12 }, (_, i) => i + 1).map(m => <option key={m} value={m}>{m}月</option>)}
          </select>
        </div>
      </div>

      {/* 月度概览 */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <Card>
          <CardHeader className="pb-2"><CardTitle className="text-sm text-gray-500">月收入</CardTitle></CardHeader>
          <CardContent><div className="text-xl font-bold text-green-600">{formatMoney(monthly?.total_income || 0)}</div></CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2"><CardTitle className="text-sm text-gray-500">月支出</CardTitle></CardHeader>
          <CardContent><div className="text-xl font-bold text-red-600">{formatMoney(monthly?.total_expense || 0)}</div></CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2"><CardTitle className="text-sm text-gray-500">月结余</CardTitle></CardHeader>
          <CardContent>
            <div className={`text-xl font-bold ${(monthly?.balance || 0) >= 0 ? 'text-green-600' : 'text-red-600'}`}>
              {formatMoney(monthly?.balance || 0)}
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2"><CardTitle className="text-sm text-gray-500">{monthName}支出排名</CardTitle></CardHeader>
          <CardContent><div className="text-xl font-bold">{monthly?.by_category?.length || 0} 类</div></CardContent>
        </Card>
      </div>

      {/* 支出分类饼图 */}
      {monthly?.by_category && monthly.by_category.length > 0 && (
        <Card>
          <CardHeader><CardTitle>{monthName} 支出分类</CardTitle></CardHeader>
          <CardContent>
            <div className="grid md:grid-cols-2 gap-6">
              <div className="h-64">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={monthly.by_category}
                      dataKey="amount"
                      nameKey="category_name"
                      cx="50%"
                      cy="50%"
                      outerRadius={80}
                      label={({ category_name, percentage }) => `${category_name} ${percentage.toFixed(1)}%`}
                    >
                      {monthly.by_category.map((_, i) => (
                        <Cell key={i} fill={COLORS[i % COLORS.length]} />
                      ))}
                    </Pie>
                    <Tooltip formatter={(v: number) => formatMoney(v)} />
                  </PieChart>
                </ResponsiveContainer>
              </div>
              <div className="space-y-2">
                {monthly.by_category.map((cat, i) => (
                  <div key={cat.category_id} className="flex items-center gap-3">
                    <div className="w-3 h-3 rounded-full" style={{ backgroundColor: COLORS[i % COLORS.length] }} />
                    <span className="flex-1">{cat.category_name}</span>
                    <span className="text-gray-500">{formatMoney(cat.amount)}</span>
                    <span className="text-gray-400 text-sm">{cat.percentage.toFixed(1)}%</span>
                  </div>
                ))}
              </div>
            </div>
          </CardContent>
        </Card>
      )}

      {/* 年度趋势 */}
      {yearly?.by_month && yearly.by_month.length > 0 && (
        <Card>
          <CardHeader><CardTitle>{year}年 月度趋势</CardTitle></CardHeader>
          <CardContent>
            <div className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={yearly.by_month}>
                  <XAxis dataKey="month" tickFormatter={m => m.replace(`${year}年`, '')} />
                  <YAxis />
                  <Tooltip formatter={(v: number) => formatMoney(v)} />
                  <Legend />
                  <Bar dataKey="income" name="收入" fill="#10b981" />
                  <Bar dataKey="expense" name="支出" fill="#ef4444" />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </CardContent>
        </Card>
      )}

      {/* 年度分类 */}
      {yearly?.by_category && yearly.by_category.length > 0 && (
        <Card>
          <CardHeader><CardTitle>{year}年 支出分类</CardTitle></CardHeader>
          <CardContent>
            <div className="space-y-2">
              {yearly.by_category.map((cat, i) => (
                <div key={cat.category_name} className="flex items-center gap-3 p-2 hover:bg-gray-50 rounded">
                  <div className="w-3 h-3 rounded-full" style={{ backgroundColor: COLORS[i % COLORS.length] }} />
                  <span className="flex-1">{cat.category_name}</span>
                  <span className="text-gray-500">{formatMoney(cat.amount)}</span>
                  <span className="text-gray-400 text-sm w-12 text-right">{cat.percentage.toFixed(1)}%</span>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      )}

      {/* 空状态 */}
      {!monthly && !yearly && (
        <Card>
          <CardContent className="text-center py-12 text-gray-500">
            暂无报表数据，请先添加记账记录
          </CardContent>
        </Card>
      )}
    </div>
  )
}
