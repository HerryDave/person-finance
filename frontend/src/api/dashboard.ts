import apiClient from './client'
import type { DashboardSummary } from '../types'

export const dashboardApi = {
  // 获取首页汇总数据
  getSummary: async (): Promise<DashboardSummary> => {
    return apiClient.get('/dashboard/summary')
  },
}
