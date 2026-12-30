"""
Billify DB bootstrap + seed script.

Creates the `billify_db` database (if missing), creates all tables via SQLAlchemy
models, and seeds default users (with REAL bcrypt hashes), clothing products,
and shop settings.

Run from the backend folder (D:\\Billify\\backend), with the venv active:
    python seed.py
"""
import ssl
from urllib.parse import urlparse
import pymysql
from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker

from app.database import settings, Base, _get_connect_args
from app import models
from app.auth import get_password_hash


def ensure_database():
    """Create the billify_db schema if it does not exist, using raw pymysql."""
    url = settings.DATABASE_URL
    parsed = urlparse(url.replace("mysql+pymysql://", "http://", 1))
    user = parsed.username
    password = parsed.password or ""
    host = parsed.hostname
    port = parsed.port or 3306
    dbname = (parsed.path or "").lstrip("/")

    connect_kwargs = dict(host=host, port=port, user=user, password=password)
    if "tidbcloud.com" in (host or "").lower():
        connect_kwargs["ssl"] = ssl.create_default_context()

    conn = pymysql.connect(**connect_kwargs)
    try:
        with conn.cursor() as cur:
            cur.execute(
                f"CREATE DATABASE IF NOT EXISTS {dbname} "
                "CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci"
            )
        conn.commit()
        print(f"[ok] database '{dbname}' is ready ({host}:{port})")
    finally:
        conn.close()


def seed():
    ensure_database()

    engine = create_engine(
        settings.DATABASE_URL,
        pool_pre_ping=True,
        connect_args=_get_connect_args(settings.DATABASE_URL),
    )
    Base.metadata.create_all(bind=engine)
    print("[ok] tables created")

    # --- Lightweight migrations (add columns that create_all won't add) ------
    from sqlalchemy import text, inspect
    inspector = inspect(engine)
    existing_bill_cols = {c["name"] for c in inspector.get_columns("bills")}
    with engine.begin() as conn:
        if "customer_name" not in existing_bill_cols:
            conn.execute(text("ALTER TABLE bills ADD COLUMN customer_name VARCHAR(100) NULL"))
            print("[ok] migration: bills.customer_name added")
        if "customer_phone" not in existing_bill_cols:
            conn.execute(text("ALTER TABLE bills ADD COLUMN customer_phone VARCHAR(20) NULL"))
            print("[ok] migration: bills.customer_phone added")

        # Widen products.size so multiple sizes can be stored (e.g. "S, M, L, XL").
        size_col = next((c for c in inspector.get_columns("products") if c["name"] == "size"), None)
        if size_col is not None and "100" not in str(size_col.get("type", "")):
            conn.execute(text("ALTER TABLE products MODIFY COLUMN size VARCHAR(100) NULL"))
            print("[ok] migration: products.size widened to VARCHAR(100)")

    SessionLocal = sessionmaker(bind=engine)
    db = SessionLocal()
    try:
        # --- Users -----------------------------------------------------------
        default_users = [
            ("admin", "admin@123", "Administrator", "Admin"),
            ("cashier", "cashier123", "Cashier User", "Cashier"),
        ]
        for username, pw, full_name, role in default_users:
            u = db.query(models.User).filter(models.User.username == username).first()
            if not u:
                db.add(models.User(
                    username=username,
                    password_hash=get_password_hash(pw),
                    full_name=full_name,
                    role=role,
                    status="Active",
                ))
                print(f"[ok] user created: {username} / {pw}")
            else:
                print(f"[skip] user exists: {username}")

        # --- Settings --------------------------------------------------------
        if not db.query(models.Setting).first():
            db.add(models.Setting(id=1))
            print("[ok] settings seeded")

        # --- Products --------------------------------------------------------
        seed_products = [
            ("Kanchipuram Pure Silk Saree", "Saree", "Dhanalakshimi", "Free Size", "Maroon & Gold", 8500.00, "SILK8500", 50),
            ("Banarasi Silk Saree", "Saree", "Dhanalakshimi", "Free Size", "Royal Blue", 6500.00, "BANARASI65", 30),
            ("Designer Cotton Saree", "Saree", "Local Craft", "Free Size", "Green & Yellow", 1800.00, "COTTON180", 100),
            ("Premium Linen Shirt", "Shirt", "Louis Philippe", "L", "White", 2499.00, "SHIRT9901", 45),
            ("Classic Slim Fit Denim", "Garments", "Levi's", "32", "Dark Blue", 3200.00, "DENIM3200", 60),
            ("Kids Silk Dhoti Set", "Kids", "Dhanalakshimi", "24", "Cream", 1200.00, "KIDS1200", 25),
        ]
        for name, cat, brand, size, color, price, barcode, stock in seed_products:
            exists = db.query(models.Product).filter(
                models.Product.barcode_number == barcode
            ).first()
            if not exists:
                db.add(models.Product(
                    name=name, category=cat, brand=brand, size=size, color=color,
                    selling_price=price, barcode_number=barcode,
                    status="Active", stock_quantity=stock,
                ))
                print(f"[ok] product seeded: {name} ({barcode})")

        db.commit()

        # --- Categories ------------------------------------------------------
        seed_categories = ["Saree", "Shirt", "Pants", "Garments", "Kids", "Dhoti", "Blouse", "Kurta", "Leggings"]
        for cname in seed_categories:
            if not db.query(models.Category).filter(models.Category.name == cname).first():
                db.add(models.Category(name=cname, status="Active"))
                print(f"[ok] category seeded: {cname}")

        # --- Brands (from existing products + a few common ones) -------------
        brand_names = set(["Dhanalakshimi", "Local Craft", "Louis Philippe", "Levi's", "Raymond", "Pothys", "RmKV"])
        for p in db.query(models.Product).all():
            if p.brand:
                brand_names.add(p.brand)
        for bname in brand_names:
            if not db.query(models.Brand).filter(models.Brand.name == bname).first():
                db.add(models.Brand(name=bname, status="Active"))
        db.commit()
        print(f"[ok] categories & brands seeded")

        # --- Backfill opening stock ledger for products with no movements ----
        admin = db.query(models.User).filter(models.User.username == "admin").first()
        for p in db.query(models.Product).all():
            has_movement = db.query(models.StockMovement).filter(
                models.StockMovement.product_id == p.id
            ).first()
            if not has_movement and p.stock_quantity is not None:
                db.add(models.StockMovement(
                    product_id=p.id,
                    change_type="Opening",
                    quantity_change=p.stock_quantity,
                    stock_before=0,
                    stock_after=p.stock_quantity,
                    reason="Opening stock (backfill)",
                    user_id=admin.id if admin else None,
                ))
                print(f"[ok] opening ledger entry for {p.name}")
        db.commit()

        print("\n[done] Seed complete. Login with  admin / admin123  or  cashier / cashier123")
    except Exception as e:
        db.rollback()
        print("[error]", repr(e))
        raise
    finally:
        db.close()


if __name__ == "__main__":
    seed()
