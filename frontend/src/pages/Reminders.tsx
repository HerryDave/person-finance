import { useEffect, useState } from 'react'
import { reminderApi, type Reminder } from '@/api/reminders'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { Table, TableHeader, TableBody, TableRow, TableHead, TableCell } from '@/components/ui/table'
import { Plus, Pencil, Trash2, Bell } from 'lucide-react'

export function Reminders() {
  const [reminders, setReminders] = useState<Reminder[]>([])
  const [loading, setLoading] = useState(true)
  const [dialogOpen, setDialogOpen] = useState(false)
  const [editingId, setEditingId] = useState<number | null>(null)
  const [deleteConfirmId, setDeleteConfirmId] = useState<number | null>(null)
  const [formData, setFormData] = useState({
    title: '',
    due_date: '',
    note: '',
  })

  useEffect(() => {
    fetchReminders()
  }, [])

  const fetchReminders = async () => {
    try {
      const data = await reminderApi.list()
      setReminders(data)
    } catch (e) {
      console.error(e)
    } finally {
      setLoading(false)
    }
  }

  const isOverdue = (dueDate: string, isCompleted: boolean) => {
    if (isCompleted) return false
    return new Date(dueDate) < new Date(new Date().toDateString())
  }

  const handleSubmit = async () => {
    try {
      if (editingId) {
        await reminderApi.update(editingId, formData)
      } else {
        await reminderApi.create(formData)
      }
      setDialogOpen(false)
      resetForm()
      fetchReminders()
    } catch (e) {
      console.error(e)
    }
  }

  const handleEdit = (reminder: Reminder) => {
    setEditingId(reminder.id)
    setFormData({
      title: reminder.title,
      due_date: reminder.due_date.split('T')[0],
      note: reminder.note || '',
    })
    setDialogOpen(true)
  }

  const handleDelete = async (id: number) => {
    try {
      await reminderApi.delete(id)
      setDeleteConfirmId(null)
      fetchReminders()
    } catch (e) {
      console.error(e)
    }
  }

  const handleToggleComplete = async (reminder: Reminder) => {
    try {
      await reminderApi.update(reminder.id, { is_completed: !reminder.is_completed })
      fetchReminders()
    } catch (e) {
      console.error(e)
    }
  }

  const resetForm = () => {
    setEditingId(null)
    setFormData({
      title: '',
      due_date: '',
      note: '',
    })
  }

  const openCreateDialog = () => {
    resetForm()
    setDialogOpen(true)
  }

  const upcomingReminders = reminders.filter(r => !r.is_completed)
  const overdueReminders = upcomingReminders.filter(r => isOverdue(r.due_date, r.is_completed))
  const todayReminders = upcomingReminders.filter(r => {
    const due = new Date(r.due_date).toDateString()
    const today = new Date().toDateString()
    return due === today
  })
  const futureReminders = upcomingReminders.filter(r => {
    const due = new Date(r.due_date)
    const today = new Date()
    today.setHours(0, 0, 0, 0)
    due.setHours(0, 0, 0, 0)
    return due > today
  })
  const completedReminders = reminders.filter(r => r.is_completed)

  const formatDate = (dateStr: string) => {
    const date = new Date(dateStr)
    return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`
  }

  const renderReminderSection = (
    title: string,
    items: Reminder[],
    emptyText: string,
    highlightOverdue = false
  ) => (
    <Card>
      <CardHeader>
        <CardTitle>{title} ({items.length})</CardTitle>
      </CardHeader>
      <CardContent>
        {items.length === 0 ? (
          <div className="text-center py-4 text-gray-500">{emptyText}</div>
        ) : (
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead className="w-10"></TableHead>
                <TableHead>标题</TableHead>
                <TableHead>截止日期</TableHead>
                <TableHead>备注</TableHead>
                <TableHead className="w-24">操作</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {items.map(reminder => (
                <TableRow
                  key={reminder.id}
                  className={highlightOverdue && isOverdue(reminder.due_date, reminder.is_completed) ? 'bg-red-50' : ''}
                >
                  <TableCell>
                    <input
                      type="checkbox"
                      checked={reminder.is_completed}
                      onChange={() => handleToggleComplete(reminder)}
                      className="w-4 h-4 rounded border-gray-300"
                    />
                  </TableCell>
                  <TableCell className={`font-medium ${reminder.is_completed ? 'line-through text-gray-400' : ''}`}>
                    {reminder.title}
                  </TableCell>
                  <TableCell className={highlightOverdue && isOverdue(reminder.due_date, reminder.is_completed) ? 'text-red-600 font-semibold' : ''}>
                    {formatDate(reminder.due_date)}
                    {highlightOverdue && isOverdue(reminder.due_date, reminder.is_completed) && (
                      <span className="ml-2 text-xs text-red-600 font-normal">(已逾期)</span>
                    )}
                  </TableCell>
                  <TableCell className="text-gray-500">{reminder.note || '-'}</TableCell>
                  <TableCell>
                    <div className="flex gap-1">
                      <Button variant="ghost" size="icon" onClick={() => handleEdit(reminder)}>
                        <Pencil className="w-4 h-4" />
                      </Button>
                      <Button variant="ghost" size="icon" onClick={() => setDeleteConfirmId(reminder.id)}>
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
  )

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="text-gray-500">加载中...</div>
      </div>
    )
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h2 className="text-2xl font-bold">⏰ 提醒</h2>
        <Button onClick={openCreateDialog}>
          <Plus className="w-4 h-4 mr-2" />
          新增提醒
        </Button>
      </div>

      {reminders.length === 0 ? (
        <Card>
          <CardContent className="flex flex-col items-center justify-center py-12">
            <Bell className="w-12 h-12 text-gray-300 mb-4" />
            <p className="text-gray-500 mb-4">暂无提醒</p>
            <Button onClick={openCreateDialog}>
              <Plus className="w-4 h-4 mr-2" />
              创建第一个提醒
            </Button>
          </CardContent>
        </Card>
      ) : (
        <>
          {/* 统计卡片 */}
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
            <Card>
              <CardHeader className="pb-2">
                <CardTitle className="text-sm font-medium text-gray-500">已逾期</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold text-red-600">
                  {overdueReminders.length}
                </div>
              </CardContent>
            </Card>
            <Card>
              <CardHeader className="pb-2">
                <CardTitle className="text-sm font-medium text-gray-500">今日待办</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold text-orange-600">
                  {todayReminders.length}
                </div>
              </CardContent>
            </Card>
            <Card>
              <CardHeader className="pb-2">
                <CardTitle className="text-sm font-medium text-gray-500">即将到来</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold text-blue-600">
                  {futureReminders.length}
                </div>
              </CardContent>
            </Card>
            <Card>
              <CardHeader className="pb-2">
                <CardTitle className="text-sm font-medium text-gray-500">已完成</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold text-green-600">
                  {completedReminders.length}
                </div>
              </CardContent>
            </Card>
          </div>

          {/* 逾期提醒 */}
          {overdueReminders.length > 0 && renderReminderSection('已逾期', overdueReminders, '', true)}

          {/* 今日待办 */}
          {todayReminders.length > 0 && renderReminderSection('今日待办', todayReminders, '')}

          {/* 即将到来 */}
          {futureReminders.length > 0 && renderReminderSection('即将到来', futureReminders, '')}

          {/* 已完成 */}
          {completedReminders.length > 0 && renderReminderSection('已完成', completedReminders, '')}
        </>
      )}

      {/* 新增/编辑对话框 */}
      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{editingId ? '编辑提醒' : '新增提醒'}</DialogTitle>
          </DialogHeader>
          <div className="space-y-4 py-4">
            <div>
              <label className="block text-sm font-medium mb-1">标题</label>
              <Input
                value={formData.title}
                onChange={e => setFormData({ ...formData, title: e.target.value })}
                placeholder="例如：还信用卡"
              />
            </div>
            <div>
              <label className="block text-sm font-medium mb-1">截止日期</label>
              <Input
                type="date"
                value={formData.due_date}
                onChange={e => setFormData({ ...formData, due_date: e.target.value })}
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
              <Button onClick={handleSubmit} disabled={!formData.title || !formData.due_date}>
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
          <p className="py-4">确定要删除这个提醒吗？此操作不可撤销。</p>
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
