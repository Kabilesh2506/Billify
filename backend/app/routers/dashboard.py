from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session
from sqlalchemy import func
from datetime import datetime, time, timedelta
from app.database import get_db
from app.models import Bill, BillItem, Product, Return, User
from app.auth import get_current_user

router = APIRouter(prefix="/dashboard", tags=["Dashboard"])

@router.get("/stats")
def get_dashboard_stats(db: Session = Depends(get_db), current_user: User = Depends(get_current_user)):
    today = datetime.now().date()
    start_of_today = datetime.combine(today, time.min)
    end_of_today = datetime.combine(today, time.max)
    
    # Today's Sales (net of returns processed today)
    today_sales_query = db.query(func.sum(Bill.total_amount)).filter(
        Bill.created_at >= start_of_today,
        Bill.created_at <= end_of_today
    ).scalar()
    today_refunds_query = db.query(func.sum(Return.refund_amount)).filter(
        Return.return_date >= start_of_today,
        Return.return_date <= end_of_today
    ).scalar()
    today_sales = max(0.0, float(today_sales_query or 0.0) - float(today_refunds_query or 0.0))
    
    # Today's Bills
    today_bills = db.query(func.count(Bill.id)).filter(
        Bill.created_at >= start_of_today,
        Bill.created_at <= end_of_today
    ).scalar()
    
    # Total Revenue (All Time, net of returns)
    all_time_gross = float(db.query(func.sum(Bill.total_amount)).scalar() or 0.0)
    all_time_refunds = float(db.query(func.sum(Return.refund_amount)).scalar() or 0.0)
    all_time_revenue = max(0.0, all_time_gross - all_time_refunds)
    
    # Recent Transactions (Last 5 bills)
    recent_bills = db.query(Bill).order_by(Bill.created_at.desc()).limit(5).all()
    transactions = [
        {
            "id": b.id,
            "bill_number": b.bill_number,
            "total_amount": float(b.total_amount),
            "payment_mode": b.payment_mode,
            "cashier": b.user.full_name,
            "created_at": b.created_at.isoformat()
        } for b in recent_bills
    ]
    
    # Top Selling Products (Last 30 days)
    start_date = datetime.now() - timedelta(days=30)
    top_products_query = db.query(
        Product.name.label("name"),
        func.sum(BillItem.quantity).label("quantity_sold")
    ).join(BillItem, Product.id == BillItem.product_id)\
     .join(Bill, Bill.id == BillItem.bill_id)\
     .filter(Bill.created_at >= start_date)\
     .group_by(Product.id)\
     .order_by(func.sum(BillItem.quantity).desc())\
     .limit(5).all()
     
    top_products = [
        {"name": p.name, "quantity_sold": int(p.quantity_sold or 0)}
        for p in top_products_query
    ]
    
    # Sales Chart Data (Last 7 days)
    chart_data = []
    for i in range(6, -1, -1):
        day = today - timedelta(days=i)
        day_start = datetime.combine(day, time.min)
        day_end = datetime.combine(day, time.max)
        
        sales_sum = db.query(func.sum(Bill.total_amount)).filter(
            Bill.created_at >= day_start,
            Bill.created_at <= day_end
        ).scalar()
        refund_sum = db.query(func.sum(Return.refund_amount)).filter(
            Return.return_date >= day_start,
            Return.return_date <= day_end
        ).scalar()
        
        chart_data.append({
            "day": day.strftime("%a"),
            "date": day.strftime("%Y-%m-%d"),
            "sales": max(0.0, float(sales_sum or 0.0) - float(refund_sum or 0.0))
        })
        
    return {
        "today_sales": today_sales,
        "today_bills": today_bills,
        "all_time_revenue": all_time_revenue,
        "recent_transactions": transactions,
        "top_selling_products": top_products,
        "chart_data": chart_data
    }
