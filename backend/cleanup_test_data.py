#!/usr/bin/env python3
"""清理测试垃圾数据"""
import sys
import os
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))

from app.database import SessionLocal
from app.models.transaction import Transaction
from app.models.account import Account
from app.models.category import Category
from app.models.goal import Goal
from app.models.budget import Budget
from app.models.reminder import Reminder
from app.models.investment import Investment
from app.models.recurring import Recurring

def cleanup():
    db = SessionLocal()
    try:
        # 清理测试账户
        test_accounts = db.query(Account).filter(
            Account.name.like('%_TEST%') | Account.name.like('%测试%')
        ).all()
        print(f"找到 {len(test_accounts)} 个测试账户")
        for acc in test_accounts:
            print(f"  删除: {acc.name} (id={acc.id})")
            db.delete(acc)

        # 清理测试分类（非系统分类中含"测试"的）
        test_cats = db.query(Category).filter(
            Category.is_system == False,
            Category.name.like('%测试%')
        ).all()
        print(f"找到 {len(test_cats)} 个测试分类")
        for c in test_cats:
            print(f"  删除: {c.name} (id={c.id})")
            db.delete(c)

        # 清理包含 E2E/Playwright 关键字的数据
        e2e_keywords = ['E2E', 'Playwright', '浏览器', '浏览器更新']

        for kw in e2e_keywords:
            tx = db.query(Transaction).filter(Transaction.note.like(f'%{kw}%')).all()
            print(f"找到 {len(tx)} 条含 '{kw}' 的交易")
            for t in tx:
                print(f"  删除交易 id={t.id}, note={t.note}")
                db.delete(t)

        db.commit()

        # 统计
        print(f"\n清理后统计:")
        print(f"  账户: {db.query(Account).count()}")
        print(f"  交易: {db.query(Transaction).count()}")
        print(f"  分类: {db.query(Category).count()}")
        print(f"  目标: {db.query(Goal).count()}")
        print(f"  预算: {db.query(Budget).count()}")
        print(f"  提醒: {db.query(Reminder).count()}")
        print(f"  投资: {db.query(Investment).count()}")
        print(f"  周期: {db.query(Recurring).count()}")

    except Exception as e:
        db.rollback()
        print(f"错误: {e}")
        raise
    finally:
        db.close()

if __name__ == "__main__":
    cleanup()
