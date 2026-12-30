from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from typing import List, Optional
from decimal import Decimal, ROUND_HALF_UP
from datetime import datetime
from app.database import get_db
from app.models import Bill, BillItem, Product, Setting, User
from app.schemas import BillOut, BillCreate
from app.auth import get_current_user
from app.services import record_stock_movement

router = APIRouter(prefix="/billing", tags=["Billing & POS"])

TWO_PLACES = Decimal("0.01")


def _money(value: Decimal) -> Decimal:
    return value.quantize(TWO_PLACES, rounding=ROUND_HALF_UP)


def generate_bill_number(db: Session) -> str:
    today_str = datetime.now().strftime("%Y%m%d")
    prefix = f"SDS-{today_str}-"
    # Lock matching rows for today and derive the next number from the max suffix
    # rather than COUNT(*) + 1, which can collide after deletions or concurrent writes.
    existing = (
        db.query(Bill.bill_number)
        .filter(Bill.bill_number.like(f"{prefix}%"))
        .with_for_update()
        .all()
    )
    max_num = 0
    for (num_str,) in existing:
        suffix = num_str.replace(prefix, "", 1)
        if suffix.isdigit():
            max_num = max(max_num, int(suffix))
    return f"{prefix}{max_num + 1:04d}"


@router.post("/bills", response_model=BillOut, status_code=status.HTTP_201_CREATED)
def create_bill(
    bill_in: BillCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    if not bill_in.items:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Cannot create a bill with no items",
        )

    # Validate quantities and aggregate requested qty per product to handle duplicate lines.
    requested_qty_by_product = {}
    for item in bill_in.items:
        if item.quantity <= 0:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Item quantity must be greater than zero",
            )
        requested_qty_by_product[item.product_id] = (
            requested_qty_by_product.get(item.product_id, 0) + item.quantity
        )

    # Lock products and verify existence, active status, and sufficient stock BEFORE writing the bill.
    locked_products = {}
    for product_id in sorted(requested_qty_by_product.keys()):
        product = (
            db.query(Product)
            .filter(Product.id == product_id)
            .with_for_update()
            .first()
        )
        if not product:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail=f"Product ID {product_id} not found",
            )
        if product.status != "Active":
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail=f"Product '{product.name}' is inactive and cannot be billed",
            )
        qty_needed = requested_qty_by_product[product_id]
        if int(product.stock_quantity or 0) < qty_needed:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail=f"Insufficient stock for '{product.name}': only {product.stock_quantity} available, requested {qty_needed}",
            )
        locked_products[product_id] = product

    # Server-side price & total recalculation (do not trust client-supplied prices/totals).
    resolved_items = []
    subtotal = Decimal("0.00")
    for item in bill_in.items:
        product = locked_products[item.product_id]
        unit_price = _money(Decimal(str(product.selling_price)))
        item_discount = _money(max(Decimal("0.00"), Decimal(str(item.discount or 0))))
        line_gross = unit_price * item.quantity
        if item_discount > line_gross:
            item_discount = line_gross
        line_total = _money(line_gross - item_discount)
        subtotal += line_total
        resolved_items.append((product, item.quantity, unit_price, item_discount, line_total))

    subtotal = _money(subtotal)
    discount = _money(max(Decimal("0.00"), Decimal(str(bill_in.discount or 0))))
    if discount > subtotal:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Discount cannot exceed subtotal",
        )
    taxable = _money(subtotal - discount)

    # Respect the cashier's GST on/off toggle while enforcing the configured server GST rate.
    if Decimal(str(bill_in.gst_amount or 0)) > 0:
        setting = db.query(Setting).first()
        gst_rate = Decimal(str(setting.default_gst_rate)) if setting else Decimal("5.00")
        gst_amount = _money(taxable * gst_rate / Decimal("100"))
    else:
        gst_amount = Decimal("0.00")

    total_amount = _money(taxable + gst_amount)

    # Generate unique bill number and persist everything atomically in one transaction.
    bill_number = generate_bill_number(db)

    try:
        db_bill = Bill(
            bill_number=bill_number,
            subtotal=subtotal,
            discount=discount,
            gst_amount=gst_amount,
            total_amount=total_amount,
            payment_mode=bill_in.payment_mode,
            customer_name=bill_in.customer_name,
            customer_phone=bill_in.customer_phone,
            user_id=current_user.id,
        )
        db.add(db_bill)
        db.flush()  # Assigns db_bill.id without committing yet

        for product, quantity, unit_price, item_discount, line_total in resolved_items:
            record_stock_movement(
                db, product, "Sale", -quantity,
                reason="Sale", reference=bill_number, user_id=current_user.id,
            )
            db_item = BillItem(
                bill_id=db_bill.id,
                product_id=product.id,
                quantity=quantity,
                unit_price=unit_price,
                discount=item_discount,
                total_price=line_total,
            )
            db.add(db_item)

        db.commit()
        db.refresh(db_bill)
        return db_bill
    except HTTPException:
        db.rollback()
        raise
    except Exception:
        db.rollback()
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="Failed to save bill. Transaction rolled back.",
        )

@router.get("/bills", response_model=List[BillOut])
def get_bills(
    search: Optional[str] = None,
    start_date: Optional[str] = None,
    end_date: Optional[str] = None,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    query = db.query(Bill)
    if search:
        query = query.filter(Bill.bill_number.like(f"%{search}%"))
    if start_date:
        try:
            start_dt = datetime.strptime(start_date, "%Y-%m-%d")
            query = query.filter(Bill.created_at >= start_dt)
        except ValueError:
            pass
    if end_date:
        try:
            # include the whole day
            end_dt = datetime.strptime(f"{end_date} 23:59:59", "%Y-%m-%d %H:%M:%S")
            query = query.filter(Bill.created_at <= end_dt)
        except ValueError:
            pass
            
    return query.order_by(Bill.created_at.desc()).all()

@router.get("/bills/{bill_id}", response_model=BillOut)
def get_bill(
    bill_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    bill = db.query(Bill).filter(Bill.id == bill_id).first()
    if not bill:
        raise HTTPException(status_code=404, detail="Invoice not found")
    return bill

@router.get("/bills/number/{bill_number}", response_model=BillOut)
def get_bill_by_number(
    bill_number: str,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    bill = db.query(Bill).filter(Bill.bill_number == bill_number).first()
    if not bill:
        raise HTTPException(status_code=404, detail="Invoice not found")
    return bill
