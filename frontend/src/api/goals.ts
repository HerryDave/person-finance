import api from './api'

export interface Goal {
  id: number
  name: string
  target_amount: number
  current_amount: number
  deadline?: string
  note?: string
  is_active: boolean
  created_at: string
  updated_at?: string
}

export const goalApi = {
  list: async (): Promise<Goal[]> => {
    const res = await api.get('/goals')
    const data = res.data as any
    return Array.isArray(data) ? data : data.items || []
  },
  get: async (id: number): Promise<Goal> => {
    const res = await api.get<Goal>(`/goals/${id}`)
    return res.data
  },
  create: async (data: {
    name: string
    target_amount: number
    current_amount?: number
    deadline?: string
    note?: string
  }): Promise<Goal> => {
    const res = await api.post<Goal>('/goals', data)
    return res.data
  },
  update: async (id: number, data: Partial<{
    name: string
    target_amount: number
    current_amount: number
    deadline?: string
    note?: string
    is_active: boolean
  }>): Promise<Goal> => {
    const res = await api.put<Goal>(`/goals/${id}`, data)
    return res.data
  },
  delete: async (id: number): Promise<void> => {
    await api.delete(`/goals/${id}`)
  },
}
