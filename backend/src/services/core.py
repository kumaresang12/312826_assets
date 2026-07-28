"""In-memory storage and CRUD operations for the Feedback API."""

import uuid
from datetime import datetime, timedelta, timezone
from typing import Optional, List, Dict, Any
from collections import defaultdict


# ============ In-Memory Storage ============

_store: Dict[str, Dict[str, Any]] = {
    "feedback": {}
}


# ============ Feedback CRUD ============

def create_feedback(rating: int, comment: Optional[str]) -> Dict[str, Any]:
    """Create a new feedback entry."""
    feedback_id = str(uuid.uuid4())
    now = datetime.now(timezone.utc)
    
    feedback = {
        "id": feedback_id,
        "rating": rating,
        "comment": comment,
        "created_at": now,
    }
    
    _store["feedback"][feedback_id] = feedback
    return feedback


def get_feedback_by_id(feedback_id: str) -> Optional[Dict[str, Any]]:
    """Get a single feedback entry by ID."""
    return _store["feedback"].get(feedback_id)


def delete_feedback(feedback_id: str) -> bool:
    """Delete a feedback entry. Returns True if deleted, False if not found."""
    if feedback_id in _store["feedback"]:
        del _store["feedback"][feedback_id]
        return True
    return False


def list_feedback(
    page: int = 1,
    limit: int = 10,
    start_date: Optional[datetime] = None,
    end_date: Optional[datetime] = None,
    ratings: Optional[List[int]] = None,
) -> Dict[str, Any]:
    """List feedback with pagination and filtering."""
    all_feedback = list(_store["feedback"].values())
    
    # Apply filters
    filtered = all_feedback
    
    if start_date:
        filtered = [f for f in filtered if f["created_at"] >= start_date]
    
    if end_date:
        filtered = [f for f in filtered if f["created_at"] <= end_date]
    
    if ratings:
        filtered = [f for f in filtered if f["rating"] in ratings]
    
    # Sort by created_at descending (newest first)
    filtered.sort(key=lambda x: x["created_at"], reverse=True)
    
    # Pagination
    total_items = len(filtered)
    total_pages = max(1, (total_items + limit - 1) // limit)
    
    start_idx = (page - 1) * limit
    end_idx = start_idx + limit
    paginated = filtered[start_idx:end_idx]
    
    return {
        "data": paginated,
        "pagination": {
            "current_page": page,
            "total_pages": total_pages,
            "total_items": total_items,
            "items_per_page": limit,
        }
    }


# ============ Analytics Functions ============

def get_analytics_summary(
    start_date: Optional[datetime] = None,
    end_date: Optional[datetime] = None,
) -> Dict[str, Any]:
    """Get aggregate analytics metrics."""
    all_feedback = list(_store["feedback"].values())
    
    # Apply date filters if provided
    filtered = all_feedback
    if start_date:
        filtered = [f for f in filtered if f["created_at"] >= start_date]
    if end_date:
        filtered = [f for f in filtered if f["created_at"] <= end_date]
    
    total = len(filtered)
    
    if total == 0:
        return {
            "total_submissions": 0,
            "average_rating": 0.0,
            "rating_breakdown": {"1": 0, "2": 0, "3": 0, "4": 0, "5": 0},
            "recent_activity": {"last_24_hours": 0, "last_7_days": 0}
        }
    
    # Calculate average rating
    avg_rating = round(sum(f["rating"] for f in filtered) / total, 1)
    
    # Rating breakdown
    breakdown = {"1": 0, "2": 0, "3": 0, "4": 0, "5": 0}
    for f in filtered:
        breakdown[str(f["rating"])] += 1
    
    # Recent activity (always based on all data, not filtered)
    now = datetime.now(timezone.utc)
    last_24h = sum(1 for f in all_feedback if f["created_at"] >= now - timedelta(hours=24))
    last_7d = sum(1 for f in all_feedback if f["created_at"] >= now - timedelta(days=7))
    
    return {
        "total_submissions": total,
        "average_rating": avg_rating,
        "rating_breakdown": breakdown,
        "recent_activity": {
            "last_24_hours": last_24h,
            "last_7_days": last_7d
        }
    }


def get_rating_distribution(
    start_date: Optional[datetime] = None,
    end_date: Optional[datetime] = None,
) -> List[Dict[str, Any]]:
    """Get rating distribution with counts and percentages."""
    all_feedback = list(_store["feedback"].values())
    
    # Apply date filters
    filtered = all_feedback
    if start_date:
        filtered = [f for f in filtered if f["created_at"] >= start_date]
    if end_date:
        filtered = [f for f in filtered if f["created_at"] <= end_date]
    
    total = len(filtered)
    
    # Count each rating
    counts = defaultdict(int)
    for f in filtered:
        counts[f["rating"]] += 1
    
    distribution = []
    for rating in range(1, 6):
        count = counts.get(rating, 0)
        percentage = round((count / total * 100), 1) if total > 0 else 0.0
        distribution.append({
            "rating": rating,
            "count": count,
            "percentage": percentage
        })
    
    return distribution


def get_trends(
    period: str = "day",
    start_date: Optional[datetime] = None,
    end_date: Optional[datetime] = None,
) -> Dict[str, Any]:
    """Get time-series trends for average rating and submission count."""
    all_feedback = list(_store["feedback"].values())
    
    # Default to last 30 days if no dates provided
    now = datetime.now(timezone.utc)
    if not end_date:
        end_date = now
    if not start_date:
        start_date = end_date - timedelta(days=30)
    
    # Filter by date range
    filtered = [f for f in all_feedback if start_date <= f["created_at"] <= end_date]
    
    # Group by period
    grouped: Dict[str, List[Dict[str, Any]]] = defaultdict(list)
    
    for f in filtered:
        dt = f["created_at"]
        if period == "day":
            key = dt.strftime("%Y-%m-%d")
        elif period == "week":
            # Start of week (Monday)
            week_start = dt - timedelta(days=dt.weekday())
            key = week_start.strftime("%Y-%m-%d")
        elif period == "month":
            key = dt.strftime("%Y-%m")
        else:
            key = dt.strftime("%Y-%m-%d")
        
        grouped[key].append(f)
    
    # Calculate averages
    data = []
    for date_key in sorted(grouped.keys()):
        entries = grouped[date_key]
        avg = round(sum(e["rating"] for e in entries) / len(entries), 2)
        data.append({
            "date": date_key,
            "average_rating": avg,
            "count": len(entries)
        })
    
    return {
        "period": period,
        "data": data
    }


def get_all_feedback_for_export(
    start_date: Optional[datetime] = None,
    end_date: Optional[datetime] = None,
    ratings: Optional[List[int]] = None,
) -> List[Dict[str, Any]]:
    """Get all feedback for CSV export (no pagination)."""
    all_feedback = list(_store["feedback"].values())
    
    filtered = all_feedback
    
    if start_date:
        filtered = [f for f in filtered if f["created_at"] >= start_date]
    
    if end_date:
        filtered = [f for f in filtered if f["created_at"] <= end_date]
    
    if ratings:
        filtered = [f for f in filtered if f["rating"] in ratings]
    
    # Sort by created_at descending
    filtered.sort(key=lambda x: x["created_at"], reverse=True)
    
    return filtered


# ============ Seed Data ============

def _seed() -> None:
    """Seed the store with sample feedback data."""
    if _store["feedback"]:
        return  # Already seeded
    
    now = datetime.now(timezone.utc)
    
    # Create sample feedback spread over the last 30 days
    sample_data = [
        (5, "Excellent product! Highly recommend.", 0),
        (4, "Good overall experience, minor issues.", 1),
        (5, "Best customer service I've experienced.", 2),
        (3, "Average. Could be better.", 3),
        (4, "Nice features, good value.", 4),
        (2, "Had some problems with the interface.", 5),
        (5, "Love it! Will buy again.", 6),
        (4, "Pretty good, meets expectations.", 7),
        (5, None, 8),
        (1, "Very disappointed with the quality.", 9),
        (4, "Solid product, fast delivery.", 10),
        (5, "Exceeded my expectations!", 11),
        (3, "It's okay, nothing special.", 12),
        (4, "Good value for money.", 13),
        (5, "Fantastic experience from start to finish.", 14),
        (2, "Not as described, somewhat misleading.", 15),
        (4, "Would recommend to friends.", 16),
        (5, "Perfect! Exactly what I needed.", 17),
        (3, "Decent but room for improvement.", 18),
        (4, "Happy with my purchase.", 19),
        (5, "Outstanding quality and service.", 20),
        (1, "Terrible experience, want a refund.", 21),
        (4, "Meets most of my needs.", 22),
        (5, "Can't believe how good this is!", 23),
        (3, "Satisfactory, nothing more.", 24),
        (4, "Good product, minor flaws.", 25),
        (5, "Absolutely love everything about it!", 26),
        (2, "Expected more for the price.", 27),
        (4, "Reliable and well-made.", 28),
        (5, "Simply the best!", 29),
    ]
    
    for rating, comment, days_ago in sample_data:
        feedback_id = str(uuid.uuid4())
        created_at = now - timedelta(days=days_ago, hours=days_ago % 12)
        
        _store["feedback"][feedback_id] = {
            "id": feedback_id,
            "rating": rating,
            "comment": comment,
            "created_at": created_at,
        }


# Initialize seed data on module load
_seed()
