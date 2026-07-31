from pydantic import BaseModel, ConfigDict, Field
from typing import Optional, List, Literal, Any
from datetime import datetime

# Error Response
class ErrorResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    status_code: int
    error_type: str
    message: str
    details: Optional[dict] = None

# Document schemas
class DocumentBase(BaseModel):
    title: str = Field(max_length=255)
    description: Optional[str] = Field(max_length=1000, default=None)
    regulatory_domain: Literal[
        "data_protection",
        "information_security", 
        "financial_compliance",
        "healthcare_compliance",
        "esg_sustainability",
        "regulatory_reporting",
        "vendor_management",
        "operational_compliance"
    ]
    tags: Optional[List[str]] = Field(default=[], max_length=10)

class DocumentCreateRequest(DocumentBase):
    file: str = Field(description="Binary file data")

class DocumentUpdateRequest(BaseModel):
    title: Optional[str] = Field(max_length=255, default=None)
    description: Optional[str] = Field(max_length=1000, default=None)
    regulatory_domain: Optional[Literal[
        "data_protection",
        "information_security",
        "financial_compliance", 
        "healthcare_compliance",
        "esg_sustainability",
        "regulatory_reporting",
        "vendor_management",
        "operational_compliance"
    ]] = None
    tags: Optional[List[str]] = Field(default=None, max_length=10)

class DocumentResponse(DocumentBase):
    model_config = ConfigDict(from_attributes=True)
    id: str
    document_type: Literal["pdf", "word", "excel", "html", "xml", "json", "text"]
    file_size: int = Field(ge=0)
    page_count: Optional[int] = Field(ge=0, default=None)
    status: Literal["uploaded", "processing", "completed", "failed"]
    processing_progress: int = Field(ge=0, le=100)
    error_message: Optional[str] = None
    entities_count: int = Field(ge=0)
    created_at: datetime
    updated_at: datetime

# Entity schemas
class EntityBase(BaseModel):
    document_id: str
    entity_type: str = Field(max_length=100)
    entity_value: str = Field(max_length=500)
    confidence_score: float = Field(ge=0, le=1)
    validation_status: Literal["pending", "approved", "rejected", "under_review"]
    validation_notes: Optional[str] = Field(max_length=500, default=None)
    start_position: int = Field(ge=0)
    end_position: int = Field(ge=0)
    page_number: int = Field(ge=1)
    context_text: Optional[str] = Field(max_length=1000, default=None)
    regulatory_domain: Literal[
        "data_protection",
        "information_security",
        "financial_compliance",
        "healthcare_compliance", 
        "esg_sustainability",
        "regulatory_reporting",
        "vendor_management",
        "operational_compliance"
    ]

class EntityUpdateRequest(BaseModel):
    entity_value: Optional[str] = Field(max_length=500, default=None)
    validation_status: Optional[Literal["pending", "approved", "rejected", "under_review"]] = None
    validation_notes: Optional[str] = Field(max_length=500, default=None)

class EntityResponse(EntityBase):
    model_config = ConfigDict(from_attributes=True)
    id: str
    created_at: datetime
    updated_at: datetime

class BulkValidateRequest(BaseModel):
    entity_ids: List[str] = Field(min_length=1, max_length=100)
    validation_status: Literal["approved", "rejected", "under_review"]
    validation_notes: Optional[str] = Field(max_length=500, default=None)

# Q&A schemas
class QASearchRequest(BaseModel):
    question: str = Field(max_length=500)
    regulatory_domains: Optional[List[Literal[
        "data_protection",
        "information_security",
        "financial_compliance",
        "healthcare_compliance",
        "esg_sustainability", 
        "regulatory_reporting",
        "vendor_management",
        "operational_compliance"
    ]]] = None
    document_ids: Optional[List[str]] = None
    max_results: int = Field(ge=1, le=20, default=5)

class QACitation(BaseModel):
    document_id: str
    document_title: str
    page_number: int = Field(ge=1)
    text_snippet: str
    relevance_score: float = Field(ge=0, le=1)

class QASearchResponse(BaseModel):
    question: str
    answer: str
    confidence_score: float = Field(ge=0, le=1)
    citations: List[QACitation]
    processing_time_ms: int = Field(ge=0)

class QASessionCreateRequest(BaseModel):
    title: str = Field(max_length=255)
    description: Optional[str] = Field(max_length=1000, default=None)

class QASessionResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    title: str = Field(max_length=255)
    description: Optional[str] = Field(max_length=1000, default=None)
    questions_count: int = Field(ge=0)
    created_at: datetime
    updated_at: datetime

# Pagination responses
class DocumentListResponse(BaseModel):
    items: List[DocumentResponse]
    total: int
    page: int
    page_size: int

class EntityListResponse(BaseModel):
    items: List[EntityResponse]
    total: int
    page: int
    page_size: int

class QASessionListResponse(BaseModel):
    items: List[QASessionResponse]
    total: int
    page: int
    page_size: int

class BulkValidateResponse(BaseModel):
    updated_count: int
    failed_ids: List[str]