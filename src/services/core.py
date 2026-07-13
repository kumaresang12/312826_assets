import uuid
import bcrypt
import secrets
from datetime import datetime, timedelta
from typing import Any, Optional
from src.schemas import (
    UserCreate, UpdateUserRequest, CreateStudentProfileRequest,
    UpdateStudentProfileRequest, UpdateOnboardingProgressRequest,
    UpdateUserPreferencesRequest
)
from src.database import get_store

# Collection constants
USERS_COLLECTION = "users"
EMAIL_TOKENS_COLLECTION = "email_verification_tokens"
PROFILES_COLLECTION = "student_profiles"
PROGRESS_COLLECTION = "onboarding_progress"
PREFERENCES_COLLECTION = "user_preferences"

# User Management Functions
def register_user(store: dict[str, Any], email: str, password: str) -> dict:
    """Register a new user with email and password."""
    # Check if email already exists
    for user in store[USERS_COLLECTION].values():
        if user["email"].lower() == email.lower():
            raise ValueError("Email already registered")
    
    # Hash password
    password_hash = bcrypt.hashpw(password.encode('utf-8'), bcrypt.gensalt(rounds=12)).decode('utf-8')
    
    # Create user record
    user_id = str(uuid.uuid4())
    now = datetime.utcnow()
    user = {
        "id": user_id,
        "email": email.lower(),
        "password_hash": password_hash,
        "email_verified": False,
        "onboarding_completed": False,
        "created_at": now,
        "updated_at": now,
    }
    store[USERS_COLLECTION][user_id] = user
    
    # Create email verification token
    token = str(uuid.uuid4())
    token_record = {
        "id": str(uuid.uuid4()),
        "user_id": user_id,
        "token": token,
        "expires_at": now + timedelta(hours=24),
        "used": False,
        "created_at": now,
    }
    store[EMAIL_TOKENS_COLLECTION][token_record["id"]] = token_record
    
    return user

def verify_email(store: dict[str, Any], token: str) -> dict:
    """Verify email with token."""
    now = datetime.utcnow()
    
    # Find token
    token_record = None
    for t in store[EMAIL_TOKENS_COLLECTION].values():
        if t["token"] == token and not t["used"] and t["expires_at"] > now:
            token_record = t
            break
    
    if not token_record:
        raise ValueError("Invalid or expired verification token")
    
    # Mark token as used
    token_record["used"] = True
    
    # Update user
    user = store[USERS_COLLECTION].get(token_record["user_id"])
    if not user:
        raise ValueError("User not found")
    
    user["email_verified"] = True
    user["updated_at"] = now
    
    return user

def login_user(store: dict[str, Any], email: str, password: str) -> dict:
    """Login user and return tokens."""
    # Find user by email
    user = None
    for u in store[USERS_COLLECTION].values():
        if u["email"] == email.lower():
            user = u
            break
    
    if not user:
        raise ValueError("Invalid email or password")
    
    # Check password
    if not bcrypt.checkpw(password.encode('utf-8'), user["password_hash"].encode('utf-8')):
        raise ValueError("Invalid email or password")
    
    # Generate tokens (simplified - in production use proper JWT)
    access_token = secrets.token_urlsafe(32)
    refresh_token = secrets.token_urlsafe(32)
    
    # Update last login
    user["updated_at"] = datetime.utcnow()
    
    return {
        "access_token": access_token,
        "refresh_token": refresh_token,
        "user": user
    }

def get_user(store: dict[str, Any], user_id: str) -> Optional[dict]:
    """Get user by ID."""
    user = store[USERS_COLLECTION].get(user_id)
    if user:
        # Check onboarding completion status
        progress = get_onboarding_progress(store, user_id)
        if progress and set(progress["completed_phases"]) >= {1, 2, 3, 4}:
            user["onboarding_completed"] = True
            user["updated_at"] = datetime.utcnow()
    return user

def update_user(store: dict[str, Any], user_id: str, data: UpdateUserRequest) -> Optional[dict]:
    """Update user data."""
    user = store[USERS_COLLECTION].get(user_id)
    if not user:
        return None
    
    update_data = data.model_dump(exclude_unset=True)
    
    # Check for email conflicts
    if "email" in update_data:
        new_email = update_data["email"].lower()
        for other_id, other_user in store[USERS_COLLECTION].items():
            if other_id != user_id and other_user["email"] == new_email:
                raise ValueError("Email already in use")
        
        # If email is changed, mark as unverified and create new verification token
        if new_email != user["email"]:
            user["email_verified"] = False
            
            # Create new verification token
            token = str(uuid.uuid4())
            now = datetime.utcnow()
            token_record = {
                "id": str(uuid.uuid4()),
                "user_id": user_id,
                "token": token,
                "expires_at": now + timedelta(hours=24),
                "used": False,
                "created_at": now,
            }
            store[EMAIL_TOKENS_COLLECTION][token_record["id"]] = token_record
        
        user["email"] = new_email
    
    user["updated_at"] = datetime.utcnow()
    return user

# Student Profile Functions
def create_student_profile(store: dict[str, Any], data: CreateStudentProfileRequest) -> dict:
    """Create a student profile."""
    # Check if user exists and is verified
    user = store[USERS_COLLECTION].get(data.user_id)
    if not user:
        raise ValueError("User not found")
    if not user["email_verified"]:
        raise ValueError("Email must be verified before creating profile")
    
    # Check if profile already exists
    for profile in store[PROFILES_COLLECTION].values():
        if profile["user_id"] == data.user_id:
            raise ValueError("Student profile already exists for this user")
    
    profile_id = str(uuid.uuid4())
    now = datetime.utcnow()
    profile = {
        "id": profile_id,
        **data.model_dump(),
        "created_at": now,
        "updated_at": now,
    }
    store[PROFILES_COLLECTION][profile_id] = profile
    
    return profile

def get_student_profile(store: dict[str, Any], profile_id: str) -> Optional[dict]:
    """Get student profile by ID."""
    return store[PROFILES_COLLECTION].get(profile_id)

def update_student_profile(store: dict[str, Any], profile_id: str, data: UpdateStudentProfileRequest) -> Optional[dict]:
    """Update student profile."""
    profile = store[PROFILES_COLLECTION].get(profile_id)
    if not profile:
        return None
    
    for field, value in data.model_dump(exclude_unset=True).items():
        profile[field] = value
    profile["updated_at"] = datetime.utcnow()
    
    return profile

# Onboarding Progress Functions
def get_onboarding_progress(store: dict[str, Any], user_id: str) -> Optional[dict]:
    """Get onboarding progress for user, create default if none exists."""
    # Check if user exists
    if not store[USERS_COLLECTION].get(user_id):
        return None
    
    # Find existing progress
    for progress in store[PROGRESS_COLLECTION].values():
        if progress["user_id"] == user_id:
            return progress
    
    # Create default progress
    progress_id = str(uuid.uuid4())
    now = datetime.utcnow()
    progress = {
        "id": progress_id,
        "user_id": user_id,
        "current_phase": 1,
        "completed_phases": [],
        "phase_data": {},
        "completed_at": None,
        "created_at": now,
        "updated_at": now,
    }
    store[PROGRESS_COLLECTION][progress_id] = progress
    
    return progress

def update_onboarding_progress(store: dict[str, Any], user_id: str, data: UpdateOnboardingProgressRequest) -> Optional[dict]:
    """Update onboarding progress."""
    # Check if user exists
    if not store[USERS_COLLECTION].get(user_id):
        return None
    
    progress = get_onboarding_progress(store, user_id)
    if not progress:
        return None
    
    # Validate phase progression - must complete phases sequentially
    completed_set = set(data.completed_phases)
    for phase in range(1, data.current_phase):
        if phase not in completed_set:
            raise ValueError(f"Phase {phase} must be completed before progressing to phase {data.current_phase}")
    
    # Update progress
    progress["current_phase"] = data.current_phase
    progress["completed_phases"] = data.completed_phases
    if data.phase_data is not None:
        progress["phase_data"] = data.phase_data
    
    # Check if all phases completed
    if set(data.completed_phases) >= {1, 2, 3, 4}:
        progress["completed_at"] = datetime.utcnow()
        # Update user onboarding_completed flag
        user = store[USERS_COLLECTION][user_id]
        user["onboarding_completed"] = True
        user["updated_at"] = datetime.utcnow()
    
    progress["updated_at"] = datetime.utcnow()
    return progress

# User Preferences Functions
def get_user_preferences(store: dict[str, Any], user_id: str) -> Optional[dict]:
    """Get user preferences, create default if none exists."""
    # Check if user exists
    if not store[USERS_COLLECTION].get(user_id):
        return None
    
    # Find existing preferences
    for prefs in store[PREFERENCES_COLLECTION].values():
        if prefs["user_id"] == user_id:
            return prefs
    
    # Create default preferences
    prefs_id = str(uuid.uuid4())
    now = datetime.utcnow()
    preferences = {
        "id": prefs_id,
        "user_id": user_id,
        "preferred_subjects": [],
        "learning_style": None,
        "communication_preferences": {
            "email_notifications": True,
            "sms_notifications": False,
            "push_notifications": True
        },
        "created_at": now,
        "updated_at": now,
    }
    store[PREFERENCES_COLLECTION][prefs_id] = preferences
    
    return preferences

def update_user_preferences(store: dict[str, Any], user_id: str, data: UpdateUserPreferencesRequest) -> Optional[dict]:
    """Update user preferences."""
    # Check if user exists
    if not store[USERS_COLLECTION].get(user_id):
        return None
    
    preferences = get_user_preferences(store, user_id)
    if not preferences:
        return None
    
    for field, value in data.model_dump(exclude_unset=True).items():
        preferences[field] = value
    preferences["updated_at"] = datetime.utcnow()
    
    return preferences

def seed_data() -> None:
    """Populate the store with sample data only if it is empty."""
    store = get_store()
    if store[USERS_COLLECTION]:
        return  # Already seeded
    
    # Create sample users
    now = datetime.utcnow()
    
    # User 1 - Fully onboarded student
    user1_id = str(uuid.uuid4())
    password_hash1 = bcrypt.hashpw("SecurePass123!".encode('utf-8'), bcrypt.gensalt(rounds=12)).decode('utf-8')
    user1 = {
        "id": user1_id,
        "email": "alice.student@university.edu",
        "password_hash": password_hash1,
        "email_verified": True,
        "onboarding_completed": True,
        "created_at": now - timedelta(days=30),
        "updated_at": now - timedelta(days=1),
    }
    store[USERS_COLLECTION][user1_id] = user1
    
    # User 2 - Partially onboarded
    user2_id = str(uuid.uuid4())
    password_hash2 = bcrypt.hashpw("MyPassword456@".encode('utf-8'), bcrypt.gensalt(rounds=12)).decode('utf-8')
    user2 = {
        "id": user2_id,
        "email": "bob.learner@college.edu",
        "password_hash": password_hash2,
        "email_verified": True,
        "onboarding_completed": False,
        "created_at": now - timedelta(days=15),
        "updated_at": now - timedelta(days=5),
    }
    store[USERS_COLLECTION][user2_id] = user2
    
    # User 3 - New user, unverified
    user3_id = str(uuid.uuid4())
    password_hash3 = bcrypt.hashpw("NewStudent789#".encode('utf-8'), bcrypt.gensalt(rounds=12)).decode('utf-8')
    user3 = {
        "id": user3_id,
        "email": "charlie.new@school.edu",
        "password_hash": password_hash3,
        "email_verified": False,
        "onboarding_completed": False,
        "created_at": now - timedelta(days=2),
        "updated_at": now - timedelta(days=2),
    }
    store[USERS_COLLECTION][user3_id] = user3
    
    # Create verification token for user3
    token3 = str(uuid.uuid4())
    token_record3 = {
        "id": str(uuid.uuid4()),
        "user_id": user3_id,
        "token": token3,
        "expires_at": now + timedelta(hours=20),
        "used": False,
        "created_at": now - timedelta(days=2),
    }
    store[EMAIL_TOKENS_COLLECTION][token_record3["id"]] = token_record3
    
    # Create student profiles
    profile1_id = str(uuid.uuid4())
    profile1 = {
        "id": profile1_id,
        "user_id": user1_id,
        "first_name": "Alice",
        "last_name": "Johnson",
        "date_of_birth": "1998-05-15",
        "country": "United States",
        "timezone": "America/New_York",
        "grade_level": "college",
        "school": "State University",
        "learning_goals": ["Data Science", "Machine Learning", "Statistics"],
        "created_at": now - timedelta(days=28),
        "updated_at": now - timedelta(days=10),
    }
    store[PROFILES_COLLECTION][profile1_id] = profile1
    
    profile2_id = str(uuid.uuid4())
    profile2 = {
        "id": profile2_id,
        "user_id": user2_id,
        "first_name": "Bob",
        "last_name": "Smith", 
        "date_of_birth": "1999-11-22",
        "country": "Canada",
        "timezone": "America/Toronto",
        "grade_level": "college",
        "school": "Technical Institute",
        "learning_goals": ["Software Engineering", "Web Development"],
        "created_at": now - timedelta(days=14),
        "updated_at": now - timedelta(days=7),
    }
    store[PROFILES_COLLECTION][profile2_id] = profile2
    
    # Create onboarding progress
    progress1_id = str(uuid.uuid4())
    progress1 = {
        "id": progress1_id,
        "user_id": user1_id,
        "current_phase": 4,
        "completed_phases": [1, 2, 3, 4],
        "phase_data": {
            "phase_1": {"welcome_completed": True},
            "phase_2": {"profile_completed": True},
            "phase_3": {"preferences_set": True},
            "phase_4": {"final_setup": True}
        },
        "completed_at": now - timedelta(days=25),
        "created_at": now - timedelta(days=28),
        "updated_at": now - timedelta(days=25),
    }
    store[PROGRESS_COLLECTION][progress1_id] = progress1
    
    progress2_id = str(uuid.uuid4())
    progress2 = {
        "id": progress2_id,
        "user_id": user2_id,
        "current_phase": 3,
        "completed_phases": [1, 2],
        "phase_data": {
            "phase_1": {"welcome_completed": True},
            "phase_2": {"profile_completed": True},
        },
        "completed_at": None,
        "created_at": now - timedelta(days=14),
        "updated_at": now - timedelta(days=8),
    }
    store[PROGRESS_COLLECTION][progress2_id] = progress2
    
    # Create user preferences
    prefs1_id = str(uuid.uuid4())
    prefs1 = {
        "id": prefs1_id,
        "user_id": user1_id,
        "preferred_subjects": ["Mathematics", "Computer Science", "Statistics"],
        "learning_style": "visual",
        "communication_preferences": {
            "email_notifications": True,
            "sms_notifications": False,
            "push_notifications": True
        },
        "created_at": now - timedelta(days=26),
        "updated_at": now - timedelta(days=12),
    }
    store[PREFERENCES_COLLECTION][prefs1_id] = prefs1
    
    prefs2_id = str(uuid.uuid4())
    prefs2 = {
        "id": prefs2_id,
        "user_id": user2_id,
        "preferred_subjects": ["Programming", "Web Design"],
        "learning_style": "kinesthetic",
        "communication_preferences": {
            "email_notifications": True,
            "sms_notifications": True,
            "push_notifications": False
        },
        "created_at": now - timedelta(days=13),
        "updated_at": now - timedelta(days=6),
    }
    store[PREFERENCES_COLLECTION][prefs2_id] = prefs2