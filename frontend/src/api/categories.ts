import apiClient from './client'
import type { Category } from '../types'

export interface CategoryCreate {
  name: string
  type: 'income' | 'expense'
  icon: string
}

export interface CategoryUpdate extends Partial<CategoryCreate> {}

export const categoryApi = {
  // 获取分类列表
  getCategories: async (): Promise<Category[]> => {
    return apiClient.get('/categories')
  },

  // 创建分类
  createCategory: async (data: CategoryCreate): Promise<Category> => {
    return apiClient.post('/categories', data)
  },

  // 更新分类
  updateCategory: async (id: number, data: CategoryUpdate): Promise<Category> => {
    return apiClient.put(`/categories/${id}`, data)
  },

  // 删除分类
  deleteCategory: async (id: number): Promise<void> => {
    return apiClient.delete(`/categories/${id}`)
  },
}
