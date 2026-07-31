"""Core services with in-memory storage for Daily Expense Tracker."""

import hashlib
import secrets
import string
import uuid
from datetime import datetime
from decimal import Decimal
from typing import Any, Optional

from src.schemas import GroupRole, SplitType

# ============================================================
# In-Memory Store
# ============================================================

_store: dict[str, dict[str, Any]] = {
    "users": {},
    "categories": {},
    "groups": {},
    "group_members": {},
    "expenses": {},
    "expense_splits": {},
    "settlements": {},
}


# ============================================================
# Utility Functions
# ============================================================

def generate_id() -> str:
    return str(uuid.uuid4())


def generate_invite_code() -> str:
    chars = string.ascii_uppercase + string.digits
    return "".join(secrets.choice(chars) for _ in range(8))


def hash_password(password: str) -> str:
    return hashlib.sha256(password.encode()).hexdigest()


def verify_password(password: str, hashed: str) -> bool:
    return hash_password(password) == hashed


def generate_token() -> str:
    return secrets.token_urlsafe(32)


def now() -> datetime:
    return datetime.utcnow()


# ============================================================
# User Service
# ============================================================

def create_user(email: str, password: str, name: str) -> dict:
    user_id = generate_id()
    user = {
        "id": user_id,
        "email": email.lower(),
        "password_hash": hash_password(password),
        "name": name,
        "avatar_url": None,
        "email_verified": True,
        "created_at": now(),
        "updated_at": now(),
    }
    _store["users"][user_id] = user
    _seed_categories_for_user(user_id)
    return user


def get_user_by_email(email: str) -> Optional[dict]:
    email_lower = email.lower()
    for user in _store["users"].values():
        if user["email"] == email_lower:
            return user
    return None


def get_user_by_id(user_id: str) -> Optional[dict]:
    return _store["users"].get(user_id)


def update_user(user_id: str, name: Optional[str] = None, avatar_url: Optional[str] = None) -> Optional[dict]:
    user = _store["users"].get(user_id)
    if not user:
        return None
    if name is not None:
        user["name"] = name
    if avatar_url is not None:
        user["avatar_url"] = avatar_url
    user["updated_at"] = now()
    return user


def authenticate_user(email: str, password: str) -> Optional[dict]:
    user = get_user_by_email(email)
    if not user:
        return None
    if not verify_password(password, user["password_hash"]):
        return None
    return user


# ============================================================
# Category Service
# ============================================================

DEFAULT_CATEGORIES = [
    {"name": "Food & Dining", "icon": "utensils", "color": "#FF6B6B"},
    {"name": "Transportation", "icon": "car", "color": "#4ECDC4"},
    {"name": "Shopping", "icon": "shopping-bag", "color": "#45B7D1"},
    {"name": "Entertainment", "icon": "film", "color": "#96CEB4"},
    {"name": "Bills & Utilities", "icon": "file-text", "color": "#FFEAA7"},
    {"name": "Healthcare", "icon": "heart", "color": "#DDA0DD"},
    {"name": "Travel", "icon": "plane", "color": "#98D8C8"},
    {"name": "Other", "icon": "more-horizontal", "color": "#95A5A6"},
]


def _seed_categories_for_user(user_id: str) -> None:
    for cat in DEFAULT_CATEGORIES:
        cat_id = generate_id()
        _store["categories"][cat_id] = {
            "id": cat_id,
            "name": cat["name"],
            "icon": cat["icon"],
            "color": cat["color"],
            "user_id": user_id,
            "is_default": True,
            "created_at": now(),
        }


def get_categories_for_user(user_id: str) -> list[dict]:
    return [cat for cat in _store["categories"].values() if cat["user_id"] == user_id]


def get_category_by_id(category_id: str) -> Optional[dict]:
    return _store["categories"].get(category_id)


def create_category(user_id: str, name: str, icon: Optional[str] = None, color: Optional[str] = None) -> dict:
    cat_id = generate_id()
    category = {
        "id": cat_id,
        "name": name,
        "icon": icon,
        "color": color or "#95A5A6",
        "user_id": user_id,
        "is_default": False,
        "created_at": now(),
    }
    _store["categories"][cat_id] = category
    return category


def update_category(category_id: str, user_id: str, name: Optional[str] = None,
                    icon: Optional[str] = None, color: Optional[str] = None) -> Optional[dict]:
    cat = _store["categories"].get(category_id)
    if not cat or cat["user_id"] != user_id:
        return None
    if name is not None:
        cat["name"] = name
    if icon is not None:
        cat["icon"] = icon
    if color is not None:
        cat["color"] = color
    return cat


def delete_category(category_id: str, user_id: str) -> bool:
    cat = _store["categories"].get(category_id)
    if not cat or cat["user_id"] != user_id:
        return False
    del _store["categories"][category_id]
    return True


# ============================================================
# Group Service
# ============================================================

def create_group(user_id: str, name: str, description: Optional[str] = None) -> dict:
    group_id = generate_id()
    group = {
        "id": group_id,
        "name": name,
        "description": description,
        "invite_code": generate_invite_code(),
        "created_by": user_id,
        "created_at": now(),
        "updated_at": now(),
    }
    _store["groups"][group_id] = group
    add_group_member(group_id, user_id, GroupRole.ADMIN)
    return group


def get_group_by_id(group_id: str) -> Optional[dict]:
    return _store["groups"].get(group_id)


def get_group_by_invite_code(invite_code: str) -> Optional[dict]:
    for group in _store["groups"].values():
        if group["invite_code"] == invite_code:
            return group
    return None


def get_groups_for_user(user_id: str) -> list[dict]:
    user_group_ids = [gm["group_id"] for gm in _store["group_members"].values() if gm["user_id"] == user_id]
    return [_store["groups"][gid] for gid in user_group_ids if gid in _store["groups"]]


def update_group(group_id: str, user_id: str, name: Optional[str] = None, description: Optional[str] = None) -> Optional[dict]:
    if not is_group_admin(group_id, user_id):
        return None
    group = _store["groups"].get(group_id)
    if not group:
        return None
    if name is not None:
        group["name"] = name
    if description is not None:
        group["description"] = description
    group["updated_at"] = now()
    return group


def delete_group(group_id: str, user_id: str) -> bool:
    if not is_group_admin(group_id, user_id):
        return False
    if group_id not in _store["groups"]:
        return False
    keys_to_remove = [key for key in _store["group_members"] if key.startswith(f"{group_id}:")]
    for key in keys_to_remove:
        del _store["group_members"][key]
    del _store["groups"][group_id]
    return True


def add_group_member(group_id: str, user_id: str, role: GroupRole = GroupRole.MEMBER) -> dict:
    key = f"{group_id}:{user_id}"
    member = {
        "group_id": group_id,
        "user_id": user_id,
        "role": role.value,
        "joined_at": now(),
    }
    _store["group_members"][key] = member
    return member


def remove_group_member(group_id: str, user_id: str, requesting_user_id: str) -> bool:
    key = f"{group_id}:{user_id}"
    if key not in _store["group_members"]:
        return False
    is_admin = is_group_admin(group_id, requesting_user_id)
    is_self = user_id == requesting_user_id
    if not is_admin and not is_self:
        return False
    del _store["group_members"][key]
    return True


def is_group_member(group_id: str, user_id: str) -> bool:
    key = f"{group_id}:{user_id}"
    return key in _store["group_members"]


def is_group_admin(group_id: str, user_id: str) -> bool:
    key = f"{group_id}:{user_id}"
    member = _store["group_members"].get(key)
    return member is not None and member["role"] == "admin"


def get_group_members(group_id: str) -> list[dict]:
    members = []
    for gm in _store["group_members"].values():
        if gm["group_id"] == group_id:
            user = get_user_by_id(gm["user_id"])
            members.append({
                "user_id": gm["user_id"],
                "role": gm["role"],
                "joined_at": gm["joined_at"],
                "user": user,
            })
    return members


# ============================================================
# Expense Service
# ============================================================

def create_expense(
    user_id: str,
    amount: Decimal,
    expense_date: Any,
    category_id: str,
    description: Optional[str] = None,
    group_id: Optional[str] = None,
    split_type: SplitType = SplitType.NONE,
    splits: Optional[list[dict]] = None
) -> dict:
    expense_id = generate_id()
    expense = {
        "id": expense_id,
        "user_id": user_id,
        "amount": amount,
        "description": description,
        "expense_date": expense_date,
        "category_id": category_id,
        "group_id": group_id,
        "split_type": split_type.value,
        "created_at": now(),
        "updated_at": now(),
        "deleted_at": None,
    }
    _store["expenses"][expense_id] = expense
    if splits and split_type != SplitType.NONE:
        create_expense_splits(expense_id, amount, split_type, splits)
    return expense


def create_expense_splits(expense_id: str, total_amount: Decimal, split_type: SplitType, splits: list[dict]) -> list[dict]:
    created = []
    if split_type == SplitType.EQUAL:
        split_amount = total_amount / len(splits)
        for s in splits:
            split_id = generate_id()
            rec = {
                "id": split_id,
                "expense_id": expense_id,
                "user_id": s["user_id"],
                "amount": split_amount,
                "percentage": Decimal("100") / len(splits),
                "is_settled": False,
                "created_at": now(),
            }
            _store["expense_splits"][split_id] = rec
            created.append(rec)
    elif split_type == SplitType.EXACT:
        for s in splits:
            split_id = generate_id()
            rec = {
                "id": split_id,
                "expense_id": expense_id,
                "user_id": s["user_id"],
                "amount": s.get("amount", Decimal("0")),
                "percentage": None,
                "is_settled": False,
                "created_at": now(),
            }
            _store["expense_splits"][split_id] = rec
            created.append(rec)
    elif split_type == SplitType.PERCENTAGE:
        for s in splits:
            pct = s.get("percentage", Decimal("0"))
            amt = total_amount * pct / Decimal("100")
            split_id = generate_id()
            rec = {
                "id": split_id,
                "expense_id": expense_id,
                "user_id": s["user_id"],
                "amount": amt,
                "percentage": pct,
                "is_settled": False,
                "created_at": now(),
            }
            _store["expense_splits"][split_id] = rec
            created.append(rec)
    return created


def get_expense_by_id(expense_id: str) -> Optional[dict]:
    expense = _store["expenses"].get(expense_id)
    if expense and expense.get("deleted_at") is None:
        return expense
    return None


def get_expenses(
    user_id: str,
    group_id: Optional[str] = None,
    category_id: Optional[str] = None,
    date_from: Optional[Any] = None,
    date_to: Optional[Any] = None,
    search: Optional[str] = None,
    page: int = 1,
    per_page: int = 20,
) -> tuple[list[dict], int]:
    expenses = []
    for exp in _store["expenses"].values():
        if exp.get("deleted_at") is not None:
            continue
        if group_id:
            if exp["group_id"] != group_id:
                continue
        else:
            if exp["user_id"] != user_id:
                if not exp["group_id"] or not is_group_member(exp["group_id"], user_id):
                    continue
        if category_id and exp["category_id"] != category_id:
            continue
        if date_from and exp["expense_date"] < date_from:
            continue
        if date_to and exp["expense_date"] > date_to:
            continue
        if search:
            if exp["description"] and search.lower() in exp["description"].lower():
                pass
            else:
                continue
        expenses.append(exp)
    expenses.sort(key=lambda x: x["expense_date"], reverse=True)
    total = len(expenses)
    start = (page - 1) * per_page
    return expenses[start:start + per_page], total


def get_expense_splits(expense_id: str) -> list[dict]:
    return [s for s in _store["expense_splits"].values() if s["expense_id"] == expense_id]


def update_expense(
    expense_id: str,
    user_id: str,
    amount: Optional[Decimal] = None,
    description: Optional[str] = None,
    expense_date: Optional[Any] = None,
    category_id: Optional[str] = None,
) -> Optional[dict]:
    expense = get_expense_by_id(expense_id)
    if not expense or expense["user_id"] != user_id:
        return None
    if amount is not None:
        expense["amount"] = amount
    if description is not None:
        expense["description"] = description
    if expense_date is not None:
        expense["expense_date"] = expense_date
    if category_id is not None:
        expense["category_id"] = category_id
    expense["updated_at"] = now()
    return expense


def delete_expense(expense_id: str, user_id: str) -> bool:
    expense = get_expense_by_id(expense_id)
    if not expense or expense["user_id"] != user_id:
        return False
    expense["deleted_at"] = now()
    return True


# ============================================================
# Settlement Service
# ============================================================

def create_settlement(
    group_id: str,
    from_user_id: str,
    to_user_id: str,
    amount: Decimal,
    note: Optional[str] = None,
) -> dict:
    settlement_id = generate_id()
    settlement = {
        "id": settlement_id,
        "group_id": group_id,
        "from_user_id": from_user_id,
        "to_user_id": to_user_id,
        "amount": amount,
        "note": note,
        "created_at": now(),
    }
    _store["settlements"][settlement_id] = settlement
    return settlement


def get_settlements_for_group(group_id: str) -> list[dict]:
    return [s for s in _store["settlements"].values() if s["group_id"] == group_id]


def calculate_group_balances(group_id: str) -> list[dict]:
    group_expenses = [exp for exp in _store["expenses"].values()
                      if exp["group_id"] == group_id and exp.get("deleted_at") is None]
    balances: dict[str, dict[str, Decimal]] = {}
    for expense in group_expenses:
        payer_id = expense["user_id"]
        splits = get_expense_splits(expense["id"])
        for split in splits:
            if split["user_id"] != payer_id:
                debtor_id = split["user_id"]
                if debtor_id not in balances:
                    balances[debtor_id] = {}
                if payer_id not in balances[debtor_id]:
                    balances[debtor_id][payer_id] = Decimal("0")
                balances[debtor_id][payer_id] += split["amount"]
    for settlement in get_settlements_for_group(group_id):
        from_id = settlement["from_user_id"]
        to_id = settlement["to_user_id"]
        amount = settlement["amount"]
        if from_id in balances and to_id in balances[from_id]:
            balances[from_id][to_id] -= amount
            if balances[from_id][to_id] <= 0:
                del balances[from_id][to_id]
    simplified = []
    processed = set()
    for from_id, to_dict in balances.items():
        for to_id, amount in to_dict.items():
            pair = tuple(sorted([from_id, to_id]))
            if pair in processed:
                continue
            processed.add(pair)
            reverse_amount = balances.get(to_id, {}).get(from_id, Decimal("0"))
            net_amount = amount - reverse_amount
            if net_amount > 0:
                simplified.append({"from_user_id": from_id, "to_user_id": to_id, "amount": net_amount})
            elif net_amount < 0:
                simplified.append({"from_user_id": to_id, "to_user_id": from_id, "amount": abs(net_amount)})
    return simplified


def _seed() -> None:
    pass


_seed()
