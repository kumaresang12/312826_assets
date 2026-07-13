import uuid
import hashlib
import hmac
import base64
from datetime import datetime, timedelta, date
from typing import Any, Optional
from fastapi import HTTPException
from src.schemas import (
    CreateAuthorRequest, UpdateAuthorRequest,
    CreateBookRequest, UpdateBookRequest,
    TokenResponse, GenreEnum
)

AUTHORS_COLLECTION = "authors"
BOOKS_COLLECTION = "books"
ADMIN_USERS_COLLECTION = "admin_users"

# JWT-like token generation for simplicity
SECRET_KEY = "your-secret-key-change-in-production"
ACCESS_TOKEN_EXPIRES_MINUTES = 60
REFRESH_TOKEN_EXPIRES_DAYS = 7

def _generate_token(payload: dict, expires_delta: timedelta) -> str:
    """Generate a simple token (not a real JWT for simplicity)."""
    expiry = datetime.utcnow() + expires_delta
    token_data = f"{payload}:{expiry.isoformat()}"
    signature = hmac.new(
        SECRET_KEY.encode(),
        token_data.encode(),
        hashlib.sha256
    ).hexdigest()
    return base64.b64encode(f"{token_data}:{signature}".encode()).decode()

def _verify_token(token: str) -> Optional[dict]:
    """Verify and decode a simple token."""
    try:
        decoded = base64.b64decode(token.encode()).decode()
        parts = decoded.rsplit(":", 1)
        if len(parts) != 2:
            return None
        
        token_data, signature = parts
        expected_signature = hmac.new(
            SECRET_KEY.encode(),
            token_data.encode(),
            hashlib.sha256
        ).hexdigest()
        
        if not hmac.compare_digest(signature, expected_signature):
            return None
        
        payload_str, expiry_str = token_data.rsplit(":", 1)
        expiry = datetime.fromisoformat(expiry_str)
        
        if datetime.utcnow() > expiry:
            return None
        
        # Extract payload (simplified)
        return {"valid": True}
    except Exception:
        return None

def _hash_password(password: str) -> str:
    """Hash password using SHA-256 with salt."""
    salt = "library-salt"
    return hashlib.sha256((password + salt).encode()).hexdigest()

# Authentication functions
def authenticate_admin(store: dict[str, Any], username: str, password: str) -> TokenResponse:
    """Authenticate admin user and return JWT tokens."""
    admin_users = store[ADMIN_USERS_COLLECTION]
    
    # Check if user exists with correct credentials
    for user in admin_users.values():
        if (user.get("username") == username and 
            user.get("hashed_password") == _hash_password(password) and
            user.get("is_active", True)):
            
            access_token = _generate_token(
                {"user_id": user["id"]},
                timedelta(minutes=ACCESS_TOKEN_EXPIRES_MINUTES)
            )
            refresh_token = _generate_token(
                {"user_id": user["id"], "type": "refresh"},
                timedelta(days=REFRESH_TOKEN_EXPIRES_DAYS)
            )
            
            return TokenResponse(
                access_token=access_token,
                refresh_token=refresh_token,
                token_type="Bearer",
                expires_in=ACCESS_TOKEN_EXPIRES_MINUTES * 60
            )
    
    raise HTTPException(status_code=401, detail="Invalid credentials")

def refresh_token(store: dict[str, Any], refresh_token: str) -> TokenResponse:
    """Generate new access token using refresh token."""
    if not _verify_token(refresh_token):
        raise HTTPException(status_code=401, detail="Invalid refresh token")
    
    # For simplicity, generate new tokens
    access_token = _generate_token(
        {"user_id": "admin"},
        timedelta(minutes=ACCESS_TOKEN_EXPIRES_MINUTES)
    )
    new_refresh_token = _generate_token(
        {"user_id": "admin", "type": "refresh"},
        timedelta(days=REFRESH_TOKEN_EXPIRES_DAYS)
    )
    
    return TokenResponse(
        access_token=access_token,
        refresh_token=new_refresh_token,
        token_type="Bearer",
        expires_in=ACCESS_TOKEN_EXPIRES_MINUTES * 60
    )

# Author functions
def create_author(store: dict[str, Any], data: CreateAuthorRequest) -> dict:
    """Create a new author."""
    # Check email uniqueness
    authors = store[AUTHORS_COLLECTION]
    for author in authors.values():
        if author.get("email") == data.email:
            raise HTTPException(status_code=422, detail="Email already exists")
    
    author_id = str(uuid.uuid4())
    now = datetime.utcnow()
    
    author = {
        "id": author_id,
        **data.model_dump(),
        "created_at": now,
        "updated_at": now
    }
    
    store[AUTHORS_COLLECTION][author_id] = author
    return author

def get_authors(store: dict[str, Any], search: str = None, nationality: str = None,
                is_active: bool = None, sort_by: str = "name", order: str = "asc",
                page: int = 1, page_size: int = 20) -> dict:
    """Get paginated list of authors with filtering."""
    authors = list(store[AUTHORS_COLLECTION].values())
    
    # Apply filters
    if search:
        search_lower = search.lower()
        authors = [a for a in authors 
                  if search_lower in a.get("name", "").lower() or 
                     search_lower in a.get("email", "").lower()]
    
    if nationality:
        authors = [a for a in authors if a.get("nationality") == nationality]
    
    if is_active is not None:
        authors = [a for a in authors if a.get("is_active") == is_active]
    
    # Sort
    reverse = (order == "desc")
    if sort_by == "birth_date":
        authors.sort(key=lambda a: a.get("birth_date") or date.min, reverse=reverse)
    elif sort_by == "created_at":
        authors.sort(key=lambda a: a.get("created_at", datetime.min), reverse=reverse)
    else:  # name
        authors.sort(key=lambda a: a.get("name", "").lower(), reverse=reverse)
    
    # Paginate
    total = len(authors)
    start = (page - 1) * page_size
    paginated = authors[start:start + page_size]
    
    return {
        "items": paginated,
        "total": total,
        "page": page,
        "page_size": page_size,
        "total_pages": (total + page_size - 1) // page_size
    }

def get_author(store: dict[str, Any], author_id: str) -> Optional[dict]:
    """Get author with associated book."""
    author = store[AUTHORS_COLLECTION].get(author_id)
    if not author:
        return None
    
    # Find associated book
    book = None
    books = store[BOOKS_COLLECTION]
    for b in books.values():
        if b.get("author_id") == author_id:
            book = b
            break
    
    result = author.copy()
    result["book"] = book
    return result

def update_author(store: dict[str, Any], author_id: str, data: UpdateAuthorRequest) -> Optional[dict]:
    """Update author details."""
    author = store[AUTHORS_COLLECTION].get(author_id)
    if not author:
        return None
    
    # Check email uniqueness if email is being changed
    update_data = data.model_dump(exclude_unset=True)
    if "email" in update_data and update_data["email"] != author.get("email"):
        for other_author in store[AUTHORS_COLLECTION].values():
            if other_author.get("id") != author_id and other_author.get("email") == update_data["email"]:
                raise HTTPException(status_code=422, detail="Email already exists")
    
    # Update fields
    for field, value in update_data.items():
        author[field] = value
    
    author["updated_at"] = datetime.utcnow()
    return author

def delete_author(store: dict[str, Any], author_id: str) -> bool:
    """Delete author and cascade to associated book."""
    if author_id not in store[AUTHORS_COLLECTION]:
        return False
    
    # Delete associated book
    books_to_delete = []
    for book_id, book in store[BOOKS_COLLECTION].items():
        if book.get("author_id") == author_id:
            books_to_delete.append(book_id)
    
    for book_id in books_to_delete:
        del store[BOOKS_COLLECTION][book_id]
    
    # Delete author
    del store[AUTHORS_COLLECTION][author_id]
    return True

# Book functions
def create_book(store: dict[str, Any], data: CreateBookRequest) -> dict:
    """Create a new book."""
    # Check if author exists
    if data.author_id not in store[AUTHORS_COLLECTION]:
        raise HTTPException(status_code=422, detail="Author not found")
    
    # Check one-to-one relationship (author can have max 1 book)
    books = store[BOOKS_COLLECTION]
    for book in books.values():
        if book.get("author_id") == data.author_id:
            raise HTTPException(status_code=422, detail="Author already has a book")
    
    # Check ISBN uniqueness
    for book in books.values():
        if book.get("isbn") == data.isbn:
            raise HTTPException(status_code=422, detail="ISBN already exists")
    
    book_id = str(uuid.uuid4())
    now = datetime.utcnow()
    
    book = {
        "id": book_id,
        **data.model_dump(),
        "created_at": now,
        "updated_at": now
    }
    
    store[BOOKS_COLLECTION][book_id] = book
    return book

def get_books(store: dict[str, Any], search: str = None, genre: GenreEnum = None,
              language: str = None, is_published: bool = None,
              sort_by: str = "title", order: str = "asc",
              page: int = 1, page_size: int = 20) -> dict:
    """Get paginated list of books with filtering."""
    books = list(store[BOOKS_COLLECTION].values())
    
    # Apply filters
    if search:
        search_lower = search.lower()
        books = [b for b in books 
                if search_lower in b.get("title", "").lower() or 
                   search_lower in b.get("isbn", "").lower()]
    
    if genre:
        books = [b for b in books if b.get("genre") == genre.value]
    
    if language:
        books = [b for b in books if b.get("language") == language]
    
    if is_published is not None:
        books = [b for b in books if b.get("is_published") == is_published]
    
    # Sort
    reverse = (order == "desc")
    if sort_by == "publication_date":
        books.sort(key=lambda b: b.get("publication_date") or date.min, reverse=reverse)
    elif sort_by == "pages":
        books.sort(key=lambda b: b.get("pages") or 0, reverse=reverse)
    elif sort_by == "created_at":
        books.sort(key=lambda b: b.get("created_at", datetime.min), reverse=reverse)
    else:  # title
        books.sort(key=lambda b: b.get("title", "").lower(), reverse=reverse)
    
    # Paginate
    total = len(books)
    start = (page - 1) * page_size
    paginated = books[start:start + page_size]
    
    return {
        "items": paginated,
        "total": total,
        "page": page,
        "page_size": page_size,
        "total_pages": (total + page_size - 1) // page_size
    }

def get_book(store: dict[str, Any], book_id: str) -> Optional[dict]:
    """Get book with author information."""
    book = store[BOOKS_COLLECTION].get(book_id)
    if not book:
        return None
    
    # Get associated author
    author = store[AUTHORS_COLLECTION].get(book.get("author_id"))
    
    result = book.copy()
    result["author"] = author
    return result

def update_book(store: dict[str, Any], book_id: str, data: UpdateBookRequest) -> Optional[dict]:
    """Update book details."""
    book = store[BOOKS_COLLECTION].get(book_id)
    if not book:
        return None
    
    # Check ISBN uniqueness if ISBN is being changed
    update_data = data.model_dump(exclude_unset=True)
    if "isbn" in update_data and update_data["isbn"] != book.get("isbn"):
        for other_book in store[BOOKS_COLLECTION].values():
            if other_book.get("id") != book_id and other_book.get("isbn") == update_data["isbn"]:
                raise HTTPException(status_code=422, detail="ISBN already exists")
    
    # Update fields
    for field, value in update_data.items():
        book[field] = value
    
    book["updated_at"] = datetime.utcnow()
    return book

def delete_book(store: dict[str, Any], book_id: str) -> bool:
    """Delete book."""
    if book_id not in store[BOOKS_COLLECTION]:
        return False
    
    del store[BOOKS_COLLECTION][book_id]
    return True

def seed_data() -> None:
    """Populate the store with sample data only if it is empty."""
    from src.database import get_store
    store = get_store()
    
    # Seed admin users
    if not store[ADMIN_USERS_COLLECTION]:
        admin_id = str(uuid.uuid4())
        now = datetime.utcnow()
        store[ADMIN_USERS_COLLECTION][admin_id] = {
            "id": admin_id,
            "username": "admin",
            "email": "admin@library.com",
            "hashed_password": _hash_password("admin123"),
            "role": "admin",
            "is_active": True,
            "created_at": now,
            "updated_at": now
        }
    
    # Seed authors
    if not store[AUTHORS_COLLECTION]:
        authors_data = [
            {
                "name": "George Orwell",
                "email": "george.orwell@literature.com",
                "biography": "British author and journalist known for his dystopian social criticism.",
                "birth_date": date(1903, 6, 25),
                "nationality": "British",
                "is_active": True
            },
            {
                "name": "Jane Austen", 
                "email": "jane.austen@classics.com",
                "biography": "English novelist known primarily for her six major novels.",
                "birth_date": date(1775, 12, 16),
                "nationality": "British",
                "is_active": True
            },
            {
                "name": "Isaac Asimov",
                "email": "isaac.asimov@scifi.com", 
                "biography": "American writer and professor of biochemistry, prolific science fiction author.",
                "birth_date": date(1920, 1, 2),
                "nationality": "American",
                "is_active": True
            },
            {
                "name": "Agatha Christie",
                "email": "agatha.christie@mystery.com",
                "biography": "British writer known for her detective novels.",
                "birth_date": date(1890, 9, 15),
                "nationality": "British", 
                "is_active": True
            }
        ]
        
        created_authors = []
        for author_data in authors_data:
            author_id = str(uuid.uuid4())
            now = datetime.utcnow()
            author = {
                "id": author_id,
                **author_data,
                "created_at": now,
                "updated_at": now
            }
            store[AUTHORS_COLLECTION][author_id] = author
            created_authors.append(author)
    
        # Seed books
        books_data = [
            {
                "title": "1984",
                "isbn": "978-0-452-28423-4",
                "publication_date": date(1949, 6, 8),
                "pages": 328,
                "genre": "fiction",
                "description": "A dystopian social science fiction novel about totalitarianism.",
                "language": "English",
                "is_published": True
            },
            {
                "title": "Pride and Prejudice", 
                "isbn": "978-0-14-143951-8",
                "publication_date": date(1813, 1, 28),
                "pages": 279,
                "genre": "romance",
                "description": "A romantic novel of manners set in Georgian England.",
                "language": "English",
                "is_published": True
            },
            {
                "title": "Foundation",
                "isbn": "978-0-553-29335-0",
                "publication_date": date(1951, 5, 1),
                "pages": 244,
                "genre": "sci-fi", 
                "description": "A science fiction novel about the fall and rise of galactic civilization.",
                "language": "English",
                "is_published": True
            }
        ]
        
        for i, book_data in enumerate(books_data):
            if i < len(created_authors):
                book_id = str(uuid.uuid4())
                now = datetime.utcnow()
                book = {
                    "id": book_id,
                    "author_id": created_authors[i]["id"],
                    **book_data,
                    "created_at": now,
                    "updated_at": now
                }
                store[BOOKS_COLLECTION][book_id] = book