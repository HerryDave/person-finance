import os
from pathlib import Path

class Settings:
    PROJECT_NAME: str = "PersonFinance"
    VERSION: str = "1.0.0"
    API_V1_PREFIX: str = "/api/v1"
    
    # 使用 backend 目录作为基准，确保数据库路径正确
    BASE_DIR: Path = Path(__file__).resolve().parent.parent.parent
    DATA_DIR: Path = BASE_DIR / "data"
    
    # MySQL
    DATABASE_URL: str = "mysql+pymysql://financeuser:344J6dq2XJcx7Z4xnqV6vA@localhost:3306/person_finance?charset=utf8mb4"

settings = Settings()

# 确保数据目录存在
os.makedirs(settings.DATA_DIR, exist_ok=True)
