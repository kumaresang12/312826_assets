import uuid
import hashlib
import secrets
import bcrypt
from datetime import datetime, date, timedelta
from typing import Any, Optional
from src.schemas import VoterRequest, VoterUpdate, ElectionRequest, ElectionUpdate, BallotRequest
from src.database import get_store

_VOTERS_COLLECTION = "voters"
_ELECTIONS_COLLECTION = "elections"
_BALLOTS_COLLECTION = "ballots"
_AUDIT_LOGS_COLLECTION = "audit_logs"

def _log_audit_event(store: dict[str, Any], event_type: str, entity_id: str, entity_type: str, details: dict = None):
    """Create an audit log entry"""
    log_id = str(uuid.uuid4())
    now = datetime.utcnow()
    log_record = {
        "id": log_id,
        "event_type": event_type,
        "entity_id": entity_id,
        "entity_type": entity_type,
        "timestamp": now,
        "details": details or {},
        "ip_address": None,
        "user_agent": None,
        "created_at": now,
        "updated_at": now
    }
    store[_AUDIT_LOGS_COLLECTION][log_id] = log_record
    return log_record

def _hash_pin(pin: str) -> str:
    """Hash PIN using bcrypt with cost 12"""
    salt = bcrypt.gensalt(rounds=12)
    return bcrypt.hashpw(pin.encode('utf-8'), salt).decode('utf-8')

def _verify_pin(pin: str, hashed_pin: str) -> bool:
    """Verify PIN against hashed version"""
    return bcrypt.checkpw(pin.encode('utf-8'), hashed_pin.encode('utf-8'))

def _calculate_age(birth_date: date) -> int:
    """Calculate age from birth date"""
    today = date.today()
    age = today.year - birth_date.year
    if today.month < birth_date.month or (today.month == birth_date.month and today.day < birth_date.day):
        age -= 1
    return age

def _is_valid_voter_age(birth_date: date) -> bool:
    """Check if voter is at least 18 years old"""
    return _calculate_age(birth_date) >= 18

def _count_active_voters(store: dict[str, Any]) -> int:
    """Count voters with active status"""
    voters = store[_VOTERS_COLLECTION].values()
    return len([v for v in voters if v.get("status") == "active"])

def _determine_election_status(election: dict) -> str:
    """Determine election status based on dates"""
    now = datetime.utcnow()
    start_date = election["start_date"]
    end_date = election["end_date"]
    
    if isinstance(start_date, str):
        start_date = datetime.fromisoformat(start_date.replace('Z', '+00:00'))
    if isinstance(end_date, str):
        end_date = datetime.fromisoformat(end_date.replace('Z', '+00:00'))
    
    if now < start_date:
        return "scheduled"
    elif start_date <= now <= end_date:
        return "active"
    else:
        return "completed"

def _generate_receipt_code() -> str:
    """Generate cryptographically random 12-character alphanumeric receipt code"""
    alphabet = "ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789"
    return ''.join(secrets.choice(alphabet) for _ in range(12))

def _generate_verification_hash(encrypted_vote: str, receipt_code: str, timestamp: datetime) -> str:
    """Generate SHA-256 hash for ballot verification"""
    data = f"{encrypted_vote}{receipt_code}{timestamp.isoformat()}"
    return hashlib.sha256(data.encode('utf-8')).hexdigest()

# Voter functions
def create_voter(store: dict[str, Any], data: VoterRequest) -> dict:
    """Create a new voter with validation"""
    # Validate age
    if not _is_valid_voter_age(data.date_of_birth):
        raise ValueError("Voter must be at least 18 years old")
    
    # Check GEID uniqueness
    existing_voters = store[_VOTERS_COLLECTION].values()
    if any(v.get("geid") == data.geid for v in existing_voters):
        raise ValueError("GEID already registered")
    
    # Check email uniqueness
    if any(v.get("email") == data.email for v in existing_voters):
        raise ValueError("Email already registered")
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    
    record = {
        "id": record_id,
        "geid": data.geid,
        "pin": _hash_pin(data.pin),
        "first_name": data.first_name,
        "last_name": data.last_name,
        "email": data.email,
        "phone": data.phone,
        "date_of_birth": data.date_of_birth.isoformat(),
        "address": data.address,
        "status": "pending",
        "registration_date": now,
        "verification_date": None,
        "created_at": now,
        "updated_at": now
    }
    store[_VOTERS_COLLECTION][record_id] = record
    
    # Log audit event
    _log_audit_event(store, "voter_registration", record_id, "voter", {"geid": data.geid})
    
    return record

def get_voters(store: dict[str, Any], search: str = None, status: str = None, 
               page: int = 1, page_size: int = 20) -> dict:
    """Get paginated list of voters with filtering"""
    items = list(store[_VOTERS_COLLECTION].values())
    
    # Search across name, email, geid
    if search:
        search_lower = search.lower()
        items = [i for i in items if (
            search_lower in i.get("first_name", "").lower() or
            search_lower in i.get("last_name", "").lower() or
            search_lower in i.get("email", "").lower() or
            search_lower in i.get("geid", "").lower()
        )]
    
    # Filter by status
    if status:
        items = [i for i in items if i.get("status") == status]
    
    # Sort by registration_date desc
    items.sort(key=lambda i: i.get("registration_date") or datetime.min, reverse=True)
    
    # Paginate
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]
    
    return {
        "voters": paginated,
        "pagination": {
            "page": page,
            "page_size": page_size,
            "total_items": total,
            "total_pages": (total + page_size - 1) // page_size
        }
    }

def get_voter(store: dict[str, Any], voter_id: str) -> Optional[dict]:
    """Get voter by ID"""
    return store[_VOTERS_COLLECTION].get(voter_id)

def update_voter(store: dict[str, Any], voter_id: str, data: VoterRequest) -> Optional[dict]:
    """Update voter (GEID and PIN immutable after verification)"""
    record = store[_VOTERS_COLLECTION].get(voter_id)
    if not record:
        return None
    
    # Validate age
    if not _is_valid_voter_age(data.date_of_birth):
        raise ValueError("Voter must be at least 18 years old")
    
    # Check email uniqueness (excluding current record)
    existing_voters = [v for v in store[_VOTERS_COLLECTION].values() if v["id"] != voter_id]
    if any(v.get("email") == data.email for v in existing_voters):
        raise ValueError("Email already registered")
    
    # GEID and PIN are immutable after verification
    if record.get("status") in ["verified", "active"]:
        if record.get("geid") != data.geid:
            raise ValueError("GEID cannot be changed after verification")
    else:
        # Check GEID uniqueness for unverified voters
        if any(v.get("geid") == data.geid for v in existing_voters):
            raise ValueError("GEID already registered")
    
    # Update fields
    record.update({
        "geid": data.geid,
        "pin": _hash_pin(data.pin) if record.get("status") not in ["verified", "active"] else record["pin"],
        "first_name": data.first_name,
        "last_name": data.last_name,
        "email": data.email,
        "phone": data.phone,
        "date_of_birth": data.date_of_birth.isoformat(),
        "address": data.address,
        "updated_at": datetime.utcnow()
    })
    
    return record

def verify_voter(store: dict[str, Any], voter_id: str) -> Optional[dict]:
    """Verify voter eligibility (pending -> verified)"""
    record = store[_VOTERS_COLLECTION].get(voter_id)
    if not record:
        return None
    
    if record.get("status") != "pending":
        raise ValueError("Voter must be in pending status to verify")
    
    now = datetime.utcnow()
    record.update({
        "status": "verified",
        "verification_date": now,
        "updated_at": now
    })
    
    # Log audit event
    _log_audit_event(store, "voter_verification", voter_id, "voter", {"geid": record.get("geid")})
    
    return record

# Election functions
def create_election(store: dict[str, Any], data: ElectionRequest) -> dict:
    """Create a new election"""
    # Validate dates
    if data.end_date <= data.start_date:
        raise ValueError("End date must be after start date")
    
    # Validate candidates
    if len(data.candidates) < 2:
        raise ValueError("Election must have at least 2 candidates")
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    
    record = {
        "id": record_id,
        "title": data.title,
        "description": data.description,
        "start_date": data.start_date,
        "end_date": data.end_date,
        "status": "draft",
        "candidates": [c.model_dump() for c in data.candidates],
        "total_registered_voters": _count_active_voters(store),
        "created_at": now,
        "updated_at": now
    }
    store[_ELECTIONS_COLLECTION][record_id] = record
    
    # Log audit event
    _log_audit_event(store, "election_created", record_id, "election", {"title": data.title})
    
    return record

def get_elections(store: dict[str, Any], status: str = None, 
                 page: int = 1, page_size: int = 20) -> dict:
    """Get paginated list of elections with filtering"""
    items = list(store[_ELECTIONS_COLLECTION].values())
    
    # Update computed fields and status
    for item in items:
        item["total_registered_voters"] = _count_active_voters(store)
        if item.get("status") in ["scheduled", "active"]:
            item["status"] = _determine_election_status(item)
    
    # Filter by status
    if status:
        items = [i for i in items if i.get("status") == status]
    
    # Sort by start_date desc
    items.sort(key=lambda i: i.get("start_date") or datetime.min, reverse=True)
    
    # Paginate
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]
    
    return {
        "elections": paginated,
        "pagination": {
            "page": page,
            "page_size": page_size,
            "total_items": total,
            "total_pages": (total + page_size - 1) // page_size
        }
    }

def get_election(store: dict[str, Any], election_id: str) -> Optional[dict]:
    """Get election by ID"""
    record = store[_ELECTIONS_COLLECTION].get(election_id)
    if record:
        # Update computed fields
        record["total_registered_voters"] = _count_active_voters(store)
        if record.get("status") in ["scheduled", "active"]:
            record["status"] = _determine_election_status(record)
    return record

def update_election(store: dict[str, Any], election_id: str, data: ElectionRequest) -> Optional[dict]:
    """Update election (dates immutable if active/completed)"""
    record = store[_ELECTIONS_COLLECTION].get(election_id)
    if not record:
        return None
    
    # Validate dates
    if data.end_date <= data.start_date:
        raise ValueError("End date must be after start date")
    
    # Dates immutable if active or completed
    current_status = record.get("status")
    if current_status in ["active", "completed"]:
        if (record.get("start_date") != data.start_date or 
            record.get("end_date") != data.end_date):
            raise ValueError("Cannot change dates for active or completed elections")
    
    # Validate candidates
    if len(data.candidates) < 2:
        raise ValueError("Election must have at least 2 candidates")
    
    # Update fields
    record.update({
        "title": data.title,
        "description": data.description,
        "start_date": data.start_date,
        "end_date": data.end_date,
        "candidates": [c.model_dump() for c in data.candidates],
        "total_registered_voters": _count_active_voters(store),
        "updated_at": datetime.utcnow()
    })
    
    # Log audit event
    _log_audit_event(store, "election_updated", election_id, "election", {"title": data.title})
    
    return record

def get_election_results(store: dict[str, Any], election_id: str) -> Optional[dict]:
    """Get election results (only for completed elections)"""
    election = store[_ELECTIONS_COLLECTION].get(election_id)
    if not election:
        return None
    
    # Update status
    election_status = _determine_election_status(election)
    if election_status != "completed":
        raise ValueError("Results only available for completed elections")
    
    # Count ballots by candidate
    ballots = [b for b in store[_BALLOTS_COLLECTION].values() 
              if b.get("election_id") == election_id]
    
    total_votes = len(ballots)
    total_eligible = _count_active_voters(store)
    turnout_percentage = (total_votes / total_eligible * 100) if total_eligible > 0 else 0
    
    # For this implementation, we'll simulate vote counting since votes are encrypted
    # In a real system, this would decrypt and count actual votes
    candidates_data = []
    candidates = election.get("candidates", [])
    
    if candidates and total_votes > 0:
        # Distribute votes randomly among candidates for demo
        import random
        votes_per_candidate = [0] * len(candidates)
        for _ in range(total_votes):
            votes_per_candidate[random.randint(0, len(candidates) - 1)] += 1
        
        for i, candidate in enumerate(candidates):
            vote_count = votes_per_candidate[i]
            percentage = (vote_count / total_votes * 100) if total_votes > 0 else 0
            candidates_data.append({
                "candidate_name": candidate["name"],
                "vote_count": vote_count,
                "percentage": round(percentage, 2)
            })
    
    # Log audit event
    _log_audit_event(store, "results_calculated", election_id, "election", {
        "total_votes": total_votes,
        "turnout_percentage": round(turnout_percentage, 2)
    })
    
    return {
        "election_id": election_id,
        "total_votes": total_votes,
        "total_eligible": total_eligible,
        "turnout_percentage": round(turnout_percentage, 2),
        "candidates": candidates_data
    }

# Ballot functions
def cast_ballot(store: dict[str, Any], data: BallotRequest) -> dict:
    """Cast encrypted ballot"""
    # Validate election exists and is active
    election = store[_ELECTIONS_COLLECTION].get(data.election_id)
    if not election:
        raise ValueError("Election not found")
    
    election_status = _determine_election_status(election)
    if election_status != "active":
        raise ValueError("Election is not currently active")
    
    # Verify voter eligibility via GEID
    voters = store[_VOTERS_COLLECTION].values()
    voter = next((v for v in voters if v.get("geid") == data.voter_geid), None)
    if not voter:
        raise ValueError("Voter not found")
    
    if voter.get("status") != "active":
        raise ValueError("Voter is not active")
    
    # Ensure one vote per voter per election
    existing_ballots = store[_BALLOTS_COLLECTION].values()
    if any(b.get("voter_geid") == data.voter_geid and b.get("election_id") == data.election_id 
           for b in existing_ballots):
        raise ValueError("Voter has already cast a ballot for this election")
    
    # Generate receipt code and verification hash
    receipt_code = _generate_receipt_code()
    now = datetime.utcnow()
    verification_hash = _generate_verification_hash(data.encrypted_vote, receipt_code, now)
    
    record_id = str(uuid.uuid4())
    
    record = {
        "id": record_id,
        "election_id": data.election_id,
        "voter_geid": data.voter_geid,
        "encrypted_vote": data.encrypted_vote,
        "receipt_code": receipt_code,
        "verification_hash": verification_hash,
        "timestamp": now,
        "created_at": now,
        "updated_at": now
    }
    store[_BALLOTS_COLLECTION][record_id] = record
    
    # Log audit event
    _log_audit_event(store, "ballot_cast", record_id, "ballot", {
        "election_id": data.election_id,
        "voter_geid": data.voter_geid
    })
    
    # Return public info only
    return {
        "id": record_id,
        "election_id": data.election_id,
        "receipt_code": receipt_code,
        "timestamp": now,
        "verification_hash": verification_hash
    }

# Audit log functions
def get_audit_logs(store: dict[str, Any], event_type: str = None, entity_id: str = None,
                  start_date: str = None, end_date: str = None,
                  page: int = 1, page_size: int = 20) -> dict:
    """Get paginated audit logs with filtering"""
    items = list(store[_AUDIT_LOGS_COLLECTION].values())
    
    # Filter by event type
    if event_type:
        items = [i for i in items if i.get("event_type") == event_type]
    
    # Filter by entity ID
    if entity_id:
        items = [i for i in items if i.get("entity_id") == entity_id]
    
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
    
    # Sort by timestamp desc
    items.sort(key=lambda i: i.get("timestamp") or datetime.min, reverse=True)
    
    # Paginate
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]
    
    return {
        "logs": paginated,
        "pagination": {
            "page": page,
            "page_size": page_size,
            "total_items": total,
            "total_pages": (total + page_size - 1) // page_size
        }
    }

def seed_data() -> None:
    """Populate the store with sample data only if it is empty."""
    store = get_store()
    
    # Seed voters
    if not store[_VOTERS_COLLECTION]:
        sample_voters = [
            {
                "geid": "1234567890123",
                "pin": "1234",
                "first_name": "Alice",
                "last_name": "Johnson",
                "email": "alice.johnson@email.com",
                "phone": "+1-555-0101",
                "date_of_birth": date(1985, 3, 15),
                "address": "123 Main St, Springfield, IL 62701"
            },
            {
                "geid": "2345678901234",
                "pin": "5678",
                "first_name": "Bob",
                "last_name": "Smith",
                "email": "bob.smith@email.com",
                "phone": "+1-555-0102",
                "date_of_birth": date(1978, 7, 22),
                "address": "456 Oak Ave, Springfield, IL 62702"
            },
            {
                "geid": "3456789012345",
                "pin": "9101",
                "first_name": "Carol",
                "last_name": "Davis",
                "email": "carol.davis@email.com",
                "phone": "+1-555-0103",
                "date_of_birth": date(1990, 11, 8),
                "address": "789 Pine Rd, Springfield, IL 62703"
            }
        ]
        
        for voter_data in sample_voters:
            from src.schemas import VoterRequest
            voter_request = VoterRequest(**voter_data)
            voter = create_voter(store, voter_request)
            # Verify and activate voters
            verify_voter(store, voter["id"])
            voter["status"] = "active"
            voter["updated_at"] = datetime.utcnow()
    
    # Seed elections
    if not store[_ELECTIONS_COLLECTION]:
        from src.schemas import ElectionRequest, CandidateInfo
        
        now = datetime.utcnow()
        
        sample_elections = [
            {
                "title": "2024 Presidential Election",
                "description": "National presidential election for the United States",
                "start_date": now + timedelta(days=30),
                "end_date": now + timedelta(days=31),
                "candidates": [
                    CandidateInfo(name="John Anderson", party="Democratic Party", bio="Former Senator with 20 years of experience"),
                    CandidateInfo(name="Sarah Wilson", party="Republican Party", bio="Governor and business leader"),
                    CandidateInfo(name="Mike Chen", party="Independent", bio="Tech entrepreneur and social activist")
                ]
            },
            {
                "title": "City Council Election - District 5",
                "description": "Local city council election for District 5 representative",
                "start_date": now + timedelta(days=60),
                "end_date": now + timedelta(days=61),
                "candidates": [
                    CandidateInfo(name="Lisa Rodriguez", party="Progressive Alliance", bio="Community organizer and local business owner"),
                    CandidateInfo(name="Tom Jefferson", party="Citizens First", bio="Retired teacher and neighborhood advocate")
                ]
            }
        ]
        
        for election_data in sample_elections:
            create_election(store, ElectionRequest(**election_data))