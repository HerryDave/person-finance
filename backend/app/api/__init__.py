from .accounts import router as accounts_router
from .categories import router as categories_router
from .transactions import router as transactions_router
from .dashboard import router as dashboard_router
from .recurrings import router as recurrings_router
from .investments import router as investments_router
from .goals import router as goals_router
from .budgets import router as budgets_router
from .reminders import router as reminders_router
from .reports import router as reports_router

__all__ = [
    "accounts_router", "categories_router", "transactions_router",
    "dashboard_router", "recurrings_router", "investments_router",
    "goals_router", "budgets_router", "reminders_router", "reports_router"
]
