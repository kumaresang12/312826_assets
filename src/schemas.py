from pydantic import BaseModel, Field, ConfigDict, field_validator
from typing import Optional, List, Literal, Any
from datetime import datetime, date
from enum import Enum

class ErrorResponse(BaseModel):
    status_code: int
    error_type: str
    message: str
    details: Optional[dict[str, Any]] = None

class VoterBase(BaseModel):
    geid: str = Field(..., min_length=10, max_length=20)
    pin: str = Field(..., min_length=4, max_length=8)
    first_name: str = Field(..., max_length=100)
    last_name: str = Field(..., max_length=100)
    email: str = Field(..., max_length=255)
    phone: str = Field(..., max_length=20)
    date_of_birth: date
    address: str = Field(..., max_length=500)

    @field_validator('email')
    @classmethod
    def validate_email(cls, v):
        if '@' not in v:
            raise ValueError('Invalid email format')
        return v

class VoterRequest(VoterBase):
    pass

class VoterUpdate(BaseModel):
    geid: Optional[str] = Field(None, min_length=10, max_length=20)
    pin: Optional[str] = Field(None, min_length=4, max_length=8)
    first_name: Optional[str] = Field(None, max_length=100)
    last_name: Optional[str] = Field(None, max_length=100)
    email: Optional[str] = Field(None, max_length=255)
    phone: Optional[str] = Field(None, max_length=20)
    date_of_birth: Optional[date] = None
    address: Optional[str] = Field(None, max_length=500)

    @field_validator('email')
    @classmethod
    def validate_email(cls, v):
        if v is not None and '@' not in v:
            raise ValueError('Invalid email format')
        return v

class VoterResponse(VoterBase):
    model_config = ConfigDict(from_attributes=True)
    id: str
    status: Literal['pending', 'verified', 'active', 'suspended']
    registration_date: datetime
    verification_date: Optional[datetime] = None
    created_at: datetime
    updated_at: datetime

class CandidateInfo(BaseModel):
    name: str = Field(..., max_length=100)
    party: str = Field(..., max_length=100)
    bio: str = Field(..., max_length=1000)

class ElectionBase(BaseModel):
    title: str = Field(..., max_length=200)
    description: str = Field(..., max_length=1000)
    start_date: datetime
    end_date: datetime
    candidates: List[CandidateInfo] = Field(..., min_length=2)

    @field_validator('end_date')
    @classmethod
    def validate_dates(cls, v, info):
        if 'start_date' in info.data and v <= info.data['start_date']:
            raise ValueError('end_date must be after start_date')
        return v

class ElectionRequest(ElectionBase):
    pass

class ElectionUpdate(BaseModel):
    title: Optional[str] = Field(None, max_length=200)
    description: Optional[str] = Field(None, max_length=1000)
    start_date: Optional[datetime] = None
    end_date: Optional[datetime] = None
    candidates: Optional[List[CandidateInfo]] = Field(None, min_length=2)

class ElectionResponse(ElectionBase):
    model_config = ConfigDict(from_attributes=True)
    id: str
    status: Literal['draft', 'scheduled', 'active', 'completed', 'cancelled']
    total_registered_voters: int
    created_at: datetime
    updated_at: datetime

class BallotBase(BaseModel):
    election_id: str
    voter_geid: str
    encrypted_vote: str
    receipt_code: str = Field(..., max_length=50)

class BallotRequest(BallotBase):
    pass

class BallotResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    election_id: str
    receipt_code: str
    timestamp: datetime
    verification_hash: str

class ElectionResults(BaseModel):
    election_id: str
    total_votes: int = Field(..., ge=0)
    total_eligible: int = Field(..., ge=0)
    turnout_percentage: float = Field(..., ge=0, le=100)
    candidates: List[dict[str, Any]]

class AuditLogResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    event_type: Literal['voter_registration', 'voter_verification', 'ballot_cast', 'election_created', 'election_updated', 'results_calculated']
    entity_id: str
    entity_type: Literal['voter', 'election', 'ballot']
    timestamp: datetime
    details: Optional[dict[str, Any]] = None
    ip_address: Optional[str] = None
    user_agent: Optional[str] = None
    created_at: datetime
    updated_at: datetime