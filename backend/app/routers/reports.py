from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from sqlalchemy import func
from typing import List, Dict, Any
from datetime import datetime, timedelta
from app.database import get_db
from app.models import Bill, BillItem, Product, Return, User
from app.auth import get_current_user

router = APIRouter(prefix="/reports", tags=["Reports"])

@router.get("/daily")
def get_daily_report(days: int = 30, db: Session = Depends(get_db), current_user: User = Depends(get_current_user)):
    # Group bills by date and subtract refunds processed on each date
    start_date = datetime.now() - timedelta(days=days)
    results = db.query(
        func.date(Bill.created_at).label("date"),
        func.count(Bill.id).label("total_bills"),
        func.sum(Bill.total_amount).label("total_sales"),
        func.sum(Bill.discount).label("total_discount"),
        func.sum(Bill.gst_amount).label("total_gst")
    ).filter(Bill.created_at >= start_date)\
     .group_by(func.date(Bill.created_at))\
     .order_by(func.date(Bill.created_at).asc())\
     .all()

    refund_rows = dict(
        db.query(
            func.date(Return.return_date),
            func.coalesce(func.sum(Return.refund_amount), 0),
        ).filter(Return.return_date >= start_date)
         .group_by(func.date(Return.return_date))
         .all()
    )
    refunds_by_date = {str(k): float(v or 0.0) for k, v in refund_rows.items()}

    return [
        {
            "date": str(r.date),
            "total_bills": r.total_bills,
            "total_sales": round(max(0.0, float(r.total_sales or 0.0) - refunds_by_date.get(str(r.date), 0.0)), 2),
            "total_refunds": round(refunds_by_date.get(str(r.date), 0.0), 2),
            "total_discount": float(r.total_discount or 0.0),
            "total_gst": float(r.total_gst or 0.0)
        }
        for r in results
    ]

@router.get("/monthly")
def get_monthly_report(db: Session = Depends(get_db), current_user: User = Depends(get_current_user)):
    results = db.query(
        func.date_format(Bill.created_at, "%Y-%m").label("month"),
        func.count(Bill.id).label("total_bills"),
        func.sum(Bill.total_amount).label("total_sales"),
        func.sum(Bill.discount).label("total_discount"),
        func.sum(Bill.gst_amount).label("total_gst")
    ).group_by(func.date_format(Bill.created_at, "%Y-%m"))\
     .order_by(func.date_format(Bill.created_at, "%Y-%m").asc())\
     .all()

    refund_rows = dict(
        db.query(
            func.date_format(Return.return_date, "%Y-%m"),
            func.coalesce(func.sum(Return.refund_amount), 0),
        ).group_by(func.date_format(Return.return_date, "%Y-%m")).all()
    )
    refunds_by_month = {str(k): float(v or 0.0) for k, v in refund_rows.items()}

    return [
        {
            "month": r.month,
            "total_bills": r.total_bills,
            "total_sales": round(max(0.0, float(r.total_sales or 0.0) - refunds_by_month.get(str(r.month), 0.0)), 2),
            "total_refunds": round(refunds_by_month.get(str(r.month), 0.0), 2),
            "total_discount": float(r.total_discount or 0.0),
            "total_gst": float(r.total_gst or 0.0)
        }
        for r in results
    ]

@router.get("/products")
def get_product_report(db: Session = Depends(get_db), current_user: User = Depends(get_current_user)):
    results = db.query(
        Product.name.label("product_name"),
        Product.category.label("category"),
        Product.barcode_number.label("barcode"),
        func.sum(BillItem.quantity).label("quantity_sold"),
        func.sum(BillItem.total_price).label("total_revenue")
    ).join(BillItem, Product.id == BillItem.product_id)\
     .group_by(Product.id)\
     .order_by(func.sum(BillItem.quantity).desc())\
     .all()

    return [
        {
            "product_name": r.product_name,
            "category": r.category,
            "barcode": r.barcode,
            "quantity_sold": int(r.quantity_sold or 0),
            "total_revenue": float(r.total_revenue or 0.0)
        }
        for r in results
    ]

@router.get("/day-summary")
def get_day_summary(
    date: str = None,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """End-of-day close: totals + per-payment-mode breakdown for a single day."""
    from datetime import time as dtime
    try:
        day = datetime.strptime(date, "%Y-%m-%d").date() if date else datetime.now().date()
    except ValueError:
        day = datetime.now().date()

    start = datetime.combine(day, dtime.min)
    end = datetime.combine(day, dtime.max)

    base = db.query(Bill).filter(Bill.created_at >= start, Bill.created_at <= end)

    total_bills = base.count()
    totals = db.query(
        func.coalesce(func.sum(Bill.total_amount), 0),
        func.coalesce(func.sum(Bill.gst_amount), 0),
        func.coalesce(func.sum(Bill.discount), 0),
        func.coalesce(func.sum(Bill.subtotal), 0),
    ).filter(Bill.created_at >= start, Bill.created_at <= end).first()

    # Per payment mode (net of refunds against bills paid in each mode)
    pay_rows = db.query(
        Bill.payment_mode,
        func.count(Bill.id),
        func.coalesce(func.sum(Bill.total_amount), 0),
    ).filter(Bill.created_at >= start, Bill.created_at <= end)\
     .group_by(Bill.payment_mode).all()

    refund_pay_rows = db.query(
        Bill.payment_mode,
        func.coalesce(func.sum(Return.refund_amount), 0),
    ).join(Bill, Bill.id == Return.bill_id)\
     .filter(Return.return_date >= start, Return.return_date <= end)\
     .group_by(Bill.payment_mode).all()
    refunds_by_mode = {mode: float(amt or 0) for mode, amt in refund_pay_rows}

    total_refunds = float(
        db.query(func.coalesce(func.sum(Return.refund_amount), 0))
        .filter(Return.return_date >= start, Return.return_date <= end)
        .scalar() or 0.0
    )

    payments = {m: {"bills": 0, "amount": 0.0} for m in ("Cash", "UPI", "Card")}
    for mode, cnt, amt in pay_rows:
        payments[mode] = {
            "bills": int(cnt),
            "amount": round(max(0.0, float(amt or 0) - refunds_by_mode.get(mode, 0.0)), 2),
        }

    return {
        "date": str(day),
        "total_bills": total_bills,
        "total_sales": round(max(0.0, float(totals[0] or 0) - total_refunds), 2),
        "total_refunds": round(total_refunds, 2),
        "total_gst": float(totals[1] or 0),
        "total_discount": float(totals[2] or 0),
        "total_subtotal": float(totals[3] or 0),
        "payments": payments,
    }


@router.get("/payments")
def get_payment_report(db: Session = Depends(get_db), current_user: User = Depends(get_current_user)):
    results = db.query(
        Bill.payment_mode.label("payment_mode"),
        func.count(Bill.id).label("total_bills"),
        func.sum(Bill.total_amount).label("total_sales")
    ).group_by(Bill.payment_mode).all()

    refund_rows = dict(
        db.query(
            Bill.payment_mode,
            func.coalesce(func.sum(Return.refund_amount), 0),
        ).join(Bill, Bill.id == Return.bill_id)
         .group_by(Bill.payment_mode).all()
    )

    return [
        {
            "payment_mode": r.payment_mode,
            "total_bills": r.total_bills,
            "total_sales": round(max(0.0, float(r.total_sales or 0.0) - float(refund_rows.get(r.payment_mode, 0.0) or 0.0)), 2),
            "total_refunds": round(float(refund_rows.get(r.payment_mode, 0.0) or 0.0), 2),
        }
        for r in results
    ]
