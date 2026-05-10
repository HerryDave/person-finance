import { useState, useEffect } from 'react'
import api from '@/lib/api'
import { PiggyBank, Plus, Edit2, Trash2, AlertTriangle } from 'lucide-react'

interface Budget {
  id: number
  name: string
  category_id: number | null
  category_name: string | null
  category_icon: string | null
  period: string
  amount: string
  start_date: string
  end_date: string | null
  alert_threshold: string
  note: string | null
  is_active: boolean
  spent_amount: string
  remaining_amount: string
  usage_percentage: string
  is_over_budget: boolean
}

export function Budgets() {
  const [budgets, setBudgets] = useState<Budget[]>([])
  const [showForm, setShowForm] = useState(false)
  const [editingBudget, setEditingBudget] = useState<Budget | null>(null)
  const [formData, setFormData] = useState({
    name: '',
    category_id: '',
    period: 'monthly',
    amount: '',
    start_date: new Date().toISOString().split('T')[0],
    alert_threshold: '80',
    note: ''
  })
  const [categories, setCategories] = useState<any[]>([])
  const [loading, setLoading] = useState(true)

  const fetchBudgets = async () => {
    try {
      const response = await api.get('/budgets')
      const data = response.data
      setBudgets(data.items || [])
    } catch (error) {
      console.error('Failed to fetch budgets:', error)
    } finally {
      setLoading(false)
    }
  }

  const fetchCategories = async () => {
    try {
      const response = await api.get('/categories')
      const data = response.data
      setCategories(data.items || [])
    } catch (error) {
      console.error('Failed to fetch categories:', error)
    }
  }

  useEffect(() => {
    fetchBudgets()
    fetchCategories()
  }, [])

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    try {
      const payload = {
        name: formData.name,
        category_id: formData.category_id ? parseInt(formData.category_id) : null,
        period: formData.period,
        amount: parseFloat(formData.amount),
        start_date: formData.start_date,
        alert_threshold: parseFloat(formData.alert_threshold),
        note: formData.note || null
      }

      if (editingBudget) {
        await api.put(`/budgets/${editingBudget.id}`, payload)
      } else {
        await api.post('/budgets', payload)
      }

      setShowForm(false)
      setEditingBudget(null)
      setFormData({
        name: '',
        category_id: '',
        period: 'monthly',
        amount: '',
        start_date: new Date().toISOString().split('T')[0],
        alert_threshold: '80',
        note: ''
      })
      fetchBudgets()
    } catch (error) {
      console.error('Failed to save budget:', error)
      alert('保存失败')
    }
  }

  const handleEdit = (budget: Budget) => {
    setEditingBudget(budget)
    setFormData({
      name: budget.name,
      category_id: budget.category_id?.toString() || '',
      period: budget.period,
      amount: budget.amount,
      start_date: budget.start_date,
      alert_threshold: budget.alert_threshold,
      note: budget.note || ''
    })
    setShowForm(true)
  }

  const handleDelete = async (id: number) => {
    if (!confirm('确定要删除这个预算吗？')) return
    try {
      await api.delete(`/budgets/${id}`)
      fetchBudgets()
    } catch (error) {
      console.error('Failed to delete budget:', error)
      alert('删除失败')
    }
  }

  const formatCurrency = (amount: string) => {
    return new Intl.NumberFormat('zh-CN', {
      style: 'currency',
      currency: 'CNY'
    }).format(parseFloat(amount || '0'))
  }

  const getUsageColor = (percentage: number) => {
    if (percentage >= 100) return 'bg-red-500'
    if (percentage >= 80) return 'bg-yellow-500'
    return 'bg-green-500'
  }

  if (loading) {
    return <div className="text-center py-8 text-gray-500">加载中...</div>
  }

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <h2 className="text-xl font-semibold flex items-center gap-2">
          <PiggyBank className="w-6 h-6" />
          预算管理
        </h2>
        <button
          onClick={() => {
            setEditingBudget(null)
            setFormData({
              name: '',
              category_id: '',
              period: 'monthly',
              amount: '',
              start_date: new Date().toISOString().split('T')[0],
              alert_threshold: '80',
              note: ''
            })
            setShowForm(true)
          }}
          className="flex items-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700"
        >
          <Plus className="w-4 h-4" />
          添加预算
        </button>
      </div>

      {/* Budgets List */}
      {budgets.length === 0 ? (
        <div className="text-center py-12 text-gray-500">
          <PiggyBank className="w-12 h-12 mx-auto mb-4 opacity-50" />
          <p>暂无预算，添加一个吧！</p>
        </div>
      ) : (
        <div className="grid gap-4">
          {budgets.map((budget) => {
            const usagePercent = parseFloat(budget.usage_percentage) || 0
            return (
              <div key={budget.id} className="bg-white rounded-xl p-5 shadow-sm border">
                <div className="flex items-start justify-between mb-4">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-full bg-blue-100 flex items-center justify-center">
                      <span className="text-lg">{budget.category_icon || '📦'}</span>
                    </div>
                    <div>
                      <h3 className="font-medium">{budget.name}</h3>
                      <p className="text-sm text-gray-500">
                        {budget.category_name || '总预算'} · {
                          budget.period === 'daily' ? '每日' :
                          budget.period === 'weekly' ? '每周' :
                          budget.period === 'monthly' ? '每月' : '每年'
                        }
                      </p>
                    </div>
                  </div>
                  <div className="flex gap-1">
                    <button
                      onClick={() => handleEdit(budget)}
                      className="p-1.5 text-gray-500 hover:text-blue-600 hover:bg-blue-50 rounded"
                    >
                      <Edit2 className="w-4 h-4" />
                    </button>
                    <button
                      onClick={() => handleDelete(budget.id)}
                      className="p-1.5 text-gray-500 hover:text-red-600 hover:bg-red-50 rounded"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>

                {/* Progress Bar */}
                <div className="mb-3">
                  <div className="flex justify-between text-sm mb-1">
                    <span className="text-gray-600">
                      已花费 {formatCurrency(budget.spent_amount)}
                    </span>
                    <span className={usagePercent >= 100 ? 'text-red-600 font-medium' : usagePercent >= 80 ? 'text-yellow-600 font-medium' : 'text-gray-600'}>
                      {usagePercent.toFixed(1)}%
                      {budget.is_over_budget && (
                        <AlertTriangle className="w-4 h-4 inline ml-1" />
                      )}
                    </span>
                  </div>
                  <div className="h-3 bg-gray-100 rounded-full overflow-hidden">
                    <div
                      className={`h-full ${getUsageColor(usagePercent)} rounded-full transition-all`}
                      style={{ width: `${Math.min(usagePercent, 100)}%` }}
                    />
                  </div>
                  <div className="flex justify-between text-xs text-gray-500 mt-1">
                    <span>预算: {formatCurrency(budget.amount)}</span>
                    <span className={parseFloat(budget.remaining_amount) < 0 ? 'text-red-600' : 'text-green-600'}>
                      剩余: {formatCurrency(budget.remaining_amount)}
                    </span>
                  </div>
                </div>

                {/* Period Info */}
                <div className="text-xs text-gray-400">
                  周期: {budget.start_date} ~ {budget.end_date || '至今'}
                </div>
              </div>
            )
          })}
        </div>
      )}

      {/* Form Modal */}
      {showForm && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
          <div className="bg-white rounded-xl p-6 w-full max-w-md mx-4">
            <h3 className="text-lg font-semibold mb-4">
              {editingBudget ? '编辑预算' : '添加预算'}
            </h3>
            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  预算名称
                </label>
                <input
                  type="text"
                  value={formData.name}
                  onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                  className="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                  required
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  关联分类
                </label>
                <select
                  value={formData.category_id}
                  onChange={(e) => setFormData({ ...formData, category_id: e.target.value })}
                  className="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                >
                  <option value="">不关联（总预算）</option>
                  {categories.map((cat) => (
                    <option key={cat.id} value={cat.id}>
                      {cat.icon} {cat.name}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  预算周期
                </label>
                <select
                  value={formData.period}
                  onChange={(e) => setFormData({ ...formData, period: e.target.value })}
                  className="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                >
                  <option value="daily">每日</option>
                  <option value="weekly">每周</option>
                  <option value="monthly">每月</option>
                  <option value="yearly">每年</option>
                </select>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    预算金额
                  </label>
                  <input
                    type="number"
                    step="0.01"
                    value={formData.amount}
                    onChange={(e) => setFormData({ ...formData, amount: e.target.value })}
                    className="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                    required
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    预警阈值 (%)
                  </label>
                  <input
                    type="number"
                    step="1"
                    min="0"
                    max="100"
                    value={formData.alert_threshold}
                    onChange={(e) => setFormData({ ...formData, alert_threshold: e.target.value })}
                    className="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                  />
                </div>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  开始日期
                </label>
                <input
                  type="date"
                  value={formData.start_date}
                  onChange={(e) => setFormData({ ...formData, start_date: e.target.value })}
                  className="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                  required
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  备注
                </label>
                <textarea
                  value={formData.note}
                  onChange={(e) => setFormData({ ...formData, note: e.target.value })}
                  className="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                  rows={3}
                />
              </div>
              <div className="flex gap-3 justify-end pt-2">
                <button
                  type="button"
                  onClick={() => {
                    setShowForm(false)
                    setEditingBudget(null)
                  }}
                  className="px-4 py-2 text-gray-700 hover:bg-gray-100 rounded-lg"
                >
                  取消
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700"
                >
                  保存
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  )
}
