import logging
from contextlib import asynccontextmanager
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from sqlalchemy import text, inspect
from app.database import engine, Base
from app.routers import auth, products, billing, returns, reports, users, settings, dashboard, stock, categories, brands

logger = logging.getLogger("billify")


def _run_lightweight_migrations():
    """Apply additive column changes that create_all() won't make on existing tables.
    Idempotent and safe to run on every startup."""
    inspector = inspect(engine)
    bill_cols = {c["name"] for c in inspector.get_columns("bills")}
    prod_cols = {c["name"]: c for c in inspector.get_columns("products")}
    with engine.begin() as conn:
        if "customer_name" not in bill_cols:
            conn.execute(text("ALTER TABLE bills ADD COLUMN customer_name VARCHAR(100) NULL"))
        if "customer_phone" not in bill_cols:
            conn.execute(text("ALTER TABLE bills ADD COLUMN customer_phone VARCHAR(20) NULL"))
        size_col = prod_cols.get("size")
        if size_col is not None and "100" not in str(size_col.get("type", "")):
            conn.execute(text("ALTER TABLE products MODIFY COLUMN size VARCHAR(100) NULL"))


@asynccontextmanager
async def lifespan(app: FastAPI):
    # Don't crash module import on serverless platforms (e.g. Vercel) if the DB
    # isn't configured yet or is temporarily unreachable during cold start.
    try:
        Base.metadata.create_all(bind=engine)
        _run_lightweight_migrations()
    except Exception as exc:
        logger.warning("Database initialization skipped/failed during startup: %s", exc)
    yield


app = FastAPI(
    title="Billify Backend - Sri Dhanalakshimi Silks POS",
    description="Smart Barcode Billing System Backend with FastAPI & SQLAlchemy",
    version="1.0.0",
    lifespan=lifespan,
)

# Enable CORS for frontend integration
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"], # In production, restrict this to the frontend URL
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Include Routers
app.include_router(auth.router, prefix="/api")
app.include_router(products.router, prefix="/api")
app.include_router(billing.router, prefix="/api")
app.include_router(returns.router, prefix="/api")
app.include_router(reports.router, prefix="/api")
app.include_router(users.router, prefix="/api")
app.include_router(settings.router, prefix="/api")
app.include_router(dashboard.router, prefix="/api")
app.include_router(stock.router, prefix="/api")
app.include_router(categories.router, prefix="/api")
app.include_router(brands.router, prefix="/api")

@app.get("/")
def read_root():
    return {
        "status": "online",
        "app": "Billify API",
        "client": "Sri Dhanalakshimi Silks"
    }


@app.get("/api/health")
def health_check():
    try:
        with engine.connect() as conn:
            conn.execute(text("SELECT 1"))
        return {"status": "ok", "database": "connected"}
    except Exception as exc:
        return {"status": "error", "database": "unreachable", "detail": str(exc)}
