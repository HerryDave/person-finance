import os
from pathlib import Path

class Settings:
    PROJECT_NAME: str = "PersonFinance"
    VERSION: str = "1.0.0"
    API_V1_PREFIX: str = "/api/v1"
    
    # 使用 backend 目录作为基准，确保数据库路径正确
    BASE_DIR: Path = Path(__file__).resolve().parent.parent.parent
    DATA_DIR: Path = BASE_DIR / "data"
    
    # 确保数据库路径相对于 backend 目录
    DATABASE_URL: str = f"sqlite:///{DATA_DIR / 'person_finance.db'}"
    
    @property
    def DATABASE_URL_ASYNC(self) -> str:
        # SQLite async 需要特殊处理
        return self.DATABASE_URL.replace("sqlite://", "sqlite+aiosqlite://")

settings = Settings()

# 确保数据目录存在
os.makedirs(settings.DATA_DIR, exist_ok=True)
