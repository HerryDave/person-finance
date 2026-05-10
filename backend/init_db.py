#!/usr/bin/env python3
"""数据库初始化脚本 - 创建表并插入预设分类"""

import sys
import os

# 添加 backend 目录到 path
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))

from app.database import engine, SessionLocal, Base
from app.models import Account, Category, Transaction, Recurring, Budget, Reminder
from app.models.category import CategoryType


def init_db():
    """初始化数据库"""
    print("正在创建数据库表...")
    Base.metadata.create_all(bind=engine)
    print("数据库表创建完成!")
    
    db = SessionLocal()
    try:
        # 检查是否已有分类
        existing = db.query(Category).first()
        if existing:
            print("分类已存在，跳过初始化!")
            return
        
        print("正在插入预设分类...")
        
        # 支出分类
        expense_categories = [
            ("餐饮", "🍜"),
            ("交通", "🚗"),
            ("购物", "🛒"),
            ("娱乐", "🎮"),
            ("居住", "🏠"),
            ("医疗", "💊"),
            ("教育", "📚"),
            ("其他支出", "📦"),
        ]
        
        for name, icon in expense_categories:
            category = Category(
                name=name,
                type=CategoryType.EXPENSE,
                icon=icon,
                is_system=True
            )
            db.add(category)
        
        # 收入分类
        income_categories = [
            ("工资", "💰"),
            ("奖金", "🎁"),
            ("理财收益", "📈"),
            ("其他收入", "💵"),
        ]
        
        for name, icon in income_categories:
            category = Category(
                name=name,
                type=CategoryType.INCOME,
                icon=icon,
                is_system=True
            )
            db.add(category)
        
        db.commit()
        print(f"预设分类初始化完成! 共 {len(expense_categories) + len(income_categories)} 个分类")
        
    except Exception as e:
        db.rollback()
        print(f"初始化失败: {e}")
        raise
    finally:
        db.close()


if __name__ == "__main__":
    init_db()
