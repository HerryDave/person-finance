import { useEffect, useState } from 'react'
import { useAccountStore } from '@/stores/accountStore'
import { categoryApi } from '@/api'
import { Card, CardContent } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Select } from '@/components/ui/select'
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { Table, TableHeader, TableBody, TableRow, TableHead, TableCell } from '@/components/ui/table'
import { Plus, Pencil, Trash2, Lock } from 'lucide-react'
import type { Category } from '@/types'

const EMOJI_OPTIONS = [
  '🍜', '🚗', '🛒', '🎮', '🏠', '💊', '📚', '📦',
  '💰', '🎁', '📈', '💵', '☕', '🍕', '👕', '✈️',
  '🎬', '🎵', '💪', '🏥', '📱', '🛠️', '🎓', '💼',
]

export function Categories() {
  const { categories, fetchCategories } = useAccountStore()
  const [dialogOpen, setDialogOpen] = useState(false)
  const [editingId, setEditingId] = useState<number | null>(null)
  const [deleteConfirmId, setDeleteConfirmId] = useState<number | null>(null)
  const [formData, setFormData] = useState({
    name: '',
    type: 'expense' as 'income' | 'expense',
    icon: '📦',
  })
  const [activeTab, setActiveTab] = useState<'expense' | 'income'>('expense')

  useEffect(() => {
    fetchCategories()
  }, [])

  const handleSubmit = async () => {
    try {
      if (editingId) {
        await categoryApi.update(editingId, formData)
      } else {
        await categoryApi.create(formData)
      }
      setDialogOpen(false)
      resetForm()
      fetchCategories()
    } catch (e) {
      console.error(e)
    }
  }

  const handleEdit = (category: Category) => {
    setEditingId(category.id)
    setFormData({
      name: category.name,
      type: category.type,
      icon: category.icon,
    })
    setDialogOpen(true)
  }

  const handleDelete = async (id: number) => {
    try {
      await categoryApi.delete(id)
      setDeleteConfirmId(null)
      fetchCategories()
    } catch (e) {
      console.error(e)
    }
  }

  const resetForm = () => {
    setEditingId(null)
    setFormData({
      name: '',
      type: 'expense',
      icon: '📦',
    })
  }

  const filteredCategories = categories.filter(c => c.type === activeTab)

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h2 className="text-2xl font-bold">分类管理</h2>
        <Button onClick={() => { resetForm(); setDialogOpen(true) }}>
          <Plus className="w-4 h-4 mr-2" />
          新增分类
        </Button>
      </div>

      {/* 分类标签切换 */}
      <div className="flex gap-2">
        <Button
          variant={activeTab === 'expense' ? 'default' : 'outline'}
          onClick={() => setActiveTab('expense')}
        >
          支出分类
        </Button>
        <Button
          variant={activeTab === 'income' ? 'default' : 'outline'}
          onClick={() => setActiveTab('income')}
        >
          收入分类
        </Button>
      </div>

      {/* 分类列表 */}
      <Card>
        <CardContent className="p-0">
          {filteredCategories.length === 0 ? (
            <div className="text-center py-8 text-gray-500">暂无{activeTab === 'expense' ? '支出' : '收入'}分类</div>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>图标</TableHead>
                  <TableHead>名称</TableHead>
                  <TableHead>类型</TableHead>
                  <TableHead>系统内置</TableHead>
                  <TableHead>操作</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filteredCategories.map(category => (
                  <TableRow key={category.id}>
                    <TableCell className="text-2xl">{category.icon}</TableCell>
                    <TableCell className="font-medium">{category.name}</TableCell>
                    <TableCell>{category.type === 'income' ? '收入' : '支出'}</TableCell>
                    <TableCell>
                      {category.is_system ? (
                        <span className="inline-flex items-center gap-1 text-gray-500 text-sm">
                          <Lock className="w-3 h-3" />
                          系统内置
                        </span>
                      ) : (
                        <span className="text-green-600 text-sm">自定义</span>
                      )}
                    </TableCell>
                    <TableCell>
                      {!category.is_system && (
                        <div className="flex gap-2">
                          <Button variant="ghost" size="icon" onClick={() => handleEdit(category)}>
                            <Pencil className="w-4 h-4" />
                          </Button>
                          <Button variant="ghost" size="icon" onClick={() => setDeleteConfirmId(category.id)}>
                            <Trash2 className="w-4 h-4 text-red-500" />
                          </Button>
                        </div>
                      )}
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
            <DialogTitle>{editingId ? '编辑分类' : '新增分类'}</DialogTitle>
          </DialogHeader>
          <div className="space-y-4 py-4">
            <div>
              <label className="block text-sm font-medium mb-1">类型</label>
              <Select
                value={formData.type}
                onChange={e => setFormData({ ...formData, type: e.target.value as 'income' | 'expense' })}
                disabled={!!editingId}
              >
                <option value="expense">支出</option>
                <option value="income">收入</option>
              </Select>
            </div>
            <div>
              <label className="block text-sm font-medium mb-1">名称</label>
              <Input
                value={formData.name}
                onChange={e => setFormData({ ...formData, name: e.target.value })}
                placeholder="例如：餐饮"
              />
            </div>
            <div>
              <label className="block text-sm font-medium mb-1">图标</label>
              <div className="grid grid-cols-8 gap-2">
                {EMOJI_OPTIONS.map(emoji => (
                  <button
                    key={emoji}
                    type="button"
                    onClick={() => setFormData({ ...formData, icon: emoji })}
                    className={`text-2xl p-2 rounded hover:bg-gray-100 ${
                      formData.icon === emoji ? 'bg-blue-100 ring-2 ring-blue-500' : ''
                    }`}
                  >
                    {emoji}
                  </button>
                ))}
              </div>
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
          <p className="py-4">确定要删除这个分类吗？</p>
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