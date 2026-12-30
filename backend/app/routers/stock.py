from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session, joinedload
from sqlalchemy import func
from typing import List, Optional
from app.database import get_db
from app.models import StockMovement, Product, User
from app.schemas import StockMovementOut, StockAdjustCreate
from app.auth import get_current_user, get_admin_user
from app.services import record_stock_movement

router = APIRouter(prefix="/stock", tags=["Stock & Inventory"])


@router.get("/summary")
def get_stock_summary(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Per-product inventory snapshot: available stock + total units that have gone out."""
    # Sum of all outgoing units (Sale / Damage / Adjustment-out) per product.
    out_rows = dict(
        db.query(
            StockMovement.product_id,
            func.coalesce(func.sum(-StockMovement.quantity_change), 0),
        )
        .filter(StockMovement.quantity_change < 0)
        .group_by(StockMovement.product_id)
        .all()
    )
    products = (
        db.query(Product)
        .filter(Product.status == "Active")
        .order_by(Product.name.asc())
        .all()
    )
    return [
        {
            "id": p.id,
            "name": p.name,
            "barcode_number": p.barcode_number,
            "category": p.category,
            "brand": p.brand,
            "size": p.size,
            "color": p.color,
            "selling_price": p.selling_price,
            "status": p.status,
            "stock_available": int(p.stock_quantity),
            "stock_out": int(out_rows.get(p.id, 0) or 0),
        }
        for p in products
    ]


@router.get("/movements", response_model=List[StockMovementOut])
def get_movements(
    product_id: Optional[int] = None,
    change_type: Optional[str] = None,
    limit: int = 200,
    offset: int = 0,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    query = db.query(StockMovement).options(
        joinedload(StockMovement.product), joinedload(StockMovement.user)
    )
    if product_id:
        query = query.filter(StockMovement.product_id == product_id)
    if change_type:
        query = query.filter(StockMovement.change_type == change_type)
    return (
        query.order_by(StockMovement.created_at.desc(), StockMovement.id.desc())
        .offset(offset)
        .limit(min(limit, 500))
        .all()
    )


@router.post("/adjust", response_model=StockMovementOut, status_code=status.HTTP_201_CREATED)
def adjust_stock(
    payload: StockAdjustCreate,
    db: Session = Depends(get_db),
    admin_user: User = Depends(get_admin_user),
):
    product = db.query(Product).filter(Product.id == payload.product_id).first()
    if not product:
        raise HTTPException(status_code=404, detail="Product not found")

    qty = abs(int(payload.quantity))
    if qty == 0:
        raise HTTPException(status_code=400, detail="Quantity must be greater than zero")

    ctype = payload.change_type
    if ctype == "Purchase":
        signed = qty                       # stock IN
    elif ctype == "Damage":
        signed = -qty                      # stock OUT
    elif ctype == "Adjustment":
        signed = qty if (payload.direction or "in") == "in" else -qty
    else:
        raise HTTPException(status_code=400, detail="Invalid change_type")

    if product.stock_quantity + signed < 0:
        raise HTTPException(
            status_code=400,
            detail=f"Cannot remove {qty}: only {product.stock_quantity} in stock",
        )

    movement = record_stock_movement(
        db, product, ctype, signed,
        reason=payload.reason, reference=payload.reference, user_id=admin_user.id,
    )
    db.commit()
    db.refresh(movement)
    return movement


@router.get("/low")
def get_low_stock(
    threshold: int = 5,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    products = (
        db.query(Product)
        .filter(Product.status == "Active", Product.stock_quantity <= threshold)
        .order_by(Product.stock_quantity.asc())
        .all()
    )
    return [
        {
            "id": p.id,
            "name": p.name,
            "barcode_number": p.barcode_number,
            "category": p.category,
            "stock_quantity": p.stock_quantity,
        }
        for p in products
    ]
