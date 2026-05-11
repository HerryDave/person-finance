import { useEffect, useState } from 'react'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { goalApi, type Goal } from '@/api/goals'
import { formatMoney, getProgressColor, daysBetween } from '@/lib/utils'

export function Goals() {
  const [goals, setGoals] = useState<Goal[]>([])
  const [loading, setLoading] = useState(true)
  const [showForm, setShowForm] = useState(false)
  const [editingId, setEditingId] = useState<number | null>(null)
  const [form, setForm] = useState({
    name: '',
    target_amount: '',
    current_amount: '',
    deadline: '',
    note: '',
  })

  const loadData = async () => {
    try {
      const list = await goalApi.list()
      setGoals(list)
    } catch (e) {
      console.error(e)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => { loadData() }, [])

  const resetForm = () => {
    setForm({ name: '', target_amount: '', current_amount: '', deadline: '', note: '' })
    setEditingId(null)
    setShowForm(false)
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    try {
      const data = {
        name: form.name,
        target_amount: Number(form.target_amount),
        current_amount: form.current_amount ? Number(form.current_amount) : 0,
        deadline: form.deadline || undefined,
        note: form.note || undefined,
      }
      if (editingId) {
        await goalApi.update(editingId, data)
      } else {
        await goalApi.create(data)
      }
      resetForm()
      loadData()
    } catch (e) {
      console.error(e)
    }
  }

  const handleEdit = (goal: Goal) => {
    setForm({
      name: goal.name,
      target_amount: String(goal.target_amount),
      current_amount: String(goal.current_amount),
      deadline: goal.deadline || '',
      note: goal.note || '',
    })
    setEditingId(goal.id)
    setShowForm(true)
  }

  const handleDelete = async (id: number) => {
    if (!confirm('确认删除？')) return
    try {
      await goalApi.delete(id)
      loadData()
    } catch (e) {
      console.error(e)
    }
  }

  const getProgress = (goal: Goal) => {
    if (goal.target_amount === 0) return 0
    return Math.min(100, (goal.current_amount / goal.target_amount) * 100)
  }

  const getDaysLeft = (deadline?: string) => {
    if (!deadline) return null
    return daysBetween(new Date(), deadline)
  }

  if (loading) return <div className="flex justify-center py-20 text-gray-500">加载中...</div>

  const activeGoals = goals.filter(g => g.is_active)
  const completedGoals = goals.filter(g => !g.is_active)

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h2 className="text-2xl font-bold">🎯 财务目标</h2>
        <Button onClick={() => setShowForm(true)}>新增目标</Button>
      </div>

      {/* 进行中的目标 */}
      <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-4">
        {activeGoals.length === 0 ? (
          <div className="col-span-full text-center py-8 text-gray-500">暂无进行中的目标</div>
        ) : (
          activeGoals.map((goal) => {
            const percent = getProgress(goal)
            const daysLeft = getDaysLeft(goal.deadline)
            const remaining = goal.target_amount - goal.current_amount

            return (
              <Card key={goal.id} className="relative overflow-hidden">
                <CardHeader className="pb-2">
                  <div className="flex items-start justify-between">
                    <CardTitle className="text-lg">{goal.name}</CardTitle>
                    <span className="text-2xl">{percent >= 100 ? '🎉' : '🎯'}</span>
                  </div>
                </CardHeader>
                <CardContent className="space-y-4">
                  {/* 进度条 */}
                  <div className="space-y-1">
                    <div className="flex justify-between text-sm text-gray-500">
                      <span>{formatMoney(goal.current_amount)}</span>
                      <span>{percent.toFixed(1)}%</span>
                    </div>
                    <div className="h-3 bg-gray-200 rounded-full overflow-hidden">
                      <div
                        className={`h-full transition-all ${getProgressColor(percent)}`}
                        style={{ width: `${percent}%` }}
                      />
                    </div>
                    <div className="text-sm text-gray-500 text-right">
                      目标: {formatMoney(goal.target_amount)}
                    </div>
                  </div>

                  {/* 剩余金额 */}
                  <div className="text-center py-2 bg-gray-50 rounded">
                    <div className="text-sm text-gray-500">还需</div>
                    <div className="text-lg font-bold text-blue-600">
                      {remaining > 0 ? formatMoney(remaining) : '已达成！'}
                    </div>
                  </div>

                  {/* 截止日期 */}
                  {daysLeft !== null && (
                    <div className={`text-center py-1 rounded ${daysLeft < 0 ? 'bg-red-50 text-red-600' : daysLeft <= 7 ? 'bg-yellow-50 text-yellow-600' : 'bg-gray-50 text-gray-600'}`}>
                      <span className="text-sm">
                        {daysLeft < 0 ? `已逾期 ${Math.abs(daysLeft)} 天` : `剩余 ${daysLeft} 天`}
                      </span>
                      <span className="text-xs ml-2">{goal.deadline}</span>
                    </div>
                  )}

                  {/* 备注 */}
                  {goal.note && (
                    <div className="text-sm text-gray-500 truncate">{goal.note}</div>
                  )}

                  {/* 操作 */}
                  <div className="flex gap-2 pt-2">
                    <Button size="sm" variant="outline" className="flex-1" onClick={() => handleEdit(goal)}>编辑</Button>
                    <Button size="sm" variant="destructive" onClick={() => handleDelete(goal.id)}>删除</Button>
                  </div>
                </CardContent>
              </Card>
            )
          })
        )}
      </div>

      {/* 已完成的目标 */}
      {completedGoals.length > 0 && (
        <div>
          <h3 className="text-lg font-semibold mb-3 text-gray-600">✅ 已完成目标</h3>
          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-4">
            {completedGoals.map((goal) => {
              const percent = getProgress(goal)

              return (
                <Card key={goal.id} className="opacity-60">
                  <CardHeader className="pb-2">
                    <div className="flex items-start justify-between">
                      <CardTitle className="text-lg line-through">{goal.name}</CardTitle>
                      <span className="text-2xl">✅</span>
                    </div>
                  </CardHeader>
                  <CardContent className="space-y-3">
                    <div className="space-y-1">
                      <div className="flex justify-between text-sm text-gray-500">
                        <span>{formatMoney(goal.current_amount)}</span>
                        <span>{percent.toFixed(1)}%</span>
                      </div>
                      <div className="h-2 bg-gray-200 rounded-full overflow-hidden">
                        <div className="h-full bg-green-500" style={{ width: `${percent}%` }} />
                      </div>
                      <div className="text-sm text-gray-500 text-right">
                        目标: {formatMoney(goal.target_amount)}
                      </div>
                    </div>
                    {goal.deadline && (
                      <div className="text-sm text-gray-500">
                        完成于: {goal.updated_at || goal.deadline}
                      </div>
                    )}
                    <div className="flex gap-2 pt-2">
                      <Button size="sm" variant="outline" className="flex-1" onClick={() => handleEdit(goal)}>编辑</Button>
                      <Button size="sm" variant="destructive" onClick={() => handleDelete(goal.id)}>删除</Button>
                    </div>
                  </CardContent>
                </Card>
              )
            })}
          </div>
        </div>
      )}

      {/* 弹窗表单 */}
      {showForm && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
          <div className="bg-white rounded-lg p-6 w-full max-w-md">
            <h3 className="text-lg font-bold mb-4">{editingId ? '编辑目标' : '新增目标'}</h3>
            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label className="block text-sm font-medium mb-1">目标名称</label>
                <Input value={form.name} onChange={e => setForm({ ...form, name: e.target.value })} placeholder="如：购买汽车" required />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium mb-1">目标金额</label>
                  <Input type="number" step="any" value={form.target_amount} onChange={e => setForm({ ...form, target_amount: e.target.value })} placeholder="100000" required />
                </div>
                <div>
                  <label className="block text-sm font-medium mb-1">当前金额</label>
                  <Input type="number" step="any" value={form.current_amount} onChange={e => setForm({ ...form, current_amount: e.target.value })} placeholder="0" />
                </div>
              </div>
              <div>
                <label className="block text-sm font-medium mb-1">截止日期（可选）</label>
                <Input type="date" value={form.deadline} onChange={e => setForm({ ...form, deadline: e.target.value })} />
              </div>
              <div>
                <label className="block text-sm font-medium mb-1">备注（可选）</label>
                <Input value={form.note} onChange={e => setForm({ ...form, note: e.target.value })} placeholder="可选备注" />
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
