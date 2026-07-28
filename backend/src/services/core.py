"""In-memory store for feedback with CRUD operations."""
import uuid
from datetime import datetime, timezone
from typing import Optional

from src.schemas import FeedbackCreate, Feedback


# In-memory storage
_store: dict[str, dict] = {}


def _mask_email(email: str) -> str:
    """Mask email for privacy (e.g., john@email.com -> j***@email.com)."""
    if "@" not in email:
        return email
    local, domain = email.split("@", 1)
    if len(local) <= 1:
        masked_local = local[0] + "***"
    else:
        masked_local = local[0] + "***"
    return f"{masked_local}@{domain}"


def create_feedback(data: FeedbackCreate) -> Feedback:
    """Create a new feedback entry."""
    feedback_id = str(uuid.uuid4())
    now = datetime.now(timezone.utc)
    
    feedback_dict = {
        "id": feedback_id,
        "name": data.name,
        "email": data.email,
        "rating": data.rating,
        "comment": data.comment,
        "created_at": now,
    }
    
    _store[feedback_id] = feedback_dict
    
    return Feedback(
        id=uuid.UUID(feedback_id),
        name=feedback_dict["name"],
        email=feedback_dict["email"],
        rating=feedback_dict["rating"],
        comment=feedback_dict["comment"],
        createdAt=feedback_dict["created_at"],
    )


def get_all_feedback(
    page: int = 1,
    limit: int = 20,
    sort: str = "createdAt",
    order: str = "desc",
    mask_emails: bool = True,
) -> tuple[list[Feedback], int]:
    """Get all feedback with pagination and sorting."""
    # Get all feedback as list
    all_feedback = list(_store.values())
    
    # Sort by created_at
    reverse = order.lower() == "desc"
    all_feedback.sort(key=lambda x: x["created_at"], reverse=reverse)
    
    total = len(all_feedback)
    
    # Paginate
    start = (page - 1) * limit
    end = start + limit
    paginated = all_feedback[start:end]
    
    # Convert to Feedback models
    result = []
    for f in paginated:
        email = _mask_email(f["email"]) if mask_emails else f["email"]
        result.append(Feedback(
            id=uuid.UUID(f["id"]),
            name=f["name"],
            email=email,
            rating=f["rating"],
            comment=f["comment"],
            createdAt=f["created_at"],
        ))
    
    return result, total


def get_feedback_by_id(feedback_id: str) -> Optional[Feedback]:
    """Get feedback by ID."""
    if feedback_id not in _store:
        return None
    
    f = _store[feedback_id]
    return Feedback(
        id=uuid.UUID(f["id"]),
        name=f["name"],
        email=f["email"],
        rating=f["rating"],
        comment=f["comment"],
        createdAt=f["created_at"],
    )


def _seed() -> None:
    """Seed the store with initial data if empty."""
    if _store:
        return
    
    seed_data = [
        {
            "name": "Alice Johnson",
            "email": "alice.johnson@example.com",
            "rating": 5,
            "comment": "Absolutely love this product! It exceeded all my expectations and the quality is outstanding. Highly recommend to anyone looking for a reliable solution.",
        },
        {
            "name": "Bob Smith",
            "email": "bob.smith@email.com",
            "rating": 4,
            "comment": "Great product overall. The delivery was fast and the packaging was excellent. Only minor issue was the setup instructions could be clearer.",
        },
        {
            "name": "Carol Williams",
            "email": "carol.w@company.org",
            "rating": 3,
            "comment": "Decent product for the price. Does what it's supposed to do but nothing extraordinary. Would consider buying again if on sale.",
        },
        {
            "name": "David Brown",
            "email": "david.brown@mail.net",
            "rating": 5,
            "comment": "This is exactly what I was looking for! The customer service team was also very helpful when I had questions. Five stars all the way!",
        },
        {
            "name": "Emma Davis",
            "email": "emma.d@work.com",
            "rating": 2,
            "comment": "Unfortunately, the product didn't meet my expectations. The quality seemed lower than advertised. Hope future versions improve.",
        },
    ]
    
    # Create feedback with staggered timestamps for realistic ordering
    from datetime import timedelta
    base_time = datetime.now(timezone.utc) - timedelta(days=5)
    
    for i, data in enumerate(seed_data):
        feedback_id = str(uuid.uuid4())
        created_at = base_time + timedelta(days=i, hours=i * 2)
        
        _store[feedback_id] = {
            "id": feedback_id,
            "name": data["name"],
            "email": data["email"],
            "rating": data["rating"],
            "comment": data["comment"],
            "created_at": created_at,
        }


# Initialize seed data on module load
_seed()
