import uuid
from datetime import datetime, date, timedelta
from typing import Any, Optional, List
from fastapi import HTTPException, UploadFile
from src.schemas import (
    RegistrationCreateRequest, RegistrationUpdateRequest, RegistrationResponse,
    ProgramCreateRequest, ProgramUpdateRequest, ProgramResponse,
    DocumentResponse, DuplicateCheckResponse, RecommendationRequest, 
    RecommendationResponse, ProgramRecommendation, AdminDashboardResponse,
    PopularProgram
)
from src.database import get_store

# Registration functions
REGISTRATION_COLLECTION = "registrations"

def _next_registration_number(store: dict[str, Any]) -> str:
    count = len(store[REGISTRATION_COLLECTION])
    return f"REG-{count + 1:04d}"

def create_registration(store: dict[str, Any], data: RegistrationCreateRequest) -> dict:
    # Check for duplicate email
    for reg in store[REGISTRATION_COLLECTION].values():
        if reg["email"].lower() == data.email.lower():
            raise HTTPException(status_code=400, detail="Email already registered")
    
    # Validate program if provided
    if data.program_id:
        program = store["programs"].get(data.program_id)
        if not program or not program["is_active"]:
            raise HTTPException(status_code=404, detail="Program not found or inactive")
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        "registration_number": _next_registration_number(store),
        **data.model_dump(),
        "status": "draft",
        "email_verified": False,
        "admin_notes": None,
        "created_at": now,
        "updated_at": now,
    }
    store[REGISTRATION_COLLECTION][record_id] = record
    
    # Add program and documents for response
    result = dict(record)
    if data.program_id:
        result["program"] = store["programs"].get(data.program_id)
    result["documents"] = [
        doc for doc in store["documents"].values() 
        if doc["registration_id"] == record_id
    ]
    
    return result

def get_registrations(store: dict[str, Any], status: str = None, program_id: str = None,
                     search: str = None, sort_by: str = "created_at", order: str = "desc",
                     page: int = 1, page_size: int = 20) -> dict:
    items = list(store[REGISTRATION_COLLECTION].values())
    
    # Filters
    if status:
        items = [i for i in items if i.get("status") == status]
    if program_id:
        items = [i for i in items if i.get("program_id") == program_id]
    if search:
        search_lower = search.lower()
        items = [i for i in items if (
            search_lower in str(i.get("first_name", "")).lower() or
            search_lower in str(i.get("last_name", "")).lower() or
            search_lower in str(i.get("email", "")).lower()
        )]
    
    # Sort
    reverse = (order == "desc")
    if sort_by == "last_name":
        items.sort(key=lambda i: i.get("last_name", "").lower(), reverse=reverse)
    else:
        items.sort(key=lambda i: i.get(sort_by) or "", reverse=reverse)
    
    # Paginate
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]
    
    # Add related data
    for item in paginated:
        if item.get("program_id"):
            item["program"] = store["programs"].get(item["program_id"])
        item["documents"] = [
            doc for doc in store["documents"].values() 
            if doc["registration_id"] == item["id"]
        ]
    
    return {
        "registrations": paginated,
        "pagination": {
            "page": page,
            "page_size": page_size,
            "total_items": total,
            "total_pages": (total + page_size - 1) // page_size
        }
    }

def get_registration(store: dict[str, Any], registration_id: str) -> Optional[dict]:
    record = store[REGISTRATION_COLLECTION].get(registration_id)
    if not record:
        return None
    
    result = dict(record)
    if record.get("program_id"):
        result["program"] = store["programs"].get(record["program_id"])
    result["documents"] = [
        doc for doc in store["documents"].values() 
        if doc["registration_id"] == registration_id
    ]
    return result

def update_registration(store: dict[str, Any], registration_id: str, data: RegistrationUpdateRequest) -> Optional[dict]:
    record = store[REGISTRATION_COLLECTION].get(registration_id)
    if not record:
        return None
    
    # Validate program if being updated
    if data.program_id is not None:
        program = store["programs"].get(data.program_id)
        if not program or not program["is_active"]:
            raise HTTPException(status_code=404, detail="Program not found or inactive")
    
    # Update fields
    update_data = data.model_dump(exclude_unset=True)
    for field, value in update_data.items():
        record[field] = value
    record["updated_at"] = datetime.utcnow()
    
    # Return with related data
    result = dict(record)
    if record.get("program_id"):
        result["program"] = store["programs"].get(record["program_id"])
    result["documents"] = [
        doc for doc in store["documents"].values() 
        if doc["registration_id"] == registration_id
    ]
    return result

def approve_registration(store: dict[str, Any], registration_id: str, notes: str = None) -> Optional[dict]:
    record = store[REGISTRATION_COLLECTION].get(registration_id)
    if not record:
        return None
    
    record["status"] = "approved"
    record["admin_notes"] = notes
    record["updated_at"] = datetime.utcnow()
    
    result = dict(record)
    if record.get("program_id"):
        result["program"] = store["programs"].get(record["program_id"])
    result["documents"] = [
        doc for doc in store["documents"].values() 
        if doc["registration_id"] == registration_id
    ]
    return result

def reject_registration(store: dict[str, Any], registration_id: str, reason: str, notes: str = None) -> Optional[dict]:
    record = store[REGISTRATION_COLLECTION].get(registration_id)
    if not record:
        return None
    
    record["status"] = "rejected"
    combined_notes = f"Rejection reason: {reason}"
    if notes:
        combined_notes += f"\nAdmin notes: {notes}"
    record["admin_notes"] = combined_notes
    record["updated_at"] = datetime.utcnow()
    
    result = dict(record)
    if record.get("program_id"):
        result["program"] = store["programs"].get(record["program_id"])
    result["documents"] = [
        doc for doc in store["documents"].values() 
        if doc["registration_id"] == registration_id
    ]
    return result

def check_duplicate_registration(store: dict[str, Any], email: str, first_name: str, last_name: str) -> dict:
    # Check exact email match
    for reg in store[REGISTRATION_COLLECTION].values():
        if reg["email"].lower() == email.lower():
            result = dict(reg)
            if reg.get("program_id"):
                result["program"] = store["programs"].get(reg["program_id"])
            result["documents"] = [
                doc for doc in store["documents"].values() 
                if doc["registration_id"] == reg["id"]
            ]
            return {
                "is_duplicate": True,
                "existing_registration": result
            }
    
    # Check fuzzy name match with same email domain
    email_domain = email.split("@")[1].lower() if "@" in email else ""
    for reg in store[REGISTRATION_COLLECTION].values():
        reg_domain = reg["email"].split("@")[1].lower() if "@" in reg["email"] else ""
        if (email_domain == reg_domain and 
            reg["first_name"].lower() == first_name.lower() and 
            reg["last_name"].lower() == last_name.lower()):
            result = dict(reg)
            if reg.get("program_id"):
                result["program"] = store["programs"].get(reg["program_id"])
            result["documents"] = [
                doc for doc in store["documents"].values() 
                if doc["registration_id"] == reg["id"]
            ]
            return {
                "is_duplicate": True,
                "existing_registration": result
            }
    
    return {
        "is_duplicate": False,
        "existing_registration": None
    }

# Program functions
PROGRAM_COLLECTION = "programs"

def create_program(store: dict[str, Any], data: ProgramCreateRequest) -> dict:
    # Check for duplicate name
    for prog in store[PROGRAM_COLLECTION].values():
        if prog["name"].lower() == data.name.lower():
            raise HTTPException(status_code=400, detail="Program name already exists")
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        **data.model_dump(),
        "created_at": now,
        "updated_at": now,
    }
    store[PROGRAM_COLLECTION][record_id] = record
    return record

def get_programs(store: dict[str, Any], active: bool = None, category: str = None, search: str = None) -> List[dict]:
    items = list(store[PROGRAM_COLLECTION].values())
    
    if active is not None:
        items = [i for i in items if i.get("is_active") == active]
    if category:
        items = [i for i in items if i.get("category") == category]
    if search:
        search_lower = search.lower()
        items = [i for i in items if (
            search_lower in str(i.get("name", "")).lower() or
            search_lower in str(i.get("description", "")).lower()
        )]
    
    items.sort(key=lambda i: i.get("name", "").lower())
    return items

def get_program(store: dict[str, Any], program_id: str) -> Optional[dict]:
    return store[PROGRAM_COLLECTION].get(program_id)

def update_program(store: dict[str, Any], program_id: str, data: ProgramUpdateRequest) -> Optional[dict]:
    record = store[PROGRAM_COLLECTION].get(program_id)
    if not record:
        return None
    
    # Check for duplicate name if being updated
    if data.name is not None:
        for prog_id, prog in store[PROGRAM_COLLECTION].items():
            if prog_id != program_id and prog["name"].lower() == data.name.lower():
                raise HTTPException(status_code=400, detail="Program name already exists")
    
    update_data = data.model_dump(exclude_unset=True)
    for field, value in update_data.items():
        record[field] = value
    record["updated_at"] = datetime.utcnow()
    return record

def delete_program(store: dict[str, Any], program_id: str) -> bool:
    if program_id not in store[PROGRAM_COLLECTION]:
        return False
    
    # Check for associated registrations
    has_registrations = any(
        reg.get("program_id") == program_id 
        for reg in store[REGISTRATION_COLLECTION].values()
    )
    
    if has_registrations:
        # Soft delete - set inactive
        store[PROGRAM_COLLECTION][program_id]["is_active"] = False
        store[PROGRAM_COLLECTION][program_id]["updated_at"] = datetime.utcnow()
    else:
        # Hard delete
        del store[PROGRAM_COLLECTION][program_id]
    
    return True

def recommend_programs(store: dict[str, Any], data: RecommendationRequest) -> dict:
    active_programs = [p for p in store[PROGRAM_COLLECTION].values() if p.get("is_active", True)]
    recommendations = []
    
    for program in active_programs:
        score = 0.0
        reasons = []
        
        # Interest matching (40% weight)
        program_keywords = (program.get("name", "") + " " + program.get("description", "")).lower()
        interest_matches = sum(1 for interest in data.interests if interest.lower() in program_keywords)
        if interest_matches > 0:
            interest_score = min(40.0, (interest_matches / len(data.interests)) * 40.0)
            score += interest_score
            reasons.append(f"Matches {interest_matches} of your interests")
        
        # Education level matching (35% weight)
        education_map = {
            "high_school": ["undergraduate", "certificate"],
            "bachelors": ["graduate", "certificate"],
            "masters": ["graduate", "certificate", "doctorate"]
        }
        
        if program["category"] in education_map.get(data.education_level, []):
            score += 35.0
            reasons.append(f"Appropriate for your {data.education_level.replace('_', ' ')} level")
        
        # Experience matching (25% weight)
        if data.experience_years is not None:
            if data.experience_years >= 3 and program["category"] == "graduate":
                score += 25.0
                reasons.append("Good fit for your work experience")
            elif data.experience_years < 3 and program["category"] in ["undergraduate", "certificate"]:
                score += 25.0
                reasons.append("Suitable for your experience level")
            else:
                score += 10.0  # Partial credit
        
        # Career goals matching (bonus points)
        if data.career_goals and program.get("description"):
            career_words = data.career_goals.lower().split()
            description_words = program["description"].lower().split()
            matches = sum(1 for word in career_words if word in description_words)
            if matches > 0:
                score += min(15.0, matches * 3.0)
                reasons.append("Aligns with your career goals")
        
        if score > 0:
            recommendations.append({
                "program": program,
                "match_score": round(score, 1),
                "match_reasons": reasons
            })
    
    # Sort by score descending and take top 5
    recommendations.sort(key=lambda x: x["match_score"], reverse=True)
    recommendations = recommendations[:5]
    
    return {"recommendations": recommendations}

# Document functions
DOCUMENT_COLLECTION = "documents"

def upload_document(store: dict[str, Any], file: UploadFile, document_type: str, registration_id: str) -> dict:
    # Validate registration exists
    if registration_id not in store[REGISTRATION_COLLECTION]:
        raise HTTPException(status_code=400, detail="Registration not found")
    
    # Validate document type
    valid_types = ["transcript", "id_document", "resume", "personal_statement"]
    if document_type not in valid_types:
        raise HTTPException(status_code=400, detail="Invalid document type")
    
    # Validate file
    if not file.filename:
        raise HTTPException(status_code=400, detail="No file provided")
    
    # Mock file validation
    max_size = 10 * 1024 * 1024  # 10MB
    allowed_types = {
        "transcript": ["application/pdf", "application/msword"],
        "id_document": ["image/jpeg", "image/png", "application/pdf"],
        "resume": ["application/pdf", "application/msword"],
        "personal_statement": ["application/pdf", "application/msword", "text/plain"]
    }
    
    content_type = file.content_type or "application/octet-stream"
    file_size = 0  # Mock size - would get from file.size in real implementation
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    
    # Generate mock S3 URL
    upload_url = f"https://documents.example.com/{record_id}/{file.filename}"
    
    record = {
        "id": record_id,
        "registration_id": registration_id,
        "document_type": document_type,
        "filename": file.filename,
        "file_size": file_size or 1024,  # Mock size
        "mime_type": content_type,
        "upload_url": upload_url,
        "is_verified": False,
        "created_at": now,
    }
    store[DOCUMENT_COLLECTION][record_id] = record
    return record

def delete_document(store: dict[str, Any], document_id: str) -> bool:
    if document_id not in store[DOCUMENT_COLLECTION]:
        return False
    del store[DOCUMENT_COLLECTION][document_id]
    return True

# Admin functions
def get_admin_dashboard(store: dict[str, Any]) -> dict:
    registrations = list(store[REGISTRATION_COLLECTION].values())
    programs = list(store[PROGRAM_COLLECTION].values())
    
    total_registrations = len(registrations)
    pending_registrations = sum(1 for r in registrations if r.get("status") == "pending")
    approved_registrations = sum(1 for r in registrations if r.get("status") == "approved")
    rejected_registrations = sum(1 for r in registrations if r.get("status") == "rejected")
    
    # Completion rate: non-draft registrations
    completed_registrations = sum(1 for r in registrations if r.get("status") != "draft")
    completion_rate = (completed_registrations / total_registrations * 100) if total_registrations > 0 else 0.0
    
    # Mock average processing time
    avg_processing_time_hours = 24.5
    
    # Recent registrations (last 5)
    recent_registrations = sorted(registrations, key=lambda r: r.get("created_at", ""), reverse=True)[:5]
    for reg in recent_registrations:
        if reg.get("program_id"):
            reg["program"] = store[PROGRAM_COLLECTION].get(reg["program_id"])
        reg["documents"] = [
            doc for doc in store[DOCUMENT_COLLECTION].values() 
            if doc["registration_id"] == reg["id"]
        ]
    
    # Popular programs
    program_counts = {}
    for reg in registrations:
        if reg.get("program_id"):
            program_counts[reg["program_id"]] = program_counts.get(reg["program_id"], 0) + 1
    
    popular_programs = []
    for program_id, count in sorted(program_counts.items(), key=lambda x: x[1], reverse=True)[:5]:
        program = store[PROGRAM_COLLECTION].get(program_id)
        if program:
            popular_programs.append({
                "program": program,
                "registration_count": count
            })
    
    return {
        "total_registrations": total_registrations,
        "pending_registrations": pending_registrations,
        "approved_registrations": approved_registrations,
        "rejected_registrations": rejected_registrations,
        "completion_rate": round(completion_rate, 1),
        "avg_processing_time_hours": avg_processing_time_hours,
        "recent_registrations": recent_registrations,
        "popular_programs": popular_programs
    }

def seed_data() -> None:
    """Populate the store with sample data only if it is empty."""
    store = get_store()
    
    # Seed programs first
    if not store[PROGRAM_COLLECTION]:
        programs_data = [
            {
                "name": "Computer Science Bachelor",
                "description": "Comprehensive undergraduate program covering programming, algorithms, and software engineering",
                "category": "undergraduate",
                "duration_months": 48,
                "tuition_amount": 45000.00,
                "requirements": ["High school diploma", "Math proficiency", "SAT scores"],
                "is_active": True
            },
            {
                "name": "MBA in Technology Management",
                "description": "Graduate program combining business strategy with technology leadership",
                "category": "graduate", 
                "duration_months": 24,
                "tuition_amount": 65000.00,
                "requirements": ["Bachelor's degree", "Work experience", "GMAT scores"],
                "is_active": True
            },
            {
                "name": "Data Science Certificate",
                "description": "Professional certificate in data analysis and machine learning",
                "category": "certificate",
                "duration_months": 6,
                "tuition_amount": 8500.00,
                "requirements": ["Basic programming knowledge", "Statistics background"],
                "is_active": True
            },
            {
                "name": "Software Engineering Master",
                "description": "Advanced degree focusing on large-scale software systems and architecture",
                "category": "graduate",
                "duration_months": 30,
                "tuition_amount": 55000.00,
                "requirements": ["CS Bachelor's degree", "Programming portfolio"],
                "is_active": True
            }
        ]
        
        program_ids = []
        for prog_data in programs_data:
            prog_id = str(uuid.uuid4())
            now = datetime.utcnow()
            program = {
                "id": prog_id,
                **prog_data,
                "created_at": now,
                "updated_at": now
            }
            store[PROGRAM_COLLECTION][prog_id] = program
            program_ids.append(prog_id)
    
    # Seed registrations
    if not store[REGISTRATION_COLLECTION]:
        today = date.today()
        program_ids = list(store[PROGRAM_COLLECTION].keys())
        
        registrations_data = [
            {
                "first_name": "Emily",
                "last_name": "Johnson", 
                "email": "emily.johnson@email.com",
                "phone": "+1-555-0123",
                "date_of_birth": today - timedelta(days=7300),  # ~20 years old
                "address": "123 Main St",
                "city": "Boston",
                "state": "MA",
                "postal_code": "02101",
                "country": "USA",
                "education_level": "high_school",
                "previous_institution": "Boston High School",
                "gpa": 3.8,
                "program_id": program_ids[0] if program_ids else None,
                "interests": ["programming", "artificial intelligence", "web development"],
                "career_goals": "Become a software engineer at a tech company",
                "status": "pending"
            },
            {
                "first_name": "Michael",
                "last_name": "Chen",
                "email": "m.chen@business.com", 
                "phone": "+1-555-0456",
                "date_of_birth": today - timedelta(days=10950),  # ~30 years old
                "address": "456 Oak Ave",
                "city": "San Francisco",
                "state": "CA",
                "postal_code": "94102",
                "country": "USA",
                "education_level": "bachelors",
                "previous_institution": "UC Berkeley",
                "gpa": 3.6,
                "program_id": program_ids[1] if len(program_ids) > 1 else None,
                "interests": ["business strategy", "technology leadership", "innovation"],
                "career_goals": "Lead technology teams in large organizations",
                "work_experience": "5 years as senior software engineer at tech startup",
                "status": "approved"
            },
            {
                "first_name": "Sarah",
                "last_name": "Davis",
                "email": "sarah.davis@analyst.com",
                "phone": "+1-555-0789",
                "date_of_birth": today - timedelta(days=9125),  # ~25 years old
                "address": "789 Pine Rd",
                "city": "Seattle", 
                "state": "WA",
                "postal_code": "98101",
                "country": "USA",
                "education_level": "bachelors",
                "previous_institution": "University of Washington",
                "gpa": 3.9,
                "program_id": program_ids[2] if len(program_ids) > 2 else None,
                "interests": ["data analysis", "machine learning", "statistics"],
                "career_goals": "Transition from business analyst to data scientist",
                "work_experience": "3 years as business analyst",
                "status": "draft"
            },
            {
                "first_name": "David",
                "last_name": "Wilson",
                "email": "d.wilson@engineer.org",
                "phone": "+1-555-0321",
                "date_of_birth": today - timedelta(days=8760),  # ~24 years old
                "address": "321 Elm St",
                "city": "Austin",
                "state": "TX", 
                "postal_code": "73301",
                "country": "USA",
                "education_level": "bachelors",
                "previous_institution": "UT Austin",
                "gpa": 3.7,
                "program_id": program_ids[3] if len(program_ids) > 3 else None,
                "interests": ["software architecture", "distributed systems", "cloud computing"],
                "career_goals": "Become a senior software architect",
                "work_experience": "2 years as junior developer",
                "status": "pending"
            }
        ]
        
        reg_count = 0
        for reg_data in registrations_data:
            reg_count += 1
            reg_id = str(uuid.uuid4())
            now = datetime.utcnow()
            registration = {
                "id": reg_id,
                "registration_number": f"REG-{reg_count:04d}",
                **reg_data,
                "email_verified": reg_data["status"] != "draft",
                "admin_notes": "Approved - meets all requirements" if reg_data["status"] == "approved" else None,
                "created_at": now - timedelta(days=reg_count),  # Stagger creation dates
                "updated_at": now - timedelta(days=reg_count)
            }
            store[REGISTRATION_COLLECTION][reg_id] = registration
    
    # Seed some documents
    if not store[DOCUMENT_COLLECTION]:
        registration_ids = list(store[REGISTRATION_COLLECTION].keys())
        if registration_ids:
            # Add documents for first two registrations
            for i, reg_id in enumerate(registration_ids[:2]):
                doc_id = str(uuid.uuid4())
                now = datetime.utcnow()
                document = {
                    "id": doc_id,
                    "registration_id": reg_id,
                    "document_type": "transcript",
                    "filename": f"transcript_{i+1}.pdf",
                    "file_size": 2048000 + i * 100000,
                    "mime_type": "application/pdf",
                    "upload_url": f"https://documents.example.com/{doc_id}/transcript_{i+1}.pdf",
                    "is_verified": i == 1,  # Second document is verified
                    "created_at": now - timedelta(days=i+1)
                }
                store[DOCUMENT_COLLECTION][doc_id] = document