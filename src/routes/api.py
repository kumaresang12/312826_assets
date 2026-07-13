from typing import Any, List, Optional
from fastapi import APIRouter, Depends, HTTPException, Query, status
from src.database import get_store
from src.schemas import (
    LoginRequest, RefreshTokenRequest, TokenResponse,
    CreateAuthorRequest, UpdateAuthorRequest, AuthorResponse, AuthorDetailResponse, AuthorListResponse,
    CreateBookRequest, UpdateBookRequest, BookResponse, BookDetailResponse, BookListResponse,
    GenreEnum
)
from src.services import core

router = APIRouter()

# Authentication endpoints
@router.post("/auth/login", response_model=TokenResponse)
def login_admin(body: LoginRequest, store: dict[str, Any] = Depends(get_store)):
    return core.authenticate_admin(store, body.username, body.password)

@router.post("/auth/refresh", response_model=TokenResponse)
def refresh_token(body: RefreshTokenRequest, store: dict[str, Any] = Depends(get_store)):
    return core.refresh_token(store, body.refresh_token)

@router.post("/auth/logout", status_code=204)
def logout_admin(store: dict[str, Any] = Depends(get_store)):
    return None

# Author endpoints
@router.get("/authors", response_model=AuthorListResponse)
def get_authors(
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    search: Optional[str] = Query(default=None, max_length=100),
    nationality: Optional[str] = Query(default=None, max_length=50),
    is_active: Optional[bool] = Query(default=None),
    sort_by: str = Query(default="name", regex="^(name|birth_date|created_at)$"),
    order: str = Query(default="asc", regex="^(asc|desc)$"),
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_authors(store, search, nationality, is_active, sort_by, order, page, page_size)

@router.post("/authors", response_model=AuthorResponse, status_code=201)
def create_author(body: CreateAuthorRequest, store: dict[str, Any] = Depends(get_store)):
    return core.create_author(store, body)

@router.get("/authors/{id}", response_model=AuthorDetailResponse)
def get_author(id: str, store: dict[str, Any] = Depends(get_store)):
    author = core.get_author(store, id)
    if not author:
        raise HTTPException(status_code=404, detail="Author not found")
    return author

@router.patch("/authors/{id}", response_model=AuthorResponse)
def update_author(id: str, body: UpdateAuthorRequest, store: dict[str, Any] = Depends(get_store)):
    author = core.update_author(store, id, body)
    if not author:
        raise HTTPException(status_code=404, detail="Author not found")
    return author

@router.delete("/authors/{id}", status_code=204)
def delete_author(id: str, store: dict[str, Any] = Depends(get_store)):
    if not core.delete_author(store, id):
        raise HTTPException(status_code=404, detail="Author not found")
    return None

# Book endpoints
@router.get("/books", response_model=BookListResponse)
def get_books(
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    search: Optional[str] = Query(default=None, max_length=100),
    genre: Optional[GenreEnum] = Query(default=None),
    language: Optional[str] = Query(default=None, max_length=50),
    is_published: Optional[bool] = Query(default=None),
    sort_by: str = Query(default="title", regex="^(title|publication_date|pages|created_at)$"),
    order: str = Query(default="asc", regex="^(asc|desc)$"),
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_books(store, search, genre, language, is_published, sort_by, order, page, page_size)

@router.post("/books", response_model=BookResponse, status_code=201)
def create_book(body: CreateBookRequest, store: dict[str, Any] = Depends(get_store)):
    return core.create_book(store, body)

@router.get("/books/{id}", response_model=BookDetailResponse)
def get_book(id: str, store: dict[str, Any] = Depends(get_store)):
    book = core.get_book(store, id)
    if not book:
        raise HTTPException(status_code=404, detail="Book not found")
    return book

@router.patch("/books/{id}", response_model=BookResponse)
def update_book(id: str, body: UpdateBookRequest, store: dict[str, Any] = Depends(get_store)):
    book = core.update_book(store, id, body)
    if not book:
        raise HTTPException(status_code=404, detail="Book not found")
    return book

@router.delete("/books/{id}", status_code=204)
def delete_book(id: str, store: dict[str, Any] = Depends(get_store)):
    if not core.delete_book(store, id):
        raise HTTPException(status_code=404, detail="Book not found")
    return None