from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from typing import List
from decimal import Decimal, ROUND_HALF_UP
from app.database import get_db
from app.models import Return, Bill, BillItem, Product, User
from app.schemas import ReturnOut, ReturnCreate
from app.auth import get_current_user
from app.services import record_stock_movement

router = APIRouter(prefix="/returns", tags=["Return & Exchange"])

TWO_PLACES = Decimal("0.01")


def _money(value: Decimal) -> Decimal:
    return value.quantize(TWO_PLACES, rounding=ROUND_HALF_UP)


@router.post("/", response_model=ReturnOut, status_code=status.HTTP_201_CREATED)
def create_return(
    return_in: ReturnCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    if not return_in.returned_items:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Please select at least one item to return",
        )
    if not (return_in.reason or "").strip():
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Return reason is required",
        )

    # Lock bill row so concurrent returns for the same bill cannot exceed billed qty.
    bill = db.query(Bill).filter(Bill.id == return_in.bill_id).with_for_update().first()
    if not bill:
        raise HTTPException(status_code=404, detail="Bill not found")

    # Map billed items for this invoice.
    bill_items = db.query(BillItem).filter(BillItem.bill_id == bill.id).all()
    billed_qty_by_product = {}
    billed_gross_by_product = {}
    for bi in bill_items:
        billed_qty_by_product[bi.product_id] = billed_qty_by_product.get(bi.product_id, 0) + int(bi.quantity)
        billed_gross_by_product[bi.product_id] = (
            billed_gross_by_product.get(bi.product_id, Decimal("0.00"))
            + Decimal(str(bi.total_price))
        )

    # Tally quantities and refund amounts already returned against this bill.
    existing_returns = db.query(Return).filter(Return.bill_id == bill.id).all()
    already_returned_qty = {}
    already_refunded = Decimal("0.00")
    for ret in existing_returns:
        already_refunded += Decimal(str(ret.refund_amount or 0))
        for prev in (ret.returned_items or []):
            pid = int(prev.get("product_id"))
            already_returned_qty[pid] = already_returned_qty.get(pid, 0) + int(prev.get("quantity", 0))

    # Aggregate requested quantities per product to prevent split-line over-returns.
    requested_by_product = {}
    for item in return_in.returned_items:
        if item.quantity <= 0:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Return quantity must be greater than zero",
            )
        if item.product_id not in billed_qty_by_product:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail=f"Product '{item.product_name}' is not part of bill {bill.bill_number}",
            )
        requested_by_product[item.product_id] = (
            requested_by_product.get(item.product_id, 0) + int(item.quantity)
        )

    bill_subtotal = Decimal(str(bill.subtotal or 0))
    bill_discount = Decimal(str(bill.discount or 0))
    bill_gst = Decimal(str(bill.gst_amount or 0))
    bill_total = Decimal(str(bill.total_amount or 0))
    remaining_refundable = max(Decimal("0.00"), _money(bill_total - already_refunded))

    items_list = []
    computed_total_refund = Decimal("0.00")

    try:
        for product_id in sorted(requested_by_product.keys()):
            qty = requested_by_product[product_id]
            billed_qty = billed_qty_by_product[product_id]
            prev_qty = already_returned_qty.get(product_id, 0)
            available_to_return = billed_qty - prev_qty

            product = (
                db.query(Product)
                .filter(Product.id == product_id)
                .with_for_update()
                .first()
            )
            if not product:
                raise HTTPException(status_code=400, detail=f"Product ID {product_id} not found")

            if qty > available_to_return:
                raise HTTPException(
                    status_code=status.HTTP_400_BAD_REQUEST,
                    detail=(
                        f"Cannot return {qty} of '{product.name}': "
                        f"only {available_to_return} remaining returnable "
                        f"(billed {billed_qty}, already returned {prev_qty})"
                    ),
                )

            # Prorate the original bill's discount and GST server-side.
            avg_unit_price = billed_gross_by_product[product_id] / Decimal(billed_qty)
            item_gross = avg_unit_price * Decimal(qty)
            ratio = (item_gross / bill_subtotal) if bill_subtotal > 0 else Decimal("0")
            item_refund = _money(item_gross - (bill_discount * ratio) + (bill_gst * ratio))
            item_refund = max(Decimal("0.00"), item_refund)

            computed_total_refund += item_refund

            record_stock_movement(
                db, product, "Return", qty,
                reason=return_in.reason.strip(), reference=bill.bill_number,
                user_id=current_user.id,
            )

            items_list.append({
                "product_id": product.id,
                "product_name": product.name,
                "quantity": qty,
                "refund_amount": float(item_refund),
            })

        computed_total_refund = _money(min(computed_total_refund, remaining_refundable))

        db_return = Return(
            bill_id=bill.id,
            refund_amount=computed_total_refund,
            reason=return_in.reason.strip(),
            user_id=current_user.id,
            returned_items=items_list,
        )

        db.add(db_return)
        db.commit()
        db.refresh(db_return)
        return db_return
    except HTTPException:
        db.rollback()
        raise
    except Exception:
        db.rollback()
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="Failed to process return. Transaction rolled back.",
        )

@router.get("/", response_model=List[ReturnOut])
def get_returns(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    return db.query(Return).order_by(Return.return_date.desc()).all()
