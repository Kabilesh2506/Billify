from pydantic import BaseModel, Field
from typing import List, Optional
from decimal import Decimal
from datetime import datetime

# Token Schemas
class Token(BaseModel):
    access_token: str
    token_type: str

class TokenData(BaseModel):
    username: Optional[str] = None
    role: Optional[str] = None

# User Schemas
class UserBase(BaseModel):
    username: str
    full_name: str
    role: str
    status: str

class UserCreate(UserBase):
    password: str

class UserUpdate(BaseModel):
    full_name: Optional[str] = None
    role: Optional[str] = None
    status: Optional[str] = None
    password: Optional[str] = None

class UserOut(UserBase):
    id: int
    created_at: datetime

    class Config:
        from_attributes = True

# Product Schemas
class ProductBase(BaseModel):
    name: str
    category: str
    brand: Optional[str] = None
    size: Optional[str] = None
    color: Optional[str] = None
    selling_price: Decimal
    barcode_number: str
    status: str
    stock_quantity: int

class ProductCreate(ProductBase):
    pass

class ProductUpdate(BaseModel):
    name: Optional[str] = None
    category: Optional[str] = None
    brand: Optional[str] = None
    size: Optional[str] = None
    color: Optional[str] = None
    selling_price: Optional[Decimal] = None
    barcode_number: Optional[str] = None
    status: Optional[str] = None
    stock_quantity: Optional[int] = None

class ProductOut(ProductBase):
    id: int
    created_at: datetime

    class Config:
        from_attributes = True

# Bill Items Schemas
class BillItemBase(BaseModel):
    product_id: int
    quantity: int
    unit_price: Decimal
    discount: Decimal = Decimal("0.00")
    total_price: Decimal

class BillItemCreate(BillItemBase):
    pass

class BillItemOut(BillItemBase):
    id: int
    bill_id: int
    product: Optional[ProductOut] = None

    class Config:
        from_attributes = True

# Bill Schemas
class BillBase(BaseModel):
    bill_number: str
    subtotal: Decimal
    discount: Decimal = Decimal("0.00")
    gst_amount: Decimal = Decimal("0.00")
    total_amount: Decimal
    payment_mode: str
    customer_name: Optional[str] = None
    customer_phone: Optional[str] = None

class BillCreate(BaseModel):
    subtotal: Decimal
    discount: Decimal = Decimal("0.00")
    gst_amount: Decimal = Decimal("0.00")
    total_amount: Decimal
    payment_mode: str
    customer_name: Optional[str] = None
    customer_phone: Optional[str] = None
    items: List[BillItemCreate]

class BillOut(BillBase):
    id: int
    user_id: int
    created_at: datetime
    user: Optional[UserOut] = None
    items: List[BillItemOut] = []

    class Config:
        from_attributes = True

# Return Schemas
class ReturnedItemSchema(BaseModel):
    product_id: int
    product_name: str
    quantity: int
    refund_amount: Decimal

class ReturnCreate(BaseModel):
    bill_id: int
    refund_amount: Decimal
    reason: str
    returned_items: List[ReturnedItemSchema]

class ReturnOut(BaseModel):
    id: int
    bill_id: int
    return_date: datetime
    refund_amount: Decimal
    reason: str
    user_id: int
    returned_items: List[ReturnedItemSchema]
    bill: Optional[BillOut] = None
    user: Optional[UserOut] = None

    class Config:
        from_attributes = True

# Setting Schemas
class SettingBase(BaseModel):
    shop_name: str
    address: str
    phone: str
    gst_number: str
    default_gst_rate: Decimal
    receipt_header_msg: str
    receipt_footer_msg: str

class SettingOut(SettingBase):
    id: int

    class Config:
        from_attributes = True

# Category Schemas
class CategoryBase(BaseModel):
    name: str
    status: str = "Active"

class CategoryCreate(CategoryBase):
    pass

class CategoryUpdate(BaseModel):
    name: Optional[str] = None
    status: Optional[str] = None

class CategoryOut(CategoryBase):
    id: int

    class Config:
        from_attributes = True

# Brand Schemas
class BrandBase(BaseModel):
    name: str
    status: str = "Active"

class BrandCreate(BrandBase):
    pass

class BrandOut(BrandBase):
    id: int

    class Config:
        from_attributes = True

# Stock Movement Schemas
class StockAdjustCreate(BaseModel):
    product_id: int
    change_type: str                 # Purchase | Adjustment | Damage
    quantity: int                    # positive magnitude entered by the user
    direction: Optional[str] = "in"  # "in" or "out" (for Adjustment/Damage)
    reason: Optional[str] = None
    reference: Optional[str] = None

class StockProductMini(BaseModel):
    id: int
    name: str
    barcode_number: str
    category: Optional[str] = None

    class Config:
        from_attributes = True

class StockUserMini(BaseModel):
    id: int
    full_name: str

    class Config:
        from_attributes = True

class StockMovementOut(BaseModel):
    id: int
    product_id: int
    change_type: str
    quantity_change: int
    stock_before: int
    stock_after: int
    reason: Optional[str] = None
    reference: Optional[str] = None
    created_at: datetime
    product: Optional[StockProductMini] = None
    user: Optional[StockUserMini] = None

    class Config:
        from_attributes = True
