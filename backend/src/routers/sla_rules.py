"""SLA rules routes."""
import uuid
from datetime import datetime

from fastapi import APIRouter, Depends, HTTPException

from src.schemas.sla import SLARuleCreate, SLARulePatch, SLARuleOut
from src.store.store import InMemoryStore, get_store
from src.store.models import SLARule, User
from src.dependencies.auth import require_roles

router = APIRouter(prefix="/sla-rules", tags=["sla-rules"])


def rule_to_out(rule: SLARule, store: InMemoryStore) -> SLARuleOut:
    """Convert a SLARule model to SLARuleOut schema."""
    category = store.categories.get(rule.category_id)
    category_name = category.name if category else "[Deleted Category]"
    
    return SLARuleOut(
        id=rule.id,
        categoryId=rule.category_id,
        categoryName=category_name,
        priority=rule.priority,
        responseTimeHours=rule.response_time_hours,
        resolutionTimeHours=rule.resolution_time_hours,
        escalationPolicy=rule.escalation_policy,
        createdAt=rule.created_at
    )


@router.get("", response_model=list[SLARuleOut])
async def list_sla_rules(
    user: User = Depends(require_roles("Admin")),
    store: InMemoryStore = Depends(get_store)
) -> list[SLARuleOut]:
    """List all SLA rules (Admin only)."""
    rules = list(store.sla_rules.values())
    rules.sort(key=lambda r: (r.category_id, r.priority))
    return [rule_to_out(r, store) for r in rules]


@router.post("", response_model=SLARuleOut, status_code=201)
async def create_sla_rule(
    body: SLARuleCreate,
    user: User = Depends(require_roles("Admin")),
    store: InMemoryStore = Depends(get_store)
) -> SLARuleOut:
    """Create a new SLA rule (Admin only)."""
    # Validate category exists
    category = store.categories.get(body.categoryId)
    if not category or category.is_deleted:
        raise HTTPException(status_code=400, detail="Invalid category")
    
    # Check for duplicate rule (same category + priority)
    for existing in store.sla_rules.values():
        if existing.category_id == body.categoryId and existing.priority == body.priority:
            raise HTTPException(
                status_code=400,
                detail="SLA rule already exists for this category and priority"
            )
    
    rule_id = str(uuid.uuid4())
    rule = SLARule(
        id=rule_id,
        category_id=body.categoryId,
        priority=body.priority,
        response_time_hours=body.responseTimeHours,
        resolution_time_hours=body.resolutionTimeHours,
        escalation_policy=body.escalationPolicy,
        created_at=datetime.utcnow()
    )
    store.sla_rules[rule_id] = rule
    
    return rule_to_out(rule, store)


@router.patch("/{rule_id}", response_model=SLARuleOut)
async def update_sla_rule(
    rule_id: str,
    body: SLARulePatch,
    user: User = Depends(require_roles("Admin")),
    store: InMemoryStore = Depends(get_store)
) -> SLARuleOut:
    """Update an SLA rule (Admin only)."""
    rule = store.sla_rules.get(rule_id)
    if not rule:
        raise HTTPException(status_code=404, detail="SLA rule not found")
    
    # Check for duplicate if category or priority is changing
    new_category_id = body.categoryId if body.categoryId else rule.category_id
    new_priority = body.priority if body.priority else rule.priority
    
    if new_category_id != rule.category_id or new_priority != rule.priority:
        for existing in store.sla_rules.values():
            if existing.id != rule_id and existing.category_id == new_category_id and existing.priority == new_priority:
                raise HTTPException(
                    status_code=400,
                    detail="SLA rule already exists for this category and priority"
                )
    
    if body.categoryId is not None:
        category = store.categories.get(body.categoryId)
        if not category or category.is_deleted:
            raise HTTPException(status_code=400, detail="Invalid category")
        rule.category_id = body.categoryId
    
    if body.priority is not None:
        rule.priority = body.priority
    
    if body.responseTimeHours is not None:
        rule.response_time_hours = body.responseTimeHours
    
    if body.resolutionTimeHours is not None:
        rule.resolution_time_hours = body.resolutionTimeHours
    
    if body.escalationPolicy is not None:
        rule.escalation_policy = body.escalationPolicy
    
    # Validate resolution >= response
    if rule.resolution_time_hours < rule.response_time_hours:
        raise HTTPException(
            status_code=400,
            detail="Resolution time must be >= response time"
        )
    
    return rule_to_out(rule, store)


@router.delete("/{rule_id}")
async def delete_sla_rule(
    rule_id: str,
    user: User = Depends(require_roles("Admin")),
    store: InMemoryStore = Depends(get_store)
) -> dict:
    """Delete an SLA rule (Admin only)."""
    rule = store.sla_rules.get(rule_id)
    if not rule:
        raise HTTPException(status_code=404, detail="SLA rule not found")
    
    del store.sla_rules[rule_id]
    
    return {"message": "SLA rule deleted"}
