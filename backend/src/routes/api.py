"""API routes for Daily Expense Tracker."""

import os
from datetime import date, datetime, timedelta
from typing import Optional

import jwt
from fastapi import APIRouter, Depends, HTTPException, Header, Query

from src.schemas import (
    AuthResponse,
    Balance,
    BalancesResponse,
    Category,
    CategoryCreate,
    CategoryListResponse,
    CategoryResponse,
    CategoryUpdate,
    Expense,
    ExpenseCreate,
    ExpenseListResponse,
    ExpenseResponse,
    ExpenseSplit,
    ExpenseUpdate,
    Group,
    GroupCreate,
    GroupInvite,
    GroupJoin,
    GroupListResponse,
    GroupMember,
    GroupResponse,
    GroupRole,
    GroupUpdate,
    MessageResponse,
    PaginationMeta,
    Settlement,
    SettlementCreate,
    SettlementListResponse,
    SettlementResponse,
    SplitType,
    TokenRefresh,
    TokenResponse,
    UserLogin,
    UserPublic,
    UserRegister,
    UserResponse,
    UserUpdate,
)
from src.services import core

router = APIRouter()

JWT_SECRET = os.getenv("JWT_SECRET", "default-secret-change-me")
JWT_ALGORITHM = "HS256"
ACCESS_TOKEN_EXPIRE_MINUTES = 15


def create_access_token(user_id: str) -> str:
    expire = datetime.utcnow() + timedelta(minutes=ACCESS_TOKEN_EXPIRE_MINUTES)
    payload = {"sub": user_id, "exp": expire, "type": "access"}
    return jwt.encode(payload, JWT_SECRET, algorithm=JWT_ALGORITHM)


def verify_access_token(token: str) -> str:
    try:
        payload = jwt.decode(token, JWT_SECRET, algorithms=[JWT_ALGORITHM])
        if payload.get("type") != "access":
            raise HTTPException(status_code=401, detail="Invalid token type")
        return payload["sub"]
    except jwt.ExpiredSignatureError:
        raise HTTPException(status_code=401, detail={"code": "AUTH_TOKEN_EXPIRED", "message": "Access token expired"})
    except jwt.InvalidTokenError:
        raise HTTPException(status_code=401, detail={"code": "AUTH_INVALID_CREDENTIALS", "message": "Invalid token"})


def get_current_user_id(authorization: Optional[str] = Header(None)) -> str:
    if not authorization:
        raise HTTPException(status_code=401, detail={"code": "AUTH_INVALID_CREDENTIALS", "message": "Authorization header missing"})
    if not authorization.startswith("Bearer "):
        raise HTTPException(status_code=401, detail={"code": "AUTH_INVALID_CREDENTIALS", "message": "Invalid authorization format"})
    token = authorization[7:]
    return verify_access_token(token)


def get_current_user(user_id: str = Depends(get_current_user_id)) -> dict:
    user = core.get_user_by_id(user_id)
    if not user:
        raise HTTPException(status_code=401, detail={"code": "AUTH_INVALID_CREDENTIALS", "message": "User not found"})
    return user


def user_to_public(user: dict) -> UserPublic:
    return UserPublic(
        id=user["id"],
        email=user["email"],
        name=user["name"],
        avatar_url=user.get("avatar_url"),
        email_verified=user.get("email_verified", False),
        created_at=user["created_at"],
    )


def category_to_schema(cat: dict) -> Category:
    return Category(
        id=cat["id"],
        name=cat["name"],
        icon=cat.get("icon"),
        color=cat.get("color"),
        user_id=cat.get("user_id"),
        is_default=cat.get("is_default", False),
        created_at=cat["created_at"],
    )


def expense_to_schema(exp: dict) -> Expense:
    category = None
    if exp.get("category_id"):
        cat_data = core.get_category_by_id(exp["category_id"])
        if cat_data:
            category = category_to_schema(cat_data)
    payer = None
    payer_data = core.get_user_by_id(exp["user_id"])
    if payer_data:
        payer = user_to_public(payer_data)
    splits = []
    for s in core.get_expense_splits(exp["id"]):
        splits.append(ExpenseSplit(
            id=s["id"],
            expense_id=s["expense_id"],
            user_id=s["user_id"],
            amount=s["amount"],
            percentage=s.get("percentage"),
            is_settled=s.get("is_settled", False),
            created_at=s["created_at"],
        ))
    return Expense(
        id=exp["id"],
        user_id=exp["user_id"],
        category_id=exp.get("category_id"),
        group_id=exp.get("group_id"),
        amount=exp["amount"],
        description=exp.get("description"),
        expense_date=exp["expense_date"],
        split_type=SplitType(exp.get("split_type", "none")),
        created_at=exp["created_at"],
        updated_at=exp["updated_at"],
        splits=splits,
        category=category,
        payer=payer,
    )


def group_to_schema(grp: dict) -> Group:
    members = []
    for m in core.get_group_members(grp["id"]):
        user_data = m.get("user")
        user = user_to_public(user_data) if user_data else None
        members.append(GroupMember(
            user_id=m["user_id"],
            role=GroupRole(m["role"]),
            joined_at=m["joined_at"],
            user=user,
        ))
    return Group(
        id=grp["id"],
        name=grp["name"],
        description=grp.get("description"),
        invite_code=grp["invite_code"],
        created_by=grp.get("created_by"),
        created_at=grp["created_at"],
        updated_at=grp["updated_at"],
        members=members,
    )


def settlement_to_schema(s: dict) -> Settlement:
    from_user = None
    from_user_data = core.get_user_by_id(s["from_user_id"])
    if from_user_data:
        from_user = user_to_public(from_user_data)
    to_user = None
    to_user_data = core.get_user_by_id(s["to_user_id"])
    if to_user_data:
        to_user = user_to_public(to_user_data)
    return Settlement(
        id=s["id"],
        group_id=s["group_id"],
        from_user_id=s["from_user_id"],
        to_user_id=s["to_user_id"],
        amount=s["amount"],
        note=s.get("note"),
        created_at=s["created_at"],
        from_user=from_user,
        to_user=to_user,
    )


@router.get("/api/health")
async def health_check():
    return {"status": "healthy", "timestamp": datetime.utcnow().isoformat()}


@router.post("/api/v1/auth/register", response_model=AuthResponse, status_code=201)
async def register(data: UserRegister):
    existing = core.get_user_by_email(data.email)
    if existing:
        raise HTTPException(status_code=409, detail={"code": "CONFLICT", "message": "Email already registered"})
    user = core.create_user(data.email, data.password, data.name)
    access_token = create_access_token(user["id"])
    refresh_token = core.generate_token()
    return AuthResponse(success=True, access_token=access_token, refresh_token=refresh_token, user=user_to_public(user))


@router.post("/api/v1/auth/login", response_model=AuthResponse)
async def login(data: UserLogin):
    user = core.authenticate_user(data.email, data.password)
    if not user:
        raise HTTPException(status_code=401, detail={"code": "AUTH_INVALID_CREDENTIALS", "message": "Invalid email or password"})
    access_token = create_access_token(user["id"])
    refresh_token = core.generate_token()
    return AuthResponse(success=True, access_token=access_token, refresh_token=refresh_token, user=user_to_public(user))


@router.post("/api/v1/auth/refresh", response_model=TokenResponse)
async def refresh_token(data: TokenRefresh):
    raise HTTPException(status_code=401, detail={"code": "AUTH_INVALID_CREDENTIALS", "message": "Refresh not implemented in MVP"})


@router.post("/api/v1/auth/logout", response_model=MessageResponse)
async def logout(user_id: str = Depends(get_current_user_id)):
    return MessageResponse(success=True, message="Logged out successfully")


@router.get("/api/v1/users/me", response_model=UserResponse)
async def get_me(user: dict = Depends(get_current_user)):
    return UserResponse(success=True, data=user_to_public(user))


@router.patch("/api/v1/users/me", response_model=UserResponse)
async def update_me(data: UserUpdate, user_id: str = Depends(get_current_user_id)):
    updated_user = core.update_user(user_id, name=data.name, avatar_url=data.avatar_url)
    if not updated_user:
        raise HTTPException(status_code=404, detail={"code": "RESOURCE_NOT_FOUND", "message": "User not found"})
    return UserResponse(success=True, data=user_to_public(updated_user))


@router.get("/api/v1/categories", response_model=CategoryListResponse)
async def list_categories(user_id: str = Depends(get_current_user_id)):
    categories = core.get_categories_for_user(user_id)
    return CategoryListResponse(success=True, data=[category_to_schema(c) for c in categories])


@router.post("/api/v1/categories", response_model=CategoryResponse, status_code=201)
async def create_category_route(data: CategoryCreate, user_id: str = Depends(get_current_user_id)):
    category = core.create_category(user_id, data.name, data.icon, data.color)
    return CategoryResponse(success=True, data=category_to_schema(category))


@router.patch("/api/v1/categories/{category_id}", response_model=CategoryResponse)
async def update_category_route(category_id: str, data: CategoryUpdate, user_id: str = Depends(get_current_user_id)):
    category = core.update_category(category_id, user_id, name=data.name, icon=data.icon, color=data.color)
    if not category:
        raise HTTPException(status_code=404, detail={"code": "RESOURCE_NOT_FOUND", "message": "Category not found"})
    return CategoryResponse(success=True, data=category_to_schema(category))


@router.delete("/api/v1/categories/{category_id}", response_model=MessageResponse)
async def delete_category_route(category_id: str, user_id: str = Depends(get_current_user_id)):
    success = core.delete_category(category_id, user_id)
    if not success:
        raise HTTPException(status_code=404, detail={"code": "RESOURCE_NOT_FOUND", "message": "Category not found"})
    return MessageResponse(success=True, message="Category deleted")


@router.get("/api/v1/expenses", response_model=ExpenseListResponse)
async def list_expenses(
    user_id: str = Depends(get_current_user_id),
    date_from: Optional[date] = Query(None),
    date_to: Optional[date] = Query(None),
    category_id: Optional[str] = Query(None),
    group_id: Optional[str] = Query(None),
    search: Optional[str] = Query(None),
    page: int = Query(1, ge=1),
    per_page: int = Query(20, ge=1, le=100),
):
    expenses, total = core.get_expenses(user_id, date_from=date_from, date_to=date_to, category_id=category_id, group_id=group_id, search=search, page=page, per_page=per_page)
    return ExpenseListResponse(success=True, data=[expense_to_schema(e) for e in expenses], meta=PaginationMeta(page=page, per_page=per_page, total=total, next_cursor=None))


@router.post("/api/v1/expenses", response_model=ExpenseResponse, status_code=201)
async def create_expense_route(data: ExpenseCreate, user_id: str = Depends(get_current_user_id)):
    category = core.get_category_by_id(data.category_id)
    if not category or category["user_id"] != user_id:
        raise HTTPException(status_code=400, detail={"code": "VALIDATION_ERROR", "message": "Invalid category"})
    if data.group_id and not core.is_group_member(data.group_id, user_id):
        raise HTTPException(status_code=403, detail={"code": "PERMISSION_DENIED", "message": "Not a member of this group"})
    splits_data = [{"user_id": s.user_id, "amount": s.amount, "percentage": s.percentage} for s in data.splits] if data.splits else None
    expense = core.create_expense(user_id, data.amount, data.expense_date, data.category_id, data.description, data.group_id, data.split_type, splits_data)
    return ExpenseResponse(success=True, data=expense_to_schema(expense))


@router.get("/api/v1/expenses/{expense_id}", response_model=ExpenseResponse)
async def get_expense_route(expense_id: str, user_id: str = Depends(get_current_user_id)):
    expense = core.get_expense_by_id(expense_id)
    if not expense:
        raise HTTPException(status_code=404, detail={"code": "RESOURCE_NOT_FOUND", "message": "Expense not found"})
    if expense["user_id"] != user_id:
        if not expense.get("group_id") or not core.is_group_member(expense["group_id"], user_id):
            raise HTTPException(status_code=403, detail={"code": "PERMISSION_DENIED", "message": "Not authorized"})
    return ExpenseResponse(success=True, data=expense_to_schema(expense))


@router.patch("/api/v1/expenses/{expense_id}", response_model=ExpenseResponse)
async def update_expense_route(expense_id: str, data: ExpenseUpdate, user_id: str = Depends(get_current_user_id)):
    if data.category_id:
        category = core.get_category_by_id(data.category_id)
        if not category or category["user_id"] != user_id:
            raise HTTPException(status_code=400, detail={"code": "VALIDATION_ERROR", "message": "Invalid category"})
    expense = core.update_expense(expense_id, user_id, amount=data.amount, description=data.description, expense_date=data.expense_date, category_id=data.category_id)
    if not expense:
        raise HTTPException(status_code=404, detail={"code": "RESOURCE_NOT_FOUND", "message": "Expense not found or not authorized"})
    return ExpenseResponse(success=True, data=expense_to_schema(expense))


@router.delete("/api/v1/expenses/{expense_id}", response_model=MessageResponse)
async def delete_expense_route(expense_id: str, user_id: str = Depends(get_current_user_id)):
    success = core.delete_expense(expense_id, user_id)
    if not success:
        raise HTTPException(status_code=404, detail={"code": "RESOURCE_NOT_FOUND", "message": "Expense not found or not authorized"})
    return MessageResponse(success=True, message="Expense deleted")


@router.get("/api/v1/groups", response_model=GroupListResponse)
async def list_groups(user_id: str = Depends(get_current_user_id)):
    groups = core.get_groups_for_user(user_id)
    return GroupListResponse(success=True, data=[group_to_schema(g) for g in groups])


@router.post("/api/v1/groups", response_model=GroupResponse, status_code=201)
async def create_group_route(data: GroupCreate, user_id: str = Depends(get_current_user_id)):
    group = core.create_group(user_id, data.name, data.description)
    return GroupResponse(success=True, data=group_to_schema(group))


@router.get("/api/v1/groups/{group_id}", response_model=GroupResponse)
async def get_group_route(group_id: str, user_id: str = Depends(get_current_user_id)):
    if not core.is_group_member(group_id, user_id):
        raise HTTPException(status_code=403, detail={"code": "PERMISSION_DENIED", "message": "Not a member of this group"})
    group = core.get_group_by_id(group_id)
    if not group:
        raise HTTPException(status_code=404, detail={"code": "RESOURCE_NOT_FOUND", "message": "Group not found"})
    return GroupResponse(success=True, data=group_to_schema(group))


@router.patch("/api/v1/groups/{group_id}", response_model=GroupResponse)
async def update_group_route(group_id: str, data: GroupUpdate, user_id: str = Depends(get_current_user_id)):
    group = core.update_group(group_id, user_id, name=data.name, description=data.description)
    if not group:
        raise HTTPException(status_code=403, detail={"code": "PERMISSION_DENIED", "message": "Not authorized or group not found"})
    return GroupResponse(success=True, data=group_to_schema(group))


@router.delete("/api/v1/groups/{group_id}", response_model=MessageResponse)
async def delete_group_route(group_id: str, user_id: str = Depends(get_current_user_id)):
    success = core.delete_group(group_id, user_id)
    if not success:
        raise HTTPException(status_code=403, detail={"code": "PERMISSION_DENIED", "message": "Not authorized or group not found"})
    return MessageResponse(success=True, message="Group deleted")


@router.post("/api/v1/groups/{group_id}/join", response_model=GroupResponse)
async def join_group_route(group_id: str, data: GroupJoin, user_id: str = Depends(get_current_user_id)):
    group = core.get_group_by_invite_code(data.invite_code)
    if not group:
        raise HTTPException(status_code=404, detail={"code": "RESOURCE_NOT_FOUND", "message": "Invalid invite code"})
    if core.is_group_member(group["id"], user_id):
        return GroupResponse(success=True, data=group_to_schema(group))
    core.add_group_member(group["id"], user_id)
    return GroupResponse(success=True, data=group_to_schema(group))


@router.post("/api/v1/groups/{group_id}/invite", response_model=MessageResponse)
async def invite_to_group_route(group_id: str, data: GroupInvite, user_id: str = Depends(get_current_user_id)):
    if not core.is_group_member(group_id, user_id):
        raise HTTPException(status_code=403, detail={"code": "PERMISSION_DENIED", "message": "Not a member of this group"})
    invited_user = core.get_user_by_email(data.email)
    if invited_user and not core.is_group_member(group_id, invited_user["id"]):
        core.add_group_member(group_id, invited_user["id"])
    return MessageResponse(success=True, message=f"Invitation sent to {data.email}")


@router.delete("/api/v1/groups/{group_id}/members/{member_id}", response_model=MessageResponse)
async def remove_member_route(group_id: str, member_id: str, user_id: str = Depends(get_current_user_id)):
    success = core.remove_group_member(group_id, member_id, user_id)
    if not success:
        raise HTTPException(status_code=403, detail={"code": "PERMISSION_DENIED", "message": "Not authorized or member not found"})
    return MessageResponse(success=True, message="Member removed")


@router.get("/api/v1/groups/{group_id}/balances", response_model=BalancesResponse)
async def get_balances_route(group_id: str, user_id: str = Depends(get_current_user_id)):
    if not core.is_group_member(group_id, user_id):
        raise HTTPException(status_code=403, detail={"code": "PERMISSION_DENIED", "message": "Not a member of this group"})
    balance_data = core.calculate_group_balances(group_id)
    balances = []
    for b in balance_data:
        from_user = None
        from_user_data = core.get_user_by_id(b["from_user_id"])
        if from_user_data:
            from_user = user_to_public(from_user_data)
        to_user = None
        to_user_data = core.get_user_by_id(b["to_user_id"])
        if to_user_data:
            to_user = user_to_public(to_user_data)
        balances.append(Balance(from_user_id=b["from_user_id"], to_user_id=b["to_user_id"], amount=b["amount"], from_user=from_user, to_user=to_user))
    return BalancesResponse(success=True, data=balances)


@router.post("/api/v1/groups/{group_id}/settlements", response_model=SettlementResponse, status_code=201)
async def create_settlement_route(group_id: str, data: SettlementCreate, user_id: str = Depends(get_current_user_id)):
    if not core.is_group_member(group_id, user_id):
        raise HTTPException(status_code=403, detail={"code": "PERMISSION_DENIED", "message": "Not a member of this group"})
    if not core.is_group_member(group_id, data.to_user_id):
        raise HTTPException(status_code=400, detail={"code": "VALIDATION_ERROR", "message": "Recipient is not a group member"})
    settlement = core.create_settlement(group_id, user_id, data.to_user_id, data.amount, data.note)
    return SettlementResponse(success=True, data=settlement_to_schema(settlement))


@router.get("/api/v1/groups/{group_id}/settlements", response_model=SettlementListResponse)
async def list_settlements_route(group_id: str, user_id: str = Depends(get_current_user_id)):
    if not core.is_group_member(group_id, user_id):
        raise HTTPException(status_code=403, detail={"code": "PERMISSION_DENIED", "message": "Not a member of this group"})
    settlements = core.get_settlements_for_group(group_id)
    return SettlementListResponse(success=True, data=[settlement_to_schema(s) for s in settlements])
