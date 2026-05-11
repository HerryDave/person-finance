import api from './api'

export interface Reminder {
  id: number
  title: string
  due_date: string
  is_completed: boolean
  note?: string
  created_at: string
  updated_at?: string
}

export const reminderApi = {
  list: async (): Promise<Reminder[]> => {
    const res = await api.get<{ items: Reminder[] }>('/reminders')
    return res.data.items
  },

  get: async (id: number): Promise<Reminder> => {
    const res = await api.get<Reminder>(`/reminders/${id}`)
    return res.data
  },

  create: async (data: {
    title: string
    due_date: string
    note?: string
  }): Promise<Reminder> => {
    const res = await api.post<Reminder>('/reminders', data)
    return res.data
  },

  update: async (id: number, data: Partial<{
    title: string
    due_date: string
    is_completed: boolean
    note?: string
  }>): Promise<Reminder> => {
    const res = await api.put<Reminder>(`/reminders/${id}`, data)
    return res.data
  },

  delete: async (id: number): Promise<void> => {
    await api.delete(`/reminders/${id}`)
  },
}
