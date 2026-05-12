/**
 * 共享工具函数
 */
import { clsx, type ClassValue } from 'clsx'
import { twMerge } from 'tailwind-merge'

/**
 * 合并 Tailwind 类名
 */
export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
}

/**
 * 格式化货币金额
 */
export function formatMoney(amount: number, currency = 'CNY'): string {
  return new Intl.NumberFormat('zh-CN', {
    style: 'currency',
    currency,
    minimumFractionDigits: 2,
  }).format(amount)
}

/**
 * 格式化价格（支持4位小数，用于成本价）
 */
export function formatPrice(amount: number): string {
  return new Intl.NumberFormat('zh-CN', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 4,
  }).format(amount)
}

/**
 * 格式化日期
 */
export function formatDate(date: string | Date, format: 'full' | 'short' | 'month' = 'short'): string {
  const d = typeof date === 'string' ? new Date(date) : date

  if (format === 'full') {
    return d.toLocaleDateString('zh-CN', {
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
    })
  }

  if (format === 'month') {
    return `${d.getFullYear()}年${d.getMonth() + 1}月`
  }

  // short: 5/10
  return `${d.getMonth() + 1}/${d.getDate()}`
}

/**
 * 计算日期差（天）
 */
export function daysBetween(start: string | Date, end: string | Date): number {
  const s = typeof start === 'string' ? new Date(start) : start
  const e = typeof end === 'string' ? new Date(end) : end
  return Math.ceil((e.getTime() - s.getTime()) / (1000 * 60 * 60 * 24))
}

/**
 * 动态生成年份选项（当前年往前5年）
 */
export function getYearOptions(count = 5): number[] {
  const currentYear = new Date().getFullYear()
  return Array.from({ length: count }, (_, i) => currentYear - i)
}

/**
 * 动态生成月份选项
 */
export const MONTH_OPTIONS = Array.from({ length: 12 }, (_, i) => ({
  value: i + 1,
  label: `${i + 1}月`,
}))

/**
 * 进度条颜色
 */
export function getProgressColor(percent: number): string {
  if (percent >= 100) return 'bg-green-500'
  if (percent >= 70) return 'bg-blue-500'
  if (percent >= 40) return 'bg-yellow-500'
  return 'bg-red-500'
}

/**
 * 进度百分比（防越界）
 */
export function clampProgress(value: number, max: number): number {
  if (max === 0) return 0
  return Math.min(100, (value / max) * 100)
}

/**
 * 复制文本到剪贴板
 */
export async function copyToClipboard(text: string): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(text)
    return true
  } catch {
    return false
  }
}
