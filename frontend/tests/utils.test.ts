/**
 * 前端类型 & 工具函数测试
 */
import { describe, it, expect } from 'vitest'
import { cn } from '@/lib/utils'

describe('utils', () => {
  describe('cn()', () => {
    it('合并类名', () => {
      expect(cn('foo', 'bar')).toBe('foo bar')
    })

    it('clsx 不过滤重复类名（保留原始行为）', () => {
      // clsx 保留原始字符串，不做去重
      expect(cn('foo foo', 'bar')).toBe('foo foo bar')
    })

    it('处理条件类名', () => {
      const flag = true
      expect(cn('foo', flag && 'bar')).toBe('foo bar')
      expect(cn('foo', false && 'bar')).toBe('foo')
    })

    it('处理 undefined 和 null', () => {
      expect(cn('foo', undefined, null, 'bar')).toBe('foo bar')
    })

    it('处理对象类名', () => {
      expect(cn('foo', { bar: true, baz: false })).toBe('foo bar')
    })
  })
})
