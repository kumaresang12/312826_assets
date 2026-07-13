from pydantic import BaseModel, Field, ConfigDict
from typing import Optional, List, Literal
from datetime import datetime, date
from enum import Enum

class GenreEnum(str, Enum):
    fiction = "fiction"
    non_fiction = "non-fiction"
    mystery = "mystery"
    romance = "romance"
    sci_fi = "sci-fi"
    fantasy = "fantasy"
    biography = "biography"
    history = "history"
    science = "science"
    other = "other"

class SortOrderEnum(str, Enum):
    asc = "asc"
    desc = "desc"

class TokenResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    access_token: str
    refresh_token: str
    token_type: str = "Bearer"
    expires_in: int = 3600

class LoginRequest(BaseModel):
    username: str = Field(..., min_length=3, max_length=50)
    password: str = Field(..., min_length=6, max_length=128)

class RefreshTokenRequest(BaseModel):
    refresh_token: str

class ErrorResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    status_code: int
    error_type: str
    message: str
    details: Optional[dict] = None

# Author schemas
class AuthorBase(BaseModel):
    name: str = Field(..., min_length=2, max_length=255)
    email: str = Field(..., max_length=255)
    biography: Optional[str] = Field(None, max_length=2000)
    birth_date: Optional[date] = None
    nationality: str = Field(..., max_length=100)
    is_active: bool = True

class CreateAuthorRequest(AuthorBase):
    pass

class UpdateAuthorRequest(BaseModel):
    name: Optional[str] = Field(None, min_length=2, max_length=255)
    email: Optional[str] = Field(None, max_length=255)
    biography: Optional[str] = Field(None, max_length=2000)
    birth_date: Optional[date] = None
    nationality: Optional[str] = Field(None, max_length=100)
    is_active: Optional[bool] = None

class AuthorResponse(AuthorBase):
    model_config = ConfigDict(from_attributes=True)
    id: str
    created_at: datetime
    updated_at: datetime

class AuthorDetailResponse(AuthorResponse):
    book: Optional['BookResponse'] = None

class AuthorListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[AuthorResponse]
    total: int
    page: int
    page_size: int
    total_pages: int

# Book schemas
class BookBase(BaseModel):
    title: str = Field(..., min_length=1, max_length=500)
    isbn: str = Field(..., pattern=r"^(?:ISBN(?:-1[03])?:? )?(?=[0-9X]{10}$|(?=(?:[0-9]+[- ]){3})[- 0-9X]{13}$|97[89][0-9]{10}$|(?=(?:[0-9]+[- ]){4})[- 0-9]{17}$)(?:97[89][- ]?)?[0-9]{1,5}[- ]?[0-9]+[- ]?[0-9]+[- ]?[0-9X]$")
    publication_date: Optional[date] = None
    pages: Optional[int] = Field(None, ge=1)
    genre: GenreEnum
    description: Optional[str] = Field(None, max_length=2000)
    language: str = Field(..., max_length=50)
    is_published: bool = False

class CreateBookRequest(BookBase):
    author_id: str

class UpdateBookRequest(BaseModel):
    title: Optional[str] = Field(None, min_length=1, max_length=500)
    isbn: Optional[str] = Field(None, pattern=r"^(?:ISBN(?:-1[03])?:? )?(?=[0-9X]{10}$|(?=(?:[0-9]+[- ]){3})[- 0-9X]{13}$|97[89][0-9]{10}$|(?=(?:[0-9]+[- ]){4})[- 0-9]{17}$)(?:97[89][- ]?)?[0-9]{1,5}[- ]?[0-9]+[- ]?[0-9]+[- ]?[0-9X]$")
    publication_date: Optional[date] = None
    pages: Optional[int] = Field(None, ge=1)
    genre: Optional[GenreEnum] = None
    description: Optional[str] = Field(None, max_length=2000)
    language: Optional[str] = Field(None, max_length=50)
    is_published: Optional[bool] = None

class BookResponse(BookBase):
    model_config = ConfigDict(from_attributes=True)
    id: str
    author_id: str
    created_at: datetime
    updated_at: datetime

class BookDetailResponse(BookResponse):
    author: AuthorResponse

class BookListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[BookResponse]
    total: int
    page: int
    page_size: int
    total_pages: int