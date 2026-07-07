import uuid
from datetime import datetime
from typing import Any, Optional
from fastapi import HTTPException
from src.schemas import SystemRequest, SystemUpdate, CapabilityRequest, CapabilityUpdate, PersonnelRequest, PersonnelUpdate
from src.database import get_store

SYSTEMS_COLLECTION = "systems"
CAPABILITIES_COLLECTION = "capabilities"
PERSONNEL_COLLECTION = "personnel"

# System functions
def create_system(store: dict[str, Any], data: SystemRequest) -> dict:
    # Check name uniqueness
    for existing_system in store[SYSTEMS_COLLECTION].values():
        if existing_system["name"].lower() == data.name.lower():
            raise HTTPException(status_code=422, detail="System name must be unique")
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        **data.model_dump(),
        "created_at": now,
        "updated_at": now,
    }
    store[SYSTEMS_COLLECTION][record_id] = record
    return record

def get_system(store: dict[str, Any], system_id: str) -> Optional[dict]:
    return store[SYSTEMS_COLLECTION].get(system_id)

def get_systems(store: dict[str, Any], search: str = None, status: str = None, type: str = None, 
               page: int = 1, page_size: int = 20) -> dict:
    items = list(store[SYSTEMS_COLLECTION].values())
    
    # Search filter
    if search:
        search_lower = search.lower()
        items = [item for item in items 
                if search_lower in item.get("name", "").lower() or 
                   search_lower in item.get("description", "").lower()]
    
    # Status filter
    if status:
        items = [item for item in items if item.get("status") == status]
    
    # Type filter
    if type:
        items = [item for item in items if item.get("type") == type]
    
    # Sort by created_at desc
    items.sort(key=lambda x: x.get("created_at", ""), reverse=True)
    
    # Paginate
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]
    
    return {
        "systems": paginated,
        "pagination": {
            "page": page,
            "page_size": page_size,
            "total_items": total,
            "total_pages": (total + page_size - 1) // page_size
        }
    }

def update_system(store: dict[str, Any], system_id: str, data: SystemRequest) -> Optional[dict]:
    record = store[SYSTEMS_COLLECTION].get(system_id)
    if not record:
        return None
    
    # Check name uniqueness (excluding current record)
    for existing_id, existing_system in store[SYSTEMS_COLLECTION].items():
        if existing_id != system_id and existing_system["name"].lower() == data.name.lower():
            raise HTTPException(status_code=422, detail="System name must be unique")
    
    # Update fields
    update_data = data.model_dump()
    for field, value in update_data.items():
        record[field] = value
    record["updated_at"] = datetime.utcnow()
    
    return record

def delete_system(store: dict[str, Any], system_id: str) -> bool:
    if system_id not in store[SYSTEMS_COLLECTION]:
        return False
    
    # Cascade delete capabilities
    capabilities_to_delete = [cap_id for cap_id, cap in store[CAPABILITIES_COLLECTION].items() 
                             if cap.get("system_id") == system_id]
    for cap_id in capabilities_to_delete:
        del store[CAPABILITIES_COLLECTION][cap_id]
    
    del store[SYSTEMS_COLLECTION][system_id]
    return True

# Capability functions
def create_capability(store: dict[str, Any], data: CapabilityRequest) -> dict:
    # Verify system exists
    if data.system_id not in store[SYSTEMS_COLLECTION]:
        raise HTTPException(status_code=404, detail="System not found")
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        **data.model_dump(),
        "created_at": now,
        "updated_at": now,
    }
    
    # Add system_name for response
    system = store[SYSTEMS_COLLECTION][data.system_id]
    record["system_name"] = system["name"]
    
    store[CAPABILITIES_COLLECTION][record_id] = record
    return record

def get_capability(store: dict[str, Any], capability_id: str) -> Optional[dict]:
    record = store[CAPABILITIES_COLLECTION].get(capability_id)
    if record:
        # Add system_name
        system = store[SYSTEMS_COLLECTION].get(record["system_id"])
        record["system_name"] = system["name"] if system else None
    return record

def get_capabilities(store: dict[str, Any], search: str = None, category: str = None, 
                    system_id: str = None, page: int = 1, page_size: int = 20) -> dict:
    items = list(store[CAPABILITIES_COLLECTION].values())
    
    # Add system_name to each item
    for item in items:
        system = store[SYSTEMS_COLLECTION].get(item["system_id"])
        item["system_name"] = system["name"] if system else None
    
    # Search filter
    if search:
        search_lower = search.lower()
        items = [item for item in items 
                if search_lower in item.get("name", "").lower() or 
                   search_lower in item.get("description", "").lower()]
    
    # Category filter
    if category:
        items = [item for item in items if item.get("category") == category]
    
    # System ID filter
    if system_id:
        items = [item for item in items if item.get("system_id") == system_id]
    
    # Sort by created_at desc
    items.sort(key=lambda x: x.get("created_at", ""), reverse=True)
    
    # Paginate
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]
    
    return {
        "capabilities": paginated,
        "pagination": {
            "page": page,
            "page_size": page_size,
            "total_items": total,
            "total_pages": (total + page_size - 1) // page_size
        }
    }

def update_capability(store: dict[str, Any], capability_id: str, data: CapabilityRequest) -> Optional[dict]:
    record = store[CAPABILITIES_COLLECTION].get(capability_id)
    if not record:
        return None
    
    # Verify system exists if system_id is being changed
    if data.system_id not in store[SYSTEMS_COLLECTION]:
        raise HTTPException(status_code=404, detail="System not found")
    
    # Update fields
    update_data = data.model_dump()
    for field, value in update_data.items():
        record[field] = value
    record["updated_at"] = datetime.utcnow()
    
    # Update system_name
    system = store[SYSTEMS_COLLECTION][data.system_id]
    record["system_name"] = system["name"]
    
    return record

def delete_capability(store: dict[str, Any], capability_id: str) -> bool:
    if capability_id not in store[CAPABILITIES_COLLECTION]:
        return False
    del store[CAPABILITIES_COLLECTION][capability_id]
    return True

# Personnel functions
def create_personnel(store: dict[str, Any], data: PersonnelRequest) -> dict:
    # Check employee_id uniqueness
    for existing_personnel in store[PERSONNEL_COLLECTION].values():
        if existing_personnel["employee_id"] == data.employee_id:
            raise HTTPException(status_code=422, detail="Employee ID must be unique")
    
    # Check email uniqueness
    for existing_personnel in store[PERSONNEL_COLLECTION].values():
        if existing_personnel["email"].lower() == data.email.lower():
            raise HTTPException(status_code=422, detail="Email must be unique")
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        **data.model_dump(),
        "created_at": now,
        "updated_at": now,
    }
    store[PERSONNEL_COLLECTION][record_id] = record
    return record

def get_personnel_member(store: dict[str, Any], personnel_id: str) -> Optional[dict]:
    return store[PERSONNEL_COLLECTION].get(personnel_id)

def get_personnel(store: dict[str, Any], search: str = None, role: str = None, 
                 department: str = None, page: int = 1, page_size: int = 20) -> dict:
    items = list(store[PERSONNEL_COLLECTION].values())
    
    # Search filter
    if search:
        search_lower = search.lower()
        items = [item for item in items 
                if search_lower in item.get("name", "").lower() or 
                   search_lower in item.get("email", "").lower()]
    
    # Role filter
    if role:
        items = [item for item in items if item.get("role") == role]
    
    # Department filter
    if department:
        items = [item for item in items if item.get("department") == department]
    
    # Sort by created_at desc
    items.sort(key=lambda x: x.get("created_at", ""), reverse=True)
    
    # Paginate
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]
    
    return {
        "personnel": paginated,
        "pagination": {
            "page": page,
            "page_size": page_size,
            "total_items": total,
            "total_pages": (total + page_size - 1) // page_size
        }
    }

def update_personnel(store: dict[str, Any], personnel_id: str, data: PersonnelRequest) -> Optional[dict]:
    record = store[PERSONNEL_COLLECTION].get(personnel_id)
    if not record:
        return None
    
    # Check employee_id uniqueness (excluding current record)
    for existing_id, existing_personnel in store[PERSONNEL_COLLECTION].items():
        if existing_id != personnel_id and existing_personnel["employee_id"] == data.employee_id:
            raise HTTPException(status_code=422, detail="Employee ID must be unique")
    
    # Check email uniqueness (excluding current record)
    for existing_id, existing_personnel in store[PERSONNEL_COLLECTION].items():
        if existing_id != personnel_id and existing_personnel["email"].lower() == data.email.lower():
            raise HTTPException(status_code=422, detail="Email must be unique")
    
    # Update fields
    update_data = data.model_dump()
    for field, value in update_data.items():
        record[field] = value
    record["updated_at"] = datetime.utcnow()
    
    return record

def delete_personnel(store: dict[str, Any], personnel_id: str) -> bool:
    if personnel_id not in store[PERSONNEL_COLLECTION]:
        return False
    del store[PERSONNEL_COLLECTION][personnel_id]
    return True

def seed_data() -> None:
    """Populate the store with sample data only if it is empty."""
    store = get_store()
    
    # Seed systems
    if not store[SYSTEMS_COLLECTION]:
        systems_data = [
            {
                "name": "Assembly Line Alpha",
                "description": "Primary automotive assembly line for sedan production",
                "type": "production",
                "status": "active",
                "location": "Building A, Floor 1",
                "capacity": 150
            },
            {
                "name": "Quality Control Station Beta",
                "description": "Automated quality inspection system for finished products",
                "type": "testing",
                "status": "active",
                "location": "Building B, Floor 2",
                "capacity": 50
            },
            {
                "name": "Prototype Development Lab",
                "description": "Research and development facility for new product testing",
                "type": "development",
                "status": "maintenance",
                "location": "Building C, Floor 3",
                "capacity": 25
            },
            {
                "name": "Packaging System Gamma",
                "description": "Automated packaging and labeling system",
                "type": "production",
                "status": "active",
                "location": "Building A, Floor 2",
                "capacity": 100
            }
        ]
        
        system_ids = []
        for system_data in systems_data:
            from src.schemas import SystemRequest
            system_record = create_system(store, SystemRequest(**system_data))
            system_ids.append(system_record["id"])
    
    # Seed capabilities
    if not store[CAPABILITIES_COLLECTION]:
        system_ids = list(store[SYSTEMS_COLLECTION].keys())
        capabilities_data = [
            {
                "name": "Robotic Assembly",
                "description": "6-axis robotic arms for precision component assembly",
                "category": "automation",
                "system_id": system_ids[0],
                "version": "v2.1.3",
                "is_critical": True
            },
            {
                "name": "Vision Inspection",
                "description": "Computer vision system for defect detection",
                "category": "quality",
                "system_id": system_ids[1],
                "version": "v1.8.2",
                "is_critical": True
            },
            {
                "name": "Temperature Monitoring",
                "description": "Real-time temperature sensor network",
                "category": "monitoring",
                "system_id": system_ids[0],
                "version": "v3.0.1",
                "is_critical": False
            },
            {
                "name": "Process Control Unit",
                "description": "PLC-based process control and automation",
                "category": "control",
                "system_id": system_ids[3],
                "version": "v2.5.0",
                "is_critical": True
            },
            {
                "name": "Material Handling",
                "description": "Conveyor belt system with smart routing",
                "category": "automation",
                "system_id": system_ids[3],
                "version": "v1.4.7",
                "is_critical": False
            }
        ]
        
        for capability_data in capabilities_data:
            from src.schemas import CapabilityRequest
            create_capability(store, CapabilityRequest(**capability_data))
    
    # Seed personnel
    if not store[PERSONNEL_COLLECTION]:
        personnel_data = [
            {
                "employee_id": "EMP001",
                "name": "Sarah Johnson",
                "email": "sarah.johnson@company.com",
                "role": "supervisor",
                "department": "production",
                "phone": "+1-555-0101",
                "skills": ["Leadership", "Process Optimization", "Safety Management"],
                "certifications": ["Six Sigma Black Belt", "ISO 9001 Lead Auditor"]
            },
            {
                "employee_id": "EMP002", 
                "name": "Michael Chen",
                "email": "michael.chen@company.com",
                "role": "engineer",
                "department": "engineering",
                "phone": "+1-555-0102",
                "skills": ["PLC Programming", "AutoCAD", "Project Management"],
                "certifications": ["Professional Engineer", "PMI Certified"]
            },
            {
                "employee_id": "EMP003",
                "name": "Emily Rodriguez",
                "email": "emily.rodriguez@company.com", 
                "role": "technician",
                "department": "maintenance",
                "phone": "+1-555-0103",
                "skills": ["Electrical Systems", "Hydraulics", "Troubleshooting"],
                "certifications": ["OSHA 30-Hour", "Electrical Safety"]
            },
            {
                "employee_id": "EMP004",
                "name": "David Park",
                "email": "david.park@company.com",
                "role": "operator",
                "department": "production", 
                "phone": "+1-555-0104",
                "skills": ["Machine Operation", "Quality Control", "Data Entry"],
                "certifications": ["Forklift License", "Basic Safety Training"]
            },
            {
                "employee_id": "EMP005",
                "name": "Lisa Thompson",
                "email": "lisa.thompson@company.com",
                "role": "manager", 
                "department": "quality",
                "phone": "+1-555-0105",
                "skills": ["Quality Management", "Statistical Analysis", "Team Leadership"],
                "certifications": ["ASQ Certified Quality Manager", "Lean Six Sigma"]
            }
        ]
        
        for personnel_data in personnel_data:
            from src.schemas import PersonnelRequest
            create_personnel(store, PersonnelRequest(**personnel_data))