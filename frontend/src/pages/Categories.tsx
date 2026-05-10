import { useEffect, useState } from 'react'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Select } from '@/components/ui/select'
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { Plus, Pencil, Trash2, Tag } from 'lucide-react'
import { useCategoryStore } from '@/stores/categoryStore'
import type { Category, CategoryType } from '@/types'

// 常用图标列表
const ICON_LIST = [
  '🍜', '🚗', '🛒', '🎮', '🏠', '💊', '📚', '📦',
  '💰', '🎁', '📈', '💵', '☕', '🍺', '🎬', '✈️',
  '💪', '🎓', '🛠️', '🎵', '📱', '👔', '🧸', '🌸',
]

export function Categories() {
  const {
    categories,
    loading,
    error,
    fetchCategories,
    createCategory,
    updateCategory,
    deleteCategory,
    clearError,
  } = useCategoryStore()

  const [dialogOpen, setDialogOpen] = useState(false)
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false)
  const [editingCategory, setEditingCategory] = useState<Category | null>(null)
  const [deletingCategory, setDeletingCategory] = useState<Category | null>(null)

  // Form state
  const [formData, setFormData] = useState({
    name: '',
    type: 'expense' as CategoryType,
    icon: '📦',
  })

  useEffect(() => {
    fetchCategories()
  }, [])

  const expenseCategories = categories.filter((c) => c.type === 'expense')
  const incomeCategories = categories.filter((c) => c.type === 'income')

  const handleOpenDialog = (category?: Category) => {
    if (category) {
      setEditingCategory(category)
      setFormData({
        name: category.name,
        type: category.type,
        icon: category.icon,
      })
    } else {
      setEditingCategory(null)
      setFormData({
        name: '',
        type: 'expense',
        icon: '📦',
      })
    }
    setDialogOpen(true)
    clearError()
  }

  const handleCloseDialog = () => {
    setDialogOpen(false)
    setEditingCategory(null)
    clearError()
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    try {
      if (editingCategory) {
        await updateCategory(editingCategory.id, formData)
      } else {
        await createCategory(formData)
      }
      handleCloseDialog()
    } catch (error) {
      // Error is handled by store
    }
  }

  const handleDelete = async () => {
    if (deletingCategory) {
      try {
        await deleteCategory(deletingCategory.id)
        setDeleteDialogOpen(false)
        setDeletingCategory(null)
      } catch (error) {
        // Error is handled by store
      }
    }
  }

  const handleTypeChange = (type: CategoryType) => {
    setFormData({
      ...formData,
      type,
      icon: type === 'expense' ? '📦' : '💰',
    })
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h2 className="text-2xl font-bold">分类管理</h2>
        <Button onClick={() => handleOpenDialog()}>
          <Plus className="w-4 h-4 mr-2" />
          新增分类
        </Button>
      </div>

      {error && (
        <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded">
          {error}
        </div>
      )}

      {/* 支出分类 */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <span className="text-red-500">📉</span>
            支出分类
          </CardTitle>
        </CardHeader>
        <CardContent>
          {loading && categories.length === 0 ? (
            <div className="text-center py-8 text-gray-500">加载中...</div>
          ) : expenseCategories.length === 0 ? (
            <div className="text-center py-8 text-gray-500">暂无支出分类</div>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>图标</TableHead>
                  <TableHead>分类名称</TableHead>
                  <TableHead>类型</TableHead>
                  <TableHead className="text-right">操作</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {expenseCategories.map((category) => (
                  <TableRow key={category.id}>
                    <TableCell>
                      <span className="text-2xl">{category.icon}</span>
                    </TableCell>
                    <TableCell className="font-medium">{category.name}</TableCell>
                    <TableCell>
                      {category.is_system ? (
                        <span className="text-xs bg-gray-100 text-gray-600 px-2 py-1 rounded">
                          系统内置
                        </span>
                      ) : (
                        <span className="text-xs bg-blue-100 text-blue-600 px-2 py-1 rounded">
                          自定义
                        </span>
                      )}
                    </TableCell>
                    <TableCell className="text-right">
                      {category.is_system ? (
                        <span className="text-gray-400 text-sm px-2">不可编辑</span>
                      ) : (
                        <>
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => handleOpenDialog(category)}
                          >
                            <Pencil className="w-4 h-4" />
                          </Button>
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => {
                              setDeletingCategory(category)
                              setDeleteDialogOpen(true)
                            }}
                          >
                            <Trash2 className="w-4 h-4 text-red-500" />
                          </Button>
                        </>
                      )}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>

      {/* 收入分类 */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <span className="text-green-500">📈</span>
            收入分类
          </CardTitle>
        </CardHeader>
        <CardContent>
          {loading && categories.length === 0 ? (
            <div className="text-center py-8 text-gray-500">加载中...</div>
          ) : incomeCategories.length === 0 ? (
            <div className="text-center py-8 text-gray-500">暂无收入分类</div>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>图标</TableHead>
                  <TableHead>分类名称</TableHead>
                  <TableHead>类型</TableHead>
                  <TableHead className="text-right">操作</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {incomeCategories.map((category) => (
                  <TableRow key={category.id}>
                    <TableCell>
                      <span className="text-2xl">{category.icon}</span>
                    </TableCell>
                    <TableCell className="font-medium">{category.name}</TableCell>
                    <TableCell>
                      {category.is_system ? (
                        <span className="text-xs bg-gray-100 text-gray-600 px-2 py-1 rounded">
                          系统内置
                        </span>
                      ) : (
                        <span className="text-xs bg-blue-100 text-blue-600 px-2 py-1 rounded">
                          自定义
                        </span>
                      )}
                    </TableCell>
                    <TableCell className="text-right">
                      {category.is_system ? (
                        <span className="text-gray-400 text-sm px-2">不可编辑</span>
                      ) : (
                        <>
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => handleOpenDialog(category)}
                          >
                            <Pencil className="w-4 h-4" />
                          </Button>
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => {
                              setDeletingCategory(category)
                              setDeleteDialogOpen(true)
                            }}
                          >
                            <Trash2 className="w-4 h-4 text-red-500" />
                          </Button>
                        </>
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
            <DialogTitle>{editingCategory ? '编辑分类' : '新增分类'}</DialogTitle>
          </DialogHeader>
          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block text-sm font-medium mb-1">分类名称</label>
              <Input
                value={formData.name}
                onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                placeholder="请输入分类名称"
                required
              />
            </div>

            <div>
              <label className="block text-sm font-medium mb-1">分类类型</label>
              <Select
                value={formData.type}
                onChange={e => setFormData({ ...formData, type: e.target.value as CategoryType })}
              >
                <option value="expense">支出</option>
                <option value="income">收入</option>
              </Select>
            </div>

            <div>
              <label className="block text-sm font-medium mb-2">选择图标</label>
              <div className="grid grid-cols-8 gap-2">
                {ICON_LIST.map((icon) => (
                  <button
                    key={icon}
                    type="button"
                    onClick={() => setFormData({ ...formData, icon })}
                    className={`text-2xl p-2 rounded hover:bg-gray-100 transition-colors ${
                      formData.icon === icon ? 'bg-blue-100 ring-2 ring-blue-500' : ''
                    }`}
                  >
                    {icon}
                  </button>
                ))}
              </div>
            </div>

            <div className="flex justify-end gap-2 pt-4">
              <Button type="button" variant="outline" onClick={handleCloseDialog}>
                取消
              </Button>
              <Button type="submit" disabled={loading}>
                {loading ? '保存中...' : '保存'}
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>

      {/* 删除确认对话框 */}
      <Dialog open={deleteDialogOpen} onOpenChange={setDeleteDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>确认删除</DialogTitle>
          </DialogHeader>
          <p className="py-4">
            确定要删除分类 <strong>{deletingCategory?.name}</strong> 吗？
            {deletingCategory && !deletingCategory.is_system && (
              <span className="block text-sm text-gray-500 mt-1">
                删除后，使用该分类的记账记录将变为"未分类"。
              </span>
            )}
          </p>
          <div className="flex justify-end gap-2">
            <Button variant="outline" onClick={() => setDeleteDialogOpen(false)}>
              取消
            </Button>
            <Button variant="destructive" onClick={handleDelete} disabled={loading}>
              {loading ? '删除中...' : '删除'}
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  )
}
