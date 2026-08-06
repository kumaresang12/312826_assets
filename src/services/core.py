import uuid
import string
import random
import calendar
from datetime import datetime, timedelta, date
from typing import Any, Optional
from dateutil.relativedelta import relativedelta

from src.schemas import (
    AgeCalculationRequest,
    AnniversaryCalculationRequest,
    ElapsedTimeCalculationRequest,
    CalculationHistoryCreateRequest,
    SavedDateCreateRequest,
    SavedDateUpdateRequest,
    ShareLinkCreateRequest,
)
from src.database import get_store

_HISTORY_COLLECTION = "calculation_history"
_SAVED_DATES_COLLECTION = "saved_dates"
_SHARE_LINKS_COLLECTION = "share_links"


def _is_leap_year(year: int) -> bool:
    return calendar.isleap(year)


def _get_ordinal_suffix(n: int) -> str:
    if 11 <= (n % 100) <= 13:
        return "th"
    return {1: "st", 2: "nd", 3: "rd"}.get(n % 10, "th")


def _ordinal_label(n: int, unit: str) -> str:
    suffix = _get_ordinal_suffix(n)
    return f"{n}{suffix} {unit}"


def calculate_age(store: dict[str, Any], data: AgeCalculationRequest) -> dict:
    birth_date = data.birth_date
    target_date = data.target_date if data.target_date else datetime.utcnow()
    
    # Calculate using relativedelta for accurate year/month/day differences
    rd = relativedelta(target_date, birth_date)
    
    years = rd.years
    months = rd.months
    days = rd.days
    
    # Calculate totals
    delta = target_date - birth_date
    total_days = delta.days
    total_weeks = total_days // 7
    total_months = years * 12 + months
    
    # Check if leap year birthday (Feb 29)
    is_leap_year_birthday = birth_date.month == 2 and birth_date.day == 29
    
    # Calculate next birthday
    this_year_birthday = birth_date.replace(year=target_date.year)
    if is_leap_year_birthday and not _is_leap_year(target_date.year):
        this_year_birthday = this_year_birthday.replace(day=28)
    
    if this_year_birthday.date() <= target_date.date():
        next_birthday_year = target_date.year + 1
    else:
        next_birthday_year = target_date.year
    
    if is_leap_year_birthday:
        if _is_leap_year(next_birthday_year):
            next_birthday = date(next_birthday_year, 2, 29)
        else:
            next_birthday = date(next_birthday_year, 2, 28)
    else:
        next_birthday = date(next_birthday_year, birth_date.month, birth_date.day)
    
    days_until_next_birthday = (next_birthday - target_date.date()).days
    
    result = {
        "years": years,
        "months": months,
        "days": days,
        "total_days": total_days,
        "total_weeks": total_weeks,
        "total_months": total_months,
        "birth_date": birth_date,
        "target_date": target_date,
        "is_leap_year_birthday": is_leap_year_birthday,
        "next_birthday": next_birthday,
        "days_until_next_birthday": days_until_next_birthday,
    }
    
    if data.include_time:
        hours = rd.hours
        minutes = rd.minutes
        result["hours"] = hours
        result["minutes"] = minutes
    
    return result


def calculate_anniversary(store: dict[str, Any], data: AnniversaryCalculationRequest) -> dict:
    start_date = data.start_date
    anniversary_type = data.anniversary_type
    custom_interval_days = data.custom_interval_days
    milestone_count = data.milestone_count
    reverse_mode = data.reverse_mode
    anniversary_number = data.anniversary_number
    reference_date = data.reference_date if data.reference_date else datetime.utcnow()
    
    result = {
        "start_date": start_date,
        "anniversary_type": anniversary_type,
        "custom_interval_days": custom_interval_days if anniversary_type == "custom" else None,
        "milestones": [],
        "next_anniversary": None,
        "original_date_calculated": None,
    }
    
    if reverse_mode and anniversary_number:
        # Calculate original date from anniversary date and number
        if anniversary_type == "yearly":
            original = start_date - relativedelta(years=anniversary_number)
        elif anniversary_type == "monthly":
            original = start_date - relativedelta(months=anniversary_number)
        elif anniversary_type == "weekly":
            original = start_date - timedelta(weeks=anniversary_number)
        elif anniversary_type == "daily":
            original = start_date - timedelta(days=anniversary_number)
        elif anniversary_type == "custom" and custom_interval_days:
            original = start_date - timedelta(days=custom_interval_days * anniversary_number)
        else:
            original = start_date
        result["original_date_calculated"] = original
        return result
    
    # Calculate milestones
    milestones = []
    next_anniversary = None
    
    for i in range(1, milestone_count + 1):
        if anniversary_type == "yearly":
            milestone_date = start_date + relativedelta(years=i)
            label = _ordinal_label(i, "Anniversary")
        elif anniversary_type == "monthly":
            milestone_date = start_date + relativedelta(months=i)
            label = _ordinal_label(i, "Month")
        elif anniversary_type == "weekly":
            milestone_date = start_date + timedelta(weeks=i)
            label = _ordinal_label(i, "Week")
        elif anniversary_type == "daily":
            milestone_date = start_date + timedelta(days=i)
            label = f"Day {i}"
        elif anniversary_type == "custom" and custom_interval_days:
            milestone_date = start_date + timedelta(days=custom_interval_days * i)
            label = _ordinal_label(i, "Interval")
        else:
            continue
        
        is_past = milestone_date <= reference_date
        days_away = (milestone_date - reference_date).days
        
        milestone = {
            "number": i,
            "date": milestone_date,
            "is_past": is_past,
            "days_away": days_away,
            "label": label,
        }
        milestones.append(milestone)
        
        if next_anniversary is None and not is_past:
            next_anniversary = milestone
    
    result["milestones"] = milestones
    result["next_anniversary"] = next_anniversary
    
    return result


def calculate_elapsed_time(store: dict[str, Any], data: ElapsedTimeCalculationRequest) -> dict:
    start_date = data.start_date
    end_date = data.end_date
    precision = data.precision
    
    rd = relativedelta(end_date, start_date)
    delta = end_date - start_date
    total_seconds = delta.total_seconds()
    
    years = rd.years
    months = rd.months
    weeks = delta.days // 7
    days_remainder = delta.days % 7
    hours = rd.hours
    minutes = rd.minutes
    
    # Build formatted string based on precision
    if precision == "full":
        formatted_parts = []
        if years > 0:
            formatted_parts.append(f"{years} year{'s' if years != 1 else ''}")
        if months > 0:
            formatted_parts.append(f"{months} month{'s' if months != 1 else ''}")
        if weeks > 0:
            formatted_parts.append(f"{weeks} week{'s' if weeks != 1 else ''}")
        if days_remainder > 0:
            formatted_parts.append(f"{days_remainder} day{'s' if days_remainder != 1 else ''}")
        if hours > 0:
            formatted_parts.append(f"{hours} hour{'s' if hours != 1 else ''}")
        if minutes > 0:
            formatted_parts.append(f"{minutes} minute{'s' if minutes != 1 else ''}")
        formatted = ", ".join(formatted_parts) if formatted_parts else "0 days"
    elif precision == "standard":
        formatted_parts = []
        if years > 0:
            formatted_parts.append(f"{years} year{'s' if years != 1 else ''}")
        if months > 0:
            formatted_parts.append(f"{months} month{'s' if months != 1 else ''}")
        if rd.days > 0:
            formatted_parts.append(f"{rd.days} day{'s' if rd.days != 1 else ''}")
        formatted = ", ".join(formatted_parts) if formatted_parts else "0 days"
    elif precision == "days_only":
        formatted = f"{delta.days} day{'s' if delta.days != 1 else ''}"
    elif precision == "hours_only":
        total_hours = int(total_seconds // 3600)
        formatted = f"{total_hours} hour{'s' if total_hours != 1 else ''}"
    elif precision == "minutes_only":
        total_minutes = int(total_seconds // 60)
        formatted = f"{total_minutes} minute{'s' if total_minutes != 1 else ''}"
    else:
        formatted = f"{delta.days} days"
    
    result_data = {
        "years": years,
        "months": months,
        "weeks": weeks,
        "days": rd.days,
        "formatted": formatted,
    }
    
    if precision in ["full", "hours_only", "minutes_only"]:
        result_data["hours"] = hours
        result_data["minutes"] = minutes
    
    # Alternative formats
    total_days = delta.days
    total_hours_alt = int(total_seconds // 3600)
    total_minutes_alt = int(total_seconds // 60)
    total_weeks_alt = total_days / 7
    total_months_alt = total_days / 30.44  # Average days per month
    total_years_alt = total_days / 365.25  # Account for leap years
    
    alternative_formats = {
        "total_years": round(total_years_alt, 2),
        "total_months": round(total_months_alt, 2),
        "total_weeks": round(total_weeks_alt, 2),
        "total_days": total_days,
        "total_hours": total_hours_alt,
        "total_minutes": total_minutes_alt,
    }
    
    return {
        "start_date": start_date,
        "end_date": end_date,
        "precision": precision,
        "result": result_data,
        "alternative_formats": alternative_formats,
    }


# Calculation History CRUD
def create_calculation_history(store: dict[str, Any], data: CalculationHistoryCreateRequest) -> dict:
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        "calculation_type": data.calculation_type,
        "input_parameters": data.input_parameters,
        "result_summary": data.result_summary,
        "label": data.label,
        "created_at": now,
    }
    store[_HISTORY_COLLECTION][record_id] = record
    return record


def get_calculation_history(store: dict[str, Any], history_id: str) -> Optional[dict]:
    return store[_HISTORY_COLLECTION].get(history_id)


def list_calculation_history(
    store: dict[str, Any],
    calculation_type: Optional[str] = None,
    from_date: Optional[datetime] = None,
    to_date: Optional[datetime] = None,
    page: int = 1,
    page_size: int = 20
) -> dict:
    items = list(store[_HISTORY_COLLECTION].values())
    
    # Filter by calculation_type
    if calculation_type:
        items = [i for i in items if i.get("calculation_type") == calculation_type]
    
    # Filter by date range
    if from_date:
        items = [i for i in items if i.get("created_at") and i["created_at"] >= from_date]
    if to_date:
        items = [i for i in items if i.get("created_at") and i["created_at"] <= to_date]
    
    # Sort by created_at DESC
    items.sort(key=lambda i: i.get("created_at") or datetime.min, reverse=True)
    
    # Paginate
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]
    
    return {
        "items": paginated,
        "total": total,
        "page": page,
        "page_size": page_size,
    }


def delete_calculation_history(store: dict[str, Any], history_id: str) -> bool:
    if history_id not in store[_HISTORY_COLLECTION]:
        return False
    del store[_HISTORY_COLLECTION][history_id]
    return True


def clear_calculation_history(store: dict[str, Any]) -> None:
    store[_HISTORY_COLLECTION].clear()


# Saved Dates CRUD
def create_saved_date(store: dict[str, Any], data: SavedDateCreateRequest) -> dict:
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        "name": data.name,
        "date": data.date,
        "category": data.category,
        "notes": data.notes,
        "include_time": data.include_time,
        "created_at": now,
        "updated_at": now,
    }
    store[_SAVED_DATES_COLLECTION][record_id] = record
    return record


def get_saved_date(store: dict[str, Any], date_id: str) -> Optional[dict]:
    return store[_SAVED_DATES_COLLECTION].get(date_id)


def list_saved_dates(
    store: dict[str, Any],
    category: Optional[str] = None,
    search: Optional[str] = None,
    page: int = 1,
    page_size: int = 20
) -> dict:
    items = list(store[_SAVED_DATES_COLLECTION].values())
    
    # Filter by category
    if category:
        items = [i for i in items if i.get("category") == category]
    
    # Search by name (case-insensitive)
    if search:
        search_lower = search.lower()
        items = [i for i in items if search_lower in str(i.get("name", "")).lower()]
    
    # Sort by created_at DESC
    items.sort(key=lambda i: i.get("created_at") or datetime.min, reverse=True)
    
    # Paginate
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]
    
    return {
        "items": paginated,
        "total": total,
        "page": page,
        "page_size": page_size,
    }


def update_saved_date(store: dict[str, Any], date_id: str, data: SavedDateUpdateRequest) -> Optional[dict]:
    record = store[_SAVED_DATES_COLLECTION].get(date_id)
    if not record:
        return None
    
    for field, value in data.model_dump(exclude_unset=True).items():
        record[field] = value
    record["updated_at"] = datetime.utcnow()
    return record


def delete_saved_date(store: dict[str, Any], date_id: str) -> bool:
    if date_id not in store[_SAVED_DATES_COLLECTION]:
        return False
    del store[_SAVED_DATES_COLLECTION][date_id]
    return True


# Share Links
def _generate_share_code(store: dict[str, Any], length: int = 8) -> str:
    chars = string.ascii_letters + string.digits
    while True:
        code = ''.join(random.choices(chars, k=length))
        # Check for collision
        exists = any(
            link.get("code") == code
            for link in store[_SHARE_LINKS_COLLECTION].values()
        )
        if not exists:
            return code


def create_share_link(store: dict[str, Any], data: ShareLinkCreateRequest) -> dict:
    record_id = str(uuid.uuid4())
    code = _generate_share_code(store)
    now = datetime.utcnow()
    share_url = f"/api/v1/share/{code}"
    
    record = {
        "id": record_id,
        "code": code,
        "calculation_type": data.calculation_type,
        "parameters": data.parameters,
        "share_url": share_url,
        "created_at": now,
    }
    store[_SHARE_LINKS_COLLECTION][record_id] = record
    return record


def get_share_link(store: dict[str, Any], code: str) -> Optional[dict]:
    for link in store[_SHARE_LINKS_COLLECTION].values():
        if link.get("code") == code:
            return link
    return None


def seed_data() -> None:
    """Populate the store with sample data only if it is empty."""
    store = get_store()
    
    # Seed saved dates
    if not store[_SAVED_DATES_COLLECTION]:
        now = datetime.utcnow()
        
        # Sample saved dates
        saved_dates = [
            {
                "name": "John's Birthday",
                "date": datetime(1990, 5, 15, 0, 0, 0),
                "category": "birthday",
                "notes": "Remember to buy a cake!",
                "include_time": False,
            },
            {
                "name": "Wedding Anniversary",
                "date": datetime(2015, 8, 22, 14, 30, 0),
                "category": "anniversary",
                "notes": "Plan a special dinner",
                "include_time": True,
            },
            {
                "name": "Grandma's Memorial",
                "date": datetime(2018, 3, 10, 0, 0, 0),
                "category": "memorial",
                "notes": "Visit the cemetery",
                "include_time": False,
            },
            {
                "name": "Company Founded",
                "date": datetime(2010, 1, 1, 9, 0, 0),
                "category": "custom",
                "notes": "Annual celebration day",
                "include_time": True,
            },
            {
                "name": "First Day at New Job",
                "date": datetime(2022, 6, 1, 8, 0, 0),
                "category": "custom",
                "notes": None,
                "include_time": True,
            },
        ]
        
        for saved_date in saved_dates:
            record_id = str(uuid.uuid4())
            record = {
                "id": record_id,
                "name": saved_date["name"],
                "date": saved_date["date"],
                "category": saved_date["category"],
                "notes": saved_date["notes"],
                "include_time": saved_date["include_time"],
                "created_at": now,
                "updated_at": now,
            }
            store[_SAVED_DATES_COLLECTION][record_id] = record
    
    # Seed calculation history
    if not store[_HISTORY_COLLECTION]:
        now = datetime.utcnow()
        
        history_entries = [
            {
                "calculation_type": "age",
                "input_parameters": {"birth_date": "1990-05-15T00:00:00Z", "include_time": False},
                "result_summary": "34 years, 7 months, 12 days old",
                "label": "My age calculation",
            },
            {
                "calculation_type": "anniversary",
                "input_parameters": {"start_date": "2015-08-22T00:00:00Z", "anniversary_type": "yearly"},
                "result_summary": "9th Anniversary on 2024-08-22",
                "label": "Wedding milestones",
            },
            {
                "calculation_type": "elapsed",
                "input_parameters": {"start_date": "2020-01-01T00:00:00Z", "end_date": "2024-12-27T00:00:00Z"},
                "result_summary": "4 years, 11 months, 26 days",
                "label": None,
            },
        ]
        
        for i, entry in enumerate(history_entries):
            record_id = str(uuid.uuid4())
            record = {
                "id": record_id,
                "calculation_type": entry["calculation_type"],
                "input_parameters": entry["input_parameters"],
                "result_summary": entry["result_summary"],
                "label": entry["label"],
                "created_at": now - timedelta(days=i),
            }
            store[_HISTORY_COLLECTION][record_id] = record
    
    # Seed share links
    if not store[_SHARE_LINKS_COLLECTION]:
        now = datetime.utcnow()
        
        share_links = [
            {
                "code": "Ab12Cd34",
                "calculation_type": "age",
                "parameters": {"birth_date": "1990-05-15T00:00:00Z"},
            },
            {
                "code": "Xy98Zw76",
                "calculation_type": "anniversary",
                "parameters": {"start_date": "2015-08-22T00:00:00Z", "anniversary_type": "yearly"},
            },
        ]
        
        for link in share_links:
            record_id = str(uuid.uuid4())
            record = {
                "id": record_id,
                "code": link["code"],
                "calculation_type": link["calculation_type"],
                "parameters": link["parameters"],
                "share_url": f"/api/v1/share/{link['code']}",
                "created_at": now,
            }
            store[_SHARE_LINKS_COLLECTION][record_id] = record