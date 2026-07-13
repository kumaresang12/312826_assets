import uuid
from datetime import datetime, date, timedelta
from typing import Any, Optional
from fastapi import HTTPException
from src.schemas import (
    CandidateRequest, PositionRequest, InterviewRequest
)
from src.database import get_store

_CANDIDATES = "candidates"
_POSITIONS = "positions"
_INTERVIEWS = "interviews"

# Candidate CRUD
def create_candidate(store: dict[str, Any], data: CandidateRequest) -> dict:
    # Validate email uniqueness
    existing_candidates = list(store[_CANDIDATES].values())
    if any(c.get("email") == data.email for c in existing_candidates):
        raise HTTPException(status_code=422, detail="Email already exists")
    
    # Validate position_id if provided
    if data.position_id and data.position_id not in store[_POSITIONS]:
        raise HTTPException(status_code=404, detail="Position not found")
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        **data.model_dump(),
        "created_at": now,
        "updated_at": now,
    }
    store[_CANDIDATES][record_id] = record
    return record

def get_candidates(store: dict[str, Any], status: str = None, tier: str = None, 
                  search: str = None, page: int = 1, page_size: int = 20) -> dict:
    items = list(store[_CANDIDATES].values())
    
    # Filters
    if status:
        items = [i for i in items if i.get("status") == status]
    if tier:
        items = [i for i in items if i.get("tier") == tier]
    if search:
        search_lower = search.lower()
        items = [i for i in items if (
            search_lower in str(i.get("first_name", "")).lower() or
            search_lower in str(i.get("last_name", "")).lower() or
            search_lower in str(i.get("email", "")).lower()
        )]
    
    # Sort by created_at desc
    items.sort(key=lambda i: i.get("created_at") or datetime.min, reverse=True)
    
    # Paginate
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]
    
    return {
        "candidates": paginated,
        "total": total,
        "page": page,
        "page_size": page_size
    }

def get_candidate(store: dict[str, Any], candidate_id: str) -> Optional[dict]:
    return store[_CANDIDATES].get(candidate_id)

def update_candidate(store: dict[str, Any], candidate_id: str, data: CandidateRequest) -> Optional[dict]:
    record = store[_CANDIDATES].get(candidate_id)
    if not record:
        return None
    
    # Validate email uniqueness if changed
    if data.email != record.get("email"):
        existing_candidates = list(store[_CANDIDATES].values())
        if any(c.get("email") == data.email and c.get("id") != candidate_id for c in existing_candidates):
            raise HTTPException(status_code=422, detail="Email already exists")
    
    # Validate position_id if provided
    if data.position_id and data.position_id not in store[_POSITIONS]:
        raise HTTPException(status_code=404, detail="Position not found")
    
    # Update all fields
    for field, value in data.model_dump().items():
        record[field] = value
    record["updated_at"] = datetime.utcnow()
    return record

def delete_candidate(store: dict[str, Any], candidate_id: str) -> bool:
    if candidate_id not in store[_CANDIDATES]:
        return False
    
    # Cascade delete interviews
    interviews_to_delete = [
        iid for iid, interview in store[_INTERVIEWS].items()
        if interview.get("candidate_id") == candidate_id
    ]
    for iid in interviews_to_delete:
        del store[_INTERVIEWS][iid]
    
    del store[_CANDIDATES][candidate_id]
    return True

# Position CRUD
def create_position(store: dict[str, Any], data: PositionRequest) -> dict:
    # Validate salary constraint
    if (data.salary_min is not None and data.salary_max is not None and 
        data.salary_min > data.salary_max):
        raise HTTPException(status_code=422, detail="salary_max must be >= salary_min")
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        **data.model_dump(),
        "created_at": now,
        "updated_at": now,
    }
    store[_POSITIONS][record_id] = record
    return record

def get_positions(store: dict[str, Any], status: str = None, tier: str = None,
                 department: str = None, page: int = 1, page_size: int = 20) -> dict:
    items = list(store[_POSITIONS].values())
    
    # Filters
    if status:
        items = [i for i in items if i.get("status") == status]
    if tier:
        items = [i for i in items if i.get("tier") == tier]
    if department:
        items = [i for i in items if i.get("department") == department]
    
    # Add candidate count
    for item in items:
        candidate_count = sum(
            1 for c in store[_CANDIDATES].values()
            if c.get("position_id") == item["id"]
        )
        item["candidate_count"] = candidate_count
    
    # Sort by created_at desc
    items.sort(key=lambda i: i.get("created_at") or datetime.min, reverse=True)
    
    # Paginate
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]
    
    return {
        "positions": paginated,
        "total": total,
        "page": page,
        "page_size": page_size
    }

def get_position(store: dict[str, Any], position_id: str) -> Optional[dict]:
    position = store[_POSITIONS].get(position_id)
    if position:
        # Add candidate count
        candidate_count = sum(
            1 for c in store[_CANDIDATES].values()
            if c.get("position_id") == position_id
        )
        position = {**position, "candidate_count": candidate_count}
    return position

def update_position(store: dict[str, Any], position_id: str, data: PositionRequest) -> Optional[dict]:
    record = store[_POSITIONS].get(position_id)
    if not record:
        return None
    
    # Validate salary constraint
    salary_min = data.salary_min if data.salary_min is not None else record.get("salary_min")
    salary_max = data.salary_max if data.salary_max is not None else record.get("salary_max")
    if (salary_min is not None and salary_max is not None and salary_min > salary_max):
        raise HTTPException(status_code=422, detail="salary_max must be >= salary_min")
    
    # Update all fields
    for field, value in data.model_dump().items():
        record[field] = value
    record["updated_at"] = datetime.utcnow()
    
    # Add candidate count for response
    candidate_count = sum(
        1 for c in store[_CANDIDATES].values()
        if c.get("position_id") == position_id
    )
    record["candidate_count"] = candidate_count
    
    return record

# Interview CRUD
def create_interview(store: dict[str, Any], data: InterviewRequest) -> dict:
    # Validate candidate_id exists
    if data.candidate_id not in store[_CANDIDATES]:
        raise HTTPException(status_code=404, detail="Candidate not found")
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        **data.model_dump(),
        "created_at": now,
        "updated_at": now,
    }
    store[_INTERVIEWS][record_id] = record
    return record

def get_interviews(store: dict[str, Any], status: str = None, interviewer_id: str = None,
                  candidate_id: str = None, date_from: date = None, date_to: date = None,
                  page: int = 1, page_size: int = 20) -> dict:
    items = list(store[_INTERVIEWS].values())
    
    # Filters
    if status:
        items = [i for i in items if i.get("status") == status]
    if interviewer_id:
        items = [i for i in items if i.get("interviewer_id") == interviewer_id]
    if candidate_id:
        items = [i for i in items if i.get("candidate_id") == candidate_id]
    if date_from:
        items = [i for i in items if i.get("scheduled_at") and 
                i["scheduled_at"].date() >= date_from]
    if date_to:
        items = [i for i in items if i.get("scheduled_at") and 
                i["scheduled_at"].date() <= date_to]
    
    # Sort by scheduled_at desc
    items.sort(key=lambda i: i.get("scheduled_at") or datetime.min, reverse=True)
    
    # Paginate
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]
    
    return {
        "interviews": paginated,
        "total": total,
        "page": page,
        "page_size": page_size
    }

def get_interview(store: dict[str, Any], interview_id: str) -> Optional[dict]:
    return store[_INTERVIEWS].get(interview_id)

def update_interview(store: dict[str, Any], interview_id: str, data: InterviewRequest) -> Optional[dict]:
    record = store[_INTERVIEWS].get(interview_id)
    if not record:
        return None
    
    # Validate candidate_id if changed
    if data.candidate_id != record.get("candidate_id"):
        if data.candidate_id not in store[_CANDIDATES]:
            raise HTTPException(status_code=404, detail="Candidate not found")
    
    # Update all fields
    for field, value in data.model_dump().items():
        record[field] = value
    record["updated_at"] = datetime.utcnow()
    return record

# Dashboard metrics
def get_dashboard_metrics(store: dict[str, Any]) -> dict:
    candidates = list(store[_CANDIDATES].values())
    positions = list(store[_POSITIONS].values())
    interviews = list(store[_INTERVIEWS].values())
    
    # Calculate this week's interviews
    today = date.today()
    week_start = today - timedelta(days=today.weekday())
    week_end = week_start + timedelta(days=6)
    
    interviews_this_week = sum(
        1 for interview in interviews
        if interview.get("scheduled_at") and 
        week_start <= interview["scheduled_at"].date() <= week_end
    )
    
    # Calculate average cycle time (simplified - from creation to hired)
    hired_candidates = [c for c in candidates if c.get("status") == "hired"]
    if hired_candidates:
        cycle_times = []
        for candidate in hired_candidates:
            created = candidate.get("created_at")
            updated = candidate.get("updated_at")
            if created and updated:
                cycle_time = (updated - created).days
                cycle_times.append(cycle_time)
        avg_cycle_time = sum(cycle_times) / len(cycle_times) if cycle_times else 0
    else:
        avg_cycle_time = 0
    
    # Group by status
    candidates_by_status = {}
    for candidate in candidates:
        status = candidate.get("status", "new")
        candidates_by_status[status] = candidates_by_status.get(status, 0) + 1
    
    # Group positions by tier
    positions_by_tier = {}
    for position in positions:
        tier = position.get("tier", "entry")
        positions_by_tier[tier] = positions_by_tier.get(tier, 0) + 1
    
    return {
        "total_candidates": len(candidates),
        "active_positions": sum(1 for p in positions if p.get("status") == "open"),
        "interviews_this_week": interviews_this_week,
        "avg_cycle_time_days": round(avg_cycle_time, 1),
        "candidates_by_status": candidates_by_status,
        "positions_by_tier": positions_by_tier
    }

def seed_data() -> None:
    """Populate the store with sample data only if it is empty."""
    store = get_store()
    
    # Seed positions first
    if not store[_POSITIONS]:
        positions_data = [
            {
                "title": "Senior Software Engineer",
                "department": "Engineering",
                "tier": "senior",
                "status": "open",
                "hiring_manager": "Sarah Chen",
                "description": "Lead development of core platform features",
                "requirements": "5+ years Python/JavaScript experience, system design knowledge",
                "salary_min": 120000,
                "salary_max": 160000,
                "headcount": 2
            },
            {
                "title": "Frontend Developer",
                "department": "Engineering", 
                "tier": "entry",
                "status": "open",
                "hiring_manager": "Mike Johnson",
                "description": "Build responsive web applications",
                "requirements": "React, TypeScript, CSS expertise",
                "salary_min": 80000,
                "salary_max": 100000,
                "headcount": 1
            },
            {
                "title": "Data Scientist",
                "department": "Analytics",
                "tier": "surge",
                "status": "open", 
                "hiring_manager": "Dr. Lisa Wong",
                "description": "Machine learning and data analysis",
                "requirements": "PhD in relevant field, Python, ML frameworks",
                "salary_min": 140000,
                "salary_max": 180000,
                "headcount": 1
            }
        ]
        
        for pos_data in positions_data:
            from src.schemas import PositionRequest
            pos_req = PositionRequest(**pos_data)
            create_position(store, pos_req)
    
    # Seed candidates
    if not store[_CANDIDATES]:
        position_ids = list(store[_POSITIONS].keys())
        candidates_data = [
            {
                "first_name": "Alex",
                "last_name": "Rodriguez",
                "email": "alex.rodriguez@email.com",
                "phone": "+1-555-0101",
                "tier": "senior",
                "status": "interview",
                "position_id": position_ids[0],
                "resume_url": "https://example.com/resumes/alex-rodriguez.pdf",
                "github_profile": "https://github.com/alexrod",
                "linkedin_profile": "https://linkedin.com/in/alex-rodriguez",
                "screening_score": 85.5,
                "portfolio_score": 92.0,
                "notes": "Strong technical background, great communication skills"
            },
            {
                "first_name": "Jordan",
                "last_name": "Kim", 
                "email": "jordan.kim@email.com",
                "phone": "+1-555-0102",
                "tier": "entry",
                "status": "screening",
                "position_id": position_ids[1],
                "resume_url": "https://example.com/resumes/jordan-kim.pdf",
                "github_profile": "https://github.com/jordank",
                "screening_score": 78.0,
                "notes": "Recent bootcamp graduate, eager to learn"
            },
            {
                "first_name": "Dr. Maria",
                "last_name": "Santos",
                "email": "maria.santos@university.edu", 
                "tier": "surge",
                "status": "assessment",
                "position_id": position_ids[2],
                "resume_url": "https://example.com/resumes/maria-santos.pdf",
                "linkedin_profile": "https://linkedin.com/in/maria-santos-phd",
                "screening_score": 95.0,
                "portfolio_score": 88.5,
                "notes": "PhD in Machine Learning, published researcher"
            },
            {
                "first_name": "Chris",
                "last_name": "Taylor",
                "email": "chris.taylor@email.com",
                "phone": "+1-555-0104",
                "tier": "senior", 
                "status": "new",
                "resume_url": "https://example.com/resumes/chris-taylor.pdf",
                "github_profile": "https://github.com/ctaylor",
                "notes": "Referred by current employee"
            }
        ]
        
        for cand_data in candidates_data:
            from src.schemas import CandidateRequest
            cand_req = CandidateRequest(**cand_data)
            create_candidate(store, cand_req)
    
    # Seed interviews
    if not store[_INTERVIEWS]:
        candidate_ids = list(store[_CANDIDATES].keys())
        now = datetime.utcnow()
        
        interviews_data = [
            {
                "candidate_id": candidate_ids[0],
                "interviewer_name": "Sarah Chen",
                "interviewer_email": "sarah.chen@company.com",
                "scheduled_at": now + timedelta(days=2),
                "interview_type": "technical",
                "status": "scheduled",
                "meeting_link": "https://meet.google.com/abc-defg-hij"
            },
            {
                "candidate_id": candidate_ids[1], 
                "interviewer_name": "Mike Johnson",
                "interviewer_email": "mike.johnson@company.com",
                "scheduled_at": now + timedelta(days=1),
                "interview_type": "phone_screen",
                "status": "scheduled",
                "meeting_link": "https://zoom.us/j/123456789"
            },
            {
                "candidate_id": candidate_ids[0],
                "interviewer_name": "Tom Wilson", 
                "interviewer_email": "tom.wilson@company.com",
                "scheduled_at": now - timedelta(days=3),
                "interview_type": "behavioral",
                "status": "completed",
                "feedback": "Excellent cultural fit, strong problem-solving approach",
                "score": 4.5,
                "recommendation": "strong_hire"
            }
        ]
        
        for int_data in interviews_data:
            from src.schemas import InterviewRequest
            int_req = InterviewRequest(**int_data)
            create_interview(store, int_req)