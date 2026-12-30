from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from app.database import engine, Base
from app.routers import auth, products, billing, returns, reports, users, settings, dashboard, stock, categories, brands

# In development, auto-create tables if they don't exist.
# Note: For production with MySQL, schema.sql is the master database schema definition,
# but having SQLAlchemy create them automatically is a nice backup.
Base.metadata.create_all(bind=engine)


def _run_lightweight_migrations():
    """Apply additive column changes that create_all() won't make on existing tables.
    Idempotent and safe to run on every startup."""
    from sqlalchemy import text, inspect
    inspector = inspect(engine)
    try:
        bill_cols = {c["name"] for c in inspector.get_columns("bills")}
        prod_cols = {c["name"]: c for c in inspector.get_columns("products")}
    except Exception:
        return  # tables not ready yet
    with engine.begin() as conn:
        if "customer_name" not in bill_cols:
            conn.execute(text("ALTER TABLE bills ADD COLUMN customer_name VARCHAR(100) NULL"))
        if "customer_phone" not in bill_cols:
            conn.execute(text("ALTER TABLE bills ADD COLUMN customer_phone VARCHAR(20) NULL"))
        size_col = prod_cols.get("size")
        if size_col is not None and "100" not in str(size_col.get("type", "")):
            conn.execute(text("ALTER TABLE products MODIFY COLUMN size VARCHAR(100) NULL"))


_run_lightweight_migrations()

app = FastAPI(
    title="Billify Backend - Sri Dhanalakshimi Silks POS",
    description="Smart Barcode Billing System Backend with FastAPI & SQLAlchemy",
    version="1.0.0"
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
