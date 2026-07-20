from typing import Any, List, Optional
from fastapi import APIRouter, Depends, HTTPException, Query
from src.database import get_store
from src.schemas import (
    BookRequest, BookResponse, BookUpdate, BookListResponse,
    MemberRequest, MemberResponse, MemberUpdate, MemberListResponse,
    LoanRequest, LoanResponse, LoanListResponse,
    FineResponse, FineListResponse, PayFineRequest
)
from src.services import core

router = APIRouter()

# Books endpoints
@router.get("/books", response_model=BookListResponse)
def get_books(
    search: Optional[str] = Query(None),
    genre: Optional[str] = Query(None),
    author: Optional[str] = Query(None),
    availability: Optional[str] = Query(None, regex="^(available|unavailable|all)$"),
    publication_year: Optional[int] = Query(None, ge=1000),
    sort_by: str = Query(default="created_at", regex="^(title|author|publication_date|created_at)$"),
    order: str = Query(default="desc", regex="^(asc|desc)$"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_books(
        store, search=search, genre=genre, author=author, 
        availability=availability, publication_year=publication_year,
        sort_by=sort_by, order=order, page=page, page_size=page_size
    )

@router.post("/books", response_model=BookResponse, status_code=201)
def create_book(body: BookRequest, store: dict[str, Any] = Depends(get_store)):
    return core.create_book(store, body)

@router.get("/books/{id}", response_model=BookResponse)
def get_book(id: str, store: dict[str, Any] = Depends(get_store)):
    book = core.get_book(store, id)
    if not book:
        raise HTTPException(status_code=404, detail="Book not found")
    return book

@router.put("/books/{id}", response_model=BookResponse)
def update_book(id: str, body: BookRequest, store: dict[str, Any] = Depends(get_store)):
    book = core.update_book(store, id, BookUpdate(**body.model_dump()))
    if not book:
        raise HTTPException(status_code=404, detail="Book not found")
    return book

@router.delete("/books/{id}", status_code=204)
def delete_book(id: str, store: dict[str, Any] = Depends(get_store)):
    if not core.delete_book(store, id):
        raise HTTPException(status_code=404, detail="Book not found")

# Members endpoints
@router.get("/members", response_model=MemberListResponse)
def get_members(
    search: Optional[str] = Query(None),
    status: Optional[str] = Query(None, regex="^(active|suspended|expired)$"),
    sort_by: str = Query(default="name", regex="^(name|email|join_date|membership_id)$"),
    order: str = Query(default="asc", regex="^(asc|desc)$"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_members(
        store, search=search, status=status,
        sort_by=sort_by, order=order, page=page, page_size=page_size
    )

@router.post("/members", response_model=MemberResponse, status_code=201)
def create_member(body: MemberRequest, store: dict[str, Any] = Depends(get_store)):
    return core.create_member(store, body)

@router.get("/members/{id}", response_model=MemberResponse)
def get_member(id: str, store: dict[str, Any] = Depends(get_store)):
    member = core.get_member(store, id)
    if not member:
        raise HTTPException(status_code=404, detail="Member not found")
    return member

@router.put("/members/{id}", response_model=MemberResponse)
def update_member(id: str, body: MemberRequest, store: dict[str, Any] = Depends(get_store)):
    member = core.update_member(store, id, MemberUpdate(**body.model_dump()))
    if not member:
        raise HTTPException(status_code=404, detail="Member not found")
    return member

@router.delete("/members/{id}", status_code=204)
def delete_member(id: str, store: dict[str, Any] = Depends(get_store)):
    if not core.delete_member(store, id):
        raise HTTPException(status_code=404, detail="Member not found")

# Loans endpoints
@router.get("/loans", response_model=LoanListResponse)
def get_loans(
    member_id: Optional[str] = Query(None),
    book_id: Optional[str] = Query(None),
    status: Optional[str] = Query(None, regex="^(active|returned|overdue)$"),
    overdue: Optional[bool] = Query(None),
    sort_by: str = Query(default="checkout_date", regex="^(checkout_date|due_date|return_date)$"),
    order: str = Query(default="desc", regex="^(asc|desc)$"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_loans(
        store, member_id=member_id, book_id=book_id, status=status,
        overdue=overdue, sort_by=sort_by, order=order, page=page, page_size=page_size
    )

@router.post("/loans", response_model=LoanResponse, status_code=201)
def create_loan(body: LoanRequest, store: dict[str, Any] = Depends(get_store)):
    return core.create_loan(store, body)

@router.post("/loans/{id}/return", response_model=LoanResponse)
def return_loan(id: str, store: dict[str, Any] = Depends(get_store)):
    loan = core.return_loan(store, id)
    if not loan:
        raise HTTPException(status_code=404, detail="Loan not found")
    return loan

# Fines endpoints
@router.get("/fines", response_model=FineListResponse)
def get_fines(
    member_id: Optional[str] = Query(None),
    status: Optional[str] = Query(None, regex="^(unpaid|paid|waived)$"),
    sort_by: str = Query(default="created_date", regex="^(amount|created_date|due_date)$"),
    order: str = Query(default="desc", regex="^(asc|desc)$"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_fines(
        store, member_id=member_id, status=status,
        sort_by=sort_by, order=order, page=page, page_size=page_size
    )

@router.post("/fines/{id}/pay", response_model=FineResponse)
def pay_fine(id: str, body: PayFineRequest, store: dict[str, Any] = Depends(get_store)):
    fine = core.pay_fine(store, id, body)
    if not fine:
        raise HTTPException(status_code=404, detail="Fine not found")
    return fine