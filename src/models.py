# Collection keys used in the in-memory store — one per entity
ENTITY_KEYS: list[str] = [
    "users",
    "email_verification_tokens",
    "password_reset_tokens",
    "sessions",
    "onboarding_tasks",
    "user_onboarding_tasks",
    "notifications",
    "audit_logs",
    "rate_limits",
]