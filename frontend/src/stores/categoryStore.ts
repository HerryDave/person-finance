import { create } from 'zustand'
import type { Category } from '../types'
import { categoryApi, CategoryCreate, CategoryUpdate } from '../api/categories'

interface CategoryState {
  categories: Category[]
  loading: boolean
  error: string | null

  // Actions
  fetchCategories: () => Promise<void>
  createCategory: (data: CategoryCreate) => Promise<void>
  updateCategory: (id: number, data: CategoryUpdate) => Promise<void>
  deleteCategory: (id: number) => Promise<void>
  clearError: () => void

  // 辅助方法
  getCategoriesByType: (type: 'income' | 'expense') => Category[]
}

export const useCategoryStore = create<CategoryState>((set, get) => ({
  categories: [],
  loading: false,
  error: null,

  fetchCategories: async () => {
    set({ loading: true, error: null })
    try {
      const categories = await categoryApi.getCategories()
      set({ categories, loading: false })
    } catch (error: any) {
      set({ error: error.message || '获取分类列表失败', loading: false })
    }
  },

  createCategory: async (data: CategoryCreate) => {
    set({ loading: true, error: null })
    try {
      await categoryApi.createCategory(data)
      await get().fetchCategories()
    } catch (error: any) {
      set({ error: error.message || '创建分类失败', loading: false })
      throw error
    }
  },

  updateCategory: async (id: number, data: CategoryUpdate) => {
    set({ loading: true, error: null })
    try {
      await categoryApi.updateCategory(id, data)
      await get().fetchCategories()
    } catch (error: any) {
      set({ error: error.message || '更新分类失败', loading: false })
      throw error
    }
  },

  deleteCategory: async (id: number) => {
    set({ loading: true, error: null })
    try {
      await categoryApi.deleteCategory(id)
      await get().fetchCategories()
    } catch (error: any) {
      set({ error: error.message || '删除分类失败', loading: false })
      throw error
    }
  },

  clearError: () => set({ error: null }),

  getCategoriesByType: (type) => {
    return get().categories.filter((c) => c.type === type)
  },
}))
