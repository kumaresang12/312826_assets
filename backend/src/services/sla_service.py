"""SLA computation service."""
from datetime import datetime, timedelta
from typing import Literal

from src.store.models import Request, SLARule


SLAStatusType = Literal["On Track", "At Risk", "Breached", "Met", "No SLA"]


def find_matching_rule(
    category_id: str,
    priority: str,
    rules: dict[str, SLARule]
) -> SLARule | None:
    """Find the SLA rule matching the category and priority."""
    for rule in rules.values():
        if rule.category_id == category_id and rule.priority == priority:
            return rule
    return None


def compute_sla_status(
    request: Request,
    rules: dict[str, SLARule]
) -> tuple[SLAStatusType, datetime | None]:
    """
    Compute the SLA status and breach time for a request.
    
    Returns:
        tuple: (sla_status, breach_at_datetime)
    """
    rule = find_matching_rule(request.category_id, request.priority, rules)
    
    if not rule:
        return "No SLA", None
    
    breach_at = request.created_at + timedelta(hours=rule.resolution_time_hours)
    
    # For resolved/closed requests, check if SLA was met
    if request.status in ("Resolved", "Closed"):
        if request.resolved_at and request.resolved_at <= breach_at:
            return "Met", breach_at
        return "Breached", breach_at
    
    # For open requests, check current time against breach time
    now = datetime.utcnow()
    
    if now > breach_at:
        return "Breached", breach_at
    
    # Calculate remaining ratio to determine at-risk status
    total_time = (breach_at - request.created_at).total_seconds()
    remaining_time = (breach_at - now).total_seconds()
    
    if total_time > 0:
        remaining_ratio = remaining_time / total_time
        if remaining_ratio < 0.2:
            return "At Risk", breach_at
    
    return "On Track", breach_at
