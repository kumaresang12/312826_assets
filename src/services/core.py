import uuid
from datetime import datetime, date, timedelta, time as dt_time
from typing import Any, Optional, List
from fastapi import HTTPException
from src.schemas import (
    CreateAppointmentRequest, UpdateAppointmentRequest,
    CreateDoctorSchedule, UpdateDoctorSchedule
)

# Collection names
DEPARTMENTS_COLLECTION = "departments"
DOCTORS_COLLECTION = "doctors"
APPOINTMENT_REQUESTS_COLLECTION = "appointment_requests"
APPOINTMENTS_COLLECTION = "appointments"
DOCTOR_SCHEDULES_COLLECTION = "doctor_schedules"

def _next_reference_id(store: dict[str, Any]) -> str:
    """Generate next appointment reference ID as APT-NNNNNN"""
    count = len(store[APPOINTMENT_REQUESTS_COLLECTION])
    return f"APT-{count + 1:06d}"

def _encrypt_field(value: str) -> str:
    """Mock encryption - in production, use proper encryption"""
    return value  # For demo purposes, no actual encryption

def _decrypt_field(value: str) -> str:
    """Mock decryption - in production, use proper decryption"""
    return value  # For demo purposes, no actual decryption

# Department functions
def get_departments(store: dict[str, Any]) -> List[dict]:
    """Get all active departments ordered by name"""
    departments = list(store[DEPARTMENTS_COLLECTION].values())
    departments = [d for d in departments if d.get("active", True)]
    departments.sort(key=lambda d: d.get("name", ""))
    return departments

# Doctor functions
def get_doctors(store: dict[str, Any], department_id: Optional[str] = None) -> List[dict]:
    """Get active doctors with department names, optionally filtered by department"""
    doctors = list(store[DOCTORS_COLLECTION].values())
    doctors = [d for d in doctors if d.get("active", True)]
    
    if department_id:
        doctors = [d for d in doctors if d.get("department_id") == department_id]
    
    # Add department names
    departments = {d["id"]: d for d in store[DEPARTMENTS_COLLECTION].values()}
    for doctor in doctors:
        dept_id = doctor.get("department_id")
        if dept_id in departments:
            doctor["department_name"] = departments[dept_id]["name"]
    
    doctors.sort(key=lambda d: (d.get("last_name", ""), d.get("first_name", "")))
    return doctors

def get_doctor(store: dict[str, Any], doctor_id: str) -> Optional[dict]:
    """Get a single doctor by ID"""
    doctor = store[DOCTORS_COLLECTION].get(doctor_id)
    if not doctor:
        return None
    
    # Add department name
    dept_id = doctor.get("department_id")
    departments = store[DEPARTMENTS_COLLECTION]
    if dept_id in departments:
        doctor["department_name"] = departments[dept_id]["name"]
    
    return doctor

# Doctor availability functions
def get_doctor_availability(store: dict[str, Any], doctor_id: str, date_from: date, date_to: date) -> List[dict]:
    """Get available time slots for a doctor within date range"""
    schedules = [s for s in store[DOCTOR_SCHEDULES_COLLECTION].values() 
                if s["doctor_id"] == doctor_id and s.get("active", True)]
    
    if not schedules:
        return []
    
    # Get existing appointments for the doctor in the date range
    appointments = [a for a in store[APPOINTMENTS_COLLECTION].values()
                   if a["doctor_id"] == doctor_id and 
                   date_from <= datetime.strptime(a["appointment_date"], "%Y-%m-%d").date() <= date_to]
    
    booked_slots = set()
    for apt in appointments:
        apt_date = datetime.strptime(apt["appointment_date"], "%Y-%m-%d").date()
        apt_time = apt["appointment_time"]
        booked_slots.add((apt_date, apt_time))
    
    available_slots = []
    current_date = date_from
    
    while current_date <= date_to:
        day_of_week = current_date.weekday()  # Monday=0, Sunday=6
        # Convert to our format (Sunday=0, Monday=1, ..., Saturday=6)
        day_of_week = (day_of_week + 1) % 7
        
        # Find schedule for this day
        day_schedule = None
        for schedule in schedules:
            if schedule["day_of_week"] == day_of_week:
                day_schedule = schedule
                break
        
        if day_schedule:
            # Generate time slots for this day
            start_time = datetime.strptime(day_schedule["start_time"], "%H:%M").time()
            end_time = datetime.strptime(day_schedule["end_time"], "%H:%M").time()
            slot_duration = timedelta(minutes=day_schedule["slot_duration_minutes"])
            
            current_time = datetime.combine(current_date, start_time)
            end_datetime = datetime.combine(current_date, end_time)
            
            while current_time < end_datetime:
                time_str = current_time.strftime("%H:%M")
                is_available = (current_date, time_str) not in booked_slots
                
                available_slots.append({
                    "date": current_date.isoformat(),
                    "time": time_str,
                    "available": is_available
                })
                
                current_time += slot_duration
        
        current_date += timedelta(days=1)
    
    return available_slots

# Appointment Request functions
def create_appointment_request(store: dict[str, Any], data: CreateAppointmentRequest) -> dict:
    """Create a new appointment request with validation"""
    now = datetime.utcnow()
    request_date = data.requested_date
    
    # Validate 24-hour advance minimum
    if request_date <= date.today():
        raise HTTPException(status_code=400, detail="Appointment must be at least 24 hours in advance")
    
    # Validate 60-day maximum
    if request_date > date.today() + timedelta(days=60):
        raise HTTPException(status_code=400, detail="Appointment cannot be more than 60 days in advance")
    
    # Validate department exists
    if data.department_id not in store[DEPARTMENTS_COLLECTION]:
        raise HTTPException(status_code=404, detail="Department not found")
    
    # Validate doctor exists and belongs to department
    doctor = store[DOCTORS_COLLECTION].get(data.doctor_id)
    if not doctor:
        raise HTTPException(status_code=404, detail="Doctor not found")
    
    if doctor["department_id"] != data.department_id:
        raise HTTPException(status_code=422, detail="Doctor does not belong to specified department")
    
    # Check for duplicate request (same email + doctor + date)
    existing_requests = store[APPOINTMENT_REQUESTS_COLLECTION].values()
    for req in existing_requests:
        if (req["patient_email"] == data.patient_email and 
            req["doctor_id"] == data.doctor_id and 
            req["requested_date"] == request_date.isoformat() and
            req["status"] in ["PENDING", "CONFIRMED"]):
            raise HTTPException(status_code=400, detail="Duplicate appointment request")
    
    record_id = str(uuid.uuid4())
    reference_id = _next_reference_id(store)
    
    record = {
        "id": record_id,
        "reference_id": reference_id,
        "patient_first_name": _encrypt_field(data.patient_first_name),
        "patient_last_name": _encrypt_field(data.patient_last_name),
        "patient_phone": _encrypt_field(data.patient_phone),
        "patient_email": _encrypt_field(data.patient_email),
        "department_id": data.department_id,
        "doctor_id": data.doctor_id,
        "requested_date": request_date.isoformat(),
        "requested_time": data.requested_time,
        "reason_for_visit": _encrypt_field(data.reason_for_visit),
        "medications": _encrypt_field(data.medications) if data.medications else None,
        "allergies": _encrypt_field(data.allergies) if data.allergies else None,
        "insurance_id": _encrypt_field(data.insurance_id) if data.insurance_id else None,
        "status": "PENDING",
        "rejection_reason": None,
        "alternative_dates": None,
        "confirmed_date": None,
        "confirmed_time": None,
        "processed_by": None,
        "processed_at": None,
        "created_at": now,
        "updated_at": now,
    }
    
    store[APPOINTMENT_REQUESTS_COLLECTION][record_id] = record
    return _enrich_appointment_request(store, record)

def get_appointment_requests(store: dict[str, Any], 
                           status: Optional[str] = None,
                           department_id: Optional[str] = None,
                           doctor_id: Optional[str] = None,
                           date_from: Optional[date] = None,
                           date_to: Optional[date] = None,
                           page: int = 1,
                           page_size: int = 20) -> dict:
    """Get paginated appointment requests with filtering"""
    requests = list(store[APPOINTMENT_REQUESTS_COLLECTION].values())
    
    # Apply filters
    if status:
        requests = [r for r in requests if r.get("status") == status]
    
    if department_id:
        requests = [r for r in requests if r.get("department_id") == department_id]
    
    if doctor_id:
        requests = [r for r in requests if r.get("doctor_id") == doctor_id]
    
    if date_from:
        requests = [r for r in requests 
                   if datetime.strptime(r["requested_date"], "%Y-%m-%d").date() >= date_from]
    
    if date_to:
        requests = [r for r in requests 
                   if datetime.strptime(r["requested_date"], "%Y-%m-%d").date() <= date_to]
    
    # Sort by created_at desc
    requests.sort(key=lambda r: r["created_at"], reverse=True)
    
    # Paginate
    total = len(requests)
    start = (page - 1) * page_size
    paginated = requests[start:start + page_size]
    
    # Enrich with department and doctor names
    enriched_items = [_enrich_appointment_request(store, req) for req in paginated]
    
    return {
        "items": enriched_items,
        "total_count": total,
        "page": page,
        "page_size": page_size,
        "total_pages": (total + page_size - 1) // page_size
    }

def get_appointment_request(store: dict[str, Any], request_id: str) -> Optional[dict]:
    """Get appointment request by ID with enriched data"""
    request = store[APPOINTMENT_REQUESTS_COLLECTION].get(request_id)
    if not request:
        return None
    return _enrich_appointment_request(store, request)

def update_appointment_request_status(store: dict[str, Any], request_id: str, data: UpdateAppointmentRequest) -> Optional[dict]:
    """Update appointment request status with validation"""
    request = store[APPOINTMENT_REQUESTS_COLLECTION].get(request_id)
    if not request:
        return None
    
    # Validate status transition (only PENDING can be changed)
    if request["status"] != "PENDING":
        raise HTTPException(status_code=400, detail="Only pending requests can be updated")
    
    now = datetime.utcnow()
    
    # Update fields
    request["status"] = data.status
    request["processed_by"] = data.processed_by
    request["processed_at"] = now
    request["updated_at"] = now
    
    if data.status == "REJECTED":
        request["rejection_reason"] = data.rejection_reason
        if data.alternative_dates:
            request["alternative_dates"] = [d.isoformat() for d in data.alternative_dates]
    
    elif data.status == "CONFIRMED":
        confirmed_date = data.confirmed_date or datetime.strptime(request["requested_date"], "%Y-%m-%d").date()
        confirmed_time = data.confirmed_time or request["requested_time"]
        
        request["confirmed_date"] = confirmed_date.isoformat()
        request["confirmed_time"] = confirmed_time
        
        # Create corresponding appointment
        create_appointment_from_request(store, request, confirmed_date, confirmed_time)
    
    return _enrich_appointment_request(store, request)

def _enrich_appointment_request(store: dict[str, Any], request: dict) -> dict:
    """Add department and doctor names to appointment request"""
    enriched = request.copy()
    
    # Add department name
    dept_id = request.get("department_id")
    if dept_id in store[DEPARTMENTS_COLLECTION]:
        enriched["department_name"] = store[DEPARTMENTS_COLLECTION][dept_id]["name"]
    
    # Add doctor name
    doctor_id = request.get("doctor_id")
    if doctor_id in store[DOCTORS_COLLECTION]:
        doctor = store[DOCTORS_COLLECTION][doctor_id]
        enriched["doctor_name"] = f"{doctor['first_name']} {doctor['last_name']}"
    
    return enriched

# Appointment functions
def create_appointment_from_request(store: dict[str, Any], request: dict, confirmed_date: date, confirmed_time: str) -> dict:
    """Create appointment from confirmed request"""
    appointment_id = str(uuid.uuid4())
    now = datetime.utcnow()
    
    appointment = {
        "id": appointment_id,
        "appointment_request_id": request["id"],
        "patient_first_name": request["patient_first_name"],
        "patient_last_name": request["patient_last_name"],
        "patient_phone": request["patient_phone"],
        "patient_email": request["patient_email"],
        "department_id": request["department_id"],
        "doctor_id": request["doctor_id"],
        "appointment_date": confirmed_date.isoformat(),
        "appointment_time": confirmed_time,
        "reason_for_visit": request["reason_for_visit"],
        "medications": request.get("medications"),
        "allergies": request.get("allergies"),
        "insurance_id": request.get("insurance_id"),
        "status": "SCHEDULED",
        "created_at": now,
        "updated_at": now,
    }
    
    store[APPOINTMENTS_COLLECTION][appointment_id] = appointment
    return appointment

def get_appointments(store: dict[str, Any], 
                    doctor_id: Optional[str] = None,
                    date_from: Optional[date] = None,
                    date_to: Optional[date] = None,
                    page: int = 1,
                    page_size: int = 20) -> dict:
    """Get paginated appointments with filtering"""
    appointments = list(store[APPOINTMENTS_COLLECTION].values())
    
    # Apply filters
    if doctor_id:
        appointments = [a for a in appointments if a.get("doctor_id") == doctor_id]
    
    if date_from:
        appointments = [a for a in appointments 
                       if datetime.strptime(a["appointment_date"], "%Y-%m-%d").date() >= date_from]
    
    if date_to:
        appointments = [a for a in appointments 
                       if datetime.strptime(a["appointment_date"], "%Y-%m-%d").date() <= date_to]
    
    # Sort by appointment date and time
    appointments.sort(key=lambda a: (a["appointment_date"], a["appointment_time"]))
    
    # Paginate
    total = len(appointments)
    start = (page - 1) * page_size
    paginated = appointments[start:start + page_size]
    
    # Enrich with department and doctor names
    enriched_items = [_enrich_appointment(store, apt) for apt in paginated]
    
    return {
        "items": enriched_items,
        "total_count": total,
        "page": page,
        "page_size": page_size,
        "total_pages": (total + page_size - 1) // page_size
    }

def get_appointment(store: dict[str, Any], appointment_id: str) -> Optional[dict]:
    """Get appointment by ID with enriched data"""
    appointment = store[APPOINTMENTS_COLLECTION].get(appointment_id)
    if not appointment:
        return None
    return _enrich_appointment(store, appointment)

def cancel_appointment(store: dict[str, Any], appointment_id: str) -> bool:
    """Cancel an appointment"""
    appointment = store[APPOINTMENTS_COLLECTION].get(appointment_id)
    if not appointment:
        return False
    
    appointment["status"] = "CANCELLED"
    appointment["updated_at"] = datetime.utcnow()
    return True

def _enrich_appointment(store: dict[str, Any], appointment: dict) -> dict:
    """Add department and doctor names to appointment"""
    enriched = appointment.copy()
    
    # Add department name
    dept_id = appointment.get("department_id")
    if dept_id in store[DEPARTMENTS_COLLECTION]:
        enriched["department_name"] = store[DEPARTMENTS_COLLECTION][dept_id]["name"]
    
    # Add doctor name
    doctor_id = appointment.get("doctor_id")
    if doctor_id in store[DOCTORS_COLLECTION]:
        doctor = store[DOCTORS_COLLECTION][doctor_id]
        enriched["doctor_name"] = f"{doctor['first_name']} {doctor['last_name']}"
    
    return enriched

# Doctor Schedule functions
def create_doctor_schedule(store: dict[str, Any], data: CreateDoctorSchedule) -> dict:
    """Create doctor schedule with validation"""
    # Validate doctor exists
    if data.doctor_id not in store[DOCTORS_COLLECTION]:
        raise HTTPException(status_code=404, detail="Doctor not found")
    
    # Check for duplicate day for same doctor
    existing_schedules = store[DOCTOR_SCHEDULES_COLLECTION].values()
    for schedule in existing_schedules:
        if (schedule["doctor_id"] == data.doctor_id and 
            schedule["day_of_week"] == data.day_of_week and
            schedule.get("active", True)):
            raise HTTPException(status_code=400, detail="Schedule already exists for this doctor and day")
    
    # Validate time range
    start_time = datetime.strptime(data.start_time, "%H:%M").time()
    end_time = datetime.strptime(data.end_time, "%H:%M").time()
    if end_time <= start_time:
        raise HTTPException(status_code=400, detail="End time must be after start time")
    
    schedule_id = str(uuid.uuid4())
    now = datetime.utcnow()
    
    schedule = {
        "id": schedule_id,
        "doctor_id": data.doctor_id,
        "day_of_week": data.day_of_week,
        "start_time": data.start_time,
        "end_time": data.end_time,
        "slot_duration_minutes": data.slot_duration_minutes,
        "buffer_minutes": data.buffer_minutes,
        "max_appointments_per_day": data.max_appointments_per_day,
        "active": True,
        "created_at": now,
        "updated_at": now,
    }
    
    store[DOCTOR_SCHEDULES_COLLECTION][schedule_id] = schedule
    return _enrich_doctor_schedule(store, schedule)

def get_doctor_schedules(store: dict[str, Any], doctor_id: Optional[str] = None) -> List[dict]:
    """Get doctor schedules with filtering"""
    schedules = list(store[DOCTOR_SCHEDULES_COLLECTION].values())
    schedules = [s for s in schedules if s.get("active", True)]
    
    if doctor_id:
        schedules = [s for s in schedules if s.get("doctor_id") == doctor_id]
    
    # Enrich with doctor names
    enriched_schedules = [_enrich_doctor_schedule(store, s) for s in schedules]
    
    # Sort by day of week
    enriched_schedules.sort(key=lambda s: s["day_of_week"])
    return enriched_schedules

def update_doctor_schedule(store: dict[str, Any], schedule_id: str, data: UpdateDoctorSchedule) -> Optional[dict]:
    """Update doctor schedule"""
    schedule = store[DOCTOR_SCHEDULES_COLLECTION].get(schedule_id)
    if not schedule:
        return None
    
    # Update fields
    update_data = data.model_dump(exclude_unset=True)
    
    # Validate time range if both times are being updated
    if "start_time" in update_data or "end_time" in update_data:
        start_time_str = update_data.get("start_time", schedule["start_time"])
        end_time_str = update_data.get("end_time", schedule["end_time"])
        
        start_time = datetime.strptime(start_time_str, "%H:%M").time()
        end_time = datetime.strptime(end_time_str, "%H:%M").time()
        
        if end_time <= start_time:
            raise HTTPException(status_code=400, detail="End time must be after start time")
    
    for field, value in update_data.items():
        schedule[field] = value
    
    schedule["updated_at"] = datetime.utcnow()
    
    return _enrich_doctor_schedule(store, schedule)

def delete_doctor_schedule(store: dict[str, Any], schedule_id: str) -> bool:
    """Delete doctor schedule"""
    if schedule_id not in store[DOCTOR_SCHEDULES_COLLECTION]:
        return False
    
    del store[DOCTOR_SCHEDULES_COLLECTION][schedule_id]
    return True

def _enrich_doctor_schedule(store: dict[str, Any], schedule: dict) -> dict:
    """Add doctor name to schedule"""
    enriched = schedule.copy()
    
    doctor_id = schedule.get("doctor_id")
    if doctor_id in store[DOCTORS_COLLECTION]:
        doctor = store[DOCTORS_COLLECTION][doctor_id]
        enriched["doctor_name"] = f"{doctor['first_name']} {doctor['last_name']}"
    
    return enriched

# Analytics functions
def get_analytics_dashboard(store: dict[str, Any], 
                          date_from: Optional[date] = None,
                          date_to: Optional[date] = None,
                          department_id: Optional[str] = None) -> dict:
    """Get analytics dashboard data"""
    requests = list(store[APPOINTMENT_REQUESTS_COLLECTION].values())
    
    # Filter by date range
    if date_from or date_to:
        filtered_requests = []
        for req in requests:
            req_date = datetime.strptime(req["requested_date"], "%Y-%m-%d").date()
            if date_from and req_date < date_from:
                continue
            if date_to and req_date > date_to:
                continue
            filtered_requests.append(req)
        requests = filtered_requests
    
    # Filter by department
    if department_id:
        requests = [r for r in requests if r.get("department_id") == department_id]
    
    # Calculate metrics
    total_requests = len(requests)
    pending_requests = len([r for r in requests if r["status"] == "PENDING"])
    confirmed_appointments = len([r for r in requests if r["status"] == "CONFIRMED"])
    rejected_requests = len([r for r in requests if r["status"] == "REJECTED"])
    
    completion_rate = (confirmed_appointments / total_requests) if total_requests > 0 else 0
    
    # Calculate average processing time
    processed_requests = [r for r in requests if r.get("processed_at")]
    if processed_requests:
        total_hours = 0
        for req in processed_requests:
            created_at = req["created_at"]
            processed_at = req["processed_at"]
            diff = processed_at - created_at
            total_hours += diff.total_seconds() / 3600
        average_processing_hours = total_hours / len(processed_requests)
    else:
        average_processing_hours = None
    
    # Department stats
    departments = {d["id"]: d for d in store[DEPARTMENTS_COLLECTION].values()}
    dept_stats = {}
    
    for req in requests:
        dept_id = req["department_id"]
        if dept_id not in dept_stats:
            dept_name = departments.get(dept_id, {}).get("name", "Unknown")
            dept_stats[dept_id] = {
                "department_name": dept_name,
                "total_requests": 0,
                "pending_count": 0,
                "confirmed_count": 0
            }
        
        dept_stats[dept_id]["total_requests"] += 1
        if req["status"] == "PENDING":
            dept_stats[dept_id]["pending_count"] += 1
        elif req["status"] == "CONFIRMED":
            dept_stats[dept_id]["confirmed_count"] += 1
    
    # Daily trends
    daily_stats = {}
    for req in requests:
        req_date = req["requested_date"]
        if req_date not in daily_stats:
            daily_stats[req_date] = {"requests_count": 0, "confirmations_count": 0}
        
        daily_stats[req_date]["requests_count"] += 1
        if req["status"] == "CONFIRMED":
            daily_stats[req_date]["confirmations_count"] += 1
    
    daily_trends = []
    for date_str, stats in sorted(daily_stats.items()):
        daily_trends.append({
            "date": date_str,
            "requests_count": stats["requests_count"],
            "confirmations_count": stats["confirmations_count"]
        })
    
    return {
        "total_requests": total_requests,
        "pending_requests": pending_requests,
        "confirmed_appointments": confirmed_appointments,
        "rejected_requests": rejected_requests,
        "completion_rate": completion_rate,
        "average_processing_hours": average_processing_hours,
        "department_stats": list(dept_stats.values()),
        "daily_trends": daily_trends
    }

# Seed data function
def seed_data() -> None:
    """Populate the store with sample data only if it is empty"""
    from src.database import get_store
    
    store = get_store()
    
    # Only seed if collections are empty
    if store[DEPARTMENTS_COLLECTION]:
        return
    
    now = datetime.utcnow()
    
    # Create departments
    departments = [
        {
            "id": str(uuid.uuid4()),
            "name": "Cardiology",
            "description": "Heart and cardiovascular care",
            "active": True,
            "created_at": now,
            "updated_at": now,
        },
        {
            "id": str(uuid.uuid4()),
            "name": "Dermatology",
            "description": "Skin and cosmetic treatments",
            "active": True,
            "created_at": now,
            "updated_at": now,
        },
        {
            "id": str(uuid.uuid4()),
            "name": "Orthopedics",
            "description": "Bone and joint specialists",
            "active": True,
            "created_at": now,
            "updated_at": now,
        },
        {
            "id": str(uuid.uuid4()),
            "name": "Pediatrics",
            "description": "Children's healthcare",
            "active": True,
            "created_at": now,
            "updated_at": now,
        }
    ]
    
    for dept in departments:
        store[DEPARTMENTS_COLLECTION][dept["id"]] = dept
    
    # Create doctors
    doctors = [
        {
            "id": str(uuid.uuid4()),
            "first_name": "Sarah",
            "last_name": "Johnson",
            "department_id": departments[0]["id"],  # Cardiology
            "specialization": "Interventional Cardiology",
            "active": True,
            "created_at": now,
            "updated_at": now,
        },
        {
            "id": str(uuid.uuid4()),
            "first_name": "Michael",
            "last_name": "Chen",
            "department_id": departments[1]["id"],  # Dermatology
            "specialization": "Dermatopathology",
            "active": True,
            "created_at": now,
            "updated_at": now,
        },
        {
            "id": str(uuid.uuid4()),
            "first_name": "Lisa",
            "last_name": "Rodriguez",
            "department_id": departments[2]["id"],  # Orthopedics
            "specialization": "Sports Medicine",
            "active": True,
            "created_at": now,
            "updated_at": now,
        },
        {
            "id": str(uuid.uuid4()),
            "first_name": "David",
            "last_name": "Park",
            "department_id": departments[3]["id"],  # Pediatrics
            "specialization": "Pediatric Emergency Medicine",
            "active": True,
            "created_at": now,
            "updated_at": now,
        }
    ]
    
    for doctor in doctors:
        store[DOCTORS_COLLECTION][doctor["id"]] = doctor
    
    # Create doctor schedules
    schedules = [
        {
            "id": str(uuid.uuid4()),
            "doctor_id": doctors[0]["id"],
            "day_of_week": 1,  # Monday
            "start_time": "09:00",
            "end_time": "17:00",
            "slot_duration_minutes": 30,
            "buffer_minutes": 5,
            "max_appointments_per_day": 16,
            "active": True,
            "created_at": now,
            "updated_at": now,
        },
        {
            "id": str(uuid.uuid4()),
            "doctor_id": doctors[1]["id"],
            "day_of_week": 2,  # Tuesday
            "start_time": "08:30",
            "end_time": "16:30",
            "slot_duration_minutes": 20,
            "buffer_minutes": 10,
            "max_appointments_per_day": 20,
            "active": True,
            "created_at": now,
            "updated_at": now,
        },
        {
            "id": str(uuid.uuid4()),
            "doctor_id": doctors[2]["id"],
            "day_of_week": 3,  # Wednesday
            "start_time": "10:00",
            "end_time": "18:00",
            "slot_duration_minutes": 45,
            "buffer_minutes": 15,
            "max_appointments_per_day": 10,
            "active": True,
            "created_at": now,
            "updated_at": now,
        }
    ]
    
    for schedule in schedules:
        store[DOCTOR_SCHEDULES_COLLECTION][schedule["id"]] = schedule
    
    # Create sample appointment requests
    tomorrow = date.today() + timedelta(days=1)
    next_week = date.today() + timedelta(days=7)
    
    requests = [
        {
            "id": str(uuid.uuid4()),
            "reference_id": "APT-000001",
            "patient_first_name": _encrypt_field("John"),
            "patient_last_name": _encrypt_field("Smith"),
            "patient_phone": _encrypt_field("+1-555-0123"),
            "patient_email": _encrypt_field("john.smith@email.com"),
            "department_id": departments[0]["id"],
            "doctor_id": doctors[0]["id"],
            "requested_date": tomorrow.isoformat(),
            "requested_time": "10:00",
            "reason_for_visit": _encrypt_field("Chest pain evaluation"),
            "medications": _encrypt_field("Lisinopril 10mg daily"),
            "allergies": _encrypt_field("Penicillin"),
            "insurance_id": _encrypt_field("BC12345"),
            "status": "PENDING",
            "rejection_reason": None,
            "alternative_dates": None,
            "confirmed_date": None,
            "confirmed_time": None,
            "processed_by": None,
            "processed_at": None,
            "created_at": now - timedelta(hours=2),
            "updated_at": now - timedelta(hours=2),
        },
        {
            "id": str(uuid.uuid4()),
            "reference_id": "APT-000002",
            "patient_first_name": _encrypt_field("Emma"),
            "patient_last_name": _encrypt_field("Davis"),
            "patient_phone": _encrypt_field("+1-555-0456"),
            "patient_email": _encrypt_field("emma.davis@email.com"),
            "department_id": departments[1]["id"],
            "doctor_id": doctors[1]["id"],
            "requested_date": next_week.isoformat(),
            "requested_time": "14:30",
            "reason_for_visit": _encrypt_field("Skin rash examination"),
            "medications": None,
            "allergies": None,
            "insurance_id": _encrypt_field("UH67890"),
            "status": "CONFIRMED",
            "rejection_reason": None,
            "alternative_dates": None,
            "confirmed_date": next_week.isoformat(),
            "confirmed_time": "14:30",
            "processed_by": str(uuid.uuid4()),
            "processed_at": now - timedelta(hours=1),
            "created_at": now - timedelta(hours=3),
            "updated_at": now - timedelta(hours=1),
        }
    ]
    
    for req in requests:
        store[APPOINTMENT_REQUESTS_COLLECTION][req["id"]] = req
    
    # Create appointment for confirmed request
    confirmed_req = requests[1]
    appointment = {
        "id": str(uuid.uuid4()),
        "appointment_request_id": confirmed_req["id"],
        "patient_first_name": confirmed_req["patient_first_name"],
        "patient_last_name": confirmed_req["patient_last_name"],
        "patient_phone": confirmed_req["patient_phone"],
        "patient_email": confirmed_req["patient_email"],
        "department_id": confirmed_req["department_id"],
        "doctor_id": confirmed_req["doctor_id"],
        "appointment_date": confirmed_req["confirmed_date"],
        "appointment_time": confirmed_req["confirmed_time"],
        "reason_for_visit": confirmed_req["reason_for_visit"],
        "medications": confirmed_req["medications"],
        "allergies": confirmed_req["allergies"],
        "insurance_id": confirmed_req["insurance_id"],
        "status": "SCHEDULED",
        "created_at": now - timedelta(hours=1),
        "updated_at": now - timedelta(hours=1),
    }
    
    store[APPOINTMENTS_COLLECTION][appointment["id"]] = appointment