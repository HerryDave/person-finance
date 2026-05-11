/**
 * 前端 Store 集成测试（Node.js 原生 fetch → 真实后端 API）
 * 前置条件：后端运行在 http://localhost:8000
 * 运行方式（Node 环境）：npm run test:run -- src/stores/store.integration.test.ts
 */
import { describe, it, expect, beforeEach, afterEach } from 'vitest'

const BASE = 'http://localhost:8000/api/v1'
const TS = Date.now().toString().slice(-8)

async function apiFetch(path: string, options: any = {}) {
  const res = await fetch(`${BASE}${path}`, {
    headers: { 'Content-Type': 'application/json' },
    ...options,
  })
  const text = await res.text()
  const data = text ? JSON.parse(text) : {}
  return { status: res.status, data }
}

async function cleanup(prefix: string) {
  const { data } = await apiFetch('/accounts')
  for (const acc of data.items || []) {
    if (acc.name.includes(prefix)) {
      await apiFetch(`/accounts/${acc.id}`, { method: 'DELETE' })
    }
  }
}

function fl(val: number | string): number {
  return typeof val === 'string' ? parseFloat(val) : val
}

describe('AccountStore (Direct API)', () => {
  beforeEach(async () => {
    await cleanup(`_TEST${TS}`)
  })

  it('创建并获取账户', async () => {
    const { status, data: account } = await apiFetch('/accounts', {
      method: 'POST',
      body: JSON.stringify({
        name: `测试账户_TEST${TS}`,
        type: 'asset',
        subtype: 'bank',
        initial_balance: 10000,
        note: '集成测试'
      })
    })
    expect(status).toBe(200)
    expect(account.name).toBe(`测试账户_TEST${TS}`)
    expect(account.type).toBe('asset')
    expect(fl(account.balance)).toBe(10000)

    const { data: list } = await apiFetch('/accounts')
    const found = (list.items || []).find((a: any) => a.id === account.id)
    expect(found).toBeDefined()
  })

  it('获取资产负债表摘要', async () => {
    const { status, data } = await apiFetch('/accounts/balance-summary')
    expect(status).toBe(200)
    expect('total_assets' in data).toBe(true)
    expect('total_debts' in data).toBe(true)
    expect('net_assets' in data).toBe(true)
  })

  it('获取分类列表', async () => {
    const { status, data } = await apiFetch('/categories')
    expect(status).toBe(200)
    expect(data.items.length).toBeGreaterThan(0)
    const systemCats = data.items.filter((c: any) => c.is_system)
    expect(systemCats.length).toBeGreaterThan(0)
  })

  it('删除账户', async () => {
    const { data: created } = await apiFetch('/accounts', {
      method: 'POST',
      body: JSON.stringify({ name: `待删除_TEST${TS}`, type: 'asset', subtype: 'bank', initial_balance: 100 })
    })
    const id = created.id

    const { status } = await apiFetch(`/accounts/${id}`, { method: 'DELETE' })
    expect(status).toBe(200)

    const { data: list } = await apiFetch('/accounts')
    const remaining = (list.items || []).find((a: any) => a.id === id)
    expect(remaining).toBeUndefined()
  })
})

describe('TransactionStore (Direct API)', () => {
  let testAccountId: number
  let expenseCatId: number
  let incomeCatId: number

  beforeEach(async () => {
    await cleanup(`_TX_TEST${TS}`)

    const { data: acc } = await apiFetch('/accounts', {
      method: 'POST',
      body: JSON.stringify({ name: `交易测试账户_TX_TEST${TS}`, type: 'asset', subtype: 'bank', initial_balance: 50000 })
    })
    testAccountId = acc.id

    const { data: catData } = await apiFetch('/categories')
    expenseCatId = catData.items.find((c: any) => c.type === 'expense').id
    incomeCatId = catData.items.find((c: any) => c.type === 'income').id
  })

  afterEach(async () => {
    try {
      await apiFetch(`/accounts/${testAccountId}`, { method: 'DELETE' })
    } catch {}
  })

  it('创建支出记录并更新余额', async () => {
    const { status, data: tx } = await apiFetch('/transactions', {
      method: 'POST',
      body: JSON.stringify({
        date: '2026-05-01', amount: -100, type: 'expense',
        category_id: expenseCatId, account_id: testAccountId, note: '午餐'
      })
    })
    expect(status).toBe(200)
    expect(tx.type).toBe('expense')
    expect(fl(tx.amount)).toBe(-100)

    const { data: acc } = await apiFetch(`/accounts/${testAccountId}`)
    expect(fl(acc.balance)).toBe(50000 - 100)
  })

  it('创建收入记录并更新余额', async () => {
    const { status, data: tx } = await apiFetch('/transactions', {
      method: 'POST',
      body: JSON.stringify({
        date: '2026-05-02', amount: 5000, type: 'income',
        category_id: incomeCatId, account_id: testAccountId, note: '工资'
      })
    })
    expect(status).toBe(200)
    expect(tx.type).toBe('income')
    expect(fl(tx.amount)).toBe(5000)

    const { data: acc } = await apiFetch(`/accounts/${testAccountId}`)
    expect(fl(acc.balance)).toBe(50000 + 5000)
  })

  it('删除交易记录并还原余额', async () => {
    const { data: tx } = await apiFetch('/transactions', {
      method: 'POST',
      body: JSON.stringify({
        date: '2026-05-01', amount: -200, type: 'expense',
        category_id: expenseCatId, account_id: testAccountId
      })
    })

    const { status } = await apiFetch(`/transactions/${tx.id}`, { method: 'DELETE' })
    expect(status).toBe(200)

    const { data: acc } = await apiFetch(`/accounts/${testAccountId}`)
    expect(fl(acc.balance)).toBe(50000)
  })

  it('筛选交易记录', async () => {
    await apiFetch('/transactions', {
      method: 'POST',
      body: JSON.stringify({ date: '2026-05-01', amount: -100, type: 'expense', category_id: expenseCatId, account_id: testAccountId })
    })
    await apiFetch('/transactions', {
      method: 'POST',
      body: JSON.stringify({ date: '2026-05-01', amount: 5000, type: 'income', category_id: incomeCatId, account_id: testAccountId })
    })

    const { status, data } = await apiFetch('/transactions?type=expense')
    expect(status).toBe(200)
    expect((data.items || []).every((t: any) => t.type === 'expense')).toBe(true)
  })
})
