import uuid
import hashlib
import jwt
from datetime import datetime, timedelta
from typing import Any, Optional, List
from src.schemas import *
from src.database import get_store

# Collections
USERS_COLLECTION = "users"
EMPLOYEES_COLLECTION = "employees"
DEPARTMENTS_COLLECTION = "departments"
ROLES_COLLECTION = "roles"
AUDIT_LOGS_COLLECTION = "audit_logs"

# JWT Secret (in production would be from environment)
JWT_SECRET = "your-secret-key"
JWT_ALGORITHM = "HS256"

def _hash_password(password: str) -> str:
    """Hash password using SHA-256 (in production use bcrypt)."""
    return hashlib.sha256(password.encode()).hexdigest()

def _verify_password(password: str, password_hash: str) -> bool:
    """Verify password against hash."""
    return _hash_password(password) == password_hash

def _generate_token(user_id: str) -> tuple[str, datetime]:
    """Generate JWT token with 30 minute expiry."""
    expires_at = datetime.utcnow() + timedelta(minutes=30)
    payload = {
        "user_id": user_id,
        "exp": expires_at
    }
    token = jwt.encode(payload, JWT_SECRET, algorithm=JWT_ALGORITHM)
    return token, expires_at

def _next_employee_id(store: dict[str, Any]) -> str:
    """Generate next sequential employee ID."""
    count = len(store[EMPLOYEES_COLLECTION])
    return f"EMP-{count + 1:03d}"

def _compute_employee_count(store: dict[str, Any], department_id: str) -> int:
    """Count non-deleted employees in department."""
    employees = store[EMPLOYEES_COLLECTION].values()
    return sum(1 for emp in employees if emp.get("department_id") == department_id and not emp.get("deleted_at"))

def log_audit_entry(store: dict[str, Any], entity_type: str, entity_id: str, action: str, 
                   old_values: Optional[dict] = None, new_values: Optional[dict] = None, 
                   changed_by: str = "system"):
    """Create audit log entry."""
    audit_id = str(uuid.uuid4())
    audit_record = {
        "id": audit_id,
        "entity_type": entity_type,
        "entity_id": entity_id,
        "action": action,
        "old_values": old_values,
        "new_values": new_values,
        "changed_by": changed_by,
        "changed_at": datetime.utcnow()
    }
    store[AUDIT_LOGS_COLLECTION][audit_id] = audit_record

# Auth functions
def register_user(store: dict[str, Any], data: RegisterRequest) -> dict:
    # Check if email already exists
    existing_users = [u for u in store[USERS_COLLECTION].values() if u.get("email") == data.email]
    if existing_users:
        raise HTTPException(status_code=400, detail="Email already registered")
    
    # Create admin/employee role if doesn't exist
    role_name = data.role.title()
    role = None
    for r in store[ROLES_COLLECTION].values():
        if r.get("name") == role_name:
            role = r
            break
    
    if not role:
        role_id = str(uuid.uuid4())
        role = {
            "id": role_id,
            "name": role_name,
            "description": f"{role_name} role",
            "department_id": None,
            "is_company_wide": True,
            "permissions": {},
            "created_at": datetime.utcnow(),
            "updated_at": datetime.utcnow(),
            "created_by": "system",
            "updated_by": "system"
        }
        store[ROLES_COLLECTION][role_id] = role
    
    # Create user
    user_id = str(uuid.uuid4())
    now = datetime.utcnow()
    user = {
        "id": user_id,
        "email": data.email,
        "password_hash": _hash_password(data.password),
        "role_id": role["id"],
        "created_at": now,
        "updated_at": now
    }
    store[USERS_COLLECTION][user_id] = user
    
    # Generate token
    token, expires_at = _generate_token(user_id)
    
    return {
        "token": token,
        "user": UserResponse(**user),
        "expires_at": expires_at
    }

def login_user(store: dict[str, Any], data: LoginRequest) -> dict:
    # Find user by email
    user = None
    for u in store[USERS_COLLECTION].values():
        if u.get("email") == data.email:
            user = u
            break
    
    if not user or not _verify_password(data.password, user["password_hash"]):
        raise HTTPException(status_code=401, detail="Invalid credentials")
    
    # Generate token
    token, expires_at = _generate_token(user["id"])
    
    return {
        "token": token,
        "user": UserResponse(**user),
        "expires_at": expires_at
    }

# Employee functions
def create_employee(store: dict[str, Any], data: CreateEmployeeRequest) -> dict:
    # Verify department exists
    if data.department_id not in store[DEPARTMENTS_COLLECTION]:
        raise HTTPException(status_code=404, detail="Department not found")
    
    # Verify role exists
    if data.role_id not in store[ROLES_COLLECTION]:
        raise HTTPException(status_code=404, detail="Role not found")
    
    # Verify user exists if provided
    if data.user_id and data.user_id not in store[USERS_COLLECTION]:
        raise HTTPException(status_code=404, detail="User not found")
    
    # Check email uniqueness
    existing = [e for e in store[EMPLOYEES_COLLECTION].values() 
                if e.get("email") == data.email and not e.get("deleted_at")]
    if existing:
        raise HTTPException(status_code=400, detail="Email already exists")
    
    employee_id = str(uuid.uuid4())
    now = datetime.utcnow()
    
    employee = {
        "id": employee_id,
        "employee_id": data.employee_id or _next_employee_id(store),
        "first_name": data.first_name,
        "last_name": data.last_name,
        "email": data.email,
        "phone": data.phone,
        "department_id": data.department_id,
        "role_id": data.role_id,
        "status": data.status,
        "employment_type": data.employment_type,
        "user_id": data.user_id,
        "created_at": now,
        "updated_at": now,
        "created_by": "system",
        "updated_by": "system"
    }
    
    store[EMPLOYEES_COLLECTION][employee_id] = employee
    log_audit_entry(store, "employee", employee_id, "CREATE", None, employee)
    
    return _populate_employee(store, employee)

def get_employee(store: dict[str, Any], employee_id: str) -> Optional[dict]:
    employee = store[EMPLOYEES_COLLECTION].get(employee_id)
    if not employee or employee.get("deleted_at"):
        return None
    return _populate_employee(store, employee)

def get_employees(store: dict[str, Any], search: str = None, department_id: str = None,
                 status: str = None, employment_type: str = None,
                 sort_by: str = "created_at", order: str = "desc",
                 page: int = 1, page_size: int = 20) -> dict:
    employees = [e for e in store[EMPLOYEES_COLLECTION].values() if not e.get("deleted_at")]
    
    # Search filter
    if search:
        search_lower = search.lower()
        employees = [e for e in employees if 
                    search_lower in e.get("first_name", "").lower() or
                    search_lower in e.get("last_name", "").lower() or
                    search_lower in e.get("email", "").lower()]
    
    # Department filter
    if department_id:
        employees = [e for e in employees if e.get("department_id") == department_id]
    
    # Status filter
    if status:
        employees = [e for e in employees if e.get("status") == status]
    
    # Employment type filter
    if employment_type:
        employees = [e for e in employees if e.get("employment_type") == employment_type]
    
    # Sort
    reverse = (order == "desc")
    employees.sort(key=lambda e: e.get(sort_by) or "", reverse=reverse)
    
    # Paginate
    total = len(employees)
    start = (page - 1) * page_size
    paginated = employees[start:start + page_size]
    
    # Populate relationships
    populated = [_populate_employee(store, emp) for emp in paginated]
    
    return {
        "data": populated,
        "pagination": {
            "page": page,
            "page_size": page_size,
            "total_count": total,
            "total_pages": (total + page_size - 1) // page_size
        }
    }

def update_employee(store: dict[str, Any], employee_id: str, data: UpdateEmployeeRequest) -> Optional[dict]:
    employee = store[EMPLOYEES_COLLECTION].get(employee_id)
    if not employee or employee.get("deleted_at"):
        return None
    
    old_values = employee.copy()
    
    # Verify references if being updated
    updates = data.model_dump(exclude_unset=True)
    if "department_id" in updates and updates["department_id"] not in store[DEPARTMENTS_COLLECTION]:
        raise HTTPException(status_code=404, detail="Department not found")
    if "role_id" in updates and updates["role_id"] not in store[ROLES_COLLECTION]:
        raise HTTPException(status_code=404, detail="Role not found")
    
    # Update fields
    for field, value in updates.items():
        employee[field] = value
    employee["updated_at"] = datetime.utcnow()
    employee["updated_by"] = "system"
    
    log_audit_entry(store, "employee", employee_id, "UPDATE", old_values, employee)
    
    return _populate_employee(store, employee)

def delete_employee(store: dict[str, Any], employee_id: str) -> bool:
    employee = store[EMPLOYEES_COLLECTION].get(employee_id)
    if not employee or employee.get("deleted_at"):
        return False
    
    old_values = employee.copy()
    employee["deleted_at"] = datetime.utcnow()
    
    log_audit_entry(store, "employee", employee_id, "DELETE", old_values, None)
    return True

def export_employees_csv(store: dict[str, Any], department_id: str = None, status: str = None) -> str:
    employees = [e for e in store[EMPLOYEES_COLLECTION].values() if not e.get("deleted_at")]
    
    if department_id:
        employees = [e for e in employees if e.get("department_id") == department_id]
    if status:
        employees = [e for e in employees if e.get("status") == status]
    
    # CSV headers
    csv_lines = ["ID,Employee ID,First Name,Last Name,Email,Phone,Department,Role,Status,Employment Type"]
    
    for emp in employees:
        dept = store[DEPARTMENTS_COLLECTION].get(emp["department_id"], {})
        role = store[ROLES_COLLECTION].get(emp["role_id"], {})
        
        line = f"{emp['id']},{emp['employee_id']},{emp['first_name']},{emp['last_name']},{emp['email']},{emp.get('phone', '')},{dept.get('name', '')},{role.get('name', '')},{emp['status']},{emp['employment_type']}"
        csv_lines.append(line)
    
    return "\n".join(csv_lines)

def _populate_employee(store: dict[str, Any], employee: dict) -> dict:
    """Add department and role details to employee."""
    employee = employee.copy()
    
    # Add department
    dept = store[DEPARTMENTS_COLLECTION].get(employee["department_id"])
    if dept and not dept.get("deleted_at"):
        dept_copy = dept.copy()
        dept_copy["employee_count"] = _compute_employee_count(store, dept["id"])
        employee["department"] = dept_copy
    
    # Add role
    role = store[ROLES_COLLECTION].get(employee["role_id"])
    if role and not role.get("deleted_at"):
        employee["role"] = role.copy()
    
    return employee

# Department functions
def create_department(store: dict[str, Any], data: CreateDepartmentRequest) -> dict:
    # Check name uniqueness
    existing = [d for d in store[DEPARTMENTS_COLLECTION].values() 
                if d.get("name") == data.name and not d.get("deleted_at")]
    if existing:
        raise HTTPException(status_code=400, detail="Department name already exists")
    
    # Verify manager exists if provided
    if data.manager_id and data.manager_id not in store[EMPLOYEES_COLLECTION]:
        raise HTTPException(status_code=404, detail="Manager not found")
    
    department_id = str(uuid.uuid4())
    now = datetime.utcnow()
    
    department = {
        "id": department_id,
        "name": data.name,
        "description": data.description,
        "manager_id": data.manager_id,
        "created_at": now,
        "updated_at": now,
        "created_by": "system",
        "updated_by": "system"
    }
    
    store[DEPARTMENTS_COLLECTION][department_id] = department
    log_audit_entry(store, "department", department_id, "CREATE", None, department)
    
    return _populate_department(store, department)

def get_department(store: dict[str, Any], department_id: str) -> Optional[dict]:
    department = store[DEPARTMENTS_COLLECTION].get(department_id)
    if not department or department.get("deleted_at"):
        return None
    return _populate_department(store, department)

def get_departments(store: dict[str, Any], search: str = None, 
                   sort_by: str = "name", order: str = "asc") -> List[dict]:
    departments = [d for d in store[DEPARTMENTS_COLLECTION].values() if not d.get("deleted_at")]
    
    # Search filter
    if search:
        search_lower = search.lower()
        departments = [d for d in departments if search_lower in d.get("name", "").lower()]
    
    # Sort
    reverse = (order == "desc")
    departments.sort(key=lambda d: d.get(sort_by) or "", reverse=reverse)
    
    return [_populate_department(store, dept) for dept in departments]

def update_department(store: dict[str, Any], department_id: str, data: UpdateDepartmentRequest) -> Optional[dict]:
    department = store[DEPARTMENTS_COLLECTION].get(department_id)
    if not department or department.get("deleted_at"):
        return None
    
    old_values = department.copy()
    
    # Verify manager if being updated
    updates = data.model_dump(exclude_unset=True)
    if "manager_id" in updates and updates["manager_id"]:
        if updates["manager_id"] not in store[EMPLOYEES_COLLECTION]:
            raise HTTPException(status_code=404, detail="Manager not found")
    
    # Update fields
    for field, value in updates.items():
        department[field] = value
    department["updated_at"] = datetime.utcnow()
    department["updated_by"] = "system"
    
    log_audit_entry(store, "department", department_id, "UPDATE", old_values, department)
    
    return _populate_department(store, department)

def delete_department(store: dict[str, Any], department_id: str) -> bool:
    department = store[DEPARTMENTS_COLLECTION].get(department_id)
    if not department or department.get("deleted_at"):
        return False
    
    # Check for active employees
    active_employees = [e for e in store[EMPLOYEES_COLLECTION].values() 
                      if e.get("department_id") == department_id and not e.get("deleted_at")]
    if active_employees:
        raise HTTPException(status_code=422, detail="Cannot delete department with active employees")
    
    old_values = department.copy()
    department["deleted_at"] = datetime.utcnow()
    
    log_audit_entry(store, "department", department_id, "DELETE", old_values, None)
    return True

def _populate_department(store: dict[str, Any], department: dict) -> dict:
    """Add manager details and employee count to department."""
    department = department.copy()
    department["employee_count"] = _compute_employee_count(store, department["id"])
    
    # Add manager details
    if department.get("manager_id"):
        manager = store[EMPLOYEES_COLLECTION].get(department["manager_id"])
        if manager and not manager.get("deleted_at"):
            department["manager"] = _populate_employee(store, manager)
    
    return department

# Role functions
def create_role(store: dict[str, Any], data: CreateRoleRequest) -> dict:
    # Check name uniqueness
    existing = [r for r in store[ROLES_COLLECTION].values() 
                if r.get("name") == data.name and not r.get("deleted_at")]
    if existing:
        raise HTTPException(status_code=400, detail="Role name already exists")
    
    # Verify department exists if not company-wide
    if not data.is_company_wide and data.department_id:
        if data.department_id not in store[DEPARTMENTS_COLLECTION]:
            raise HTTPException(status_code=404, detail="Department not found")
    
    role_id = str(uuid.uuid4())
    now = datetime.utcnow()
    
    role = {
        "id": role_id,
        "name": data.name,
        "description": data.description,
        "department_id": data.department_id if not data.is_company_wide else None,
        "is_company_wide": data.is_company_wide,
        "permissions": data.permissions,
        "created_at": now,
        "updated_at": now,
        "created_by": "system",
        "updated_by": "system"
    }
    
    store[ROLES_COLLECTION][role_id] = role
    log_audit_entry(store, "role", role_id, "CREATE", None, role)
    
    return _populate_role(store, role)

def get_role(store: dict[str, Any], role_id: str) -> Optional[dict]:
    role = store[ROLES_COLLECTION].get(role_id)
    if not role or role.get("deleted_at"):
        return None
    return _populate_role(store, role)

def get_roles(store: dict[str, Any], department_id: str = None, is_company_wide: bool = None,
             sort_by: str = "name", order: str = "asc") -> List[dict]:
    roles = [r for r in store[ROLES_COLLECTION].values() if not r.get("deleted_at")]
    
    # Filter by department
    if department_id:
        roles = [r for r in roles if r.get("department_id") == department_id]
    
    # Filter by company-wide flag
    if is_company_wide is not None:
        roles = [r for r in roles if r.get("is_company_wide") == is_company_wide]
    
    # Sort
    reverse = (order == "desc")
    roles.sort(key=lambda r: r.get(sort_by) or "", reverse=reverse)
    
    return [_populate_role(store, role) for role in roles]

def update_role(store: dict[str, Any], role_id: str, data: UpdateRoleRequest) -> Optional[dict]:
    role = store[ROLES_COLLECTION].get(role_id)
    if not role or role.get("deleted_at"):
        return None
    
    old_values = role.copy()
    
    # Verify department if being updated
    updates = data.model_dump(exclude_unset=True)
    if "department_id" in updates and updates["department_id"]:
        if updates["department_id"] not in store[DEPARTMENTS_COLLECTION]:
            raise HTTPException(status_code=404, detail="Department not found")
    
    # Update fields
    for field, value in updates.items():
        role[field] = value
    role["updated_at"] = datetime.utcnow()
    role["updated_by"] = "system"
    
    log_audit_entry(store, "role", role_id, "UPDATE", old_values, role)
    
    return _populate_role(store, role)

def delete_role(store: dict[str, Any], role_id: str) -> bool:
    role = store[ROLES_COLLECTION].get(role_id)
    if not role or role.get("deleted_at"):
        return False
    
    # Check for assigned employees
    assigned_employees = [e for e in store[EMPLOYEES_COLLECTION].values() 
                         if e.get("role_id") == role_id and not e.get("deleted_at")]
    if assigned_employees:
        raise HTTPException(status_code=422, detail="Cannot delete role with assigned employees")
    
    old_values = role.copy()
    role["deleted_at"] = datetime.utcnow()
    
    log_audit_entry(store, "role", role_id, "DELETE", old_values, None)
    return True

def _populate_role(store: dict[str, Any], role: dict) -> dict:
    """Add department details to role."""
    role = role.copy()
    
    # Add department details
    if role.get("department_id"):
        dept = store[DEPARTMENTS_COLLECTION].get(role["department_id"])
        if dept and not dept.get("deleted_at"):
            role["department"] = _populate_department(store, dept)
    
    return role

# Audit log functions
def get_audit_logs(store: dict[str, Any], entity_type: str = None, entity_id: str = None,
                  action: str = None, changed_by: str = None, date_from: str = None,
                  date_to: str = None, page: int = 1, page_size: int = 20) -> dict:
    logs = list(store[AUDIT_LOGS_COLLECTION].values())
    
    # Filters
    if entity_type:
        logs = [log for log in logs if log.get("entity_type") == entity_type]
    if entity_id:
        logs = [log for log in logs if log.get("entity_id") == entity_id]
    if action:
        logs = [log for log in logs if log.get("action") == action]
    if changed_by:
        logs = [log for log in logs if log.get("changed_by") == changed_by]
    
    # Date range filters (simplified - assuming ISO format)
    if date_from:
        logs = [log for log in logs if log.get("changed_at", datetime.min).date() >= datetime.fromisoformat(date_from).date()]
    if date_to:
        logs = [log for log in logs if log.get("changed_at", datetime.max).date() <= datetime.fromisoformat(date_to).date()]
    
    # Sort by date descending
    logs.sort(key=lambda log: log.get("changed_at") or datetime.min, reverse=True)
    
    # Paginate
    total = len(logs)
    start = (page - 1) * page_size
    paginated = logs[start:start + page_size]
    
    # Populate changed_by user
    for log in paginated:
        user = store[USERS_COLLECTION].get(log.get("changed_by"))
        if user:
            log["changed_by_user"] = UserResponse(**user)
    
    return {
        "data": paginated,
        "pagination": {
            "page": page,
            "page_size": page_size,
            "total_count": total,
            "total_pages": (total + page_size - 1) // page_size
        }
    }

def seed_data() -> None:
    """Populate the store with sample data only if it is empty."""
    store = get_store()
    
    # Skip if already seeded
    if store[USERS_COLLECTION]:
        return
    
    now = datetime.utcnow()
    
    # Create admin role
    admin_role_id = str(uuid.uuid4())
    admin_role = {
        "id": admin_role_id,
        "name": "Admin",
        "description": "Administrator role with full access",
        "department_id": None,
        "is_company_wide": True,
        "permissions": {"all": True},
        "created_at": now,
        "updated_at": now,
        "created_by": "system",
        "updated_by": "system"
    }
    store[ROLES_COLLECTION][admin_role_id] = admin_role
    
    # Create employee role  
    emp_role_id = str(uuid.uuid4())
    emp_role = {
        "id": emp_role_id,
        "name": "Employee",
        "description": "Standard employee role",
        "department_id": None,
        "is_company_wide": True,
        "permissions": {"read": True},
        "created_at": now,
        "updated_at": now,
        "created_by": "system",
        "updated_by": "system"
    }
    store[ROLES_COLLECTION][emp_role_id] = emp_role
    
    # Create admin user
    admin_user_id = str(uuid.uuid4())
    admin_user = {
        "id": admin_user_id,
        "email": "admin@company.com",
        "password_hash": _hash_password("admin123"),
        "role_id": admin_role_id,
        "created_at": now,
        "updated_at": now
    }
    store[USERS_COLLECTION][admin_user_id] = admin_user
    
    # Create departments
    it_dept_id = str(uuid.uuid4())
    it_dept = {
        "id": it_dept_id,
        "name": "Information Technology",
        "description": "IT and software development",
        "manager_id": None,
        "created_at": now,
        "updated_at": now,
        "created_by": admin_user_id,
        "updated_by": admin_user_id
    }
    store[DEPARTMENTS_COLLECTION][it_dept_id] = it_dept
    
    hr_dept_id = str(uuid.uuid4())
    hr_dept = {
        "id": hr_dept_id,
        "name": "Human Resources",
        "description": "HR and people operations",
        "manager_id": None,
        "created_at": now + timedelta(minutes=1),
        "updated_at": now + timedelta(minutes=1),
        "created_by": admin_user_id,
        "updated_by": admin_user_id
    }
    store[DEPARTMENTS_COLLECTION][hr_dept_id] = hr_dept
    
    sales_dept_id = str(uuid.uuid4())
    sales_dept = {
        "id": sales_dept_id,
        "name": "Sales",
        "description": "Sales and customer relations",
        "manager_id": None,
        "created_at": now + timedelta(minutes=2),
        "updated_at": now + timedelta(minutes=2),
        "created_by": admin_user_id,
        "updated_by": admin_user_id
    }
    store[DEPARTMENTS_COLLECTION][sales_dept_id] = sales_dept
    
    # Create department-specific roles
    dev_role_id = str(uuid.uuid4())
    dev_role = {
        "id": dev_role_id,
        "name": "Software Developer",
        "description": "Software development role",
        "department_id": it_dept_id,
        "is_company_wide": False,
        "permissions": {"code": True, "deploy": False},
        "created_at": now + timedelta(minutes=3),
        "updated_at": now + timedelta(minutes=3),
        "created_by": admin_user_id,
        "updated_by": admin_user_id
    }
    store[ROLES_COLLECTION][dev_role_id] = dev_role
    
    # Create sample employees
    employees_data = [
        {
            "first_name": "John",
            "last_name": "Smith",
            "email": "john.smith@company.com",
            "phone": "+1-555-0101",
            "department_id": it_dept_id,
            "role_id": dev_role_id,
            "status": "ACTIVE",
            "employment_type": "FULL_TIME"
        },
        {
            "first_name": "Sarah",
            "last_name": "Johnson",
            "email": "sarah.johnson@company.com",
            "phone": "+1-555-0102",
            "department_id": hr_dept_id,
            "role_id": emp_role_id,
            "status": "ACTIVE",
            "employment_type": "FULL_TIME"
        },
        {
            "first_name": "Mike",
            "last_name": "Williams",
            "email": "mike.williams@company.com",
            "phone": "+1-555-0103",
            "department_id": sales_dept_id,
            "role_id": emp_role_id,
            "status": "ACTIVE",
            "employment_type": "PART_TIME"
        },
        {
            "first_name": "Lisa",
            "last_name": "Davis",
            "email": "lisa.davis@company.com",
            "phone": "+1-555-0104",
            "department_id": it_dept_id,
            "role_id": dev_role_id,
            "status": "ON_LEAVE",
            "employment_type": "CONTRACT"
        }
    ]
    
    for i, emp_data in enumerate(employees_data):
        emp_id = str(uuid.uuid4())
        employee = {
            "id": emp_id,
            "employee_id": f"EMP-{i+1:03d}",
            **emp_data,
            "user_id": None,
            "created_at": now + timedelta(minutes=5+i),
            "updated_at": now + timedelta(minutes=5+i),
            "created_by": admin_user_id,
            "updated_by": admin_user_id
        }
        store[EMPLOYEES_COLLECTION][emp_id] = employee