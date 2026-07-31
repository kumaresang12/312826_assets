import uuid
import re
from datetime import datetime, timedelta, date
from typing import Any, Optional
from zoneinfo import ZoneInfo, available_timezones
from src.schemas import ConversionRequest, FavoriteRequest, FavoriteUpdateRequest

# Pre-compute IANA timezone data
_IANA_TIMEZONES: list[dict] = []


def _init_iana_timezones():
    global _IANA_TIMEZONES
    if _IANA_TIMEZONES:
        return

    all_tzs = sorted(available_timezones())
    now = datetime.now(ZoneInfo("UTC"))

    for tz_id in all_tzs:
        if tz_id.startswith("Etc/") or "/" not in tz_id:
            continue
        try:
            tz = ZoneInfo(tz_id)
            dt_local = now.astimezone(tz)
            offset = dt_local.utcoffset()
            if offset is None:
                continue

            total_minutes = int(offset.total_seconds() // 60)
            hours, mins = divmod(abs(total_minutes), 60)
            sign = "+" if total_minutes >= 0 else "-"
            utc_offset_str = f"{sign}{hours:02d}:{mins:02d}"

            parts = tz_id.split("/")
            region = parts[0]
            city = parts[-1].replace("_", " ")
            abbrev = dt_local.strftime("%Z") or "UTC"

            display_name = f"{tz_id} ({abbrev}) UTC{utc_offset_str}"

            _IANA_TIMEZONES.append({
                "timezone_id": tz_id,
                "display_name": display_name,
                "region": region,
                "city": city,
                "abbreviation": abbrev,
                "utc_offset": utc_offset_str,
                "utc_offset_minutes": total_minutes,
            })
        except Exception:
            continue

    # Add UTC explicitly
    _IANA_TIMEZONES.append({
        "timezone_id": "UTC",
        "display_name": "UTC (UTC) UTC+00:00",
        "region": "UTC",
        "city": "UTC",
        "abbreviation": "UTC",
        "utc_offset": "+00:00",
        "utc_offset_minutes": 0,
    })


_init_iana_timezones()


def _get_tz_info(tz_id: str) -> Optional[dict]:
    for tz in _IANA_TIMEZONES:
        if tz["timezone_id"] == tz_id:
            return tz
    return None


def _is_valid_timezone(tz_id: str) -> bool:
    return _get_tz_info(tz_id) is not None


def list_timezones(search: Optional[str] = None, region: Optional[str] = None, limit: int = 50) -> dict:
    items = _IANA_TIMEZONES.copy()

    if region:
        items = [tz for tz in items if tz["region"] == region]

    if search:
        search_lower = search.lower().strip()
        filtered = []
        offset_pattern = re.compile(r'^[+-]?\d{1,2}:\d{2}$')

        for tz in items:
            if search_lower in tz["city"].lower():
                filtered.append(tz)
            elif search_lower in tz["region"].lower():
                filtered.append(tz)
            elif search_lower in tz["abbreviation"].lower():
                filtered.append(tz)
            elif search_lower in tz["timezone_id"].lower():
                filtered.append(tz)
            elif offset_pattern.match(search_lower):
                normalized_search = search_lower if search_lower.startswith(("+", "-")) else f"+{search_lower}"
                if tz["utc_offset"] == normalized_search:
                    filtered.append(tz)
        items = filtered

    total = len(items)
    items = items[:limit]

    return {"items": items, "total": total}


def get_timezone(timezone_id: str, reference_date: Optional[str] = None) -> Optional[dict]:
    tz_info = _get_tz_info(timezone_id)
    if not tz_info:
        return None

    try:
        tz = ZoneInfo(timezone_id)
    except Exception:
        return None

    if reference_date:
        try:
            ref_dt = datetime.strptime(reference_date, "%Y-%m-%d").replace(tzinfo=tz)
        except ValueError:
            ref_dt = datetime.now(tz)
    else:
        ref_dt = datetime.now(tz)

    offset = ref_dt.utcoffset()
    if offset is None:
        return None

    total_minutes = int(offset.total_seconds() // 60)
    hours, mins = divmod(abs(total_minutes), 60)
    sign = "+" if total_minutes >= 0 else "-"
    utc_offset_str = f"{sign}{hours:02d}:{mins:02d}"
    abbrev = ref_dt.strftime("%Z") or "UTC"
    display_name = f"{timezone_id} ({abbrev}) UTC{utc_offset_str}"

    # Determine DST status
    is_dst = bool(ref_dt.dst()) if ref_dt.dst() is not None else False

    # Try to find DST transitions
    dst_start = None
    dst_end = None
    next_transition = None
    next_transition_type = None

    year = ref_dt.year
    jan_1 = datetime(year, 1, 1, 12, tzinfo=tz)
    jul_1 = datetime(year, 7, 1, 12, tzinfo=tz)

    jan_dst = jan_1.dst()
    jul_dst = jul_1.dst()

    if jan_dst != jul_dst and jan_dst is not None and jul_dst is not None:
        # This timezone has DST transitions
        for month in range(1, 13):
            for day in range(1, 29):
                try:
                    check_dt = datetime(year, month, day, 2, tzinfo=tz)
                    prev_dt = check_dt - timedelta(days=1)
                    if check_dt.dst() != prev_dt.dst():
                        if check_dt.dst() and check_dt.dst() > timedelta(0):
                            dst_start = check_dt
                        else:
                            dst_end = check_dt
                except Exception:
                    continue

        if dst_start and ref_dt < dst_start:
            next_transition = dst_start
            next_transition_type = "spring_forward"
        elif dst_end and ref_dt < dst_end:
            next_transition = dst_end
            next_transition_type = "fall_back"

    return {
        "timezone_id": timezone_id,
        "display_name": display_name,
        "region": tz_info["region"],
        "city": tz_info["city"],
        "abbreviation": abbrev,
        "utc_offset": utc_offset_str,
        "utc_offset_minutes": total_minutes,
        "is_dst_active": is_dst,
        "dst_start": dst_start,
        "dst_end": dst_end,
        "next_transition": next_transition,
        "next_transition_type": next_transition_type,
    }


def _parse_datetime(dt_str: str) -> Optional[datetime]:
    """Parse datetime string in various formats."""
    dt_str = dt_str.strip()
    
    patterns = [
        (r"^(\d{4})-(\d{2})-(\d{2})[ T](\d{2}):(\d{2}):(\d{2})$", "YYYY-MM-DD HH:MM:SS"),
        (r"^(\d{4})-(\d{2})-(\d{2})[ T](\d{2}):(\d{2})$", "YYYY-MM-DD HH:MM"),
        (r"^(\d{2})/(\d{2})/(\d{4})[ T](\d{2}):(\d{2}):(\d{2})$", "MM/DD/YYYY HH:MM:SS"),
        (r"^(\d{2})/(\d{2})/(\d{4})[ T](\d{2}):(\d{2})$", "MM/DD/YYYY HH:MM"),
    ]

    for pattern, fmt in patterns:
        match = re.match(pattern, dt_str)
        if match:
            groups = match.groups()
            try:
                if fmt.startswith("YYYY"):
                    year, month, day = int(groups[0]), int(groups[1]), int(groups[2])
                else:
                    month, day, year = int(groups[0]), int(groups[1]), int(groups[2])

                hour, minute = int(groups[3]), int(groups[4])
                second = int(groups[5]) if len(groups) > 5 else 0

                return datetime(year, month, day, hour, minute, second)
            except ValueError:
                continue

    return None


def _format_offset(total_minutes: int) -> str:
    hours, mins = divmod(abs(total_minutes), 60)
    sign = "+" if total_minutes >= 0 else "-"
    return f"{sign}{hours:02d}:{mins:02d}"


def _format_time_difference(minutes: int) -> str:
    if minutes == 0:
        return "0 hours"
    sign = "+" if minutes >= 0 else "-"
    abs_mins = abs(minutes)
    hours = abs_mins // 60
    remaining_mins = abs_mins % 60

    if remaining_mins == 0:
        if hours == 1:
            return f"{sign}1 hour"
        return f"{sign}{hours} hours"
    else:
        if hours == 0:
            return f"{sign}{remaining_mins} minutes"
        elif hours == 1:
            return f"{sign}1 hour {remaining_mins} minutes"
        return f"{sign}{hours} hours {remaining_mins} minutes"


def create_conversion(store: dict[str, Any], data: ConversionRequest) -> dict:
    # Validate timezones
    if not _is_valid_timezone(data.source_timezone):
        return {"error": True, "status_code": 400, "message": f"Invalid source timezone: {data.source_timezone}"}
    if not _is_valid_timezone(data.target_timezone):
        return {"error": True, "status_code": 400, "message": f"Invalid target timezone: {data.target_timezone}"}

    # Parse input datetime
    parsed_dt = _parse_datetime(data.input_datetime)
    if parsed_dt is None:
        return {"error": True, "status_code": 400, "message": "Invalid datetime format. Use YYYY-MM-DD HH:MM, MM/DD/YYYY HH:MM, or DD/MM/YYYY HH:MM"}

    # Validate date range
    if parsed_dt.year < 1900 or parsed_dt.year > 2100:
        return {"error": True, "status_code": 400, "message": "Date must be between 1900 and 2100"}

    try:
        source_tz = ZoneInfo(data.source_timezone)
        target_tz = ZoneInfo(data.target_timezone)
    except Exception as e:
        return {"error": True, "status_code": 400, "message": f"Timezone error: {str(e)}"}

    # Check for DST gaps and overlaps
    dst_type = "none"
    dst_warning = None

    try:
        # Create datetime with source timezone
        source_dt = parsed_dt.replace(tzinfo=source_tz)
        
        # Check for DST gap (spring forward)
        try:
            fold0 = parsed_dt.replace(tzinfo=source_tz, fold=0)
            fold1 = parsed_dt.replace(tzinfo=source_tz, fold=1)
            
            utc0 = fold0.astimezone(ZoneInfo("UTC"))
            utc1 = fold1.astimezone(ZoneInfo("UTC"))
            
            if utc0 == utc1:
                # No ambiguity - check if the time exists
                round_trip = utc0.astimezone(source_tz).replace(tzinfo=None)
                if round_trip != parsed_dt:
                    dst_type = "gap"
                    return {
                        "error": True,
                        "status_code": 422,
                        "message": f"The time {data.input_datetime} does not exist in {data.source_timezone} due to DST spring forward transition"
                    }
            else:
                # Ambiguous time (fall back overlap)
                dst_type = "overlap"
                if data.dst_resolution is None:
                    return {
                        "error": True,
                        "status_code": 422,
                        "message": f"The time {data.input_datetime} is ambiguous in {data.source_timezone} due to DST fall back. Please specify dst_resolution as 'earlier' or 'later'"
                    }
                source_dt = fold0 if data.dst_resolution == "earlier" else fold1
                dst_warning = f"Ambiguous time resolved to {data.dst_resolution} occurrence"
        except Exception:
            source_dt = parsed_dt.replace(tzinfo=source_tz)

        # Convert to target timezone
        target_dt = source_dt.astimezone(target_tz)

        # Get abbreviations and offsets
        source_offset = source_dt.utcoffset()
        target_offset = target_dt.utcoffset()

        if source_offset is None or target_offset is None:
            return {"error": True, "status_code": 400, "message": "Could not determine timezone offset"}

        source_offset_minutes = int(source_offset.total_seconds() // 60)
        target_offset_minutes = int(target_offset.total_seconds() // 60)
        time_diff_minutes = target_offset_minutes - source_offset_minutes

        source_abbrev = source_dt.strftime("%Z") or "UTC"
        target_abbrev = target_dt.strftime("%Z") or "UTC"

        record_id = str(uuid.uuid4())
        now = datetime.utcnow()

        record = {
            "id": record_id,
            "input_datetime": data.input_datetime,
            "input_datetime_iso": source_dt,
            "source_timezone": data.source_timezone,
            "source_abbreviation": source_abbrev,
            "source_utc_offset": _format_offset(source_offset_minutes),
            "target_timezone": data.target_timezone,
            "target_abbreviation": target_abbrev,
            "target_utc_offset": _format_offset(target_offset_minutes),
            "converted_datetime": target_dt.strftime("%Y-%m-%d %H:%M:%S"),
            "converted_datetime_iso": target_dt,
            "time_difference": _format_time_difference(time_diff_minutes),
            "time_difference_minutes": time_diff_minutes,
            "dst_warning": dst_warning,
            "dst_type": dst_type,
            "session_id": data.session_id,
            "created_at": now,
        }

        store["conversions"][record_id] = record
        return record

    except Exception as e:
        return {"error": True, "status_code": 400, "message": f"Conversion error: {str(e)}"}


def list_conversions(store: dict[str, Any], session_id: str, page: int = 1, page_size: int = 10) -> dict:
    items = [c for c in store["conversions"].values() if c.get("session_id") == session_id]
    items.sort(key=lambda x: x.get("created_at", datetime.min), reverse=True)

    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]

    return {
        "items": paginated,
        "total": total,
        "page": page,
        "page_size": page_size,
    }


def get_conversion(store: dict[str, Any], conversion_id: str) -> Optional[dict]:
    return store["conversions"].get(conversion_id)


def delete_conversion(store: dict[str, Any], conversion_id: str) -> bool:
    if conversion_id not in store["conversions"]:
        return False
    del store["conversions"][conversion_id]
    return True


def clear_conversions(store: dict[str, Any], session_id: str) -> None:
    to_delete = [cid for cid, c in store["conversions"].items() if c.get("session_id") == session_id]
    for cid in to_delete:
        del store["conversions"][cid]


def list_favorites(store: dict[str, Any], session_id: str) -> dict:
    items = [f for f in store["favorites"].values() if f.get("session_id") == session_id]
    items.sort(key=lambda x: (x.get("display_order", 0), x.get("created_at", datetime.min)))

    return {
        "items": items,
        "total": len(items),
    }


def create_favorite(store: dict[str, Any], data: FavoriteRequest) -> dict:
    # Validate timezone exists
    tz_info = _get_tz_info(data.timezone_id)
    if not tz_info:
        return {"error": True, "status_code": 422, "message": f"Invalid timezone: {data.timezone_id}"}

    # Check for duplicate
    for fav in store["favorites"].values():
        if fav.get("session_id") == data.session_id and fav.get("timezone_id") == data.timezone_id:
            return {"error": True, "status_code": 422, "message": "Duplicate favorite", "error_type": "duplicate_favorite"}

    record_id = str(uuid.uuid4())
    now = datetime.utcnow()

    record = {
        "id": record_id,
        "timezone_id": data.timezone_id,
        "display_name": tz_info["display_name"],
        "custom_label": data.custom_label,
        "region": tz_info["region"],
        "city": tz_info["city"],
        "abbreviation": tz_info["abbreviation"],
        "utc_offset": tz_info["utc_offset"],
        "display_order": data.display_order,
        "session_id": data.session_id,
        "created_at": now,
        "updated_at": now,
    }

    store["favorites"][record_id] = record
    return record


def get_favorite(store: dict[str, Any], favorite_id: str) -> Optional[dict]:
    return store["favorites"].get(favorite_id)


def update_favorite(store: dict[str, Any], favorite_id: str, data: FavoriteUpdateRequest) -> Optional[dict]:
    record = store["favorites"].get(favorite_id)
    if not record:
        return None

    update_data = data.model_dump(exclude_unset=True)
    for field, value in update_data.items():
        if value is not None:
            record[field] = value

    record["updated_at"] = datetime.utcnow()
    return record


def delete_favorite(store: dict[str, Any], favorite_id: str) -> bool:
    if favorite_id not in store["favorites"]:
        return False
    del store["favorites"][favorite_id]
    return True


def seed_data() -> None:
    """Populate the store with sample data only if it is empty."""
    from src.database import get_store
    store = get_store()

    if store.get("conversions") or store.get("favorites"):
        return

    # Sample session ID for demo data
    demo_session = "00000000-0000-0000-0000-000000000001"

    # Create sample conversions
    sample_conversions = [
        ConversionRequest(
            input_datetime="2024-03-15 14:30",
            source_timezone="America/New_York",
            target_timezone="Europe/London",
            session_id=demo_session,
        ),
        ConversionRequest(
            input_datetime="2024-06-21 09:00",
            source_timezone="Asia/Tokyo",
            target_timezone="America/Los_Angeles",
            session_id=demo_session,
        ),
        ConversionRequest(
            input_datetime="2024-12-25 18:00",
            source_timezone="Europe/Paris",
            target_timezone="Australia/Sydney",
            session_id=demo_session,
        ),
    ]

    for conv_data in sample_conversions:
        create_conversion(store, conv_data)

    # Create sample favorites
    sample_favorites = [
        FavoriteRequest(
            timezone_id="America/New_York",
            session_id=demo_session,
            custom_label="Home",
            display_order=0,
        ),
        FavoriteRequest(
            timezone_id="Europe/London",
            session_id=demo_session,
            custom_label="Office",
            display_order=1,
        ),
        FavoriteRequest(
            timezone_id="Asia/Tokyo",
            session_id=demo_session,
            custom_label="Client",
            display_order=2,
        ),
    ]

    for fav_data in sample_favorites:
        create_favorite(store, fav_data)