"""
个人理财系统 - 后端 API 测试
金额约定：收入为正数，支出为负数
"""
import pytest
import httpx
from decimal import Decimal
import time

BASE_URL = "http://localhost:8000/api/v1"

# 生成唯一后缀，避免测试间数据冲突
TS = str(int(time.time()))[-6:]


class TestAccountsAPI:
    """账户管理 API 测试"""

    @pytest.fixture(autouse=True)
    def setup(self):
        """每个测试前清理测试数据"""
        self.client = httpx.Client(base_url=BASE_URL, timeout=10.0)
        resp = self.client.get("/accounts")
        if resp.status_code == 200:
            for acc in resp.json()["items"]:
                if f"_TEST{TS}" in acc["name"]:
                    self.client.delete(f"/accounts/{acc['id']}")
        yield
        self.client.close()

    def test_create_asset_account(self):
        """测试创建资产账户"""
        payload = {
            "name": f"测试银行卡_TEST{TS}",
            "type": "asset",
            "subtype": "bank",
            "initial_balance": 10000,
            "note": "测试账户"
        }
        resp = self.client.post("/accounts", json=payload)
        assert resp.status_code == 200, f"创建失败: {resp.text}"
        data = resp.json()
        assert data["name"] == payload["name"]
        assert data["type"] == "asset"
        assert data["subtype"] == "bank"
        assert float(data["initial_balance"]) == 10000
        assert float(data["balance"]) == float(data["initial_balance"])
        assert data["is_active"] is True

    def test_create_debt_account(self):
        """测试创建负债账户（信用卡）"""
        payload = {
            "name": f"测试信用卡_TEST{TS}",
            "type": "debt",
            "subtype": "credit_card",
            "initial_balance": -5000,
            "note": "测试负债"
        }
        resp = self.client.post("/accounts", json=payload)
        assert resp.status_code == 200
        data = resp.json()
        assert data["type"] == "debt"
        assert float(data["balance"]) == -5000

    def test_list_accounts(self):
        """测试获取账户列表"""
        self.test_create_asset_account()
        resp = self.client.get("/accounts")
        assert resp.status_code == 200
        data = resp.json()
        assert "items" in data
        assert "total" in data
        assert data["total"] >= 1

    def test_get_balance_summary(self):
        """测试资产负债表摘要"""
        self.test_create_asset_account()
        resp = self.client.get("/accounts/balance-summary")
        assert resp.status_code == 200
        data = resp.json()
        assert "total_assets" in data
        assert "total_debts" in data
        assert "net_assets" in data
        assert float(data["total_assets"]) >= 10000

    def test_get_single_account(self):
        """测试获取单个账户"""
        payload = {
            "name": f"测试单个账户_TEST{TS}", "type": "asset", "subtype": "bank", "initial_balance": 5000
        }
        resp = self.client.post("/accounts", json=payload)
        acc_id = resp.json()["id"]
        resp = self.client.get(f"/accounts/{acc_id}")
        assert resp.status_code == 200
        data = resp.json()
        assert data["id"] == acc_id

    def test_update_account(self):
        """测试更新账户"""
        payload = {"name": f"测试更新_TEST{TS}", "type": "asset", "subtype": "bank", "initial_balance": 1000}
        resp = self.client.post("/accounts", json=payload)
        acc_id = resp.json()["id"]
        resp = self.client.put(f"/accounts/{acc_id}", json={"name": f"修改后的_TEST{TS}", "note": "新备注"})
        assert resp.status_code == 200
        data = resp.json()
        assert data["name"] == f"修改后的_TEST{TS}"
        assert data["note"] == "新备注"

    def test_delete_account(self):
        """测试删除账户"""
        payload = {"name": f"测试删除_TEST{TS}", "type": "asset", "subtype": "bank", "initial_balance": 100}
        resp = self.client.post("/accounts", json=payload)
        acc_id = resp.json()["id"]
        resp = self.client.delete(f"/accounts/{acc_id}")
        assert resp.status_code == 200
        resp2 = self.client.get(f"/accounts/{acc_id}")
        assert resp2.status_code == 404

    def test_get_nonexistent_account(self):
        """测试获取不存在的账户"""
        resp = self.client.get("/accounts/99999")
        assert resp.status_code == 404

    def test_create_account_invalid_type(self):
        """测试创建无效类型的账户"""
        payload = {"name": f"测试_TEST{TS}", "type": "invalid", "subtype": "bank", "initial_balance": 0}
        resp = self.client.post("/accounts", json=payload)
        assert resp.status_code in [400, 422]


class TestCategoriesAPI:
    """分类管理 API 测试"""

    @pytest.fixture(autouse=True)
    def setup(self):
        self.client = httpx.Client(base_url=BASE_URL, timeout=10.0)
        yield
        self.client.close()

    def test_list_categories(self):
        """测试获取分类列表"""
        resp = self.client.get("/categories")
        assert resp.status_code == 200
        data = resp.json()
        assert "items" in data
        assert "total" in data

    def test_create_custom_category_expense(self):
        """测试创建自定义支出分类"""
        payload = {"name": f"测试支出分类{TS}", "type": "expense", "icon": "🍜"}
        resp = self.client.post("/categories", json=payload)
        assert resp.status_code == 200, f"创建失败: {resp.text}"
        data = resp.json()
        assert data["name"] == payload["name"]
        assert data["type"] == "expense"
        assert data["icon"] == "🍜"
        assert data["is_system"] is False

    def test_create_custom_category_income(self):
        """测试创建自定义收入分类"""
        payload = {"name": f"测试收入分类{TS}", "type": "income", "icon": "💰"}
        resp = self.client.post("/categories", json=payload)
        assert resp.status_code == 200, f"创建失败: {resp.text}"
        data = resp.json()
        assert data["type"] == "income"

    def test_update_custom_category(self):
        """测试更新自定义分类"""
        # 先创建
        create_resp = self.client.post("/categories", json={
            "name": f"待修改分类{TS}", "type": "expense", "icon": "🍜"
        })
        cat_id = create_resp.json()["id"]
        # 再更新
        resp = self.client.put(f"/categories/{cat_id}", json={"name": f"修改后分类{TS}", "icon": "🎮"})
        assert resp.status_code == 200, f"更新失败: {resp.status_code} {resp.text}"
        data = resp.json()
        assert data["name"] == f"修改后分类{TS}"
        assert data["icon"] == "🎮"

    def test_delete_custom_category(self):
        """测试删除自定义分类"""
        create_resp = self.client.post("/categories", json={
            "name": f"待删除分类{TS}", "type": "expense", "icon": "🍜"
        })
        cat_id = create_resp.json()["id"]
        resp = self.client.delete(f"/categories/{cat_id}")
        assert resp.status_code == 200

    def test_system_category_cannot_delete(self):
        """测试系统内置分类不能删除"""
        resp = self.client.get("/categories")
        categories = resp.json()["items"]
        system_cat = next((c for c in categories if c["is_system"]), None)
        if system_cat:
            resp = self.client.delete(f"/categories/{system_cat['id']}")
            assert resp.status_code == 400


class TestTransactionsAPI:
    """收支记录 API 测试
    金额约定：收入为正数，支出为负数
    """

    @pytest.fixture(autouse=True)
    def setup(self):
        self.client = httpx.Client(base_url=BASE_URL, timeout=10.0)
        # 创建测试账户（每次都创建新的，测试后不清理，让下一个测试用同一个账户）
        resp = self.client.post("/accounts", json={
            "name": f"交易测试账户_TEST{TS}", "type": "asset", "subtype": "bank", "initial_balance": 50000
        })
        self.test_account_id = resp.json()["id"]
        # 获取系统分类
        resp = self.client.get("/categories")
        cats = resp.json()["items"]
        self.expense_cat = next((c for c in cats if c["type"] == "expense"), cats[0])
        self.income_cat = next((c for c in cats if c["type"] == "income"), cats[0])
        yield
        self.client.close()

    def test_create_expense_transaction(self):
        """测试创建支出记录（金额为负数）"""
        payload = {
            "date": "2026-05-01",
            "amount": -100.50,
            "type": "expense",
            "category_id": self.expense_cat["id"],
            "account_id": self.test_account_id,
            "note": "午餐"
        }
        resp = self.client.post("/transactions", json=payload)
        assert resp.status_code == 200, f"创建失败: {resp.text}"
        data = resp.json()
        assert float(data["amount"]) == -100.50
        assert data["type"] == "expense"
        assert data["note"] == "午餐"
        # 账户余额减少：50000 + (-100.50) = 49899.50
        acc_resp = self.client.get(f"/accounts/{self.test_account_id}")
        assert float(acc_resp.json()["balance"]) == 50000 - 100.50

    def test_create_income_transaction(self):
        """测试创建收入记录（金额为正数）"""
        # 先记录当前余额
        acc_before = self.client.get(f"/accounts/{self.test_account_id}")
        balance_before = float(acc_before.json()["balance"])

        payload = {
            "date": "2026-05-02",
            "amount": 5000,
            "type": "income",
            "category_id": self.income_cat["id"],
            "account_id": self.test_account_id,
            "note": "工资"
        }
        resp = self.client.post("/transactions", json=payload)
        assert resp.status_code == 200
        data = resp.json()
        assert float(data["amount"]) == 5000
        assert data["type"] == "income"
        # 账户余额增加：当前余额 + 5000
        acc_resp = self.client.get(f"/accounts/{self.test_account_id}")
        assert float(acc_resp.json()["balance"]) == balance_before + 5000

    def test_list_transactions(self):
        """测试获取交易列表"""
        self.test_create_expense_transaction()
        resp = self.client.get("/transactions")
        assert resp.status_code == 200
        data = resp.json()
        assert "items" in data
        assert "total" in data
        assert "page" in data
        assert "page_size" in data

    def test_filter_transactions_by_type(self):
        """测试按类型筛选交易"""
        self.test_create_expense_transaction()
        self.test_create_income_transaction()
        resp = self.client.get("/transactions", params={"type": "expense"})
        assert resp.status_code == 200
        data = resp.json()
        for item in data["items"]:
            assert item["type"] == "expense"

    def test_filter_transactions_by_date_range(self):
        """测试按日期范围筛选"""
        self.test_create_expense_transaction()
        resp = self.client.get("/transactions", params={"start_date": "2026-05-01", "end_date": "2026-05-01"})
        assert resp.status_code == 200
        data = resp.json()
        for item in data["items"]:
            assert item["date"] == "2026-05-01"

    def test_pagination(self):
        """测试分页"""
        for i in range(3):
            self.client.post("/transactions", json={
                "date": f"2026-05-0{i+1}",
                "amount": -10 * (i + 1),
                "type": "expense",
                "category_id": self.expense_cat["id"],
                "account_id": self.test_account_id
            })
        resp = self.client.get("/transactions", params={"page": 1, "page_size": 2})
        assert resp.status_code == 200
        data = resp.json()
        assert len(data["items"]) == 2
        assert data["page"] == 1
        assert data["page_size"] == 2

    def test_update_transaction(self):
        """测试更新交易记录"""
        # 创建一个新账户专门用于这个测试
        acc_resp = self.client.post("/accounts", json={
            "name": f"更新测试账户_TEST{TS}", "type": "asset", "subtype": "bank", "initial_balance": 20000
        })
        acc_id = acc_resp.json()["id"]
        tx_resp = self.client.post("/transactions", json={
            "date": "2026-05-01", "amount": -100,
            "type": "expense", "category_id": self.expense_cat["id"],
            "account_id": acc_id, "note": "午餐"
        })
        tx_id = tx_resp.json()["id"]
        resp = self.client.put(f"/transactions/{tx_id}", json={"note": "修改后的备注", "amount": -200})
        assert resp.status_code == 200, f"更新失败: {resp.status_code} {resp.text}"
        data = resp.json()
        assert data["note"] == "修改后的备注"
        assert float(data["amount"]) == -200

    def test_delete_transaction(self):
        """测试删除交易记录（余额还原）"""
        # 创建一个新账户专门用于这个测试
        acc_resp = self.client.post("/accounts", json={
            "name": f"删除测试账户_TEST{TS}", "type": "asset", "subtype": "bank", "initial_balance": 30000
        })
        acc_id = acc_resp.json()["id"]
        tx_resp = self.client.post("/transactions", json={
            "date": "2026-05-01", "amount": -100,
            "type": "expense", "category_id": self.expense_cat["id"],
            "account_id": acc_id
        })
        tx_id = tx_resp.json()["id"]
        resp = self.client.delete(f"/transactions/{tx_id}")
        assert resp.status_code == 200
        # 验证余额已恢复
        acc_resp = self.client.get(f"/accounts/{acc_id}")
        assert float(acc_resp.json()["balance"]) == 30000

    def test_transaction_without_note(self):
        """测试不带备注的交易"""
        payload = {
            "date": "2026-05-03",
            "amount": -50,
            "type": "expense",
            "category_id": self.expense_cat["id"],
            "account_id": self.test_account_id
        }
        resp = self.client.post("/transactions", json=payload)
        assert resp.status_code == 200
        data = resp.json()
        assert data["note"] is None


class TestDashboardAPI:
    """仪表盘 API 测试"""

    @pytest.fixture(autouse=True)
    def setup(self):
        self.client = httpx.Client(base_url=BASE_URL, timeout=10.0)
        yield
        self.client.close()

    def test_dashboard_summary(self):
        """测试仪表盘汇总数据"""
        resp = self.client.get("/dashboard/summary")
        assert resp.status_code == 200, f"失败: {resp.status_code} {resp.text}"
        data = resp.json()
        assert "today_expense" in data
        assert "month_income" in data
        assert "month_expense" in data
        assert "net_assets" in data
        assert "total_assets" in data
        assert "total_debts" in data
        assert "accounts" in data
        assert "trend" in data

    def test_health_check(self):
        """测试健康检查"""
        client = httpx.Client(base_url="http://localhost:8000", timeout=10.0)
        resp = client.get("/health")
        assert resp.status_code == 200
        data = resp.json()
        assert data.get("status") == "ok" or "ok" in str(data).lower()
        client.close()


class TestAPIIntegration:
    """端到端集成测试"""

    @pytest.fixture(autouse=True)
    def setup(self):
        self.client = httpx.Client(base_url=BASE_URL, timeout=10.0)
        yield
        self.client.close()

    def test_full_workflow(self):
        """完整工作流：创建账户→创建分类→收支记录→查看报表"""
        suffix = f"_集成{TS}"
        # 1. 创建账户
        resp = self.client.post("/accounts", json={
            "name": f"集成测试账户{suffix}", "type": "asset", "subtype": "bank", "initial_balance": 10000
        })
        assert resp.status_code == 200
        account_id = resp.json()["id"]

        # 2. 创建收入分类
        resp = self.client.post("/categories", json={
            "name": f"集成测试收入{suffix}", "type": "income", "icon": "💰"
        })
        assert resp.status_code == 200
        income_cat_id = resp.json()["id"]

        # 3. 创建支出分类
        resp = self.client.post("/categories", json={
            "name": f"集成测试支出{suffix}", "type": "expense", "icon": "🍜"
        })
        assert resp.status_code == 200
        expense_cat_id = resp.json()["id"]

        # 4. 记一笔收入
        resp = self.client.post("/transactions", json={
            "date": "2026-05-01", "amount": 5000, "type": "income",
            "category_id": income_cat_id, "account_id": account_id, "note": "工资"
        })
        assert resp.status_code == 200

        # 5. 记一笔支出
        resp = self.client.post("/transactions", json={
            "date": "2026-05-01", "amount": -200, "type": "expense",
            "category_id": expense_cat_id, "account_id": account_id, "note": "午餐"
        })
        assert resp.status_code == 200

        # 6. 验证账户余额：10000 + 5000 - 200 = 14800
        resp = self.client.get(f"/accounts/{account_id}")
        assert float(resp.json()["balance"]) == 14800

        # 7. 验证报表数据
        resp = self.client.get("/dashboard/summary")
        assert resp.status_code == 200

        # 8. 清理：先删除关联交易
        resp = self.client.get("/transactions")
        for tx in resp.json()["items"]:
            if tx["category_id"] in [income_cat_id, expense_cat_id]:
                self.client.delete(f"/transactions/{tx['id']}")

        # 9. 删除分类
        self.client.delete(f"/categories/{income_cat_id}")
        self.client.delete(f"/categories/{expense_cat_id}")

        # 10. 删除账户
        resp = self.client.delete(f"/accounts/{account_id}")
        assert resp.status_code == 200
