from sqlalchemy import Column, Integer, String, Numeric, Enum, ForeignKey, DateTime, JSON
from sqlalchemy.orm import relationship
import datetime
from app.database import Base

# Store timestamps in India Standard Time (the shop's local time) so bills,
# stock movements, etc. display the actual local clock time instead of UTC.
IST = datetime.timezone(datetime.timedelta(hours=5, minutes=30))

def ist_now():
    # Return a naive datetime holding the current IST wall-clock time.
    return datetime.datetime.now(IST).replace(tzinfo=None)

class User(Base):
    __tablename__ = "users"

    id = Column(Integer, primary_key=True, index=True)
    username = Column(String(50), unique=True, nullable=False, index=True)
    password_hash = Column(String(255), nullable=False)
    full_name = Column(String(100), nullable=False)
    role = Column(Enum("Admin", "Cashier"), default="Cashier", nullable=False)
    status = Column(Enum("Active", "Inactive"), default="Active", nullable=False)
    created_at = Column(DateTime, default=ist_now)

    bills = relationship("Bill", back_populates="user")
    returns = relationship("Return", back_populates="user")


class Product(Base):
    __tablename__ = "products"

    id = Column(Integer, primary_key=True, index=True)
    name = Column(String(255), nullable=False, index=True)
    category = Column(String(100), nullable=False, index=True)
    brand = Column(String(100), nullable=True)
    size = Column(String(100), nullable=True)
    color = Column(String(50), nullable=True)
    selling_price = Column(Numeric(10, 2), nullable=False)
    barcode_number = Column(String(100), unique=True, nullable=False, index=True)
    status = Column(Enum("Active", "Inactive"), default="Active", nullable=False)
    stock_quantity = Column(Integer, default=0, nullable=False)
    created_at = Column(DateTime, default=ist_now)


class Bill(Base):
    __tablename__ = "bills"

    id = Column(Integer, primary_key=True, index=True)
    bill_number = Column(String(50), unique=True, nullable=False, index=True)
    subtotal = Column(Numeric(10, 2), nullable=False)
    discount = Column(Numeric(10, 2), default=0.00, nullable=False)
    gst_amount = Column(Numeric(10, 2), default=0.00, nullable=False)
    total_amount = Column(Numeric(10, 2), nullable=False)
    payment_mode = Column(Enum("Cash", "UPI", "Card"), nullable=False)
    customer_name = Column(String(100), nullable=True)
    customer_phone = Column(String(20), nullable=True)
    user_id = Column(Integer, ForeignKey("users.id"), nullable=False)
    created_at = Column(DateTime, default=ist_now)

    user = relationship("User", back_populates="bills")
    items = relationship("BillItem", back_populates="bill", cascade="all, delete-orphan")
    returns = relationship("Return", back_populates="bill")


class BillItem(Base):
    __tablename__ = "bill_items"

    id = Column(Integer, primary_key=True, index=True)
    bill_id = Column(Integer, ForeignKey("bills.id", ondelete="CASCADE"), nullable=False)
    product_id = Column(Integer, ForeignKey("products.id"), nullable=False)
    quantity = Column(Integer, nullable=False)
    unit_price = Column(Numeric(10, 2), nullable=False)
    discount = Column(Numeric(10, 2), default=0.00, nullable=False)
    total_price = Column(Numeric(10, 2), nullable=False)

    bill = relationship("Bill", back_populates="items")
    product = relationship("Product")


class Return(Base):
    __tablename__ = "returns"

    id = Column(Integer, primary_key=True, index=True)
    bill_id = Column(Integer, ForeignKey("bills.id", ondelete="CASCADE"), nullable=False)
    return_date = Column(DateTime, default=ist_now)
    refund_amount = Column(Numeric(10, 2), nullable=False)
    reason = Column(String(255), nullable=False)
    user_id = Column(Integer, ForeignKey("users.id"), nullable=False)
    returned_items = Column(JSON, nullable=False)

    bill = relationship("Bill", back_populates="returns")
    user = relationship("User", back_populates="returns")


class Setting(Base):
    __tablename__ = "settings"

    id = Column(Integer, primary_key=True, index=True)
    shop_name = Column(String(150), default="Sri Dhanalakshimi Silks", nullable=False)
    address = Column(String(255), default="123 Silk Street, Kanchipuram, Tamil Nadu - 631501", nullable=False)
    phone = Column(String(20), default="+91 98765 43210", nullable=False)
    gst_number = Column(String(20), default="33AAAAA1111A1Z1", nullable=False)
    default_gst_rate = Column(Numeric(5, 2), default=5.00, nullable=False)
    receipt_header_msg = Column(String(255), default="Welcome to Sri Dhanalakshimi Silks!", nullable=False)
    receipt_footer_msg = Column(String(255), default="Thank you for shopping with us! Please visit again.", nullable=False)


class Category(Base):
    __tablename__ = "categories"

    id = Column(Integer, primary_key=True, index=True)
    name = Column(String(100), unique=True, nullable=False, index=True)
    status = Column(Enum("Active", "Inactive"), default="Active", nullable=False)
    created_at = Column(DateTime, default=ist_now)


class Brand(Base):
    __tablename__ = "brands"

    id = Column(Integer, primary_key=True, index=True)
    name = Column(String(100), unique=True, nullable=False, index=True)
    status = Column(Enum("Active", "Inactive"), default="Active", nullable=False)
    created_at = Column(DateTime, default=ist_now)


class StockMovement(Base):
    """Immutable ledger of every stock change (in/out)."""
    __tablename__ = "stock_movements"

    id = Column(Integer, primary_key=True, index=True)
    product_id = Column(Integer, ForeignKey("products.id"), nullable=False, index=True)
    # Purchase/Opening/Return = stock IN ; Sale/Damage/Adjustment = can be +/-
    change_type = Column(
        Enum("Opening", "Purchase", "Sale", "Return", "Adjustment", "Damage"),
        nullable=False,
    )
    quantity_change = Column(Integer, nullable=False)  # signed: +in / -out
    stock_before = Column(Integer, nullable=False)
    stock_after = Column(Integer, nullable=False)
    reason = Column(String(255), nullable=True)
    reference = Column(String(100), nullable=True)  # e.g. bill number / supplier
    user_id = Column(Integer, ForeignKey("users.id"), nullable=True)
    created_at = Column(DateTime, default=ist_now, index=True)

    product = relationship("Product")
    user = relationship("User")
