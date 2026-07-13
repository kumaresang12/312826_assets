import uuid
import hashlib
import hmac
from datetime import datetime, timedelta
from typing import Any, Optional
from fastapi import HTTPException
import csv
import io
from src.schemas import *

# Collection names
USERS_COLLECTION = "users"
EMPLOYEES_COLLECTION = "employees" 
DEPARTMENTS_COLLECTION = "departments"
ROLES_COLLECTION = "roles"
AUDIT_LOGS_COLLECTION = "audit_logs"

# Utility functions
def _hash_password(password: str) -> str:
    """Hash password with bcrypt-like approach using HMAC-SHA256."""
    salt = "employee_management_salt"  # In production, use random salt per user
    return hmac.new(salt.encode(), password.encode(), hashlib.sha256).hexdigest()

def _verify_password(password: str, hashed: str) -> bool:
    """Verify password against hash."""
    return _hash_password(password) == hashed

def _generate_jwt_token(user_id: str) -> str:
    """Generate a simple JWT-like token (for demo purposes)."""
    return f"jwt_token_{user_id}_{datetime.utcnow().timestamp()}"

def _create_audit_log(store: dict[str, Any], entity_type: str, entity_id: str, 
                      action: str, changed_by: str, old_values: dict = None, 
                      new_values: dict = None) -> None:
    """Create an audit log entry."""
    audit_id = str(uuid.uuid4())
    audit_log = {
        "id": audit_id,
        "entity_type": entity_type,
        "entity_id": entity_id,
        "action": action,
        "old_values": old_values,
        "new_values": new_values,
        "changed_by": changed_by,
        "changed_at": datetime.utcnow(),
    }
    store[AUDIT_LOGS_COLLECTION][audit_id] = audit_log

# User functions
def create_user(store: dict[str, Any], data: UserCreate) -> dict:
    """Create a new user with email uniqueness validation."""
    # Check email uniqueness
    for user in store[USERS_COLLECTION].values():
        if user["email"] == data.email:
            raise HTTPException(status_code=400, detail="Email already exists")
    
    # Verify role exists
    if data.role_id not in store[ROLES_COLLECTION]:
        raise HTTPException(status_code=404, detail="Role not found")
    
    user_id = str(uuid.uuid4())
    now = datetime.utcnow()
    user = {
        "id": user_id,
        "email": data.email,
        "password_hash": _hash_password(data.password),
        "role_id": data.role_id,
        "created_at": now,
        "updated_at": now,
    }
    store[USERS_COLLECTION][user_id] = user
    
    # Remove password_hash from response
    response_user = user.copy()
    del response_user["password_hash"]
    return response_user

def login_user(store: dict[str, Any], email: str, password: str) -> dict:
    """Authenticate user and return token with user data."""
    user = None
    for u in store[USERS_COLLECTION].values():
        if u["email"] == email:
            user = u
            break
    
    if not user or not _verify_password(password, user["password_hash"]):
        raise HTTPException(status_code=401, detail="Invalid credentials")
    
    token = _generate_jwt_token(user["id"])
    
    # Remove password_hash from response
    response_user = user.copy()
    del response_user["password_hash"]
    
    return {
        "token": token,
        "user": response_user
    }

def get_current_user(store: dict[str, Any], user_identifier: str) -> dict:
    """Get current user profile. For demo, returns first admin user."""
    # In a real app, this would decode JWT token
    for user in store[USERS_COLLECTION].values():
        response_user = user.copy()
        if "password_hash" in response_user:
            del response_user["password_hash"]
        return response_user
    
    raise HTTPException(status_code=404, detail="User not found")

# Employee functions
def create_employee(store: dict[str, Any], data: EmployeeRequest, created_by: str) -> dict:
    """Create a new employee with validation."""
    # Check employee_id uniqueness
    for emp in store[EMPLOYEES_COLLECTION].values():
        if emp.get("deleted_at") is None and emp["employee_id"] == data.employee_id:
            raise HTTPException(status_code=400, detail="Employee ID already exists")
    
    # Check email uniqueness across employees
    for emp in store[EMPLOYEES_COLLECTION].values():
        if emp.get("deleted_at") is None and emp["email"] == data.email:
            raise HTTPException(status_code=400, detail="Email already exists")
    
    # Verify department exists
    if data.department_id not in store[DEPARTMENTS_COLLECTION]:
        raise HTTPException(status_code=404, detail="Department not found")
    
    # Verify role exists
    if data.role_id not in store[ROLES_COLLECTION]:
        raise HTTPException(status_code=404, detail="Role not found")
    
    # Verify user exists if provided
    if data.user_id and data.user_id not in store[USERS_COLLECTION]:
        raise HTTPException(status_code=404, detail="User not found")
    
    employee_id = str(uuid.uuid4())
    now = datetime.utcnow()
    employee = {
        "id": employee_id,
        **data.model_dump(),
        "created_at": now,
        "updated_at": now,
        "created_by": created_by,
        "updated_by": created_by,
    }
    store[EMPLOYEES_COLLECTION][employee_id] = employee
    
    # Add department and role names
    employee = _enrich_employee(store, employee)
    
    # Create audit log
    _create_audit_log(store, "employee", employee_id, "create", created_by, 
                      new_values=employee)
    
    return employee

def _enrich_employee(store: dict[str, Any], employee: dict) -> dict:
    """Add department_name and role_name to employee."""
    enriched = employee.copy()
    
    # Add department name
    dept = store[DEPARTMENTS_COLLECTION].get(employee["department_id"])
    enriched["department_name"] = dept["name"] if dept else None
    
    # Add role name
    role = store[ROLES_COLLECTION].get(employee["role_id"])
    enriched["role_name"] = role["name"] if role else None
    
    return enriched

def get_employees(store: dict[str, Any], search: str = None, department_id: str = None,
                  status: str = None, employment_type: str = None,
                  sort_by: str = "first_name", order: str = "asc",
                  page: int = 1, page_size: int = 20) -> dict:
    """Get employees with filtering, sorting, and pagination."""
    # Get active employees only
    items = [emp for emp in store[EMPLOYEES_COLLECTION].values() 
             if emp.get("deleted_at") is None]
    
    # Search filter
    if search:
        search_lower = search.lower()
        items = [emp for emp in items if (
            search_lower in emp.get("first_name", "").lower() or
            search_lower in emp.get("last_name", "").lower() or
            search_lower in emp.get("email", "").lower() or
            search_lower in emp.get("employee_id", "").lower()
        )]
    
    # Department filter
    if department_id:
        items = [emp for emp in items if emp.get("department_id") == department_id]
    
    # Status filter
    if status:
        items = [emp for emp in items if emp.get("status") == status]
    
    # Employment type filter
    if employment_type:
        items = [emp for emp in items if emp.get("employment_type") == employment_type]
    
    # Sort
    reverse = (order == "desc")
    if sort_by in ["first_name", "last_name", "employee_id"]:
        items.sort(key=lambda emp: emp.get(sort_by, "").lower(), reverse=reverse)
    elif sort_by == "created_at":
        items.sort(key=lambda emp: emp.get("created_at", datetime.min), reverse=reverse)
    
    # Enrich with department and role names
    items = [_enrich_employee(store, emp) for emp in items]
    
    # Paginate
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]
    
    return {
        "employees": paginated,
        "pagination": {
            "page": page,
            "page_size": page_size,
            "total_items": total,
            "total_pages": (total + page_size - 1) // page_size
        }
    }

def get_employee(store: dict[str, Any], employee_id: str) -> Optional[dict]:
    """Get a single employee by ID."""
    employee = store[EMPLOYEES_COLLECTION].get(employee_id)
    if not employee or employee.get("deleted_at"):
        return None
    
    return _enrich_employee(store, employee)

def update_employee(store: dict[str, Any], employee_id: str, 
                    data: EmployeeRequest, updated_by: str) -> Optional[dict]:
    """Update an employee."""
    employee = store[EMPLOYEES_COLLECTION].get(employee_id)
    if not employee or employee.get("deleted_at"):
        return None
    
    # Store old values for audit
    old_values = employee.copy()
    
    # Check employee_id uniqueness if changing
    if data.employee_id != employee["employee_id"]:
        for emp in store[EMPLOYEES_COLLECTION].values():
            if (emp.get("deleted_at") is None and emp["id"] != employee_id 
                and emp["employee_id"] == data.employee_id):
                raise HTTPException(status_code=400, detail="Employee ID already exists")
    
    # Check email uniqueness if changing
    if data.email != employee["email"]:
        for emp in store[EMPLOYEES_COLLECTION].values():
            if (emp.get("deleted_at") is None and emp["id"] != employee_id 
                and emp["email"] == data.email):
                raise HTTPException(status_code=400, detail="Email already exists")
    
    # Verify department exists
    if data.department_id not in store[DEPARTMENTS_COLLECTION]:
        raise HTTPException(status_code=404, detail="Department not found")
    
    # Verify role exists
    if data.role_id not in store[ROLES_COLLECTION]:
        raise HTTPException(status_code=404, detail="Role not found")
    
    # Update fields
    for field, value in data.model_dump().items():
        employee[field] = value
    employee["updated_at"] = datetime.utcnow()
    employee["updated_by"] = updated_by
    
    enriched_employee = _enrich_employee(store, employee)
    
    # Create audit log
    _create_audit_log(store, "employee", employee_id, "update", updated_by,
                      old_values=old_values, new_values=enriched_employee)
    
    return enriched_employee

def delete_employee(store: dict[str, Any], employee_id: str, deleted_by: str) -> bool:
    """Soft delete an employee."""
    employee = store[EMPLOYEES_COLLECTION].get(employee_id)
    if not employee or employee.get("deleted_at"):
        return False
    
    # Soft delete
    employee["deleted_at"] = datetime.utcnow()
    
    # Create audit log
    _create_audit_log(store, "employee", employee_id, "delete", deleted_by,
                      old_values=employee)
    
    return True

def export_employees_csv(store: dict[str, Any], department_id: str = None, 
                        status: str = None) -> str:
    """Export employees to CSV format."""
    # Get filtered employees
    employees_data = get_employees(store, department_id=department_id, status=status, 
                                   page_size=1000)  # Get all
    employees = employees_data["employees"]
    
    # Create CSV
    output = io.StringIO()
    fieldnames = ["id", "employee_id", "first_name", "last_name", "email", "phone",
                  "department_name", "role_name", "status", "employment_type", 
                  "created_at", "updated_at"]
    
    writer = csv.DictWriter(output, fieldnames=fieldnames)
    writer.writeheader()
    
    for emp in employees:
        row = {field: emp.get(field, "") for field in fieldnames}
        writer.writerow(row)
    
    return output.getvalue()

# Department functions
def create_department(store: dict[str, Any], data: DepartmentRequest, created_by: str) -> dict:
    """Create a new department."""
    # Check name uniqueness
    for dept in store[DEPARTMENTS_COLLECTION].values():
        if dept.get("deleted_at") is None and dept["name"] == data.name:
            raise HTTPException(status_code=400, detail="Department name already exists")
    
    # Verify manager exists if provided
    if data.manager_id:
        manager = store[EMPLOYEES_COLLECTION].get(data.manager_id)
        if not manager or manager.get("deleted_at"):
            raise HTTPException(status_code=404, detail="Manager not found")
    
    dept_id = str(uuid.uuid4())
    now = datetime.utcnow()
    department = {
        "id": dept_id,
        **data.model_dump(),
        "created_at": now,
        "updated_at": now,
        "created_by": created_by,
        "updated_by": created_by,
    }
    store[DEPARTMENTS_COLLECTION][dept_id] = department
    
    # Enrich with manager name and employee count
    department = _enrich_department(store, department)
    
    # Create audit log
    _create_audit_log(store, "department", dept_id, "create", created_by,
                      new_values=department)
    
    return department

def _enrich_department(store: dict[str, Any], department: dict) -> dict:
    """Add manager_name and employee_count to department."""
    enriched = department.copy()
    
    # Add manager name
    if department.get("manager_id"):
        manager = store[EMPLOYEES_COLLECTION].get(department["manager_id"])
        if manager and not manager.get("deleted_at"):
            enriched["manager_name"] = f"{manager['first_name']} {manager['last_name']}"
        else:
            enriched["manager_name"] = None
    else:
        enriched["manager_name"] = None
    
    # Add employee count
    emp_count = sum(1 for emp in store[EMPLOYEES_COLLECTION].values()
                    if emp.get("deleted_at") is None and 
                    emp.get("department_id") == department["id"])
    enriched["employee_count"] = emp_count
    
    return enriched

def get_departments(store: dict[str, Any]) -> list[dict]:
    """Get all active departments."""
    departments = [dept for dept in store[DEPARTMENTS_COLLECTION].values()
                   if dept.get("deleted_at") is None]
    
    # Enrich each department
    return [_enrich_department(store, dept) for dept in departments]

def get_department(store: dict[str, Any], dept_id: str) -> Optional[dict]:
    """Get a single department by ID."""
    department = store[DEPARTMENTS_COLLECTION].get(dept_id)
    if not department or department.get("deleted_at"):
        return None
    
    return _enrich_department(store, department)

def update_department(store: dict[str, Any], dept_id: str,
                      data: DepartmentRequest, updated_by: str) -> Optional[dict]:
    """Update a department."""
    department = store[DEPARTMENTS_COLLECTION].get(dept_id)
    if not department or department.get("deleted_at"):
        return None
    
    # Store old values for audit
    old_values = department.copy()
    
    # Check name uniqueness if changing
    if data.name != department["name"]:
        for dept in store[DEPARTMENTS_COLLECTION].values():
            if (dept.get("deleted_at") is None and dept["id"] != dept_id 
                and dept["name"] == data.name):
                raise HTTPException(status_code=400, detail="Department name already exists")
    
    # Verify manager exists if provided
    if data.manager_id:
        manager = store[EMPLOYEES_COLLECTION].get(data.manager_id)
        if not manager or manager.get("deleted_at"):
            raise HTTPException(status_code=404, detail="Manager not found")
    
    # Update fields
    for field, value in data.model_dump().items():
        department[field] = value
    department["updated_at"] = datetime.utcnow()
    department["updated_by"] = updated_by
    
    enriched_dept = _enrich_department(store, department)
    
    # Create audit log
    _create_audit_log(store, "department", dept_id, "update", updated_by,
                      old_values=old_values, new_values=enriched_dept)
    
    return enriched_dept

def delete_department(store: dict[str, Any], dept_id: str, deleted_by: str) -> bool:
    """Soft delete a department."""
    department = store[DEPARTMENTS_COLLECTION].get(dept_id)
    if not department or department.get("deleted_at"):
        return False
    
    # Check for active employees in this department
    active_employees = [emp for emp in store[EMPLOYEES_COLLECTION].values()
                        if emp.get("deleted_at") is None and 
                        emp.get("department_id") == dept_id]
    
    if active_employees:
        raise HTTPException(status_code=400, detail="Cannot delete department with active employees")
    
    # Soft delete
    department["deleted_at"] = datetime.utcnow()
    
    # Create audit log
    _create_audit_log(store, "department", dept_id, "delete", deleted_by,
                      old_values=department)
    
    return True

# Role functions
def create_role(store: dict[str, Any], data: RoleRequest, created_by: str) -> dict:
    """Create a new role."""
    # Check name uniqueness
    for role in store[ROLES_COLLECTION].values():
        if role.get("deleted_at") is None and role["name"] == data.name:
            raise HTTPException(status_code=400, detail="Role name already exists")
    
    # Verify department exists if provided and not company-wide
    if data.department_id and not data.is_company_wide:
        if data.department_id not in store[DEPARTMENTS_COLLECTION]:
            raise HTTPException(status_code=404, detail="Department not found")
    
    role_id = str(uuid.uuid4())
    now = datetime.utcnow()
    role = {
        "id": role_id,
        **data.model_dump(),
        "created_at": now,
        "updated_at": now,
        "created_by": created_by,
        "updated_by": created_by,
    }
    store[ROLES_COLLECTION][role_id] = role
    
    # Enrich with department name
    role = _enrich_role(store, role)
    
    # Create audit log
    _create_audit_log(store, "role", role_id, "create", created_by,
                      new_values=role)
    
    return role

def _enrich_role(store: dict[str, Any], role: dict) -> dict:
    """Add department_name to role."""
    enriched = role.copy()
    
    # Add department name
    if role.get("department_id"):
        dept = store[DEPARTMENTS_COLLECTION].get(role["department_id"])
        enriched["department_name"] = dept["name"] if dept and not dept.get("deleted_at") else None
    else:
        enriched["department_name"] = None
    
    return enriched

def get_roles(store: dict[str, Any], department_id: str = None) -> list[dict]:
    """Get roles, optionally filtered by department."""
    roles = [role for role in store[ROLES_COLLECTION].values()
             if role.get("deleted_at") is None]
    
    # Filter by department if provided
    if department_id:
        roles = [role for role in roles if 
                 role.get("department_id") == department_id or role.get("is_company_wide")]
    
    # Enrich each role
    return [_enrich_role(store, role) for role in roles]

def get_role(store: dict[str, Any], role_id: str) -> Optional[dict]:
    """Get a single role by ID."""
    role = store[ROLES_COLLECTION].get(role_id)
    if not role or role.get("deleted_at"):
        return None
    
    return _enrich_role(store, role)

def update_role(store: dict[str, Any], role_id: str,
                data: RoleRequest, updated_by: str) -> Optional[dict]:
    """Update a role."""
    role = store[ROLES_COLLECTION].get(role_id)
    if not role or role.get("deleted_at"):
        return None
    
    # Store old values for audit
    old_values = role.copy()
    
    # Check name uniqueness if changing
    if data.name != role["name"]:
        for r in store[ROLES_COLLECTION].values():
            if (r.get("deleted_at") is None and r["id"] != role_id 
                and r["name"] == data.name):
                raise HTTPException(status_code=400, detail="Role name already exists")
    
    # Verify department exists if provided and not company-wide
    if data.department_id and not data.is_company_wide:
        if data.department_id not in store[DEPARTMENTS_COLLECTION]:
            raise HTTPException(status_code=404, detail="Department not found")
    
    # Update fields
    for field, value in data.model_dump().items():
        role[field] = value
    role["updated_at"] = datetime.utcnow()
    role["updated_by"] = updated_by
    
    enriched_role = _enrich_role(store, role)
    
    # Create audit log
    _create_audit_log(store, "role", role_id, "update", updated_by,
                      old_values=old_values, new_values=enriched_role)
    
    return enriched_role

def delete_role(store: dict[str, Any], role_id: str, deleted_by: str) -> bool:
    """Soft delete a role."""
    role = store[ROLES_COLLECTION].get(role_id)
    if not role or role.get("deleted_at"):
        return False
    
    # Check for active employees with this role
    active_employees = [emp for emp in store[EMPLOYEES_COLLECTION].values()
                        if emp.get("deleted_at") is None and 
                        emp.get("role_id") == role_id]
    
    if active_employees:
        raise HTTPException(status_code=400, detail="Cannot delete role assigned to active employees")
    
    # Soft delete
    role["deleted_at"] = datetime.utcnow()
    
    # Create audit log
    _create_audit_log(store, "role", role_id, "delete", deleted_by,
                      old_values=role)
    
    return True

# Audit log functions
def get_audit_logs(store: dict[str, Any], entity_type: str = None,
                   entity_id: str = None, action: str = None,
                   page: int = 1, page_size: int = 20) -> dict:
    """Get audit logs with filtering and pagination."""
    logs = list(store[AUDIT_LOGS_COLLECTION].values())
    
    # Apply filters
    if entity_type:
        logs = [log for log in logs if log.get("entity_type") == entity_type]
    
    if entity_id:
        logs = [log for log in logs if log.get("entity_id") == entity_id]
    
    if action:
        logs = [log for log in logs if log.get("action") == action]
    
    # Sort by changed_at descending (most recent first)
    logs.sort(key=lambda log: log.get("changed_at", datetime.min), reverse=True)
    
    # Enrich with changed_by_name
    for log in logs:
        user = store[USERS_COLLECTION].get(log.get("changed_by"))
        log["changed_by_name"] = user["email"] if user else None
    
    # Paginate
    total = len(logs)
    start = (page - 1) * page_size
    paginated = logs[start:start + page_size]
    
    return {
        "audit_logs": paginated,
        "pagination": {
            "page": page,
            "page_size": page_size,
            "total_items": total,
            "total_pages": (total + page_size - 1) // page_size
        }
    }

def seed_data() -> None:
    """Populate the store with sample data only if it is empty."""
    from src.database import get_store
    
    store = get_store()
    
    # Only seed if collections are empty
    if store[ROLES_COLLECTION] or store[USERS_COLLECTION]:
        return  # Already seeded
    
    # Create roles first
    admin_role_id = str(uuid.uuid4())
    hr_role_id = str(uuid.uuid4())
    employee_role_id = str(uuid.uuid4())
    
    now = datetime.utcnow()
    
    # Admin role (company-wide)
    store[ROLES_COLLECTION][admin_role_id] = {
        "id": admin_role_id,
        "name": "Administrator",
        "description": "Full system access with all permissions",
        "department_id": None,
        "is_company_wide": True,
        "permissions": {
            "employees": ["create", "read", "update", "delete"],
            "departments": ["create", "read", "update", "delete"],
            "roles": ["create", "read", "update", "delete"],
            "audit_logs": ["read"]
        },
        "created_at": now,
        "updated_at": now,
        "created_by": "system",
        "updated_by": "system"
    }
    
    # HR role (company-wide)
    store[ROLES_COLLECTION][hr_role_id] = {
        "id": hr_role_id,
        "name": "HR Manager",
        "description": "Human Resources management with employee access",
        "department_id": None,
        "is_company_wide": True,
        "permissions": {
            "employees": ["create", "read", "update"],
            "departments": ["read"],
            "roles": ["read"],
            "audit_logs": ["read"]
        },
        "created_at": now,
        "updated_at": now,
        "created_by": "system",
        "updated_by": "system"
    }
    
    # Employee role (company-wide)
    store[ROLES_COLLECTION][employee_role_id] = {
        "id": employee_role_id,
        "name": "Employee",
        "description": "Basic employee access to own profile",
        "department_id": None,
        "is_company_wide": True,
        "permissions": {
            "employees": ["read_own"],
            "departments": ["read"],
            "roles": ["read"]
        },
        "created_at": now,
        "updated_at": now,
        "created_by": "system",
        "updated_by": "system"
    }
    
    # Create admin user
    admin_user_id = str(uuid.uuid4())
    store[USERS_COLLECTION][admin_user_id] = {
        "id": admin_user_id,
        "email": "admin@company.com",
        "password_hash": _hash_password("admin123"),
        "role_id": admin_role_id,
        "created_at": now,
        "updated_at": now
    }
    
    # Create departments
    it_dept_id = str(uuid.uuid4())
    hr_dept_id = str(uuid.uuid4())
    sales_dept_id = str(uuid.uuid4())
    
    store[DEPARTMENTS_COLLECTION][it_dept_id] = {
        "id": it_dept_id,
        "name": "Information Technology",
        "description": "Responsible for all technology infrastructure and development",
        "manager_id": None,  # Will be set after creating employees
        "created_at": now,
        "updated_at": now,
        "created_by": admin_user_id,
        "updated_by": admin_user_id
    }
    
    store[DEPARTMENTS_COLLECTION][hr_dept_id] = {
        "id": hr_dept_id,
        "name": "Human Resources",
        "description": "Manages employee relations, recruitment, and company policies",
        "manager_id": None,
        "created_at": now,
        "updated_at": now,
        "created_by": admin_user_id,
        "updated_by": admin_user_id
    }
    
    store[DEPARTMENTS_COLLECTION][sales_dept_id] = {
        "id": sales_dept_id,
        "name": "Sales and Marketing",
        "description": "Drives revenue growth and customer acquisition",
        "manager_id": None,
        "created_at": now,
        "updated_at": now,
        "created_by": admin_user_id,
        "updated_by": admin_user_id
    }
    
    # Create sample employees
    employees_data = [
        {
            "employee_id": "EMP-001",
            "first_name": "John",
            "last_name": "Smith",
            "email": "john.smith@company.com",
            "phone": "+1-555-0101",
            "department_id": it_dept_id,
            "role_id": admin_role_id,
            "status": "ACTIVE",
            "employment_type": "FULL_TIME"
        },
        {
            "employee_id": "EMP-002", 
            "first_name": "Sarah",
            "last_name": "Johnson",
            "email": "sarah.johnson@company.com",
            "phone": "+1-555-0102",
            "department_id": hr_dept_id,
            "role_id": hr_role_id,
            "status": "ACTIVE",
            "employment_type": "FULL_TIME"
        },
        {
            "employee_id": "EMP-003",
            "first_name": "Michael",
            "last_name": "Davis",
            "email": "michael.davis@company.com",
            "phone": "+1-555-0103",
            "department_id": sales_dept_id,
            "role_id": employee_role_id,
            "status": "ACTIVE",
            "employment_type": "FULL_TIME"
        },
        {
            "employee_id": "EMP-004",
            "first_name": "Emily",
            "last_name": "Wilson",
            "email": "emily.wilson@company.com",
            "phone": "+1-555-0104",
            "department_id": it_dept_id,
            "role_id": employee_role_id,
            "status": "ON_LEAVE",
            "employment_type": "PART_TIME"
        }
    ]
    
    for emp_data in employees_data:
        emp_id = str(uuid.uuid4())
        employee = {
            "id": emp_id,
            **emp_data,
            "user_id": None,
            "created_at": now,
            "updated_at": now,
            "created_by": admin_user_id,
            "updated_by": admin_user_id
        }
        store[EMPLOYEES_COLLECTION][emp_id] = employee