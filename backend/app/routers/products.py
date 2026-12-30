from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from typing import List, Optional
from app.database import get_db
from app.models import Product, User
from app.schemas import ProductOut, ProductCreate, ProductUpdate
from app.auth import get_current_user, get_admin_user
from app.services import record_stock_movement

router = APIRouter(prefix="/products", tags=["Product Master"])

@router.get("/", response_model=List[ProductOut])
def get_products(
    search: Optional[str] = None,
    category: Optional[str] = None,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    query = db.query(Product)
    if search:
        query = query.filter(Product.name.like(f"%{search}%") | Product.barcode_number.like(f"%{search}%"))
    if category:
        query = query.filter(Product.category == category)
    return query.all()

@router.get("/barcode/{barcode}", response_model=ProductOut)
def get_product_by_barcode(
    barcode: str,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    product = db.query(Product).filter(Product.barcode_number == barcode, Product.status == "Active").first()
    if not product:
        raise HTTPException(status_code=404, detail="Active product not found with this barcode")
    return product

@router.post("/", response_model=ProductOut, status_code=status.HTTP_201_CREATED)
def create_product(
    product_in: ProductCreate,
    db: Session = Depends(get_db),
    admin_user: User = Depends(get_admin_user)
):
    # Check if barcode already exists
    existing = db.query(Product).filter(Product.barcode_number == product_in.barcode_number).first()
    if existing:
        raise HTTPException(status_code=400, detail="Product with this barcode already exists")
    
    data = product_in.model_dump()
    initial_stock = int(data.pop("stock_quantity", 0) or 0)
    db_product = Product(**data, stock_quantity=0)
    db.add(db_product)
    db.commit()
    db.refresh(db_product)

    # Record opening stock as the first ledger entry.
    if initial_stock:
        record_stock_movement(
            db, db_product, "Opening", initial_stock,
            reason="Opening stock", user_id=admin_user.id,
        )
        db.commit()
        db.refresh(db_product)
    return db_product

@router.put("/{product_id}", response_model=ProductOut)
def update_product(
    product_id: int,
    product_in: ProductUpdate,
    db: Session = Depends(get_db),
    admin_user: User = Depends(get_admin_user)
):
    product = db.query(Product).filter(Product.id == product_id).first()
    if not product:
        raise HTTPException(status_code=404, detail="Product not found")
    
    update_data = product_in.model_dump(exclude_unset=True)

    # Check barcode constraint if updating barcode
    if "barcode_number" in update_data and update_data["barcode_number"] != product.barcode_number:
        existing = db.query(Product).filter(Product.barcode_number == update_data["barcode_number"]).first()
        if existing:
            raise HTTPException(status_code=400, detail="Barcode already in use by another product")

    # Handle a manual stock change via the ledger (Adjustment), not a silent overwrite.
    new_stock = update_data.pop("stock_quantity", None)

    for key, val in update_data.items():
        setattr(product, key, val)

    if new_stock is not None and int(new_stock) != int(product.stock_quantity):
        delta = int(new_stock) - int(product.stock_quantity)
        record_stock_movement(
            db, product, "Adjustment", delta,
            reason="Manual stock edit", user_id=admin_user.id,
        )

    db.commit()
    db.refresh(product)
    return product

@router.delete("/{product_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_product(
    product_id: int,
    db: Session = Depends(get_db),
    admin_user: User = Depends(get_admin_user)
):
    product = db.query(Product).filter(Product.id == product_id).first()
    if not product:
        raise HTTPException(status_code=404, detail="Product not found")
    
    # Check if product has sales before deleting, otherwise disable status instead
    # For robust production design, we can hard delete if no records exist, or soft delete/deactivate.
    # Let's soft delete (set inactive) to preserve historical integrity, or just delete if it works.
    # Actually, setting status to Inactive is safer, but let's allow actual delete, or catch constraint errors.
    try:
        db.delete(product)
        db.commit()
    except Exception:
        db.rollback()
        # If it fails due to foreign key constraint (e.g. bill item exists), set Status to Inactive.
        product.status = "Inactive"
        db.commit()
    return None
