"""API routes for Daily Expense Tracker."""
from datetime import date
from decimal import Decimal
from typing import Optional

from fastapi import APIRouter, Depends, Header, HTTPException, Query

from src.schemas import (
    AnalyticsSummaryResponse,
    AnalyticsTrendsResponse,
    CategoriesResponse,
    CategoryBreakdown,
    CategoryResponse,
    DailyTotal,
    ExpenseCreate,
    ExpenseListResponse,
    ExpenseResponse,
    ExpenseUpdate,
    ForgotPasswordRequest,
    LoginRequest,
    LoginResponse,
    MarkPaidRequest,
    MarkPaidResponse,
    MessageResponse,
    PaginationInfo,
    PeriodComparison,
    RecurringExpenseCreate,
    RecurringExpenseListResponse,
    RecurringExpenseResponse,
    RecurringExpenseUpdate,
    ReminderResponse,
    RemindersListResponse,
    ResetPasswordRequest,
    SkipResponse,
    UserCreate,
    UserRegisterResponse,
    UserResponse,
)
from src.services.core import (
    advance_recurring_to_next,
    authenticate_user,
    create_expense,
    create_recurring_expense,
    create_session,
    create_user,
    delete_expense,
    delete_recurring_expense,
    delete_session,
    get_analytics_summary,
    get_analytics_trends,
    get_categories,
    get_expense_by_id,
    get_expenses,
    get_recurring_expense_by_id,
    get_recurring_expenses,
    get_reminders,
    get_user_by_id,
    mark_recurring_as_paid,
    update_expense,
    update_recurring_expense,
    validate_session,
)

router = APIRouter()


# --- Auth Dependency ---
def get_current_user(authorization: Optional[str] = Header(None)) -> dict:
    """Extract and validate user from authorization header."""
    if not authorization:
        raise HTTPException(status_code=401, detail="Authorization header required")
    
    if not authorization.startswith("Bearer "):
        raise HTTPException(status_code=401, detail="Invalid authorization format")
    
    token = authorization[7:]  # Remove "Bearer " prefix
    user_id = validate_session(token)
    
    if not user_id:
        raise HTTPException(status_code=401, detail="Invalid or expired token")
    
    user = get_user_by_id(user_id)
    if not user:
        raise HTTPException(status_code=401, detail="User not found")
    
    return user


def get_token(authorization: Optional[str] = Header(None)) -> str:
    """Extract token from authorization header."""
    if not authorization or not authorization.startswith("Bearer "):
        raise HTTPException(status_code=401, detail="Authorization header required")
    return authorization[7:]


# --- Health Check ---
@router.get("/api/health")
async def health_check() -> dict:
    """Health check endpoint."""
    return {"status": "healthy", "service": "daily-expense-tracker"}


# --- Auth Endpoints ---
@router.post("/api/auth/register", status_code=201, response_model=UserRegisterResponse)
async def register(data: UserCreate) -> UserRegisterResponse:
    """Register a new user."""
    if data.password != data.password_confirmation:
        raise HTTPException(status_code=400, detail="Passwords do not match")
    
    try:
        user = create_user(data.email, data.password)
        return UserRegisterResponse(
            user_id=user["id"],
            email=user["email"],
            status=user["status"],
        )
    except ValueError as e:
        raise HTTPException(status_code=409, detail=str(e))


@router.post("/api/auth/login", response_model=LoginResponse)
async def login(data: LoginRequest) -> LoginResponse:
    """Login with email and password."""
    user = authenticate_user(data.email, data.password)
    
    if not user:
        raise HTTPException(status_code=401, detail="Invalid email or password")
    
    token, expires_at = create_session(user["id"])
    
    return LoginResponse(
        access_token=token,
        expires_at=expires_at,
        user=UserResponse(
            id=user["id"],
            email=user["email"],
            status=user["status"],
        ),
    )


@router.post("/api/auth/logout", response_model=MessageResponse)
async def logout(token: str = Depends(get_token)) -> MessageResponse:
    """Logout and invalidate session."""
    delete_session(token)
    return MessageResponse(message="Logged out successfully")


@router.post("/api/auth/forgot-password", response_model=MessageResponse)
async def forgot_password(data: ForgotPasswordRequest) -> MessageResponse:
    """Request password reset email."""
    # Always return success to prevent email enumeration
    return MessageResponse(message="Reset email sent if account exists")


@router.post("/api/auth/reset-password", response_model=MessageResponse)
async def reset_password(data: ResetPasswordRequest) -> MessageResponse:
    """Reset password with token."""
    if data.password != data.password_confirmation:
        raise HTTPException(status_code=400, detail="Passwords do not match")
    
    # In a real app, validate the token and update password
    # For this demo, just return success
    return MessageResponse(message="Password reset successful")


@router.get("/api/auth/verify-email", response_model=MessageResponse)
async def verify_email(token: str = Query(...)) -> MessageResponse:
    """Verify email with token."""
    # In a real app, validate the token and mark email as verified
    return MessageResponse(message="Email verified successfully")


# --- Category Endpoints ---
@router.get("/api/categories", response_model=CategoriesResponse)
async def list_categories(user: dict = Depends(get_current_user)) -> CategoriesResponse:
    """Get all categories available to the user."""
    categories = get_categories(user["id"])
    return CategoriesResponse(
        data=[
            CategoryResponse(
                id=cat["id"],
                name=cat["name"],
                color=cat["color"],
                is_default=cat["is_default"],
                expense_count_this_month=cat["expense_count_this_month"],
            )
            for cat in categories
        ]
    )


# --- Expense Endpoints ---
@router.post("/api/expenses", status_code=201, response_model=ExpenseResponse)
async def create_expense_endpoint(
    data: ExpenseCreate,
    user: dict = Depends(get_current_user),
) -> ExpenseResponse:
    """Create a new expense."""
    try:
        expense = create_expense(
            user_id=user["id"],
            amount=data.amount,
            category_id=data.category_id,
            expense_date=data.date,
            note=data.note,
        )
        return ExpenseResponse(
            id=expense["id"],
            amount=expense["amount"],
            category_id=expense["category_id"],
            category_name=expense["category_name"],
            date=expense["date"],
            note=expense["note"],
            created_at=expense["created_at"],
            updated_at=expense["updated_at"],
        )
    except ValueError as e:
        raise HTTPException(status_code=400, detail=str(e))


@router.get("/api/expenses", response_model=ExpenseListResponse)
async def list_expenses(
    user: dict = Depends(get_current_user),
    date_from: Optional[date] = Query(None),
    date_to: Optional[date] = Query(None),
    category_id: Optional[str] = Query(None),
    sort_by: str = Query("date", pattern="^(date|amount)$"),
    sort_order: str = Query("desc", pattern="^(asc|desc)$"),
    page: int = Query(1, ge=1),
    limit: int = Query(20, ge=1, le=100),
) -> ExpenseListResponse:
    """Get expenses with filtering and pagination."""
    expenses, total = get_expenses(
        user_id=user["id"],
        date_from=date_from,
        date_to=date_to,
        category_id=category_id,
        sort_by=sort_by,
        sort_order=sort_order,
        page=page,
        limit=limit,
    )
    
    total_pages = (total + limit - 1) // limit if total > 0 else 1
    
    return ExpenseListResponse(
        data=[
            ExpenseResponse(
                id=exp["id"],
                amount=exp["amount"],
                category_id=exp["category_id"],
                category_name=exp["category_name"],
                date=exp["date"],
                note=exp["note"],
                created_at=exp["created_at"],
                updated_at=exp["updated_at"],
            )
            for exp in expenses
        ],
        pagination=PaginationInfo(
            total=total,
            page=page,
            limit=limit,
            total_pages=total_pages,
        ),
    )


@router.get("/api/expenses/{expense_id}", response_model=ExpenseResponse)
async def get_expense(
    expense_id: str,
    user: dict = Depends(get_current_user),
) -> ExpenseResponse:
    """Get a single expense by ID."""
    expense = get_expense_by_id(expense_id, user["id"])
    if not expense:
        raise HTTPException(status_code=404, detail="Expense not found")
    
    return ExpenseResponse(
        id=expense["id"],
        amount=expense["amount"],
        category_id=expense["category_id"],
        category_name=expense["category_name"],
        date=expense["date"],
        note=expense["note"],
        created_at=expense["created_at"],
        updated_at=expense["updated_at"],
    )


@router.put("/api/expenses/{expense_id}", response_model=ExpenseResponse)
async def update_expense_endpoint(
    expense_id: str,
    data: ExpenseUpdate,
    user: dict = Depends(get_current_user),
) -> ExpenseResponse:
    """Update an expense."""
    try:
        expense = update_expense(
            expense_id=expense_id,
            user_id=user["id"],
            amount=data.amount,
            category_id=data.category_id,
            expense_date=data.date,
            note=data.note,
        )
        if not expense:
            raise HTTPException(status_code=404, detail="Expense not found")
        
        return ExpenseResponse(
            id=expense["id"],
            amount=expense["amount"],
            category_id=expense["category_id"],
            category_name=expense["category_name"],
            date=expense["date"],
            note=expense["note"],
            created_at=expense["created_at"],
            updated_at=expense["updated_at"],
        )
    except ValueError as e:
        raise HTTPException(status_code=400, detail=str(e))


@router.delete("/api/expenses/{expense_id}", response_model=MessageResponse)
async def delete_expense_endpoint(
    expense_id: str,
    user: dict = Depends(get_current_user),
) -> MessageResponse:
    """Delete an expense."""
    if not delete_expense(expense_id, user["id"]):
        raise HTTPException(status_code=404, detail="Expense not found")
    return MessageResponse(message="Expense deleted successfully")


# --- Recurring Expense Endpoints ---
@router.post("/api/recurring-expenses", status_code=201, response_model=RecurringExpenseResponse)
async def create_recurring_expense_endpoint(
    data: RecurringExpenseCreate,
    user: dict = Depends(get_current_user),
) -> RecurringExpenseResponse:
    """Create a new recurring expense."""
    try:
        rec = create_recurring_expense(
            user_id=user["id"],
            name=data.name,
            amount=data.amount,
            category_id=data.category_id,
            recurrence_type=data.recurrence_type,
            start_date=data.start_date,
            day_of_week=data.day_of_week,
            day_of_month=data.day_of_month,
            end_date=data.end_date,
            note=data.note,
        )
        return RecurringExpenseResponse(
            id=rec["id"],
            name=rec["name"],
            amount=rec["amount"],
            category_id=rec["category_id"],
            category_name=rec["category_name"],
            recurrence_type=rec["recurrence_type"],
            day_of_week=rec["day_of_week"],
            day_of_month=rec["day_of_month"],
            start_date=rec["start_date"],
            end_date=rec["end_date"],
            next_occurrence_date=rec["next_occurrence_date"],
            note=rec["note"],
            is_active=rec["is_active"],
            upcoming_occurrences=rec["upcoming_occurrences"],
        )
    except ValueError as e:
        raise HTTPException(status_code=400, detail=str(e))


@router.get("/api/recurring-expenses", response_model=RecurringExpenseListResponse)
async def list_recurring_expenses(
    user: dict = Depends(get_current_user),
) -> RecurringExpenseListResponse:
    """Get all recurring expenses for the user."""
    recs = get_recurring_expenses(user["id"])
    return RecurringExpenseListResponse(
        data=[
            RecurringExpenseResponse(
                id=rec["id"],
                name=rec["name"],
                amount=rec["amount"],
                category_id=rec["category_id"],
                category_name=rec["category_name"],
                recurrence_type=rec["recurrence_type"],
                day_of_week=rec["day_of_week"],
                day_of_month=rec["day_of_month"],
                start_date=rec["start_date"],
                end_date=rec["end_date"],
                next_occurrence_date=rec["next_occurrence_date"],
                note=rec["note"],
                is_active=rec["is_active"],
                upcoming_occurrences=rec["upcoming_occurrences"],
            )
            for rec in recs
        ]
    )


@router.put("/api/recurring-expenses/{rec_id}", response_model=RecurringExpenseResponse)
async def update_recurring_expense_endpoint(
    rec_id: str,
    data: RecurringExpenseUpdate,
    user: dict = Depends(get_current_user),
) -> RecurringExpenseResponse:
    """Update a recurring expense."""
    try:
        rec = update_recurring_expense(
            rec_id=rec_id,
            user_id=user["id"],
            name=data.name,
            amount=data.amount,
            category_id=data.category_id,
            recurrence_type=data.recurrence_type,
            day_of_week=data.day_of_week,
            day_of_month=data.day_of_month,
            end_date=data.end_date,
            note=data.note,
            is_active=data.is_active,
        )
        if not rec:
            raise HTTPException(status_code=404, detail="Recurring expense not found")
        
        return RecurringExpenseResponse(
            id=rec["id"],
            name=rec["name"],
            amount=rec["amount"],
            category_id=rec["category_id"],
            category_name=rec["category_name"],
            recurrence_type=rec["recurrence_type"],
            day_of_week=rec["day_of_week"],
            day_of_month=rec["day_of_month"],
            start_date=rec["start_date"],
            end_date=rec["end_date"],
            next_occurrence_date=rec["next_occurrence_date"],
            note=rec["note"],
            is_active=rec["is_active"],
            upcoming_occurrences=rec["upcoming_occurrences"],
        )
    except ValueError as e:
        raise HTTPException(status_code=400, detail=str(e))


@router.delete("/api/recurring-expenses/{rec_id}", response_model=MessageResponse)
async def delete_recurring_expense_endpoint(
    rec_id: str,
    user: dict = Depends(get_current_user),
) -> MessageResponse:
    """Delete a recurring expense."""
    if not delete_recurring_expense(rec_id, user["id"]):
        raise HTTPException(status_code=404, detail="Recurring expense not found")
    return MessageResponse(message="Recurring expense deleted successfully")


@router.post("/api/recurring-expenses/{rec_id}/mark-paid", status_code=201, response_model=MarkPaidResponse)
async def mark_paid_endpoint(
    rec_id: str,
    data: MarkPaidRequest,
    user: dict = Depends(get_current_user),
) -> MarkPaidResponse:
    """Mark a recurring expense as paid, creating an actual expense."""
    try:
        expense, rec = mark_recurring_as_paid(rec_id, user["id"], data.occurrence_date)
        return MarkPaidResponse(
            expense=ExpenseResponse(
                id=expense["id"],
                amount=expense["amount"],
                category_id=expense["category_id"],
                category_name=expense["category_name"],
                date=expense["date"],
                note=expense["note"],
                created_at=expense["created_at"],
                updated_at=expense["updated_at"],
            ),
            recurring_expense=RecurringExpenseResponse(
                id=rec["id"],
                name=rec["name"],
                amount=rec["amount"],
                category_id=rec["category_id"],
                category_name=rec["category_name"],
                recurrence_type=rec["recurrence_type"],
                day_of_week=rec["day_of_week"],
                day_of_month=rec["day_of_month"],
                start_date=rec["start_date"],
                end_date=rec["end_date"],
                next_occurrence_date=rec["next_occurrence_date"],
                note=rec["note"],
                is_active=rec["is_active"],
                upcoming_occurrences=rec["upcoming_occurrences"],
            ),
        )
    except ValueError as e:
        raise HTTPException(status_code=404, detail=str(e))


@router.post("/api/recurring-expenses/{rec_id}/skip", response_model=SkipResponse)
async def skip_occurrence_endpoint(
    rec_id: str,
    user: dict = Depends(get_current_user),
) -> SkipResponse:
    """Skip the current occurrence without creating an expense."""
    rec = get_recurring_expense_by_id(rec_id, user["id"])
    if not rec:
        raise HTTPException(status_code=404, detail="Recurring expense not found")
    
    next_date = advance_recurring_to_next(rec_id)
    return SkipResponse(id=rec_id, next_occurrence_date=next_date)


# --- Reminder Endpoints ---
@router.get("/api/reminders", response_model=RemindersListResponse)
async def list_reminders(
    user: dict = Depends(get_current_user),
) -> RemindersListResponse:
    """Get upcoming reminders for the user."""
    reminders = get_reminders(user["id"])
    return RemindersListResponse(
        data=[
            ReminderResponse(
                recurring_expense_id=rem["recurring_expense_id"],
                name=rem["name"],
                amount=rem["amount"],
                category_name=rem["category_name"],
                due_date=rem["due_date"],
                is_overdue=rem["is_overdue"],
                days_until_due=rem["days_until_due"],
            )
            for rem in reminders
        ]
    )


# --- Analytics Endpoints ---
@router.get("/api/analytics/summary", response_model=AnalyticsSummaryResponse)
async def get_summary_analytics(
    user: dict = Depends(get_current_user),
    period: str = Query("month", pattern="^(week|month)$"),
) -> AnalyticsSummaryResponse:
    """Get spending analytics summary."""
    summary = get_analytics_summary(user["id"], period)
    return AnalyticsSummaryResponse(
        total_spent=summary["total_spent"],
        expense_count=summary["expense_count"],
        daily_average=summary["daily_average"],
        category_breakdown=[
            CategoryBreakdown(
                category_id=cat["category_id"],
                category_name=cat["category_name"],
                total=cat["total"],
                percentage=cat["percentage"],
            )
            for cat in summary["category_breakdown"]
        ],
        comparison=PeriodComparison(
            previous_period_total=summary["comparison"]["previous_period_total"],
            change_percentage=summary["comparison"]["change_percentage"],
        ),
    )


@router.get("/api/analytics/trends", response_model=AnalyticsTrendsResponse)
async def get_trends_analytics(
    user: dict = Depends(get_current_user),
    days: int = Query(30, ge=7, le=90),
) -> AnalyticsTrendsResponse:
    """Get spending trend data."""
    trends = get_analytics_trends(user["id"], days)
    return AnalyticsTrendsResponse(
        daily_totals=[
            DailyTotal(date=dt["date"], total=dt["total"])
            for dt in trends["daily_totals"]
        ],
        weekly_change_percentage=trends["weekly_change_percentage"],
        monthly_change_percentage=trends["monthly_change_percentage"],
    )
