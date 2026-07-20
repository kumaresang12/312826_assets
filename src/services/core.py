import uuid
from datetime import datetime, date, timedelta
from decimal import Decimal
from typing import Any, Optional
from src.schemas import (
    BookRequest, BookUpdate, MemberRequest, MemberUpdate,
    LoanRequest, PayFineRequest
)
from src.database import get_store

# Collection constants
BOOKS_COLLECTION = "books"
MEMBERS_COLLECTION = "members"
LOANS_COLLECTION = "loans"
FINES_COLLECTION = "fines"

# Book management
def create_book(store: dict[str, Any], data: BookRequest) -> dict:
    # Check ISBN uniqueness
    for book in store[BOOKS_COLLECTION].values():
        if book["isbn"] == data.isbn:
            raise ValueError("ISBN already exists")
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        **data.model_dump(),
        "available_copies": 1,  # Default to 1 copy
        "total_copies": 1,
        "created_at": now,
        "updated_at": now,
    }
    store[BOOKS_COLLECTION][record_id] = record
    return record

def get_books(store: dict[str, Any], search: str = None, genre: str = None, 
              author: str = None, availability: str = None, publication_year: int = None,
              sort_by: str = "created_at", order: str = "desc",
              page: int = 1, page_size: int = 20) -> dict:
    items = []
    for book in store[BOOKS_COLLECTION].values():
        # Calculate available copies based on active loans
        active_loans = sum(1 for loan in store[LOANS_COLLECTION].values() 
                          if loan["book_id"] == book["id"] and loan["status"] in ["active", "overdue"])
        book["available_copies"] = max(0, book["total_copies"] - active_loans)
        items.append(book)
    
    # Apply filters
    if search:
        search_lower = search.lower()
        items = [i for i in items if (
            search_lower in i.get("title", "").lower() or
            search_lower in i.get("author", "").lower() or
            search_lower in i.get("isbn", "").lower()
        )]
    
    if genre:
        items = [i for i in items if i.get("genre") == genre]
    
    if author:
        items = [i for i in items if i.get("author") == author]
    
    if availability:
        if availability == "available":
            items = [i for i in items if i["available_copies"] > 0]
        elif availability == "unavailable":
            items = [i for i in items if i["available_copies"] == 0]
    
    if publication_year:
        items = [i for i in items if i.get("publication_date") and 
                 i["publication_date"].year == publication_year]
    
    # Sort
    reverse = (order == "desc")
    if sort_by == "publication_date":
        items.sort(key=lambda i: i.get("publication_date") or date.min, reverse=reverse)
    else:
        items.sort(key=lambda i: i.get(sort_by) or "", reverse=reverse)
    
    # Paginate
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start : start + page_size]
    
    return {
        "books": paginated,
        "total": total,
        "page": page,
        "page_size": page_size,
        "total_pages": (total + page_size - 1) // page_size
    }

def get_book(store: dict[str, Any], book_id: str) -> Optional[dict]:
    book = store[BOOKS_COLLECTION].get(book_id)
    if book:
        # Calculate available copies
        active_loans = sum(1 for loan in store[LOANS_COLLECTION].values() 
                          if loan["book_id"] == book_id and loan["status"] in ["active", "overdue"])
        book["available_copies"] = max(0, book["total_copies"] - active_loans)
    return book

def update_book(store: dict[str, Any], book_id: str, data: BookUpdate) -> Optional[dict]:
    book = store[BOOKS_COLLECTION].get(book_id)
    if not book:
        return None
    
    update_data = data.model_dump(exclude_unset=True)
    
    # Check ISBN uniqueness if being updated
    if "isbn" in update_data and update_data["isbn"] != book["isbn"]:
        for other_book in store[BOOKS_COLLECTION].values():
            if other_book["id"] != book_id and other_book["isbn"] == update_data["isbn"]:
                raise ValueError("ISBN already exists")
    
    for field, value in update_data.items():
        book[field] = value
    book["updated_at"] = datetime.utcnow()
    
    # Calculate available copies
    active_loans = sum(1 for loan in store[LOANS_COLLECTION].values() 
                      if loan["book_id"] == book_id and loan["status"] in ["active", "overdue"])
    book["available_copies"] = max(0, book["total_copies"] - active_loans)
    
    return book

def delete_book(store: dict[str, Any], book_id: str) -> bool:
    if book_id not in store[BOOKS_COLLECTION]:
        return False
    
    # Check for active loans
    active_loans = [loan for loan in store[LOANS_COLLECTION].values() 
                   if loan["book_id"] == book_id and loan["status"] in ["active", "overdue"]]
    if active_loans:
        raise ValueError("Cannot delete book with active loans")
    
    del store[BOOKS_COLLECTION][book_id]
    return True

# Member management
def create_member(store: dict[str, Any], data: MemberRequest) -> dict:
    # Check email uniqueness
    for member in store[MEMBERS_COLLECTION].values():
        if member["email"].lower() == data.email.lower():
            raise ValueError("Email already exists")
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    today = date.today()
    
    # Generate membership ID
    count = len(store[MEMBERS_COLLECTION])
    membership_id = f"LIB-{count + 1:06d}"
    
    record = {
        "id": record_id,
        "membership_id": membership_id,
        **data.model_dump(),
        "status": "active",
        "join_date": today,
        "active_loans": 0,
        "outstanding_fines": Decimal("0.00"),
        "created_at": now,
        "updated_at": now,
    }
    store[MEMBERS_COLLECTION][record_id] = record
    return record

def get_members(store: dict[str, Any], search: str = None, status: str = None,
                sort_by: str = "name", order: str = "asc",
                page: int = 1, page_size: int = 20) -> dict:
    items = []
    for member in store[MEMBERS_COLLECTION].values():
        # Calculate active loans and outstanding fines
        member["active_loans"] = sum(1 for loan in store[LOANS_COLLECTION].values() 
                                   if loan["member_id"] == member["id"] and loan["status"] in ["active", "overdue"])
        member["outstanding_fines"] = sum(Decimal(str(fine["amount"])) for fine in store[FINES_COLLECTION].values() 
                                        if fine["member_id"] == member["id"] and fine["status"] == "unpaid")
        items.append(member)
    
    # Apply filters
    if search:
        search_lower = search.lower()
        items = [i for i in items if (
            search_lower in f"{i.get('first_name', '')} {i.get('last_name', '')}".lower() or
            search_lower in i.get("email", "").lower() or
            search_lower in i.get("membership_id", "").lower()
        )]
    
    if status:
        items = [i for i in items if i.get("status") == status]
    
    # Sort
    reverse = (order == "desc")
    if sort_by == "name":
        items.sort(key=lambda i: f"{i.get('first_name', '')} {i.get('last_name', '')}", reverse=reverse)
    else:
        items.sort(key=lambda i: i.get(sort_by) or "", reverse=reverse)
    
    # Paginate
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start : start + page_size]
    
    return {
        "members": paginated,
        "total": total,
        "page": page,
        "page_size": page_size,
        "total_pages": (total + page_size - 1) // page_size
    }

def get_member(store: dict[str, Any], member_id: str) -> Optional[dict]:
    member = store[MEMBERS_COLLECTION].get(member_id)
    if member:
        # Calculate active loans and outstanding fines
        member["active_loans"] = sum(1 for loan in store[LOANS_COLLECTION].values() 
                                   if loan["member_id"] == member_id and loan["status"] in ["active", "overdue"])
        member["outstanding_fines"] = sum(Decimal(str(fine["amount"])) for fine in store[FINES_COLLECTION].values() 
                                        if fine["member_id"] == member_id and fine["status"] == "unpaid")
    return member

def update_member(store: dict[str, Any], member_id: str, data: MemberUpdate) -> Optional[dict]:
    member = store[MEMBERS_COLLECTION].get(member_id)
    if not member:
        return None
    
    update_data = data.model_dump(exclude_unset=True)
    
    # Check email uniqueness if being updated
    if "email" in update_data and update_data["email"].lower() != member["email"].lower():
        for other_member in store[MEMBERS_COLLECTION].values():
            if other_member["id"] != member_id and other_member["email"].lower() == update_data["email"].lower():
                raise ValueError("Email already exists")
    
    for field, value in update_data.items():
        member[field] = value
    member["updated_at"] = datetime.utcnow()
    
    # Calculate active loans and outstanding fines
    member["active_loans"] = sum(1 for loan in store[LOANS_COLLECTION].values() 
                               if loan["member_id"] == member_id and loan["status"] in ["active", "overdue"])
    member["outstanding_fines"] = sum(Decimal(str(fine["amount"])) for fine in store[FINES_COLLECTION].values() 
                                    if fine["member_id"] == member_id and fine["status"] == "unpaid")
    
    # Auto-update status based on business rules
    if member["outstanding_fines"] > Decimal("50.00") or member["active_loans"] > 10:
        member["status"] = "suspended"
    elif member["status"] == "suspended" and member["outstanding_fines"] <= Decimal("50.00") and member["active_loans"] <= 10:
        member["status"] = "active"
    
    return member

def delete_member(store: dict[str, Any], member_id: str) -> bool:
    member = store[MEMBERS_COLLECTION].get(member_id)
    if not member:
        return False
    
    # Check for active loans
    active_loans = [loan for loan in store[LOANS_COLLECTION].values() 
                   if loan["member_id"] == member_id and loan["status"] in ["active", "overdue"]]
    if active_loans:
        raise ValueError("Cannot delete member with active loans")
    
    # Check for outstanding fines
    outstanding_fines = sum(Decimal(str(fine["amount"])) for fine in store[FINES_COLLECTION].values() 
                          if fine["member_id"] == member_id and fine["status"] == "unpaid")
    if outstanding_fines > 0:
        raise ValueError("Cannot delete member with outstanding fines")
    
    del store[MEMBERS_COLLECTION][member_id]
    return True

# Loan management
def create_loan(store: dict[str, Any], data: LoanRequest) -> dict:
    # Validate member exists and is active
    member = store[MEMBERS_COLLECTION].get(data.member_id)
    if not member:
        raise ValueError("Member not found")
    if member["status"] != "active":
        raise ValueError("Member is not active")
    
    # Validate book exists and has available copies
    book = store[BOOKS_COLLECTION].get(data.book_id)
    if not book:
        raise ValueError("Book not found")
    
    active_loans = sum(1 for loan in store[LOANS_COLLECTION].values() 
                      if loan["book_id"] == data.book_id and loan["status"] in ["active", "overdue"])
    available_copies = max(0, book["total_copies"] - active_loans)
    if available_copies == 0:
        raise ValueError("Book is not available")
    
    # Check member loan limit
    member_active_loans = sum(1 for loan in store[LOANS_COLLECTION].values() 
                            if loan["member_id"] == data.member_id and loan["status"] in ["active", "overdue"])
    if member_active_loans >= 10:
        raise ValueError("Member has reached maximum loan limit")
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    today = date.today()
    due_date = today + timedelta(days=21)
    
    record = {
        "id": record_id,
        "member_id": data.member_id,
        "book_id": data.book_id,
        "member_name": f"{member['first_name']} {member['last_name']}",
        "book_title": book["title"],
        "book_author": book["author"],
        "checkout_date": today,
        "due_date": due_date,
        "return_date": None,
        "status": "active",
        "is_overdue": False,
        "days_overdue": 0,
        "notes": data.notes,
        "created_at": now,
        "updated_at": now,
    }
    store[LOANS_COLLECTION][record_id] = record
    return record

def get_loans(store: dict[str, Any], member_id: str = None, book_id: str = None,
              status: str = None, overdue: bool = None,
              sort_by: str = "checkout_date", order: str = "desc",
              page: int = 1, page_size: int = 20) -> dict:
    items = []
    today = date.today()
    
    for loan in store[LOANS_COLLECTION].values():
        # Calculate computed fields
        if loan["return_date"] is None:
            loan["is_overdue"] = loan["due_date"] < today
            loan["days_overdue"] = max(0, (today - loan["due_date"]).days) if loan["is_overdue"] else 0
            if loan["is_overdue"]:
                loan["status"] = "overdue"
            else:
                loan["status"] = "active"
        else:
            loan["is_overdue"] = False
            loan["days_overdue"] = 0
            loan["status"] = "returned"
        
        # Populate member and book details
        member = store[MEMBERS_COLLECTION].get(loan["member_id"])
        book = store[BOOKS_COLLECTION].get(loan["book_id"])
        if member:
            loan["member_name"] = f"{member['first_name']} {member['last_name']}"
        if book:
            loan["book_title"] = book["title"]
            loan["book_author"] = book["author"]
        
        items.append(loan)
    
    # Apply filters
    if member_id:
        items = [i for i in items if i.get("member_id") == member_id]
    
    if book_id:
        items = [i for i in items if i.get("book_id") == book_id]
    
    if status:
        items = [i for i in items if i.get("status") == status]
    
    if overdue is not None:
        items = [i for i in items if i.get("is_overdue") == overdue]
    
    # Sort
    reverse = (order == "desc")
    items.sort(key=lambda i: i.get(sort_by) or "", reverse=reverse)
    
    # Paginate
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start : start + page_size]
    
    return {
        "loans": paginated,
        "total": total,
        "page": page,
        "page_size": page_size,
        "total_pages": (total + page_size - 1) // page_size
    }

def return_loan(store: dict[str, Any], loan_id: str) -> Optional[dict]:
    loan = store[LOANS_COLLECTION].get(loan_id)
    if not loan:
        return None
    
    if loan["status"] == "returned":
        raise ValueError("Loan is already returned")
    
    today = date.today()
    loan["return_date"] = today
    loan["status"] = "returned"
    loan["is_overdue"] = False
    loan["days_overdue"] = 0
    loan["updated_at"] = datetime.utcnow()
    
    # Create overdue fine if applicable
    if loan["due_date"] < today:
        days_overdue = (today - loan["due_date"]).days
        fine_amount = Decimal(str(days_overdue * 0.25))
        auto_create_overdue_fine(store, loan_id, loan["member_id"], fine_amount)
    
    return loan

def auto_create_overdue_fine(store: dict[str, Any], loan_id: str, member_id: str, amount: Decimal) -> dict:
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    today = date.today()
    due_date = today + timedelta(days=30)
    
    # Get member and loan details for display
    member = store[MEMBERS_COLLECTION].get(member_id)
    loan = store[LOANS_COLLECTION].get(loan_id)
    book = store[BOOKS_COLLECTION].get(loan["book_id"]) if loan else None
    
    record = {
        "id": record_id,
        "member_id": member_id,
        "loan_id": loan_id,
        "member_name": f"{member['first_name']} {member['last_name']}" if member else "",
        "book_title": book["title"] if book else "",
        "fine_type": "overdue",
        "amount": amount,
        "status": "unpaid",
        "created_date": today,
        "due_date": due_date,
        "paid_date": None,
        "payment_method": None,
        "notes": None,
        "created_at": now,
        "updated_at": now,
    }
    store[FINES_COLLECTION][record_id] = record
    return record

# Fine management
def get_fines(store: dict[str, Any], member_id: str = None, status: str = None,
              sort_by: str = "created_date", order: str = "desc",
              page: int = 1, page_size: int = 20) -> dict:
    items = []
    
    for fine in store[FINES_COLLECTION].values():
        # Populate member details
        member = store[MEMBERS_COLLECTION].get(fine["member_id"])
        if member:
            fine["member_name"] = f"{member['first_name']} {member['last_name']}"
        
        # Populate book details if loan_id exists
        if fine.get("loan_id"):
            loan = store[LOANS_COLLECTION].get(fine["loan_id"])
            if loan:
                book = store[BOOKS_COLLECTION].get(loan["book_id"])
                if book:
                    fine["book_title"] = book["title"]
        
        items.append(fine)
    
    # Apply filters
    if member_id:
        items = [i for i in items if i.get("member_id") == member_id]
    
    if status:
        items = [i for i in items if i.get("status") == status]
    
    # Sort
    reverse = (order == "desc")
    items.sort(key=lambda i: i.get(sort_by) or "", reverse=reverse)
    
    # Paginate
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start : start + page_size]
    
    return {
        "fines": paginated,
        "total": total,
        "page": page,
        "page_size": page_size,
        "total_pages": (total + page_size - 1) // page_size
    }

def pay_fine(store: dict[str, Any], fine_id: str, payment_data: PayFineRequest) -> Optional[dict]:
    fine = store[FINES_COLLECTION].get(fine_id)
    if not fine:
        return None
    
    if fine["status"] != "unpaid":
        raise ValueError("Fine is not payable")
    
    if payment_data.amount != fine["amount"]:
        raise ValueError("Payment amount must match fine amount exactly")
    
    fine["status"] = "paid"
    fine["paid_date"] = date.today()
    fine["payment_method"] = payment_data.payment_method
    if payment_data.notes:
        fine["notes"] = payment_data.notes
    fine["updated_at"] = datetime.utcnow()
    
    return fine

# Seed data
def seed_data() -> None:
    """Populate the store with sample data only if it is empty."""
    store = get_store()
    
    # Seed books
    if not store[BOOKS_COLLECTION]:
        books_data = [
            {
                "isbn": "978-0-7432-7356-5",
                "title": "The Great Gatsby",
                "author": "F. Scott Fitzgerald",
                "publisher": "Scribner",
                "publication_date": date(1925, 4, 10),
                "genre": "Classic Literature",
                "description": "A classic American novel set in the Jazz Age",
                "pages": 180,
                "language": "English"
            },
            {
                "isbn": "978-0-06-112008-4",
                "title": "To Kill a Mockingbird",
                "author": "Harper Lee",
                "publisher": "J. B. Lippincott & Co.",
                "publication_date": date(1960, 7, 11),
                "genre": "Fiction",
                "description": "A gripping tale of racial injustice and childhood innocence",
                "pages": 324,
                "language": "English"
            },
            {
                "isbn": "978-0-452-28423-4",
                "title": "1984",
                "author": "George Orwell",
                "publisher": "Secker & Warburg",
                "publication_date": date(1949, 6, 8),
                "genre": "Dystopian Fiction",
                "description": "A dystopian social science fiction novel",
                "pages": 328,
                "language": "English"
            }
        ]
        
        for book_data in books_data:
            create_book(store, BookRequest(**book_data))
    
    # Seed members
    if not store[MEMBERS_COLLECTION]:
        members_data = [
            {
                "first_name": "John",
                "last_name": "Smith",
                "email": "john.smith@email.com",
                "phone": "555-0101",
                "address_line1": "123 Main St",
                "city": "Anytown",
                "state": "CA",
                "zip_code": "12345",
                "date_of_birth": date(1985, 5, 15)
            },
            {
                "first_name": "Jane",
                "last_name": "Doe",
                "email": "jane.doe@email.com",
                "phone": "555-0102",
                "address_line1": "456 Oak Ave",
                "city": "Somewhere",
                "state": "NY",
                "zip_code": "67890",
                "date_of_birth": date(1990, 8, 22)
            },
            {
                "first_name": "Bob",
                "last_name": "Johnson",
                "email": "bob.johnson@email.com",
                "phone": "555-0103",
                "address_line1": "789 Pine Rd",
                "city": "Elsewhere",
                "state": "TX",
                "zip_code": "54321",
                "date_of_birth": date(1978, 12, 3)
            }
        ]
        
        for member_data in members_data:
            create_member(store, MemberRequest(**member_data))