from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from typing import List
from app.database import get_db
from app.models import Brand, User
from app.schemas import BrandOut, BrandCreate
from app.auth import get_current_user, get_admin_user

router = APIRouter(prefix="/brands", tags=["Brands"])


@router.get("/", response_model=List[BrandOut])
def list_brands(
    active_only: bool = True,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    query = db.query(Brand)
    if active_only:
        query = query.filter(Brand.status == "Active")
    return query.order_by(Brand.name.asc()).all()


@router.post("/", response_model=BrandOut, status_code=status.HTTP_201_CREATED)
def create_brand(
    body: BrandCreate,
    db: Session = Depends(get_db),
    admin_user: User = Depends(get_admin_user),
):
    existing = db.query(Brand).filter(Brand.name == body.name).first()
    if existing:
        return existing  # idempotent: brands are just suggestions
    brand = Brand(name=body.name, status=body.status)
    db.add(brand)
    db.commit()
    db.refresh(brand)
    return brand
