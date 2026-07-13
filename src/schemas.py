from pydantic import BaseModel, Field, ConfigDict
from typing import Optional, List, Literal
from datetime import datetime, date
from decimal import Decimal

# Candidate Schemas
class CandidateBase(BaseModel):
    first_name: str = Field(..., max_length=100)
    last_name: str = Field(..., max_length=100)
    email: str = Field(..., max_length=255)
    phone: Optional[str] = Field(None, max_length=20)
    tier: Literal['entry', 'senior', 'surge']
    status: Literal['new', 'screening', 'assessment', 'interview', 'offer', 'hired', 'rejected'] = 'new'
    position_id: Optional[str] = None
    resume_url: Optional[str] = Field(None, max_length=500)
    github_profile: Optional[str] = Field(None, max_length=255)
    linkedin_profile: Optional[str] = Field(None, max_length=255)
    screening_score: Optional[Decimal] = Field(None, ge=0, le=100)
    portfolio_score: Optional[Decimal] = Field(None, ge=0, le=100)
    notes: Optional[str] = None

class CandidateRequest(CandidateBase):
    model_config = ConfigDict(from_attributes=True)

class CandidateUpdate(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    first_name: Optional[str] = Field(None, max_length=100)
    last_name: Optional[str] = Field(None, max_length=100)
    email: Optional[str] = Field(None, max_length=255)
    phone: Optional[str] = Field(None, max_length=20)
    tier: Optional[Literal['entry', 'senior', 'surge']] = None
    status: Optional[Literal['new', 'screening', 'assessment', 'interview', 'offer', 'hired', 'rejected']] = None
    position_id: Optional[str] = None
    resume_url: Optional[str] = Field(None, max_length=500)
    github_profile: Optional[str] = Field(None, max_length=255)
    linkedin_profile: Optional[str] = Field(None, max_length=255)
    screening_score: Optional[Decimal] = Field(None, ge=0, le=100)
    portfolio_score: Optional[Decimal] = Field(None, ge=0, le=100)
    notes: Optional[str] = None

class CandidateResponse(CandidateBase):
    model_config = ConfigDict(from_attributes=True)
    id: str
    created_at: datetime
    updated_at: datetime

# Position Schemas
class PositionBase(BaseModel):
    title: str = Field(..., max_length=200)
    department: str = Field(..., max_length=100)
    tier: Literal['entry', 'senior', 'surge']
    status: Literal['open', 'paused', 'filled', 'cancelled'] = 'open'
    hiring_manager: str = Field(..., max_length=100)
    description: Optional[str] = None
    requirements: Optional[str] = None
    salary_min: Optional[int] = Field(None, ge=0)
    salary_max: Optional[int] = Field(None, ge=0)
    target_hire_date: Optional[date] = None
    headcount: int = Field(1, ge=1)

class PositionRequest(PositionBase):
    model_config = ConfigDict(from_attributes=True)

class PositionUpdate(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    title: Optional[str] = Field(None, max_length=200)
    department: Optional[str] = Field(None, max_length=100)
    tier: Optional[Literal['entry', 'senior', 'surge']] = None
    status: Optional[Literal['open', 'paused', 'filled', 'cancelled']] = None
    hiring_manager: Optional[str] = Field(None, max_length=100)
    description: Optional[str] = None
    requirements: Optional[str] = None
    salary_min: Optional[int] = Field(None, ge=0)
    salary_max: Optional[int] = Field(None, ge=0)
    target_hire_date: Optional[date] = None
    headcount: Optional[int] = Field(None, ge=1)

class PositionResponse(PositionBase):
    model_config = ConfigDict(from_attributes=True)
    id: str
    created_at: datetime
    updated_at: datetime
    candidate_count: int

# Interview Schemas
class InterviewBase(BaseModel):
    candidate_id: str
    interviewer_name: str = Field(..., max_length=100)
    interviewer_email: Optional[str] = Field(None, max_length=255)
    scheduled_at: datetime
    interview_type: Literal['phone_screen', 'technical', 'behavioral', 'panel', 'final']
    status: Literal['scheduled', 'completed', 'cancelled', 'no_show'] = 'scheduled'
    meeting_link: Optional[str] = Field(None, max_length=500)
    feedback: Optional[str] = None
    score: Optional[Decimal] = Field(None, ge=1, le=5)
    recommendation: Optional[Literal['strong_hire', 'hire', 'no_hire', 'strong_no_hire']] = None

class InterviewRequest(InterviewBase):
    model_config = ConfigDict(from_attributes=True)

class InterviewUpdate(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    candidate_id: Optional[str] = None
    interviewer_name: Optional[str] = Field(None, max_length=100)
    interviewer_email: Optional[str] = Field(None, max_length=255)
    scheduled_at: Optional[datetime] = None
    interview_type: Optional[Literal['phone_screen', 'technical', 'behavioral', 'panel', 'final']] = None
    status: Optional[Literal['scheduled', 'completed', 'cancelled', 'no_show']] = None
    meeting_link: Optional[str] = Field(None, max_length=500)
    feedback: Optional[str] = None
    score: Optional[Decimal] = Field(None, ge=1, le=5)
    recommendation: Optional[Literal['strong_hire', 'hire', 'no_hire', 'strong_no_hire']] = None

class InterviewResponse(InterviewBase):
    model_config = ConfigDict(from_attributes=True)
    id: str
    created_at: datetime
    updated_at: datetime