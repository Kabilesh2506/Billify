"""Shared domain helpers."""
from sqlalchemy.orm import Session
from app.models import StockMovement, Product


def record_stock_movement(
    db: Session,
    product: Product,
    change_type: str,
    quantity_change: int,
    *,
    reason: str | None = None,
    reference: str | None = None,
    user_id: int | None = None,
) -> StockMovement:
    """
    Apply a signed stock change to a product AND append a ledger row.

    quantity_change: +N for stock IN, -N for stock OUT.
    Does not commit — the caller controls the transaction.
    """
    stock_before = int(product.stock_quantity or 0)
    stock_after = stock_before + int(quantity_change)
    product.stock_quantity = stock_after

    movement = StockMovement(
        product_id=product.id,
        change_type=change_type,
        quantity_change=int(quantity_change),
        stock_before=stock_before,
        stock_after=stock_after,
        reason=reason,
        reference=reference,
        user_id=user_id,
    )
    db.add(movement)
    return movement
