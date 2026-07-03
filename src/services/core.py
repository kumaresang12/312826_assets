import uuid
from datetime import datetime
from typing import Any, Optional
from fastapi import HTTPException

from src.schemas import (
    ComponentCreate, ComponentUpdate,
    PatternCreate, PatternUpdate,
    DeveloperCreate, DeveloperUpdate,
)
from src.database import get_store


# Collection keys
COMPONENTS = "components"
PATTERNS = "patterns"
DEVELOPERS = "developers"


# Helper functions
def _get_developer_name(store: dict[str, Any], developer_id: Optional[str]) -> Optional[str]:
    if not developer_id:
        return None
    developer = store[DEVELOPERS].get(developer_id)
    return developer["name"] if developer else None


def _compute_developer_stats(store: dict[str, Any], developer_id: str) -> tuple[int, int]:
    components = list(store[COMPONENTS].values())
    assigned = sum(1 for c in components if c.get("assigned_to") == developer_id)
    completed = sum(1 for c in components if c.get("assigned_to") == developer_id and c.get("migration_status") == "completed")
    return assigned, completed


def _check_component_name_unique(store: dict[str, Any], name: str, exclude_id: Optional[str] = None) -> bool:
    name_lower = name.lower()
    for comp_id, comp in store[COMPONENTS].items():
        if comp_id != exclude_id and comp.get("name", "").lower() == name_lower:
            return False
    return True


def _check_pattern_name_unique(store: dict[str, Any], name: str, exclude_id: Optional[str] = None) -> bool:
    name_lower = name.lower()
    for pattern_id, pattern in store[PATTERNS].items():
        if pattern_id != exclude_id and pattern.get("name", "").lower() == name_lower:
            return False
    return True


def _check_developer_email_unique(store: dict[str, Any], email: str, exclude_id: Optional[str] = None) -> bool:
    email_lower = email.lower()
    for dev_id, dev in store[DEVELOPERS].items():
        if dev_id != exclude_id and dev.get("email", "").lower() == email_lower:
            return False
    return True


# Component functions
def create_component(store: dict[str, Any], data: ComponentCreate) -> dict:
    if not _check_component_name_unique(store, data.name):
        raise HTTPException(status_code=422, detail="Component name must be unique")
    
    if data.assigned_to:
        if data.assigned_to not in store[DEVELOPERS]:
            raise HTTPException(status_code=404, detail="Developer not found")
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        **data.model_dump(),
        "actual_hours": None,
        "created_at": now,
        "updated_at": now,
    }
    store[COMPONENTS][record_id] = record
    
    result = {**record}
    result["assigned_developer_name"] = _get_developer_name(store, record.get("assigned_to"))
    return result


def get_component(store: dict[str, Any], component_id: str) -> Optional[dict]:
    record = store[COMPONENTS].get(component_id)
    if not record:
        return None
    result = {**record}
    result["assigned_developer_name"] = _get_developer_name(store, record.get("assigned_to"))
    return result


def get_components(
    store: dict[str, Any],
    search: Optional[str] = None,
    migration_status: Optional[str] = None,
    complexity: Optional[str] = None,
    assigned_to: Optional[str] = None,
    sort_by: str = "created_at",
    order: str = "desc",
    page: int = 1,
    page_size: int = 20,
) -> dict:
    items = list(store[COMPONENTS].values())
    
    if search:
        search_lower = search.lower()
        items = [i for i in items if search_lower in i.get("name", "").lower()]
    
    if migration_status:
        items = [i for i in items if i.get("migration_status") == migration_status]
    
    if complexity:
        items = [i for i in items if i.get("complexity") == complexity]
    
    if assigned_to:
        items = [i for i in items if i.get("assigned_to") == assigned_to]
    
    reverse = (order == "desc")
    
    def sort_key(item):
        val = item.get(sort_by)
        if val is None:
            return "" if isinstance(item.get("name"), str) else datetime.min
        return val
    
    items.sort(key=sort_key, reverse=reverse)
    
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]
    
    result_items = []
    for item in paginated:
        item_copy = {**item}
        item_copy["assigned_developer_name"] = _get_developer_name(store, item.get("assigned_to"))
        result_items.append(item_copy)
    
    return {
        "items": result_items,
        "total": total,
        "page": page,
        "page_size": page_size,
        "total_pages": (total + page_size - 1) // page_size if total > 0 else 0,
    }


def update_component(store: dict[str, Any], component_id: str, data: ComponentUpdate) -> Optional[dict]:
    record = store[COMPONENTS].get(component_id)
    if not record:
        return None
    
    update_data = data.model_dump(exclude_unset=True)
    
    if "name" in update_data and not _check_component_name_unique(store, update_data["name"], component_id):
        raise HTTPException(status_code=422, detail="Component name must be unique")
    
    if "assigned_to" in update_data and update_data["assigned_to"]:
        if update_data["assigned_to"] not in store[DEVELOPERS]:
            raise HTTPException(status_code=404, detail="Developer not found")
    
    for field, value in update_data.items():
        record[field] = value
    record["updated_at"] = datetime.utcnow()
    
    result = {**record}
    result["assigned_developer_name"] = _get_developer_name(store, record.get("assigned_to"))
    return result


def delete_component(store: dict[str, Any], component_id: str) -> bool:
    if component_id not in store[COMPONENTS]:
        return False
    del store[COMPONENTS][component_id]
    return True


# Pattern functions
def create_pattern(store: dict[str, Any], data: PatternCreate) -> dict:
    if not _check_pattern_name_unique(store, data.name):
        raise HTTPException(status_code=422, detail="Pattern name must be unique")
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        **data.model_dump(),
        "usage_count": 0,
        "created_at": now,
        "updated_at": now,
    }
    store[PATTERNS][record_id] = record
    return record


def get_pattern(store: dict[str, Any], pattern_id: str) -> Optional[dict]:
    return store[PATTERNS].get(pattern_id)


def get_patterns(
    store: dict[str, Any],
    search: Optional[str] = None,
    category: Optional[str] = None,
    sort_by: str = "usage_count",
    order: str = "desc",
    page: int = 1,
    page_size: int = 20,
) -> dict:
    items = list(store[PATTERNS].values())
    
    if search:
        search_lower = search.lower()
        items = [
            i for i in items 
            if search_lower in i.get("name", "").lower() 
            or search_lower in (i.get("description") or "").lower()
        ]
    
    if category:
        items = [i for i in items if i.get("category") == category]
    
    reverse = (order == "desc")
    
    def sort_key(item):
        val = item.get(sort_by)
        if val is None:
            return 0 if sort_by == "usage_count" else ""
        return val
    
    items.sort(key=sort_key, reverse=reverse)
    
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]
    
    return {
        "items": paginated,
        "total": total,
        "page": page,
        "page_size": page_size,
        "total_pages": (total + page_size - 1) // page_size if total > 0 else 0,
    }


def update_pattern(store: dict[str, Any], pattern_id: str, data: PatternUpdate) -> Optional[dict]:
    record = store[PATTERNS].get(pattern_id)
    if not record:
        return None
    
    update_data = data.model_dump(exclude_unset=True)
    
    if "name" in update_data and not _check_pattern_name_unique(store, update_data["name"], pattern_id):
        raise HTTPException(status_code=422, detail="Pattern name must be unique")
    
    for field, value in update_data.items():
        record[field] = value
    record["updated_at"] = datetime.utcnow()
    
    return record


def delete_pattern(store: dict[str, Any], pattern_id: str) -> bool:
    if pattern_id not in store[PATTERNS]:
        return False
    del store[PATTERNS][pattern_id]
    return True


# Developer functions
def create_developer(store: dict[str, Any], data: DeveloperCreate) -> dict:
    if not _check_developer_email_unique(store, data.email):
        raise HTTPException(status_code=422, detail="Developer email must be unique")
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        **data.model_dump(),
        "created_at": now,
        "updated_at": now,
    }
    store[DEVELOPERS][record_id] = record
    
    assigned, completed = _compute_developer_stats(store, record_id)
    result = {**record, "components_assigned": assigned, "components_completed": completed}
    return result


def get_developer(store: dict[str, Any], developer_id: str) -> Optional[dict]:
    record = store[DEVELOPERS].get(developer_id)
    if not record:
        return None
    
    assigned, completed = _compute_developer_stats(store, developer_id)
    return {**record, "components_assigned": assigned, "components_completed": completed}


def get_developers(
    store: dict[str, Any],
    search: Optional[str] = None,
    skill_level: Optional[str] = None,
    page: int = 1,
    page_size: int = 20,
) -> dict:
    items = list(store[DEVELOPERS].values())
    
    if search:
        search_lower = search.lower()
        items = [
            i for i in items 
            if search_lower in i.get("name", "").lower() 
            or search_lower in i.get("email", "").lower()
        ]
    
    if skill_level:
        items = [i for i in items if i.get("skill_level") == skill_level]
    
    items.sort(key=lambda i: i.get("created_at", datetime.min), reverse=True)
    
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]
    
    result_items = []
    for item in paginated:
        assigned, completed = _compute_developer_stats(store, item["id"])
        result_items.append({
            **item,
            "components_assigned": assigned,
            "components_completed": completed,
        })
    
    return {
        "items": result_items,
        "total": total,
        "page": page,
        "page_size": page_size,
        "total_pages": (total + page_size - 1) // page_size if total > 0 else 0,
    }


def update_developer(store: dict[str, Any], developer_id: str, data: DeveloperUpdate) -> Optional[dict]:
    record = store[DEVELOPERS].get(developer_id)
    if not record:
        return None
    
    update_data = data.model_dump(exclude_unset=True)
    
    if "email" in update_data and not _check_developer_email_unique(store, update_data["email"], developer_id):
        raise HTTPException(status_code=422, detail="Developer email must be unique")
    
    for field, value in update_data.items():
        record[field] = value
    record["updated_at"] = datetime.utcnow()
    
    assigned, completed = _compute_developer_stats(store, developer_id)
    return {**record, "components_assigned": assigned, "components_completed": completed}


def delete_developer(store: dict[str, Any], developer_id: str) -> bool:
    if developer_id not in store[DEVELOPERS]:
        return False
    
    for component in store[COMPONENTS].values():
        if component.get("assigned_to") == developer_id:
            component["assigned_to"] = None
            component["updated_at"] = datetime.utcnow()
    
    del store[DEVELOPERS][developer_id]
    return True


# Dashboard functions
def get_dashboard_stats(store: dict[str, Any]) -> dict:
    components = list(store[COMPONENTS].values())
    patterns = list(store[PATTERNS].values())
    developers = list(store[DEVELOPERS].values())
    
    total_components = len(components)
    pending_count = sum(1 for c in components if c.get("migration_status") == "pending")
    in_progress_count = sum(1 for c in components if c.get("migration_status") == "in_progress")
    review_count = sum(1 for c in components if c.get("migration_status") == "review")
    completed_count = sum(1 for c in components if c.get("migration_status") == "completed")
    
    completion_percentage = (completed_count / total_components * 100) if total_components > 0 else 0.0
    
    total_estimated_hours = sum(c.get("estimated_hours") or 0 for c in components)
    total_actual_hours = sum(c.get("actual_hours") or 0 for c in components)
    
    return {
        "total_components": total_components,
        "pending_count": pending_count,
        "in_progress_count": in_progress_count,
        "review_count": review_count,
        "completed_count": completed_count,
        "completion_percentage": round(completion_percentage, 2),
        "total_patterns": len(patterns),
        "total_developers": len(developers),
        "total_estimated_hours": round(total_estimated_hours, 2),
        "total_actual_hours": round(total_actual_hours, 2),
    }


# Seed data
def seed_data() -> None:
    """Populate the store with sample data only if it is empty."""
    store = get_store()
    
    if store[DEVELOPERS]:
        return
    
    dev1_id = str(uuid.uuid4())
    dev2_id = str(uuid.uuid4())
    dev3_id = str(uuid.uuid4())
    
    now = datetime.utcnow()
    
    store[DEVELOPERS][dev1_id] = {
        "id": dev1_id,
        "name": "Sarah Chen",
        "email": "sarah.chen@company.com",
        "skill_level": "senior",
        "avatar_url": "https://ui-avatars.com/api/?name=Sarah+Chen",
        "created_at": now,
        "updated_at": now,
    }
    
    store[DEVELOPERS][dev2_id] = {
        "id": dev2_id,
        "name": "Marcus Johnson",
        "email": "marcus.johnson@company.com",
        "skill_level": "mid",
        "avatar_url": "https://ui-avatars.com/api/?name=Marcus+Johnson",
        "created_at": now,
        "updated_at": now,
    }
    
    store[DEVELOPERS][dev3_id] = {
        "id": dev3_id,
        "name": "Emily Rodriguez",
        "email": "emily.rodriguez@company.com",
        "skill_level": "junior",
        "avatar_url": "https://ui-avatars.com/api/?name=Emily+Rodriguez",
        "created_at": now,
        "updated_at": now,
    }
    
    comp1_id = str(uuid.uuid4())
    comp2_id = str(uuid.uuid4())
    comp3_id = str(uuid.uuid4())
    comp4_id = str(uuid.uuid4())
    comp5_id = str(uuid.uuid4())
    
    store[COMPONENTS][comp1_id] = {
        "id": comp1_id,
        "name": "UserProfileCard",
        "description": "Displays user profile information with avatar and contact details",
        "vue_file_path": "src/components/UserProfileCard.vue",
        "react_file_path": "src/components/UserProfileCard.tsx",
        "complexity": "low",
        "migration_status": "completed",
        "assigned_to": dev1_id,
        "notes": "Simple component, no state management needed",
        "estimated_hours": 4.0,
        "actual_hours": 3.5,
        "created_at": now,
        "updated_at": now,
    }
    
    store[COMPONENTS][comp2_id] = {
        "id": comp2_id,
        "name": "DataGrid",
        "description": "Complex data table with sorting, filtering, and pagination",
        "vue_file_path": "src/components/DataGrid.vue",
        "react_file_path": None,
        "complexity": "high",
        "migration_status": "in_progress",
        "assigned_to": dev1_id,
        "notes": "Need to replace Vuetify with MUI DataGrid",
        "estimated_hours": 24.0,
        "actual_hours": 12.0,
        "created_at": now,
        "updated_at": now,
    }
    
    store[COMPONENTS][comp3_id] = {
        "id": comp3_id,
        "name": "NavigationSidebar",
        "description": "Main navigation sidebar with collapsible menu items",
        "vue_file_path": "src/components/NavigationSidebar.vue",
        "react_file_path": None,
        "complexity": "medium",
        "migration_status": "review",
        "assigned_to": dev2_id,
        "notes": "Replace Vue Router with React Router",
        "estimated_hours": 12.0,
        "actual_hours": 10.0,
        "created_at": now,
        "updated_at": now,
    }
    
    store[COMPONENTS][comp4_id] = {
        "id": comp4_id,
        "name": "FormBuilder",
        "description": "Dynamic form generator with validation",
        "vue_file_path": "src/components/FormBuilder.vue",
        "react_file_path": None,
        "complexity": "high",
        "migration_status": "pending",
        "assigned_to": None,
        "notes": "Consider using React Hook Form",
        "estimated_hours": 32.0,
        "actual_hours": None,
        "created_at": now,
        "updated_at": now,
    }
    
    store[COMPONENTS][comp5_id] = {
        "id": comp5_id,
        "name": "NotificationBell",
        "description": "Notification dropdown with badge counter",
        "vue_file_path": "src/components/NotificationBell.vue",
        "react_file_path": None,
        "complexity": "low",
        "migration_status": "pending",
        "assigned_to": dev3_id,
        "notes": "Simple stateful component",
        "estimated_hours": 6.0,
        "actual_hours": None,
        "created_at": now,
        "updated_at": now,
    }
    
    pat1_id = str(uuid.uuid4())
    pat2_id = str(uuid.uuid4())
    pat3_id = str(uuid.uuid4())
    pat4_id = str(uuid.uuid4())
    
    store[PATTERNS][pat1_id] = {
        "id": pat1_id,
        "name": "Computed to useMemo",
        "description": "Converting Vue computed properties to React useMemo hook",
        "category": "hooks",
        "vue_example": """computed: {
  fullName() {
    return `${this.firstName} ${this.lastName}`;
  }
}""",
        "react_example": """const fullName = useMemo(() => {
  return `${firstName} ${lastName}`;
}, [firstName, lastName]);""",
        "usage_notes": "Ensure dependency array includes all reactive values",
        "usage_count": 15,
        "created_at": now,
        "updated_at": now,
    }
    
    store[PATTERNS][pat2_id] = {
        "id": pat2_id,
        "name": "Vuex to Redux",
        "description": "Migrating Vuex store to Redux Toolkit",
        "category": "state",
        "vue_example": """const store = new Vuex.Store({
  state: { count: 0 },
  mutations: {
    increment(state) { state.count++ }
  }
})""",
        "react_example": """const counterSlice = createSlice({
  name: 'counter',
  initialState: { count: 0 },
  reducers: {
    increment: (state) => { state.count++ }
  }
})""",
        "usage_notes": "Redux Toolkit uses Immer for immutable updates",
        "usage_count": 23,
        "created_at": now,
        "updated_at": now,
    }
    
    store[PATTERNS][pat3_id] = {
        "id": pat3_id,
        "name": "Vue Router to React Router",
        "description": "Converting Vue Router navigation to React Router",
        "category": "routing",
        "vue_example": """this.$router.push('/dashboard');
this.$route.params.id""",
        "react_example": """const navigate = useNavigate();
const { id } = useParams();
navigate('/dashboard');""",
        "usage_notes": "React Router v6 uses hooks-based API",
        "usage_count": 18,
        "created_at": now,
        "updated_at": now,
    }
    
    store[PATTERNS][pat4_id] = {
        "id": pat4_id,
        "name": "v-model to Controlled Input",
        "description": "Converting Vue v-model to React controlled components",
        "category": "forms",
        "vue_example": """<input v-model="username" />""",
        "react_example": """const [username, setUsername] = useState('');
<input 
  value={username} 
  onChange={(e) => setUsername(e.target.value)} 
/>""",
        "usage_notes": "React requires explicit value and onChange handler",
        "usage_count": 31,
        "created_at": now,
        "updated_at": now,
    }