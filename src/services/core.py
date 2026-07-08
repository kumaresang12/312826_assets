import uuid
import csv
import io
from datetime import datetime, date, timedelta
from typing import Any, Optional, List
from fastapi import UploadFile, HTTPException
from src.schemas import (
    ResultPublicationRequest, ResultPublicationUpdate,
    StudentResultResponse, ValidationResponse
)
from src.database import get_store

_RESULT_PUBLICATIONS = "result_publications"
_STUDENT_RESULTS = "student_results"
_AUDIT_LOGS = "audit_logs"

def create_audit_log(store: dict[str, Any], action: str, entity_type: str, 
                    entity_id: str, ip_address: str, user_agent: str = None,
                    details: dict = None) -> dict:
    """Create an audit log entry"""
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        "timestamp": now,
        "action": action,
        "entity_type": entity_type,
        "entity_id": entity_id,
        "ip_address": ip_address,
        "user_agent": user_agent,
        "details": details,
        "created_at": now,
    }
    store[_AUDIT_LOGS][record_id] = record
    return record

def create_result_publication(store: dict[str, Any], data: ResultPublicationRequest,
                            ip_address: str, user_agent: str = None) -> dict:
    """Create a new result publication"""
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    
    # Validate exam date not in future
    if data.exam_date > date.today():
        raise HTTPException(status_code=422, detail="Exam date cannot be in the future")
    
    record = {
        "id": record_id,
        **data.model_dump(),
        "status": "DRAFT",
        "total_students": 0,
        "validation_errors": 0,
        "csv_file_path": None,
        "published_at": None,
        "scheduled_at": None,
        "created_at": now,
        "updated_at": now,
    }
    store[_RESULT_PUBLICATIONS][record_id] = record
    
    # Create audit log
    create_audit_log(store, "CREATE", "result_publication", record_id, ip_address, user_agent)
    
    return record

def get_result_publications(store: dict[str, Any], status: str = None,
                          page: int = 1, page_size: int = 20) -> dict:
    """Get result publications with filtering and pagination"""
    items = list(store[_RESULT_PUBLICATIONS].values())
    
    # Filter by status
    if status:
        items = [i for i in items if i.get("status") == status]
    
    # Sort by created_at DESC
    items.sort(key=lambda i: i.get("created_at", datetime.min), reverse=True)
    
    # Paginate
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]
    
    return {
        "data": paginated,
        "pagination": {
            "page": page,
            "page_size": page_size,
            "total": total,
            "pages": (total + page_size - 1) // page_size if total > 0 else 0
        }
    }

def get_result_publication(store: dict[str, Any], publication_id: str) -> Optional[dict]:
    """Get a single result publication"""
    return store[_RESULT_PUBLICATIONS].get(publication_id)

def update_result_publication(store: dict[str, Any], publication_id: str,
                            data: ResultPublicationUpdate, ip_address: str,
                            user_agent: str = None) -> Optional[dict]:
    """Update a result publication"""
    record = store[_RESULT_PUBLICATIONS].get(publication_id)
    if not record:
        return None
    
    # Only allow updates if status is DRAFT or VALIDATED
    if record["status"] not in ["DRAFT", "VALIDATED"]:
        raise HTTPException(status_code=422, detail="Cannot update published result")
    
    # Update fields
    for field, value in data.model_dump(exclude_unset=True).items():
        if field in ["exam_date"] and value and value > date.today():
            raise HTTPException(status_code=422, detail="Exam date cannot be in the future")
        record[field] = value
    
    record["updated_at"] = datetime.utcnow()
    
    # Create audit log
    create_audit_log(store, "UPDATE", "result_publication", publication_id, ip_address, user_agent)
    
    return record

def delete_result_publication(store: dict[str, Any], publication_id: str,
                            ip_address: str, user_agent: str = None) -> bool:
    """Delete a result publication (only if DRAFT)"""
    record = store[_RESULT_PUBLICATIONS].get(publication_id)
    if not record:
        return False
    
    # Only allow deletion if status is DRAFT
    if record["status"] != "DRAFT":
        raise HTTPException(status_code=422, detail="Cannot delete non-draft result")
    
    # Delete associated student results
    student_results_to_delete = [
        sr_id for sr_id, sr in store[_STUDENT_RESULTS].items()
        if sr.get("result_publication_id") == publication_id
    ]
    for sr_id in student_results_to_delete:
        del store[_STUDENT_RESULTS][sr_id]
    
    del store[_RESULT_PUBLICATIONS][publication_id]
    
    # Create audit log
    create_audit_log(store, "DELETE", "result_publication", publication_id, ip_address, user_agent)
    
    return True

def upload_csv_file(store: dict[str, Any], publication_id: str, file: UploadFile,
                   ip_address: str, user_agent: str = None) -> Optional[ValidationResponse]:
    """Upload CSV file for result publication"""
    record = store[_RESULT_PUBLICATIONS].get(publication_id)
    if not record:
        return None
    
    # Verify status is DRAFT
    if record["status"] != "DRAFT":
        raise HTTPException(status_code=422, detail="Can only upload to DRAFT publications")
    
    # Read and store CSV data (in memory for this implementation)
    try:
        content = file.file.read().decode('utf-8')
        record["csv_file_path"] = f"uploads/{publication_id}.csv"
        record["csv_content"] = content
        record["updated_at"] = datetime.utcnow()
        
        # Return validation response indicating upload started
        return ValidationResponse(
            status="VALIDATING",
            total_records=0,
            valid_records=0,
            error_count=0,
            errors=[]
        )
    except Exception as e:
        raise HTTPException(status_code=422, detail=f"Failed to read CSV file: {str(e)}")

def validate_result_data(store: dict[str, Any], publication_id: str,
                        ip_address: str, user_agent: str = None) -> Optional[ValidationResponse]:
    """Validate uploaded result data"""
    record = store[_RESULT_PUBLICATIONS].get(publication_id)
    if not record:
        return None
    
    csv_content = record.get("csv_content")
    if not csv_content:
        raise HTTPException(status_code=422, detail="No CSV file uploaded")
    
    errors = []
    valid_records = 0
    total_records = 0
    
    try:
        csv_reader = csv.DictReader(io.StringIO(csv_content))
        expected_columns = [
            "roll_number", "name", "date_of_birth", "gender", "category",
            "physics_score", "chemistry_score", "biology_score",
            "percentile", "all_india_rank", "state_rank", "category_rank"
        ]
        
        # Check headers
        if not csv_reader.fieldnames or not all(col in csv_reader.fieldnames for col in expected_columns):
            errors.append({
                "row": 1,
                "column": "headers",
                "message": f"Missing required columns. Expected: {expected_columns}"
            })
        
        # Clear existing student results for this publication
        student_results_to_delete = [
            sr_id for sr_id, sr in store[_STUDENT_RESULTS].items()
            if sr.get("result_publication_id") == publication_id
        ]
        for sr_id in student_results_to_delete:
            del store[_STUDENT_RESULTS][sr_id]
        
        roll_numbers_seen = set()
        
        for row_num, row in enumerate(csv_reader, start=2):
            total_records += 1
            row_errors = []
            
            # Validate roll number uniqueness
            roll_number = row.get("roll_number", "").strip()
            if not roll_number:
                row_errors.append("roll_number is required")
            elif len(roll_number) < 6 or len(roll_number) > 12:
                row_errors.append("roll_number must be 6-12 characters")
            elif roll_number in roll_numbers_seen:
                row_errors.append("roll_number must be unique")
            else:
                roll_numbers_seen.add(roll_number)
            
            # Validate scores
            try:
                physics_score = int(row.get("physics_score", 0))
                if physics_score < 0 or physics_score > 180:
                    row_errors.append("physics_score must be between 0-180")
            except (ValueError, TypeError):
                row_errors.append("physics_score must be an integer")
                physics_score = 0
            
            try:
                chemistry_score = int(row.get("chemistry_score", 0))
                if chemistry_score < 0 or chemistry_score > 180:
                    row_errors.append("chemistry_score must be between 0-180")
            except (ValueError, TypeError):
                row_errors.append("chemistry_score must be an integer")
                chemistry_score = 0
            
            try:
                biology_score = int(row.get("biology_score", 0))
                if biology_score < 0 or biology_score > 180:
                    row_errors.append("biology_score must be between 0-180")
            except (ValueError, TypeError):
                row_errors.append("biology_score must be an integer")
                biology_score = 0
            
            total_score = physics_score + chemistry_score + biology_score
            
            # Validate percentile
            try:
                percentile = float(row.get("percentile", 0))
                if percentile < 0 or percentile > 100:
                    row_errors.append("percentile must be between 0-100")
            except (ValueError, TypeError):
                row_errors.append("percentile must be a number")
                percentile = 0
            
            # Validate date of birth
            try:
                dob_str = row.get("date_of_birth", "").strip()
                dob = datetime.strptime(dob_str, "%Y-%m-%d").date()
            except (ValueError, TypeError):
                row_errors.append("date_of_birth must be in YYYY-MM-DD format")
                dob = date.today()
            
            # If there are validation errors for this row, record them
            if row_errors:
                for error in row_errors:
                    errors.append({
                        "row": row_num,
                        "column": "multiple" if len(row_errors) > 1 else "unknown",
                        "message": error
                    })
            else:
                # Create student result record
                student_id = str(uuid.uuid4())
                now = datetime.utcnow()
                
                # Determine qualification status based on cutoffs
                cutoffs = {
                    "GENERAL": record.get("cutoff_general", 0),
                    "OBC": record.get("cutoff_obc", 0),
                    "SC": record.get("cutoff_sc", 0),
                    "ST": record.get("cutoff_st", 0)
                }
                
                category = row.get("category", "GENERAL").upper()
                cutoff = cutoffs.get(category, cutoffs["GENERAL"])
                qualification_status = "QUALIFIED" if total_score >= cutoff else "NOT_QUALIFIED"
                
                student_result = {
                    "id": student_id,
                    "result_publication_id": publication_id,
                    "roll_number": roll_number,
                    "date_of_birth": dob,
                    "name": row.get("name", "").strip(),
                    "gender": row.get("gender", "M").strip().upper(),
                    "category": category,
                    "physics_score": physics_score,
                    "chemistry_score": chemistry_score,
                    "biology_score": biology_score,
                    "total_score": total_score,
                    "percentile": percentile,
                    "all_india_rank": int(row.get("all_india_rank", 1)),
                    "state_rank": int(row.get("state_rank", 1)),
                    "category_rank": int(row.get("category_rank", 1)),
                    "qualification_status": qualification_status,
                    "created_at": now,
                    "updated_at": now,
                }
                
                store[_STUDENT_RESULTS][student_id] = student_result
                valid_records += 1
        
        # Update publication record
        record["total_students"] = valid_records
        record["validation_errors"] = len(errors)
        record["status"] = "VALIDATED" if len(errors) == 0 else "DRAFT"
        record["updated_at"] = datetime.utcnow()
        
        # Create audit log
        create_audit_log(store, "UPDATE", "result_publication", publication_id, ip_address, user_agent,
                        {"validation_completed": True, "errors": len(errors), "valid_records": valid_records})
        
        return ValidationResponse(
            status="COMPLETED" if len(errors) == 0 else "FAILED",
            total_records=total_records,
            valid_records=valid_records,
            error_count=len(errors),
            errors=errors[:50]  # Limit errors returned
        )
    
    except Exception as e:
        return ValidationResponse(
            status="FAILED",
            total_records=0,
            valid_records=0,
            error_count=1,
            errors=[{"row": 0, "column": "file", "message": f"Failed to process CSV: {str(e)}"}]
        )

def publish_results(store: dict[str, Any], publication_id: str, scheduled_at: Optional[datetime],
                   ip_address: str, user_agent: str = None) -> Optional[dict]:
    """Publish or schedule results for publishing"""
    record = store[_RESULT_PUBLICATIONS].get(publication_id)
    if not record:
        return None
    
    # Can only publish VALIDATED results
    if record["status"] != "VALIDATED":
        raise HTTPException(status_code=422, detail="Can only publish validated results")
    
    now = datetime.utcnow()
    
    if scheduled_at and scheduled_at > now:
        # Schedule for future publishing
        record["status"] = "SCHEDULED"
        record["scheduled_at"] = scheduled_at
        action = "SCHEDULED"
    else:
        # Publish immediately
        record["status"] = "PUBLISHED"
        record["published_at"] = now
        action = "PUBLISH"
    
    record["updated_at"] = now
    
    # Create audit log
    create_audit_log(store, action, "result_publication", publication_id, ip_address, user_agent,
                    {"scheduled_at": scheduled_at.isoformat() if scheduled_at else None})
    
    return record

def unpublish_results(store: dict[str, Any], publication_id: str,
                     ip_address: str, user_agent: str = None) -> Optional[dict]:
    """Unpublish results (emergency action)"""
    record = store[_RESULT_PUBLICATIONS].get(publication_id)
    if not record:
        return None
    
    # Can only unpublish PUBLISHED results
    if record["status"] != "PUBLISHED":
        raise HTTPException(status_code=422, detail="Can only unpublish published results")
    
    # Check if within 24 hours of publishing
    if record.get("published_at"):
        time_since_publish = datetime.utcnow() - record["published_at"]
        if time_since_publish > timedelta(hours=24):
            raise HTTPException(status_code=422, detail="Can only unpublish within 24 hours of publishing")
    
    record["status"] = "UNPUBLISHED"
    record["updated_at"] = datetime.utcnow()
    
    # Create audit log
    create_audit_log(store, "UNPUBLISH", "result_publication", publication_id, ip_address, user_agent)
    
    return record

def lookup_student_result(store: dict[str, Any], roll_number: str, date_of_birth: date,
                         ip_address: str, user_agent: str = None) -> Optional[StudentResultResponse]:
    """Look up student result by roll number and date of birth"""
    # Find student result in published publications only
    for student_result in store[_STUDENT_RESULTS].values():
        if (student_result.get("roll_number") == roll_number and 
            student_result.get("date_of_birth") == date_of_birth):
            
            # Check if the publication is published
            publication = store[_RESULT_PUBLICATIONS].get(student_result["result_publication_id"])
            if publication and publication["status"] == "PUBLISHED":
                
                # Create audit log for lookup
                create_audit_log(store, "LOOKUP", "student_lookup", roll_number, ip_address, user_agent,
                                {"roll_number": roll_number, "date_of_birth": date_of_birth.isoformat()})
                
                # Return student result response
                return StudentResultResponse(
                    roll_number=student_result["roll_number"],
                    name=student_result["name"],
                    physics_score=student_result["physics_score"],
                    chemistry_score=student_result["chemistry_score"],
                    biology_score=student_result["biology_score"],
                    total_score=student_result["total_score"],
                    percentile=student_result["percentile"],
                    all_india_rank=student_result["all_india_rank"],
                    state_rank=student_result["state_rank"],
                    category_rank=student_result["category_rank"],
                    qualification_status=student_result["qualification_status"]
                )
    
    # Log failed lookup attempt
    create_audit_log(store, "LOOKUP", "student_lookup", f"{roll_number}_{date_of_birth}", ip_address, user_agent,
                    {"roll_number": roll_number, "date_of_birth": date_of_birth.isoformat(), "result": "not_found"})
    
    return None

def get_audit_logs(store: dict[str, Any], action: str = None, entity_type: str = None,
                  start_date: str = None, end_date: str = None,
                  page: int = 1, page_size: int = 50) -> dict:
    """Get audit logs with filtering and pagination"""
    items = list(store[_AUDIT_LOGS].values())
    
    # Filter by action
    if action:
        items = [i for i in items if i.get("action") == action]
    
    # Filter by entity_type
    if entity_type:
        items = [i for i in items if i.get("entity_type") == entity_type]
    
    # Filter by date range
    if start_date:
        try:
            start_dt = datetime.fromisoformat(start_date.replace('Z', '+00:00'))
            items = [i for i in items if i.get("timestamp", datetime.min) >= start_dt]
        except ValueError:
            pass
    
    if end_date:
        try:
            end_dt = datetime.fromisoformat(end_date.replace('Z', '+00:00'))
            items = [i for i in items if i.get("timestamp", datetime.max) <= end_dt]
        except ValueError:
            pass
    
    # Sort by timestamp DESC
    items.sort(key=lambda i: i.get("timestamp", datetime.min), reverse=True)
    
    # Paginate
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]
    
    return {
        "data": paginated,
        "pagination": {
            "page": page,
            "page_size": page_size,
            "total": total,
            "pages": (total + page_size - 1) // page_size if total > 0 else 0
        }
    }

def seed_data() -> None:
    """Populate the store with sample data only if it is empty."""
    store = get_store()
    if store[_RESULT_PUBLICATIONS]:
        return  # Already seeded
    
    # Create sample result publications
    now = datetime.utcnow()
    exam_date = date.today() - timedelta(days=30)
    
    # Published result
    pub1_data = ResultPublicationRequest(
        title="NEET 2024 - Phase 1 Results",
        description="National Eligibility cum Entrance Test 2024 Phase 1 examination results",
        exam_date=exam_date,
        cutoff_general=600,
        cutoff_obc=550,
        cutoff_sc=500,
        cutoff_st=450
    )
    pub1 = create_result_publication(store, pub1_data, "127.0.0.1", "seed-data")
    pub1["status"] = "PUBLISHED"
    pub1["published_at"] = now - timedelta(hours=6)
    pub1["total_students"] = 3
    
    # Draft result
    pub2_data = ResultPublicationRequest(
        title="NEET 2024 - Phase 2 Results",
        description="National Eligibility cum Entrance Test 2024 Phase 2 examination results",
        exam_date=exam_date + timedelta(days=15),
        cutoff_general=580,
        cutoff_obc=530,
        cutoff_sc=480,
        cutoff_st=430
    )
    pub2 = create_result_publication(store, pub2_data, "127.0.0.1", "seed-data")
    
    # Create sample student results for published publication
    students = [
        {
            "roll_number": "NEET001234",
            "name": "Arjun Kumar",
            "date_of_birth": date(2001, 5, 15),
            "gender": "M",
            "category": "GENERAL",
            "physics_score": 165,
            "chemistry_score": 170,
            "biology_score": 175,
            "percentile": 99.85,
            "all_india_rank": 156,
            "state_rank": 12,
            "category_rank": 156
        },
        {
            "roll_number": "NEET005678",
            "name": "Priya Sharma",
            "date_of_birth": date(2002, 8, 22),
            "gender": "F",
            "category": "OBC",
            "physics_score": 155,
            "chemistry_score": 160,
            "biology_score": 165,
            "percentile": 98.45,
            "all_india_rank": 1245,
            "state_rank": 89,
            "category_rank": 234
        },
        {
            "roll_number": "NEET009012",
            "name": "Rajesh Singh",
            "date_of_birth": date(2001, 12, 3),
            "gender": "M",
            "category": "SC",
            "physics_score": 140,
            "chemistry_score": 145,
            "biology_score": 150,
            "percentile": 95.25,
            "all_india_rank": 5670,
            "state_rank": 456,
            "category_rank": 890
        }
    ]
    
    for student_data in students:
        student_id = str(uuid.uuid4())
        total_score = student_data["physics_score"] + student_data["chemistry_score"] + student_data["biology_score"]
        
        # Determine qualification status
        cutoffs = {
            "GENERAL": pub1.get("cutoff_general", 0),
            "OBC": pub1.get("cutoff_obc", 0),
            "SC": pub1.get("cutoff_sc", 0),
            "ST": pub1.get("cutoff_st", 0)
        }
        
        cutoff = cutoffs.get(student_data["category"], cutoffs["GENERAL"])
        qualification_status = "QUALIFIED" if total_score >= cutoff else "NOT_QUALIFIED"
        
        student_result = {
            "id": student_id,
            "result_publication_id": pub1["id"],
            "total_score": total_score,
            "qualification_status": qualification_status,
            "created_at": now,
            "updated_at": now,
            **student_data
        }
        
        store[_STUDENT_RESULTS][student_id] = student_result