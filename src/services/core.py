import uuid
from datetime import datetime, timedelta, date
from typing import Any, Optional
from decimal import Decimal
from src.schemas import (
    JobRequisitionRequest, ApplicationRequest, InterviewRequest, OfferRequest,
    ScreeningRequest, InterviewFeedbackRequest, OfferApprovalRequest, OfferResponseRequest
)
from src.database import get_store

# Collection keys
JOB_REQUISITIONS = "job_requisitions"
APPLICATIONS = "applications"
INTERVIEWS = "interviews"
OFFERS = "offers"

# Job Requisition functions
def _next_atn_number(store: dict[str, Any]) -> str:
    """Generate next ATN number in format REQ-YYYYMMDD-NNN"""
    today = datetime.utcnow().strftime("%Y%m%d")
    count = len(store[JOB_REQUISITIONS])
    return f"REQ-{today}-{count + 1:03d}"

def create_job_requisition(store: dict[str, Any], data: JobRequisitionRequest) -> dict:
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    
    # Validate salary range
    if data.salary_max < data.salary_min:
        return {"error": "salary_max must be >= salary_min"}
    
    record = {
        "id": record_id,
        "atn_number": _next_atn_number(store),
        "status": "DRAFT",
        **data.model_dump(),
        "published_at": None,
        "created_at": now,
        "updated_at": now,
    }
    store[JOB_REQUISITIONS][record_id] = record
    return record

def get_job_requisitions(store: dict[str, Any], status: Optional[str] = None, 
                        department: Optional[str] = None, search: Optional[str] = None,
                        page: int = 1, page_size: int = 20) -> dict:
    items = list(store[JOB_REQUISITIONS].values())
    
    # Filters
    if status:
        items = [i for i in items if i.get("status") == status]
    if department:
        items = [i for i in items if i.get("department") == department]
    if search:
        search_lower = search.lower()
        items = [i for i in items if search_lower in str(i.get("title", "")).lower() or 
                search_lower in str(i.get("description", "")).lower()]
    
    # Sort by created_at desc
    items.sort(key=lambda i: i.get("created_at") or datetime.min, reverse=True)
    
    # Paginate
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start : start + page_size]
    
    return {
        "items": paginated,
        "total": total,
        "page": page,
        "page_size": page_size
    }

def get_job_requisition(store: dict[str, Any], requisition_id: str) -> Optional[dict]:
    return store[JOB_REQUISITIONS].get(requisition_id)

def update_job_requisition(store: dict[str, Any], requisition_id: str, data: JobRequisitionRequest) -> Optional[dict]:
    record = store[JOB_REQUISITIONS].get(requisition_id)
    if not record:
        return None
    
    # Validate salary range
    if data.salary_max < data.salary_min:
        return {"error": "salary_max must be >= salary_min"}
    
    # Update all fields except immutable ones
    for field, value in data.model_dump().items():
        record[field] = value
    record["updated_at"] = datetime.utcnow()
    return record

def approve_job_requisition(store: dict[str, Any], requisition_id: str, comments: str) -> Optional[dict]:
    record = store[JOB_REQUISITIONS].get(requisition_id)
    if not record:
        return None
    
    current_status = record.get("status")
    status_transitions = {
        "DRAFT": "HM_REVIEW",
        "HM_REVIEW": "HR_REVIEW", 
        "HR_REVIEW": "RECRUITER_REVIEW",
        "RECRUITER_REVIEW": "PUBLISHED"
    }
    
    if current_status not in status_transitions:
        return {"error": f"Cannot approve job requisition with status {current_status}"}
    
    record["status"] = status_transitions[current_status]
    if record["status"] == "PUBLISHED":
        record["published_at"] = datetime.utcnow()
    record["updated_at"] = datetime.utcnow()
    return record

# Application functions
def create_application(store: dict[str, Any], data: ApplicationRequest) -> dict:
    # Validate job requisition exists
    if data.job_requisition_id not in store[JOB_REQUISITIONS]:
        return {"error": "Job requisition not found"}
    
    # Check for duplicate candidate email per job
    existing = [a for a in store[APPLICATIONS].values() 
               if a.get("job_requisition_id") == data.job_requisition_id and 
                  a.get("candidate_email") == data.candidate_email]
    if existing:
        return {"error": "Candidate has already applied for this job"}
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    
    record = {
        "id": record_id,
        "screening_status": "PENDING",
        **data.model_dump(),
        "screening_score": None,
        "screening_comments": None,
        "screened_by": None,
        "screened_at": None,
        "created_at": now,
        "updated_at": now,
    }
    store[APPLICATIONS][record_id] = record
    return record

def get_applications(store: dict[str, Any], job_requisition_id: Optional[str] = None,
                    screening_status: Optional[str] = None, search: Optional[str] = None,
                    page: int = 1, page_size: int = 20) -> dict:
    items = list(store[APPLICATIONS].values())
    
    # Filters
    if job_requisition_id:
        items = [i for i in items if i.get("job_requisition_id") == job_requisition_id]
    if screening_status:
        items = [i for i in items if i.get("screening_status") == screening_status]
    if search:
        search_lower = search.lower()
        items = [i for i in items if search_lower in str(i.get("candidate_name", "")).lower() or 
                search_lower in str(i.get("candidate_email", "")).lower()]
    
    # Sort by created_at desc
    items.sort(key=lambda i: i.get("created_at") or datetime.min, reverse=True)
    
    # Paginate
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start : start + page_size]
    
    return {
        "items": paginated,
        "total": total,
        "page": page,
        "page_size": page_size
    }

def get_application(store: dict[str, Any], application_id: str) -> Optional[dict]:
    return store[APPLICATIONS].get(application_id)

def update_application(store: dict[str, Any], application_id: str, data: ApplicationRequest) -> Optional[dict]:
    record = store[APPLICATIONS].get(application_id)
    if not record:
        return None
    
    # Update all fields except screening fields
    for field, value in data.model_dump().items():
        if field not in ["screening_status", "screening_score", "screening_comments", "screened_by", "screened_at"]:
            record[field] = value
    record["updated_at"] = datetime.utcnow()
    return record

def screen_application(store: dict[str, Any], application_id: str, data: ScreeningRequest) -> Optional[dict]:
    record = store[APPLICATIONS].get(application_id)
    if not record:
        return None
    
    if record.get("screening_status") != "PENDING":
        return {"error": "Application has already been screened"}
    
    record["screening_status"] = data.screening_status
    record["screening_score"] = data.screening_score
    record["screening_comments"] = data.screening_comments
    record["screened_by"] = str(uuid.uuid4())  # Mock screener ID
    record["screened_at"] = datetime.utcnow()
    record["updated_at"] = datetime.utcnow()
    return record

# Interview functions
def create_interview(store: dict[str, Any], data: InterviewRequest) -> dict:
    # Validate application exists
    if data.application_id not in store[APPLICATIONS]:
        return {"error": "Application not found"}
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    
    record = {
        "id": record_id,
        "status": "SCHEDULED",
        **data.model_dump(),
        "technical_rating": None,
        "communication_rating": None,
        "problem_solving_rating": None,
        "cultural_fit_rating": None,
        "overall_rating": None,
        "recommendation": None,
        "feedback_comments": None,
        "evidence": None,
        "feedback_submitted_at": None,
        "created_at": now,
        "updated_at": now,
    }
    store[INTERVIEWS][record_id] = record
    return record

def get_interviews(store: dict[str, Any], application_id: Optional[str] = None,
                  status: Optional[str] = None, interviewer_id: Optional[str] = None,
                  date_from: Optional[date] = None, date_to: Optional[date] = None,
                  page: int = 1, page_size: int = 20) -> dict:
    items = list(store[INTERVIEWS].values())
    
    # Filters
    if application_id:
        items = [i for i in items if i.get("application_id") == application_id]
    if status:
        items = [i for i in items if i.get("status") == status]
    if interviewer_id:
        items = [i for i in items if i.get("interviewer_id") == interviewer_id]
    if date_from:
        items = [i for i in items if i.get("scheduled_at") and 
                i["scheduled_at"].date() >= date_from]
    if date_to:
        items = [i for i in items if i.get("scheduled_at") and 
                i["scheduled_at"].date() <= date_to]
    
    # Sort by scheduled_at asc
    items.sort(key=lambda i: i.get("scheduled_at") or datetime.min)
    
    # Paginate
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start : start + page_size]
    
    return {
        "items": paginated,
        "total": total,
        "page": page,
        "page_size": page_size
    }

def get_interview(store: dict[str, Any], interview_id: str) -> Optional[dict]:
    return store[INTERVIEWS].get(interview_id)

def update_interview(store: dict[str, Any], interview_id: str, data: InterviewRequest) -> Optional[dict]:
    record = store[INTERVIEWS].get(interview_id)
    if not record:
        return None
    
    # Update all fields except feedback fields
    feedback_fields = ["technical_rating", "communication_rating", "problem_solving_rating", 
                      "cultural_fit_rating", "overall_rating", "recommendation", 
                      "feedback_comments", "evidence", "feedback_submitted_at"]
    
    for field, value in data.model_dump().items():
        if field not in feedback_fields:
            record[field] = value
    
    # If rescheduled, update status
    if record["status"] == "SCHEDULED":
        record["status"] = "RESCHEDULED"
    
    record["updated_at"] = datetime.utcnow()
    return record

def submit_interview_feedback(store: dict[str, Any], interview_id: str, data: InterviewFeedbackRequest) -> Optional[dict]:
    record = store[INTERVIEWS].get(interview_id)
    if not record:
        return None
    
    if record.get("status") not in ["SCHEDULED", "RESCHEDULED"]:
        return {"error": "Cannot submit feedback for interview with current status"}
    
    record["technical_rating"] = data.technical_rating
    record["communication_rating"] = data.communication_rating
    record["problem_solving_rating"] = data.problem_solving_rating
    record["cultural_fit_rating"] = data.cultural_fit_rating
    record["overall_rating"] = data.overall_rating
    record["recommendation"] = data.recommendation
    record["feedback_comments"] = data.comments
    record["evidence"] = data.evidence
    record["status"] = "COMPLETED"
    record["feedback_submitted_at"] = datetime.utcnow()
    record["updated_at"] = datetime.utcnow()
    return record

# Offer functions
def create_offer(store: dict[str, Any], data: OfferRequest) -> dict:
    # Validate application exists
    if data.application_id not in store[APPLICATIONS]:
        return {"error": "Application not found"}
    
    # Validate expiration date
    if data.offer_expires_at <= datetime.utcnow():
        return {"error": "offer_expires_at must be in the future"}
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    
    record = {
        "id": record_id,
        "status": "PENDING_APPROVAL",
        **data.model_dump(),
        "approval_decision": None,
        "approval_comments": None,
        "approval_conditions": None,
        "approved_by": None,
        "approved_at": None,
        "candidate_response": None,
        "candidate_comments": None,
        "responded_at": None,
        "extended_at": None,
        "created_at": now,
        "updated_at": now,
    }
    store[OFFERS][record_id] = record
    return record

def get_offers(store: dict[str, Any], application_id: Optional[str] = None,
               status: Optional[str] = None, page: int = 1, page_size: int = 20) -> dict:
    items = list(store[OFFERS].values())
    
    # Filters
    if application_id:
        items = [i for i in items if i.get("application_id") == application_id]
    if status:
        items = [i for i in items if i.get("status") == status]
    
    # Sort by created_at desc
    items.sort(key=lambda i: i.get("created_at") or datetime.min, reverse=True)
    
    # Paginate
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start : start + page_size]
    
    return {
        "items": paginated,
        "total": total,
        "page": page,
        "page_size": page_size
    }

def get_offer(store: dict[str, Any], offer_id: str) -> Optional[dict]:
    return store[OFFERS].get(offer_id)

def update_offer(store: dict[str, Any], offer_id: str, data: OfferRequest) -> Optional[dict]:
    record = store[OFFERS].get(offer_id)
    if not record:
        return None
    
    # Update all fields except approval/response fields
    approval_fields = ["approval_decision", "approval_comments", "approval_conditions",
                      "approved_by", "approved_at", "candidate_response", 
                      "candidate_comments", "responded_at"]
    
    for field, value in data.model_dump().items():
        if field not in approval_fields:
            record[field] = value
    record["updated_at"] = datetime.utcnow()
    return record

def approve_offer(store: dict[str, Any], offer_id: str, data: OfferApprovalRequest) -> Optional[dict]:
    record = store[OFFERS].get(offer_id)
    if not record:
        return None
    
    if record.get("status") != "PENDING_APPROVAL":
        return {"error": "Offer is not pending approval"}
    
    record["approval_decision"] = data.decision
    record["approval_comments"] = data.comments
    record["approval_conditions"] = data.conditions
    record["approved_by"] = str(uuid.uuid4())  # Mock approver ID
    record["approved_at"] = datetime.utcnow()
    
    if data.decision == "APPROVED":
        record["status"] = "APPROVED"
    
    record["updated_at"] = datetime.utcnow()
    return record

def respond_to_offer(store: dict[str, Any], offer_id: str, data: OfferResponseRequest) -> Optional[dict]:
    record = store[OFFERS].get(offer_id)
    if not record:
        return None
    
    if record.get("status") not in ["APPROVED", "EXTENDED"]:
        return {"error": "Offer cannot be responded to in current status"}
    
    record["candidate_response"] = data.response
    record["candidate_comments"] = data.comments
    record["responded_at"] = datetime.utcnow()
    record["status"] = "ACCEPTED" if data.response == "ACCEPTED" else "DECLINED"
    record["updated_at"] = datetime.utcnow()
    return record

def seed_data() -> None:
    """Populate the store with sample data only if it is empty."""
    store = get_store()
    
    if store[JOB_REQUISITIONS]:
        return  # Already seeded
    
    now = datetime.utcnow()
    today = now.date()
    
    # Seed job requisitions
    job_req_1_id = str(uuid.uuid4())
    job_req_1 = {
        "id": job_req_1_id,
        "atn_number": "REQ-20241201-001",
        "title": "Senior Software Engineer",
        "department": "Engineering",
        "location": "San Francisco, CA",
        "employment_type": "FULL_TIME",
        "salary_min": Decimal("120000"),
        "salary_max": Decimal("150000"),
        "description": "We are looking for a senior software engineer to join our platform team.",
        "requirements": "5+ years of experience with Python, FastAPI, and cloud platforms.",
        "status": "PUBLISHED",
        "hiring_manager_id": str(uuid.uuid4()),
        "recruiter_id": str(uuid.uuid4()),
        "target_start_date": today + timedelta(days=60),
        "published_at": now - timedelta(days=5),
        "created_at": now - timedelta(days=7),
        "updated_at": now - timedelta(days=5),
    }
    store[JOB_REQUISITIONS][job_req_1_id] = job_req_1
    
    job_req_2_id = str(uuid.uuid4())
    job_req_2 = {
        "id": job_req_2_id,
        "atn_number": "REQ-20241201-002",
        "title": "Product Manager",
        "department": "Product",
        "location": "New York, NY",
        "employment_type": "FULL_TIME",
        "salary_min": Decimal("110000"),
        "salary_max": Decimal("140000"),
        "description": "Product manager to lead our mobile app initiatives.",
        "requirements": "3+ years of product management experience in mobile apps.",
        "status": "HR_REVIEW",
        "hiring_manager_id": str(uuid.uuid4()),
        "recruiter_id": str(uuid.uuid4()),
        "target_start_date": today + timedelta(days=45),
        "published_at": None,
        "created_at": now - timedelta(days=3),
        "updated_at": now - timedelta(days=1),
    }
    store[JOB_REQUISITIONS][job_req_2_id] = job_req_2
    
    job_req_3_id = str(uuid.uuid4())
    job_req_3 = {
        "id": job_req_3_id,
        "atn_number": "REQ-20241201-003",
        "title": "Data Scientist",
        "department": "Data",
        "location": "Remote",
        "employment_type": "FULL_TIME",
        "salary_min": Decimal("100000"),
        "salary_max": Decimal("130000"),
        "description": "Data scientist to work on machine learning models for recommendation systems.",
        "requirements": "PhD in Statistics/Computer Science or 5+ years of ML experience.",
        "status": "PUBLISHED",
        "hiring_manager_id": str(uuid.uuid4()),
        "recruiter_id": str(uuid.uuid4()),
        "target_start_date": today + timedelta(days=90),
        "published_at": now - timedelta(days=2),
        "created_at": now - timedelta(days=4),
        "updated_at": now - timedelta(days=2),
    }
    store[JOB_REQUISITIONS][job_req_3_id] = job_req_3
    
    # Seed applications
    app_1_id = str(uuid.uuid4())
    app_1 = {
        "id": app_1_id,
        "job_requisition_id": job_req_1_id,
        "candidate_name": "Alice Johnson",
        "candidate_email": "alice.johnson@email.com",
        "candidate_phone": "+1-555-0101",
        "resume_url": "https://example.com/resumes/alice-johnson.pdf",
        "cover_letter": "I am excited to apply for the Senior Software Engineer position...",
        "screening_status": "APPROVED",
        "screening_score": 85,
        "screening_comments": "Strong technical background, good cultural fit",
        "screened_by": str(uuid.uuid4()),
        "screened_at": now - timedelta(days=2),
        "created_at": now - timedelta(days=4),
        "updated_at": now - timedelta(days=2),
    }
    store[APPLICATIONS][app_1_id] = app_1
    
    app_2_id = str(uuid.uuid4())
    app_2 = {
        "id": app_2_id,
        "job_requisition_id": job_req_1_id,
        "candidate_name": "Bob Smith",
        "candidate_email": "bob.smith@email.com",
        "candidate_phone": "+1-555-0102",
        "resume_url": "https://example.com/resumes/bob-smith.pdf",
        "cover_letter": "I have 7 years of experience in backend development...",
        "screening_status": "PENDING",
        "screening_score": None,
        "screening_comments": None,
        "screened_by": None,
        "screened_at": None,
        "created_at": now - timedelta(days=1),
        "updated_at": now - timedelta(days=1),
    }
    store[APPLICATIONS][app_2_id] = app_2
    
    app_3_id = str(uuid.uuid4())
    app_3 = {
        "id": app_3_id,
        "job_requisition_id": job_req_3_id,
        "candidate_name": "Carol Davis",
        "candidate_email": "carol.davis@email.com",
        "candidate_phone": "+1-555-0103",
        "resume_url": "https://example.com/resumes/carol-davis.pdf",
        "cover_letter": "PhD in Machine Learning with 6 years of industry experience...",
        "screening_status": "APPROVED",
        "screening_score": 92,
        "screening_comments": "Exceptional qualifications, perfect match for the role",
        "screened_by": str(uuid.uuid4()),
        "screened_at": now - timedelta(hours=12),
        "created_at": now - timedelta(days=2),
        "updated_at": now - timedelta(hours=12),
    }
    store[APPLICATIONS][app_3_id] = app_3
    
    # Seed interviews
    interview_1_id = str(uuid.uuid4())
    interview_1 = {
        "id": interview_1_id,
        "application_id": app_1_id,
        "interview_type": "TECHNICAL",
        "scheduled_at": now + timedelta(days=2, hours=10),
        "duration_minutes": 90,
        "interviewer_id": str(uuid.uuid4()),
        "meeting_url": "https://meet.google.com/abc-def-ghi",
        "location": None,
        "notes": "Technical interview focusing on system design and algorithms",
        "status": "SCHEDULED",
        "technical_rating": None,
        "communication_rating": None,
        "problem_solving_rating": None,
        "cultural_fit_rating": None,
        "overall_rating": None,
        "recommendation": None,
        "feedback_comments": None,
        "evidence": None,
        "feedback_submitted_at": None,
        "created_at": now - timedelta(days=1),
        "updated_at": now - timedelta(days=1),
    }
    store[INTERVIEWS][interview_1_id] = interview_1
    
    interview_2_id = str(uuid.uuid4())
    interview_2 = {
        "id": interview_2_id,
        "application_id": app_3_id,
        "interview_type": "VIDEO",
        "scheduled_at": now - timedelta(hours=2),
        "duration_minutes": 60,
        "interviewer_id": str(uuid.uuid4()),
        "meeting_url": "https://zoom.us/j/123456789",
        "location": None,
        "notes": "Initial screening interview",
        "status": "COMPLETED",
        "technical_rating": 5,
        "communication_rating": 4,
        "problem_solving_rating": 5,
        "cultural_fit_rating": 4,
        "overall_rating": 5,
        "recommendation": "STRONG_PASS",
        "feedback_comments": "Excellent candidate with deep ML expertise and clear communication",
        "evidence": "Demonstrated strong understanding of recommendation algorithms and scalability concerns",
        "feedback_submitted_at": now - timedelta(minutes=30),
        "created_at": now - timedelta(hours=25),
        "updated_at": now - timedelta(minutes=30),
    }
    store[INTERVIEWS][interview_2_id] = interview_2
    
    # Seed offers
    offer_1_id = str(uuid.uuid4())
    offer_1 = {
        "id": offer_1_id,
        "application_id": app_3_id,
        "salary": Decimal("125000"),
        "bonus": Decimal("15000"),
        "equity": "0.5%",
        "benefits": "Full health, dental, vision insurance. 401k with 6% match. Unlimited PTO.",
        "start_date": today + timedelta(days=30),
        "offer_expires_at": now + timedelta(days=7),
        "notes": "Competitive offer reflecting candidate's exceptional qualifications",
        "status": "APPROVED",
        "approval_decision": "APPROVED",
        "approval_comments": "Strong candidate, approve at proposed compensation level",
        "approval_conditions": None,
        "approved_by": str(uuid.uuid4()),
        "approved_at": now - timedelta(hours=6),
        "candidate_response": None,
        "candidate_comments": None,
        "responded_at": None,
        "extended_at": None,
        "created_at": now - timedelta(hours=8),
        "updated_at": now - timedelta(hours=6),
    }
    store[OFFERS][offer_1_id] = offer_1