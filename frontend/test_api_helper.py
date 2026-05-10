"""
前端 API 工具函数
"""
import httpx
from decimal import Decimal

BASE_URL = "http://localhost:8000/api/v1"


def create_test_account(name: str, acc_type: str = "asset", initial_balance: float = 10000):
    client = httpx.Client(base_url=BASE_URL, timeout=10)
    resp = client.post("/accounts", json={
        "name": name, "type": acc_type, "subtype": "bank", "initial_balance": initial_balance
    })
    client.close()
    if resp.status_code == 200:
        return resp.json()["id"]
    return None


def create_test_transaction(account_id: int, category_id: int, amount: float, tx_type: str = "expense"):
    client = httpx.Client(base_url=BASE_URL, timeout=10)
    resp = client.post("/transactions", json={
        "date": "2026-05-01",
        "amount": amount,
        "type": tx_type,
        "category_id": category_id,
        "account_id": account_id,
        "note": "test"
    })
    client.close()
    return resp.status_code == 200


def cleanup_test_data():
    """清理测试产生的数据"""
    client = httpx.Client(base_url=BASE_URL, timeout=10)
    # 清理账户
    resp = client.get("/accounts")
    if resp.status_code == 200:
        for acc in resp.json()["items"]:
            if "test" in acc["name"].lower():
                # 先删除关联交易
                tx_resp = client.get("/transactions", params={"account_id": acc["id"]})
                if tx_resp.status_code == 200:
                    for tx in tx_resp.json()["items"]:
                        if tx["account_id"] == acc["id"]:
                            client.delete(f"/transactions/{tx['id']}")
                client.delete(f"/accounts/{acc['id']}")
    # 清理自定义分类
    resp = client.get("/categories")
    if resp.status_code == 200:
        for cat in resp.json()["items"]:
            if not cat["is_system"] and "test" in cat["name"].lower():
                client.delete(f"/categories/{cat['id']}")
    client.close()
