import uuid
import time
from datetime import datetime
from typing import Any, Optional
from src.schemas import DocumentUpdateRequest, EntityUpdateRequest, BulkValidateRequest, QASearchRequest, QASessionCreateRequest
from src.database import get_store

_DOCUMENTS_COLLECTION = "documents"
_ENTITIES_COLLECTION = "entities"
_QA_SESSIONS_COLLECTION = "qa_sessions"

# Document functions
def create_document(store: dict[str, Any], file_data: bytes, title: str, description: Optional[str], 
                   regulatory_domain: str, tags: list[str], filename: str) -> dict:
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    
    # Determine document type from filename
    if filename:
        ext = filename.lower().split('.')[-1]
        type_map = {
            'pdf': 'pdf',
            'doc': 'word',
            'docx': 'word',
            'xls': 'excel', 
            'xlsx': 'excel',
            'html': 'html',
            'htm': 'html',
            'xml': 'xml',
            'json': 'json',
            'txt': 'text'
        }
        document_type = type_map.get(ext, 'text')
    else:
        document_type = 'text'
    
    record = {
        "id": record_id,
        "title": title,
        "description": description,
        "document_type": document_type,
        "file_size": len(file_data),
        "page_count": 1,  # Default for non-PDF files
        "regulatory_domain": regulatory_domain,
        "status": "uploaded",
        "processing_progress": 0,
        "error_message": None,
        "entities_count": 0,
        "tags": tags or [],
        "created_at": now,
        "updated_at": now,
    }
    store[_DOCUMENTS_COLLECTION][record_id] = record
    return record

def get_documents(store: dict[str, Any], search: Optional[str] = None, status: Optional[str] = None,
                 document_type: Optional[str] = None, regulatory_domain: Optional[str] = None,
                 page: int = 1, page_size: int = 20) -> dict:
    items = list(store[_DOCUMENTS_COLLECTION].values())
    
    # Search
    if search:
        search_lower = search.lower()
        items = [i for i in items if 
                search_lower in str(i.get("title", "")).lower() or
                search_lower in str(i.get("description", "")).lower()]
    
    # Filters
    if status:
        items = [i for i in items if i.get("status") == status]
    if document_type:
        items = [i for i in items if i.get("document_type") == document_type]
    if regulatory_domain:
        items = [i for i in items if i.get("regulatory_domain") == regulatory_domain]
    
    # Update entities_count for each document
    for item in items:
        item["entities_count"] = len([e for e in store[_ENTITIES_COLLECTION].values() 
                                    if e.get("document_id") == item["id"]])
    
    # Sort by created_at desc
    items.sort(key=lambda i: i.get("created_at") or datetime.min, reverse=True)
    
    # Paginate
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start : start + page_size]
    
    return {
        "items": paginated,
        "total": total,
        "page": page,
        "page_size": page_size
    }

def get_document(store: dict[str, Any], document_id: str) -> Optional[dict]:
    document = store[_DOCUMENTS_COLLECTION].get(document_id)
    if document:
        # Update entities_count
        document["entities_count"] = len([e for e in store[_ENTITIES_COLLECTION].values() 
                                        if e.get("document_id") == document_id])
    return document

def update_document(store: dict[str, Any], document_id: str, data: DocumentUpdateRequest) -> Optional[dict]:
    record = store[_DOCUMENTS_COLLECTION].get(document_id)
    if not record:
        return None
    
    for field, value in data.model_dump(exclude_unset=True).items():
        record[field] = value
    record["updated_at"] = datetime.utcnow()
    return record

def delete_document(store: dict[str, Any], document_id: str) -> bool:
    if document_id not in store[_DOCUMENTS_COLLECTION]:
        return False
    
    # Delete related entities (cascade)
    entity_ids_to_delete = [eid for eid, entity in store[_ENTITIES_COLLECTION].items()
                           if entity.get("document_id") == document_id]
    for eid in entity_ids_to_delete:
        del store[_ENTITIES_COLLECTION][eid]
    
    del store[_DOCUMENTS_COLLECTION][document_id]
    return True

def reprocess_document(store: dict[str, Any], document_id: str) -> Optional[dict]:
    record = store[_DOCUMENTS_COLLECTION].get(document_id)
    if not record:
        return None
    
    record["status"] = "processing"
    record["processing_progress"] = 0
    record["error_message"] = None
    record["updated_at"] = datetime.utcnow()
    return record

# Entity functions
def get_entities(store: dict[str, Any], search: Optional[str] = None, entity_type: Optional[str] = None,
                confidence_min: Optional[float] = None, validation_status: Optional[str] = None,
                document_id: Optional[str] = None, page: int = 1, page_size: int = 20) -> dict:
    items = list(store[_ENTITIES_COLLECTION].values())
    
    # Search
    if search:
        search_lower = search.lower()
        items = [i for i in items if search_lower in str(i.get("entity_value", "")).lower()]
    
    # Filters
    if entity_type:
        items = [i for i in items if i.get("entity_type") == entity_type]
    if confidence_min is not None:
        items = [i for i in items if i.get("confidence_score", 0) >= confidence_min]
    if validation_status:
        items = [i for i in items if i.get("validation_status") == validation_status]
    if document_id:
        items = [i for i in items if i.get("document_id") == document_id]
    
    # Sort by confidence_score desc
    items.sort(key=lambda i: i.get("confidence_score") or 0, reverse=True)
    
    # Paginate
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start : start + page_size]
    
    return {
        "items": paginated,
        "total": total,
        "page": page,
        "page_size": page_size
    }

def get_entity(store: dict[str, Any], entity_id: str) -> Optional[dict]:
    return store[_ENTITIES_COLLECTION].get(entity_id)

def update_entity(store: dict[str, Any], entity_id: str, data: EntityUpdateRequest) -> Optional[dict]:
    record = store[_ENTITIES_COLLECTION].get(entity_id)
    if not record:
        return None
    
    for field, value in data.model_dump(exclude_unset=True).items():
        record[field] = value
    record["updated_at"] = datetime.utcnow()
    return record

def bulk_validate_entities(store: dict[str, Any], data: BulkValidateRequest) -> dict:
    updated_count = 0
    failed_ids = []
    
    for entity_id in data.entity_ids:
        entity = store[_ENTITIES_COLLECTION].get(entity_id)
        if not entity:
            failed_ids.append(entity_id)
            continue
        
        entity["validation_status"] = data.validation_status
        if data.validation_notes:
            entity["validation_notes"] = data.validation_notes
        entity["updated_at"] = datetime.utcnow()
        updated_count += 1
    
    return {
        "updated_count": updated_count,
        "failed_ids": failed_ids
    }

# Q&A functions
def search_qa(store: dict[str, Any], data: QASearchRequest) -> dict:
    start_time = time.time()
    
    # Simple mock implementation - in real system would use vector search
    documents = list(store[_DOCUMENTS_COLLECTION].values())
    entities = list(store[_ENTITIES_COLLECTION].values())
    
    # Filter by regulatory domains if specified
    if data.regulatory_domains:
        documents = [d for d in documents if d.get("regulatory_domain") in data.regulatory_domains]
        entities = [e for e in entities if e.get("regulatory_domain") in data.regulatory_domains]
    
    # Filter by document IDs if specified
    if data.document_ids:
        documents = [d for d in documents if d["id"] in data.document_ids]
        entities = [e for e in entities if e.get("document_id") in data.document_ids]
    
    # Simple keyword matching
    question_lower = data.question.lower()
    relevant_entities = []
    for entity in entities:
        if (question_lower in entity.get("entity_value", "").lower() or
            question_lower in entity.get("context_text", "").lower()):
            relevant_entities.append(entity)
    
    # Sort by confidence and take top results
    relevant_entities.sort(key=lambda e: e.get("confidence_score", 0), reverse=True)
    relevant_entities = relevant_entities[:data.max_results]
    
    # Build citations
    citations = []
    for entity in relevant_entities:
        doc = store[_DOCUMENTS_COLLECTION].get(entity["document_id"])
        if doc:
            citations.append({
                "document_id": doc["id"],
                "document_title": doc["title"],
                "page_number": entity.get("page_number", 1),
                "text_snippet": entity.get("context_text", entity["entity_value"])[:200],
                "relevance_score": entity.get("confidence_score", 0.5)
            })
    
    # Generate mock answer
    if relevant_entities:
        answer = f"Based on the analyzed documents, I found {len(relevant_entities)} relevant entities related to your question about '{data.question}'. The most relevant finding is: {relevant_entities[0]['entity_value']}"
        confidence = min(0.9, max(0.3, sum(e.get("confidence_score", 0) for e in relevant_entities) / len(relevant_entities)))
    else:
        answer = "I couldn't find specific information related to your question in the analyzed documents."
        confidence = 0.1
    
    processing_time = int((time.time() - start_time) * 1000)
    
    return {
        "question": data.question,
        "answer": answer,
        "confidence_score": confidence,
        "citations": citations,
        "processing_time_ms": processing_time
    }

def get_qa_sessions(store: dict[str, Any], page: int = 1, page_size: int = 10) -> dict:
    items = list(store[_QA_SESSIONS_COLLECTION].values())
    
    # Sort by created_at desc
    items.sort(key=lambda i: i.get("created_at") or datetime.min, reverse=True)
    
    # Paginate
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start : start + page_size]
    
    return {
        "items": paginated,
        "total": total,
        "page": page,
        "page_size": page_size
    }

def create_qa_session(store: dict[str, Any], data: QASessionCreateRequest) -> dict:
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    
    record = {
        "id": record_id,
        "title": data.title,
        "description": data.description,
        "questions_count": 0,
        "created_at": now,
        "updated_at": now,
    }
    store[_QA_SESSIONS_COLLECTION][record_id] = record
    return record

def get_qa_session(store: dict[str, Any], session_id: str) -> Optional[dict]:
    return store[_QA_SESSIONS_COLLECTION].get(session_id)

def seed_data() -> None:
    """Populate the store with sample data only if it is empty."""
    store = get_store()
    
    # Seed documents
    if store[_DOCUMENTS_COLLECTION]:
        return  # Already seeded
    
    # Create sample documents
    doc1_id = str(uuid.uuid4())
    doc2_id = str(uuid.uuid4())
    doc3_id = str(uuid.uuid4())
    now = datetime.utcnow()
    
    documents = [
        {
            "id": doc1_id,
            "title": "GDPR Compliance Guidelines",
            "description": "Comprehensive guide for General Data Protection Regulation compliance",
            "document_type": "pdf",
            "file_size": 2048576,
            "page_count": 45,
            "regulatory_domain": "data_protection",
            "status": "completed",
            "processing_progress": 100,
            "error_message": None,
            "entities_count": 0,
            "tags": ["GDPR", "privacy", "compliance"],
            "created_at": now,
            "updated_at": now,
        },
        {
            "id": doc2_id,
            "title": "ISO 27001 Security Framework",
            "description": "Information security management system requirements",
            "document_type": "pdf",
            "file_size": 1536000,
            "page_count": 32,
            "regulatory_domain": "information_security",
            "status": "completed",
            "processing_progress": 100,
            "error_message": None,
            "entities_count": 0,
            "tags": ["ISO27001", "security", "framework"],
            "created_at": now,
            "updated_at": now,
        },
        {
            "id": doc3_id,
            "title": "SOX Financial Controls",
            "description": "Sarbanes-Oxley Act compliance requirements",
            "document_type": "word",
            "file_size": 892160,
            "page_count": 28,
            "regulatory_domain": "financial_compliance",
            "status": "processing",
            "processing_progress": 65,
            "error_message": None,
            "entities_count": 0,
            "tags": ["SOX", "financial", "controls"],
            "created_at": now,
            "updated_at": now,
        }
    ]
    
    for doc in documents:
        store[_DOCUMENTS_COLLECTION][doc["id"]] = doc
    
    # Seed entities
    entities = [
        {
            "id": str(uuid.uuid4()),
            "document_id": doc1_id,
            "entity_type": "regulation_reference",
            "entity_value": "Article 6 GDPR",
            "confidence_score": 0.95,
            "validation_status": "approved",
            "validation_notes": "Correctly identified GDPR article",
            "start_position": 1250,
            "end_position": 1264,
            "page_number": 3,
            "context_text": "Under Article 6 GDPR, processing of personal data shall be lawful only if and to the extent that at least one of the following applies...",
            "regulatory_domain": "data_protection",
            "created_at": now,
            "updated_at": now,
        },
        {
            "id": str(uuid.uuid4()),
            "document_id": doc1_id,
            "entity_type": "data_category",
            "entity_value": "personal data",
            "confidence_score": 0.88,
            "validation_status": "approved",
            "validation_notes": None,
            "start_position": 2100,
            "end_position": 2113,
            "page_number": 5,
            "context_text": "The term personal data refers to any information relating to an identified or identifiable natural person...",
            "regulatory_domain": "data_protection",
            "created_at": now,
            "updated_at": now,
        },
        {
            "id": str(uuid.uuid4()),
            "document_id": doc2_id,
            "entity_type": "control_objective",
            "entity_value": "A.8.1.1 Inventory of assets",
            "confidence_score": 0.92,
            "validation_status": "pending",
            "validation_notes": None,
            "start_position": 3450,
            "end_position": 3473,
            "page_number": 12,
            "context_text": "Control A.8.1.1 Inventory of assets - Assets associated with information and information processing facilities shall be identified...",
            "regulatory_domain": "information_security",
            "created_at": now,
            "updated_at": now,
        },
        {
            "id": str(uuid.uuid4()),
            "document_id": doc3_id,
            "entity_type": "compliance_requirement",
            "entity_value": "Section 404 assessment",
            "confidence_score": 0.87,
            "validation_status": "under_review",
            "validation_notes": "Needs verification of scope",
            "start_position": 5200,
            "end_position": 5222,
            "page_number": 18,
            "context_text": "Section 404 assessment requires management to assess the effectiveness of internal control over financial reporting...",
            "regulatory_domain": "financial_compliance",
            "created_at": now,
            "updated_at": now,
        }
    ]
    
    for entity in entities:
        store[_ENTITIES_COLLECTION][entity["id"]] = entity
    
    # Update document entity counts
    for doc_id in [doc1_id, doc2_id, doc3_id]:
        count = len([e for e in entities if e["document_id"] == doc_id])
        store[_DOCUMENTS_COLLECTION][doc_id]["entities_count"] = count
    
    # Seed QA sessions
    qa_sessions = [
        {
            "id": str(uuid.uuid4()),
            "title": "GDPR Compliance Review",
            "description": "Questions related to GDPR implementation and compliance requirements",
            "questions_count": 3,
            "created_at": now,
            "updated_at": now,
        },
        {
            "id": str(uuid.uuid4()),
            "title": "Security Framework Analysis",
            "description": "ISO 27001 controls and security measures discussion",
            "questions_count": 1,
            "created_at": now,
            "updated_at": now,
        }
    ]
    
    for session in qa_sessions:
        store[_QA_SESSIONS_COLLECTION][session["id"]] = session